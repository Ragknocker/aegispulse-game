# 07. Post-Launch Product & Studio Roadmap

## Phase 1: ₹0 Launch & Telemetry Foundation (Weeks 1–4)
- Publish **v1.0.0** (`dist/aegis-pulse-itchio.zip`) on **itch.io**, **Game Jolt**, and **GitHub Pages**.
- Submit `dist/aegis-pulse-crazygames.zip` to **CrazyGames Basic Launch**.
- Collect real session telemetry (`run_started`, `wave_started`, `card_picked`, `run_ended`) via `analytics/server.py` and review balance in `analytics/dashboard.py`.
- Release **v1.0.1** balance & UX polish patch based on real player drop-off wave data.

## Phase 2: Content Expansion & Portal Revenue (Months 2–3, ₹0 Budget)
- **v1.1 Endless Overdrive:** Unlock Endless Mode after Wave 15 with leaderboard-ready score export and 2 new towers (*Plasma Mortar* & *Amplifier Beacon*).
- **v1.2 Daily Seeded Tactical Runs:** Deterministic PRNG (`GameSimulation` already accepts injectable `rng`) enabling daily challenge seeds.
- Transition CrazyGames from Basic Launch to **Full Launch** (SDK ad rev-share enabled).
- Evaluate **Poki** submission vs multi-portal strategy based on CrazyGames retention metrics.

## Phase 3: Reinvested Multi-Platform Expansion (Triggered Only by Real Revenue)
- **At `$25+` Verified Net Profit:** Pay `$25` Google Play one-time fee, package responsive touch build via Capacitor/TWA, and launch Android free-to-play with opt-in rewarded ads.
- **At `$100+` Verified Net Profit:** Pay `$100` Steam Direct fee and ship **Aegis Pulse: Deluxe Edition** (`10` sectors, `6` towers, Steam Achievements, local/cloud saves, offline soundtrack/synth presets).
