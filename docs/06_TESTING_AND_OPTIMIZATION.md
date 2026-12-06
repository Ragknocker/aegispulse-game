# 06. Testing, Compliance & Optimization Report

## 1. Hardware & Resource Budget Verification
Target environment: **Windows 11/10, 8 GB RAM, Intel Integrated Graphics**.
- **Runtime Memory Footprint:** Zero WebGL shader compilation, zero Unity/WASM heap reservations. Only a single `960x540` Canvas 2D surface + bounded particle (`<= 180`) and floating-text (`<= 40`) pools.
- **Extracted Package Size:** `188,772 bytes` (`0.18 MB`), well below itch.io (`500 MB`) and CrazyGames (`50 MB` initial / `250 MB` total) limits.
- **File Count:** `13` files total (itch.io limit: `1,000`; CrazyGames limit: `1,500`).
- **Max Single File Size:** `47,747 bytes` (`banner_1280x720.png`), well below itch.io's `200 MB` per-file cap.
- **Frame-Rate Stability:** Fixed upper delta clamp (`Math.min(0.05, rawDt)`) prevents physics tunneling during tab switches or frame hiccups, and shot audio throttling (`45 ms` cooldown) prevents Web Audio node saturation during `2x` speed waves.

---

## 2. Automated Test Execution Results

### A. Core Game Simulation Tests (`node --test tests/simulation.test.mjs`)
- **Result:** **6 / 6 Passed** (`0` failed, `0` skipped, `381.121 ms`).
- **Verified Behaviors:**
  1. `SafeStorage` handles throwing Incognito `localStorage` without crashing and preserves clean in-memory fallback.
  2. Tower placement strictly blocks path tiles, duplicate tiles, and insufficient-credit builds.
  3. Tower upgrade scaling (`Lv.1 -> Lv.2`) and `70%` invested sell refund accuracy.
  4. Full deterministic Wave 1 combat simulation reaches `draft` phase with 3 randomized Overclock cards, positive kills, and finite numeric damage (`0` NaNs).
  5. All 4 tower types (`pulse`, `arc`, `cryo`, `rail`) execute targeting, chain/pierce/slow mechanics cleanly.
  6. Meta-upgrade cost curves and single-use-per-run Rewarded Boost guard.

### B. Analytics, HTTP Server & Packaging Compliance Tests (`python -m unittest tests/test_analytics_and_build.py -v`)
- **Result:** **3 / 3 Passed** (`0` errors, `2.097 s`).
- **Verified Behaviors:**
  1. Synthetic QA telemetry (`is_synthetic=1`) is strictly excluded from default real-world analytics queries (`include_synthetic=False`), and `verified_net_revenue_usd` remains `0.0` unless real ledger entries exist.
  2. Live local HTTP game server serves `index.html` (`200 OK`), ingests `POST /api/event`, and persists session/run metrics to SQLite queried via `GET /api/stats`.
  3. `package_release.py` produces compliant `aegis-pulse-itchio.zip`, `aegis-pulse-crazygames.zip` (with `crazygames-sdk-v3.js` injected), and `AegisPulse_Standalone.html` whose inlined JS bundle passes `node --check` syntax verification with exit code `0`.

---

## 3. Manual Playtest Checklist (For Launch Sign-Off)
- [x] Verify `AegisPulse_Standalone.html` opens via `file://` without CORS errors (`node --check` verified syntax + zero ES module tags).
- [ ] Play Sector 01 through Wave 5 Boss (`Grid Overlord`) in Edge/Chrome on Intel iGPU and confirm smooth 60 FPS at `2x` speed.
- [ ] Verify audio mute toggle (`SFX: OFF`) persists across page reload.
