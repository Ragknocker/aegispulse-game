"""Lightweight local HTTP game server + SQLite telemetry collector (₹0 infrastructure)."""

from __future__ import annotations

import json
import mimetypes
import sqlite3
from contextlib import closing
from datetime import datetime, timezone
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from typing import Any

ROOT = Path(__file__).resolve().parents[1]
GAME_DIR = ROOT / "game"
DB_PATH = ROOT / "data" / "telemetry.db"

SCHEMA_SQL = """
CREATE TABLE IF NOT EXISTS telemetry_events (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    session_id TEXT NOT NULL,
    event_name TEXT NOT NULL,
    platform TEXT NOT NULL,
    payload_json TEXT NOT NULL,
    is_synthetic INTEGER NOT NULL DEFAULT 0,
    created_at TEXT NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_events_name ON telemetry_events(event_name);
CREATE INDEX IF NOT EXISTS idx_events_session ON telemetry_events(session_id);

CREATE TABLE IF NOT EXISTS revenue_ledger (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    recorded_date TEXT NOT NULL,
    platform TEXT NOT NULL,
    source_type TEXT NOT NULL,
    gross_usd REAL NOT NULL,
    platform_fee_usd REAL NOT NULL,
    net_usd REAL NOT NULL,
    notes TEXT NOT NULL DEFAULT ''
);
"""


def init_db(db_path: Path = DB_PATH) -> None:
    db_path.parent.mkdir(parents=True, exist_ok=True)
    with closing(sqlite3.connect(db_path)) as conn:
        with conn:
            conn.executescript(SCHEMA_SQL)


def record_event(
    *,
    session_id: str,
    event_name: str,
    platform: str,
    payload: dict[str, Any],
    is_synthetic: bool = False,
    ts: str | None = None,
    db_path: Path = DB_PATH,
) -> None:
    init_db(db_path)
    created_at = ts or datetime.now(timezone.utc).isoformat()
    with closing(sqlite3.connect(db_path)) as conn:
        with conn:
            conn.execute(
                """
                INSERT INTO telemetry_events (session_id, event_name, platform, payload_json, is_synthetic, created_at)
                VALUES (?, ?, ?, ?, ?, ?)
                """,
                (session_id, event_name, platform, json.dumps(payload), int(is_synthetic), created_at),
            )


def query_stats(db_path: Path = DB_PATH, include_synthetic: bool = False) -> dict[str, Any]:
    init_db(db_path)
    where = "" if include_synthetic else "WHERE is_synthetic = 0"
    with closing(sqlite3.connect(db_path)) as conn:
        conn.row_factory = sqlite3.Row
        rows = conn.execute(f"SELECT * FROM telemetry_events {where} ORDER BY id DESC LIMIT 5000").fetchall()
        rev_rows = conn.execute("SELECT * FROM revenue_ledger ORDER BY recorded_date DESC").fetchall()

    sessions = {r["session_id"] for r in rows}
    runs_started = sum(1 for r in rows if r["event_name"] == "run_started")
    runs_ended = [json.loads(r["payload_json"]) for r in rows if r["event_name"] == "run_ended"]
    victories = sum(1 for p in runs_ended if p.get("won"))
    avg_wave = round(
        sum(float(p.get("wave_reached", 0)) for p in runs_ended) / len(runs_ended), 2
    ) if runs_ended else 0.0
    boost_opt_ins = sum(1 for r in rows if r["event_name"] == "rewarded_boost_used")

    card_picks: dict[str, int] = {}
    for r in rows:
        if r["event_name"] == "card_picked":
            cid = json.loads(r["payload_json"]).get("card_id", "unknown")
            card_picks[cid] = card_picks.get(cid, 0) + 1

    tower_kills = {"pulse": 0, "arc": 0, "cryo": 0, "rail": 0}
    for p in runs_ended:
        tk = p.get("tower_kills") or {}
        for k in tower_kills:
            tower_kills[k] += int(tk.get(k, 0))

    real_net_usd = round(sum(float(r["net_usd"]) for r in rev_rows), 2)

    return {
        "unique_sessions": len(sessions),
        "total_events": len(rows),
        "runs_started": runs_started,
        "runs_completed": len(runs_ended),
        "win_rate_pct": round((victories / len(runs_ended)) * 100, 1) if runs_ended else 0.0,
        "avg_wave_reached": avg_wave,
        "rewarded_boost_opt_ins": boost_opt_ins,
        "card_picks": card_picks,
        "tower_kills": tower_kills,
        "verified_net_revenue_usd": real_net_usd,
    }


def make_handler(db_path: Path = DB_PATH, game_dir: Path = GAME_DIR):
    class StudioHandler(SimpleHTTPRequestHandler):
        def __init__(self, *args, **kwargs):
            super().__init__(*args, directory=str(game_dir), **kwargs)

        def log_message(self, format: str, *args) -> None:
            pass  # Keep stdout clean

        def _send_json(self, code: int, data: dict[str, Any]) -> None:
            raw = json.dumps(data).encode("utf-8")
            self.send_response(code)
            self.send_header("Content-Type", "application/json")
            self.send_header("Content-Length", str(len(raw)))
            self.send_header("Access-Control-Allow-Origin", "*")
            self.end_headers()
            self.wfile.write(raw)

        def do_OPTIONS(self) -> None:
            self.send_response(204)
            self.send_header("Access-Control-Allow-Origin", "*")
            self.send_header("Access-Control-Allow-Methods", "GET, POST, OPTIONS")
            self.send_header("Access-Control-Allow-Headers", "Content-Type")
            self.end_headers()

        def do_GET(self) -> None:
            if self.path == "/api/health":
                self._send_json(200, {"status": "ok"})
                return
            if self.path.startswith("/api/stats"):
                inc_syn = "synthetic=1" in self.path
                self._send_json(200, query_stats(db_path=db_path, include_synthetic=inc_syn))
                return
            super().do_GET()

        def do_POST(self) -> None:
            if self.path != "/api/event":
                self._send_json(404, {"error": "not_found"})
                return
            length = int(self.headers.get("Content-Length", "0"))
            raw = self.rfile.read(length) if length > 0 else b"{}"
            try:
                body = json.loads(raw.decode("utf-8"))
                record_event(
                    session_id=str(body.get("session_id", "unknown")),
                    event_name=str(body.get("event_name", "unknown")),
                    platform=str(body.get("platform", "standalone")),
                    payload=body.get("payload") if isinstance(body.get("payload"), dict) else {},
                    ts=body.get("ts"),
                    db_path=db_path,
                )
                self._send_json(200, {"ok": True})
            except Exception as exc:
                self._send_json(400, {"ok": False, "error": str(exc)})

    return StudioHandler


def run_server(host: str = "127.0.0.1", port: int = 8765, db_path: Path = DB_PATH) -> ThreadingHTTPServer:
    mimetypes.add_type("application/javascript", ".js")
    mimetypes.add_type("application/javascript", ".mjs")
    init_db(db_path)
    return ThreadingHTTPServer((host, port), make_handler(db_path=db_path))


if __name__ == "__main__":
    srv = run_server()
    print("Aegis Pulse Studio server running at http://127.0.0.1:8765 (Ctrl+C to stop)")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        srv.shutdown()
