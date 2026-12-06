# 03. Publishing Package & Platform Submission Checklists

## 1. Ready-to-Upload Artifacts (`dist/`)
Generated automatically by `C:\Python312\python.exe tools\package_release.py`:
- **itch.io Build:** [aegis-pulse-itchio.zip](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/aegis-pulse-itchio.zip) (`134,771` bytes zipped / `188,772` bytes extracted, `13` files, `index.html` at root)
- **CrazyGames Build:** [aegis-pulse-crazygames.zip](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/aegis-pulse-crazygames.zip) (`134,806` bytes zipped / `188,846` bytes extracted, `13` files, includes `crazygames-sdk-v3.js`)
- **Offline Windows Build:** [AegisPulse_Standalone.html](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/AegisPulse_Standalone.html) (`76,107` bytes, single-file zero-CORS playable)
- **Store Artwork (`game/assets/`):**
  - Icon (`512x512`): [icon_512.png](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/assets/icon_512.png)
  - itch.io Cover (`630x500`): [cover_630x500.png](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/assets/cover_630x500.png)
  - Landscape Banner (`1280x720`): [banner_1280x720.png](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/assets/banner_1280x720.png)
  - Portrait Capsule (`600x800`): [portrait_600x800.png](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/game/assets/portrait_600x800.png)

---

## 2. Store Listing Copy (Copy-Paste Ready)

### Title
**Aegis Pulse: Grid Defense**

### Short Tagline (<= 80 chars)
Build tactical towers, draft roguelite overclock cards, and defend the Core.

### Full Store Description
> **Aegis Pulse: Grid Defense** blends classic tactical tower defense with fast roguelite build-crafting and permanent meta-progression.
>
> **Key Features**
> - **4 Synergistic Towers:** Pulse Turret, Arc Pylon (chain lightning), Cryo Emitter (AoE slow), and Rail Cannon (armor-piercing beam).
> - **Roguelite Wave Drafts:** Choose 1 of 3 Overclock Modules after every cleared wave to build wild combos like *Thermal Shock + Cryo* or *Tesla Forking + Arc*.
> - **3 Tactical Sectors:** Relay Corridor, Twin Switchback, and Spiral Crucible.
> - **Permanent Core Lab:** Earn Core Shards every run to unlock new sectors and permanent upgrades.
> - **Lightweight & Instant:** Loads in under a second on any desktop or laptop browser, with 2x speed, hotkeys (`1–4`, `Space`, `F`, `M`), and mute controls.

### Tags
`tower-defense`, `roguelite`, `strategy`, `sci-fi`, `incremental`, `html5`, `browser`

---

## 3. Platform Submission Checklists

### itch.io (₹0)
- [x] `Kind of project`: **HTML**
- [x] Upload `dist/aegis-pulse-itchio.zip` (`index.html` at root, relative paths, `< 500 MB` extracted, `< 1,000` files)
- [x] Check **"This file will be played in browser"**
- [x] Viewport dimensions: `1280 x 720` (with **Fullscreen button** enabled and **Mobile friendly** checked)
- [x] Pricing: **Free / Pay What You Want** (`$0` minimum, suggested `$2` or `$5` optional tip)
- [x] Upload `cover_630x500.png` + 3–5 live gameplay screenshots

### CrazyGames (₹0)
- [x] Upload `dist/aegis-pulse-crazygames.zip` (`188 KB << 50 MB` initial limit)
- [x] Verified: In-game **SFX: ON/OFF** mute toggle present (`#btn-mute`)
- [x] Verified: `gameplayStart()` / `gameplayStop()` and rewarded ad hooks wrapped in `try/catch` for AdBlocker resilience
- [x] Verified: Instant gameplay entry (`Deploy Sector`), PEGI-appropriate abstract sci-fi visuals, zero external links shown when `isPortalRestricted()` is true
- [ ] Submit for **Basic Launch** (`7–21` day soft launch), monitor CrazyGames retention dashboard, then request **Full Launch**

### Game Jolt & GitHub Pages (₹0)
- [x] Upload `dist/aegis-pulse-itchio.zip` as browser build on Game Jolt (enable Charged Stickers on devlogs)
- [x] Optionally host `game/` on GitHub Pages as a canonical landing page & playable web demo
