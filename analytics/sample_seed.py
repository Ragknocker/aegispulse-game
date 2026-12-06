"""Optional synthetic QA telemetry seeder (tagged is_synthetic=1, never affects revenue)."""

from __future__ import annotations

import random
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT))

from analytics.server import DB_PATH, record_event  # noqa: E402


def seed_qa_events(count: int = 12, db_path: Path = DB_PATH) -> int:
    cards = ["overclock_rate", "tungsten_cores", "arc_fork", "cryo_brittle", "rail_overload", "salvage_protocol"]
    platforms = ["standalone", "itchio", "crazygames"]
    total = 0
    for i in range(count):
        sid = f"qa_synth_{i}"
        plat = random.choice(platforms)
        wave = random.randint(3, 15)
        won = wave == 15 and random.random() > 0.4
        record_event(session_id=sid, event_name="run_started", platform=plat, payload={"map_id": "sector_01"}, is_synthetic=True, db_path=db_path)
        total += 1
        for _ in range(min(3, wave)):
            record_event(session_id=sid, event_name="card_picked", platform=plat, payload={"card_id": random.choice(cards)}, is_synthetic=True, db_path=db_path)
            total += 1
        record_event(
            session_id=sid,
            event_name="run_ended",
            platform=plat,
            payload={
                "won": won,
                "wave_reached": wave,
                "kills": wave * 12,
                "tower_kills": {"pulse": wave * 5, "arc": wave * 4, "cryo": wave, "rail": wave * 2},
            },
            is_synthetic=True,
            db_path=db_path,
        )
        total += 1
    return total


if __name__ == "__main__":
    n = seed_qa_events()
    print(f"Seeded {n} clearly tagged synthetic QA telemetry events into {DB_PATH}.")
