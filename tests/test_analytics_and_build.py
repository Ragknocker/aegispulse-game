"""Automated tests for SQLite telemetry API, live HTTP server, and release packaging."""

from __future__ import annotations

import json
import re
import subprocess
import sys
import tempfile
import threading
import unittest
import urllib.request
import zipfile
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from analytics.sample_seed import seed_qa_events  # noqa: E402
from analytics.server import query_stats, record_event, run_server  # noqa: E402
from tools.package_release import (  # noqa: E402
    CG_MAX_FILES,
    CG_MAX_TOTAL_BYTES,
    ITCH_MAX_BYTES,
    ITCH_MAX_FILES,
    ITCH_MAX_FILE_BYTES,
    package_all,
)


class AnalyticsAndBuildTests(unittest.TestCase):
    def test_synthetic_events_excluded_by_default(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            db = Path(tmp) / "test.db"
            seed_qa_events(count=5, db_path=db)
            real_only = query_stats(db_path=db, include_synthetic=False)
            self.assertEqual(real_only["total_events"], 0)
            self.assertEqual(real_only["verified_net_revenue_usd"], 0.0)

            with_syn = query_stats(db_path=db, include_synthetic=True)
            self.assertGreater(with_syn["total_events"], 0)
            self.assertEqual(with_syn["verified_net_revenue_usd"], 0.0)

            record_event(
                session_id="real_1",
                event_name="run_ended",
                platform="itchio",
                payload={"won": True, "wave_reached": 15, "tower_kills": {"pulse": 20}},
                is_synthetic=False,
                db_path=db,
            )
            real_after = query_stats(db_path=db, include_synthetic=False)
            self.assertEqual(real_after["runs_completed"], 1)
            self.assertEqual(real_after["win_rate_pct"], 100.0)

    def test_live_http_server_and_telemetry_roundtrip(self) -> None:
        with tempfile.TemporaryDirectory() as tmp:
            db = Path(tmp) / "http_test.db"
            srv = run_server(host="127.0.0.1", port=0, db_path=db)
            port = srv.server_address[1]
            t = threading.Thread(target=srv.serve_forever, daemon=True)
            t.start()
            opener = urllib.request.build_opener(urllib.request.ProxyHandler({}))
            try:
                with opener.open(f"http://127.0.0.1:{port}/index.html", timeout=5) as resp:
                    self.assertEqual(resp.status, 200)
                    html = resp.read().decode("utf-8")
                    self.assertIn("AEGIS PULSE", html)

                req = urllib.request.Request(
                    f"http://127.0.0.1:{port}/api/event",
                    data=json.dumps({
                        "session_id": "e2e_1",
                        "event_name": "run_started",
                        "platform": "standalone",
                        "payload": {"map_id": "sector_01"},
                    }).encode("utf-8"),
                    headers={"Content-Type": "application/json"},
                    method="POST",
                )
                with opener.open(req, timeout=5) as resp:
                    self.assertEqual(resp.status, 200)
                    self.assertTrue(json.loads(resp.read().decode("utf-8"))["ok"])

                with opener.open(f"http://127.0.0.1:{port}/api/stats", timeout=5) as resp:
                    stats = json.loads(resp.read().decode("utf-8"))
                    self.assertEqual(stats["runs_started"], 1)
                    self.assertEqual(stats["unique_sessions"], 1)
            finally:
                srv.shutdown()
                srv.server_close()

    def test_package_release_compliance_and_standalone_syntax(self) -> None:
        manifest = package_all()

        # Verify itch.io package rules
        itch = manifest["itchio"]
        self.assertLessEqual(itch["extracted_size_bytes"], ITCH_MAX_BYTES)
        self.assertLessEqual(itch["max_single_file_bytes"], ITCH_MAX_FILE_BYTES)
        self.assertLessEqual(itch["file_count"], ITCH_MAX_FILES)
        with zipfile.ZipFile(itch["zip_path"], "r") as zf:
            names = zf.namelist()
            self.assertIn("index.html", names)
            self.assertTrue(all(not n.startswith("/") for n in names))

        # Verify CrazyGames package rules & SDK injection
        cg = manifest["crazygames"]
        self.assertLessEqual(cg["extracted_size_bytes"], CG_MAX_TOTAL_BYTES)
        self.assertLessEqual(cg["file_count"], CG_MAX_FILES)
        with zipfile.ZipFile(cg["zip_path"], "r") as zf:
            cg_html = zf.read("index.html").decode("utf-8")
            self.assertIn("crazygames-sdk-v3.js", cg_html)

        # Verify Poki package rules & SDK injection
        poki = manifest["poki"]
        self.assertLessEqual(poki["extracted_size_bytes"], CG_MAX_TOTAL_BYTES)
        self.assertLessEqual(poki["file_count"], CG_MAX_FILES)
        with zipfile.ZipFile(poki["zip_path"], "r") as zf:
            poki_html = zf.read("index.html").decode("utf-8")
            self.assertIn("poki-sdk.js", poki_html)

        # Verify Supporter Pack ZIP
        sup = manifest["supporter_pack"]
        with zipfile.ZipFile(sup["zip_path"], "r") as zf:
            sup_names = zf.namelist()
            self.assertIn("AegisPulse_Standalone.html", sup_names)
            self.assertIn("docs/Aegis_Pulse_GDD.md", sup_names)

        # Verify Standalone single-file HTML JS syntax via node --check
        standalone_html = Path(manifest["standalone"]["path"]).read_text(encoding="utf-8")
        match = re.search(r"<script>\n([\s\S]*?)\n</script>", standalone_html)
        self.assertIsNotNone(match)
        with tempfile.NamedTemporaryFile("w", suffix=".js", delete=False, encoding="utf-8") as tmp_js:
            tmp_js.write(match.group(1))
            tmp_js_path = Path(tmp_js.name)
        try:
            proc = subprocess.run(["node", "--check", str(tmp_js_path)], capture_output=True, text=True)
            self.assertEqual(proc.returncode, 0, msg=proc.stderr)
        finally:
            tmp_js_path.unlink(missing_ok=True)


if __name__ == "__main__":
    unittest.main()
