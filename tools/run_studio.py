"""One-command Studio launcher: starts playable game + SQLite telemetry server (and optional Streamlit dashboard)."""

from __future__ import annotations

import argparse
import subprocess
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from analytics.server import run_server  # noqa: E402


def main() -> None:
    parser = argparse.ArgumentParser(description="Run Aegis Pulse Studio local server & analytics dashboard.")
    parser.add_argument("--port", type=int, default=8765)
    parser.add_argument("--with-dashboard", action="store_true", help="Also launch Streamlit analytics dashboard.")
    args = parser.parse_args()

    dash_proc = None
    if args.with_dashboard:
        dash_proc = subprocess.Popen(
            [sys.executable, "-m", "streamlit", "run", str(ROOT / "analytics" / "dashboard.py")],
            cwd=str(ROOT),
        )

    srv = run_server(port=args.port)
    print(f"Playable Game URL: http://127.0.0.1:{args.port}/")
    print(f"Telemetry API:     http://127.0.0.1:{args.port}/api/stats")
    try:
        srv.serve_forever()
    except KeyboardInterrupt:
        srv.shutdown()
        if dash_proc:
            dash_proc.terminate()


if __name__ == "__main__":
    main()
