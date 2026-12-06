# Aegis Pulse: Grid Defense — Zero-Budget Game Studio Package

A complete, original, playable **Incremental Roguelite Tower Defense** game built with **₹0 initial budget** and optimized for **Windows 8 GB RAM + Intel Integrated Graphics**, alongside automated release packaging, marketing assets, and a local SQLite + Streamlit analytics dashboard.

---

## 1. Quickstart & Installation (₹0 Tools Only)

### Option A: Instant Offline Play (Zero Server Required)
Double-click [AegisPulse_Standalone.html](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/AegisPulse_Standalone.html) in Chrome, Edge, or Firefox.

### Option B: Play with Live Telemetry & Analytics Dashboard (Recommended)
1. Start the game + telemetry server:
   ```powershell
   C:\Python312\python.exe tools\run_studio.py
   ```
   Open `http://127.0.0.1:8765/` in your browser.
2. In a second terminal, launch the Streamlit Analytics Dashboard:
   ```powershell
   C:\Python312\python.exe -m streamlit run analytics\dashboard.py
   ```
   *(Or run both together with `--with-dashboard`.)*

### Option C: Rebuild Assets & Store Packages
```powershell
C:\Python312\python.exe tools\generate_marketing_assets.py
C:\Python312\python.exe tools\package_release.py
```

---

## 2. Controls
- **Mouse / Tap:** Select a tower type (`[1]-[4]`) and click any open grid tile to deploy, or click an existing tower to inspect/upgrade/sell.
- **`Space`:** Launch next wave (awards early-call bonus credits after Wave 1).
- **`F`:** Toggle `1x` / `2x` simulation speed.
- **`P`:** Pause / Resume.
- **`M`:** Mute / Unmute Web Audio SFX.
- **`Esc`:** Deselect tower.

---

## 3. Studio Deliverables
- **Playable Source Code:** [game/index.html](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/index.html), [simulation.js](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/src/engine/simulation.js), [main.js](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/src/main.js)
- **Market Research & Verified Platform Costs:** [01_MARKET_RESEARCH.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/01_MARKET_RESEARCH.md)
- **Game Design Document (GDD):** [02_GDD.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/02_GDD.md)
- **Publishing Package & Store Checklists:** [03_PUBLISHING_PACKAGE.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/03_PUBLISHING_PACKAGE.md)
- **Legitimate Monetization Guide:** [04_MONETIZATION_GUIDE.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/04_MONETIZATION_GUIDE.md)
- **30-Day Marketing Plan:** [05_30_DAY_MARKETING_PLAN.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/05_30_DAY_MARKETING_PLAN.md)
- **Testing & Optimization Report:** [06_TESTING_AND_OPTIMIZATION.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/06_TESTING_AND_OPTIMIZATION.md)
- **Post-Launch Roadmap:** [07_ROADMAP.md](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/docs/07_ROADMAP.md)
- **Analytics & Packaging Scripts:** [analytics/server.py](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/analytics/server.py), [analytics/dashboard.py](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/analytics/dashboard.py), [tools/package_release.py](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/tools/package_release.py)
