# 03. Publishing Package & Platform Submission Checklists (`v1.1.0`)

## 1. Ready-to-Upload Artifacts (`dist/`)
Generated automatically by `package_release.py`:
- **itch.io / Game Jolt / Newgrounds HTML5 Build:** [aegis-pulse-itchio.zip](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/aegis-pulse-itchio.zip) (`index.html` at root, `14` files, `< 220 KB` extracted)
- **CrazyGames HTML5 Build:** [aegis-pulse-crazygames.zip](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/aegis-pulse-crazygames.zip) (`14` files, includes `crazygames-sdk-v3.js` tag)
- **Poki HTML5 Build:** [aegis-pulse-poki.zip](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/aegis-pulse-poki.zip) (`14` files, includes `poki-sdk.js` v2 tag — use only if choosing Poki web exclusivity or flat-fee deal)
- **Offline Windows Build:** [AegisPulse_Standalone.html](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/AegisPulse_Standalone.html) (single-file zero-CORS playable)
- **Optional Supporter Pack (`$2.99+` PWYW Tier):** [aegis-pulse-commander-pack.zip](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/dist/aegis-pulse-commander-pack.zip) (offline standalone HTML + high-res wallpapers + GDD)
- **CI/CD & Store Wrappers:** [.github/workflows/pages.yml](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/.github/workflows/pages.yml), [.github/workflows/release.yml](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/.github/workflows/release.yml), [android-capacitor](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/wrappers/android-capacitor/README.md), [desktop-electron](file:///C:/Users/Abhinav/.gemini/antigravity/scratch/aegis-pulse-studio/wrappers/desktop-electron/README.md)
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
Build tactical towers, draft overclock cards, and survive endless levels.

### Full Store Description
> **Aegis Pulse: Grid Defense** blends tactical tower defense with fast roguelite build-crafting, permanent meta-progression, and infinite procedural Endless Levels.
>
> **Key Features**
> - **4 Synergistic Towers:** Pulse Turret, Arc Pylon (chain lightning), Cryo Emitter (AoE slow), and Rail Cannon (armor-piercing beam).
> - **Roguelite Wave Drafts:** Choose 1 of 3 Overclock Modules after every cleared wave to build combos like *Thermal Shock + Cryo* or *Tesla Forking + Arc*.
> - **3 Tactical Campaign Sectors + Endless Overdrive (Wave 16+):** Clear Wave 15 and push your surviving defense into infinite scaling waves.
> - **Sector ∞: Endless Protocol:** Infinite procedurally generated sectors (5 waves per level) with rotating biome themes, tactical mutators, and 100% tower credit refunds between levels.
> - **Permanent Core Lab:** Earn Core Shards every run to unlock new sectors and permanent upgrades.
> - **Lightweight & Instant:** Loads in under a second on any desktop or laptop browser, with 2x speed, hotkeys (`1–4`, `Space`, `F`, `M`), and mute controls.

### Tags
`tower-defense`, `roguelite`, `strategy`, `sci-fi`, `incremental`, `endless`, `html5`

---

## 3. Multi-Platform Publishing & Monetization Steps (`₹0` Upfront)

### A. itch.io (PWYW Tips + Optional `$2.99` Commander Pack)
- **Submit URL:** https://itch.io/game/new
- **Kind of project:** `HTML`
- **Upload 1 (Playable Browser):** `dist/aegis-pulse-itchio.zip` → check **"This file will be played in browser"** (`1280 x 720`, Fullscreen button ON, Mobile friendly ON).
- **Upload 2 (Optional Supporter Pack):** `dist/aegis-pulse-commander-pack.zip` → set **"Minimum price to download this file"** to `$2.99` (keeps the browser game 100% free while letting supporters buy the offline + wallpaper pack).
- **Pricing:** `₹0 / Free` or `Pay What You Want` (`$0` minimum, suggested `$2.00` or `$5.00`).
- **Revenue Share:** Account Settings → Seller → Open Revenue Sharing slider (`0%`–`10%` platform cut; standard Stripe/PayPal processing fees apply).

### B. CrazyGames (Ad Revenue Share via CrazyGames SDK)
- **Submit URL:** https://developer.crazygames.com/
- **Upload:** `dist/aegis-pulse-crazygames.zip` (already includes `crazygames-sdk-v3.js`, `SFX: ON/OFF` mute toggle, and `isPortalRestricted()` hiding external supporter links).
- **Rollout:** Start in **Basic Launch** (`7–21` days retention test) → once promoted to **Full Launch**, ad revenue share activates automatically on `gameplayStart()` / `gameplayStop()` and the `+75 Overclock` rewarded ad hook.
- **Note:** Keep it non-exclusive so you can earn on itch.io, Game Jolt, and GitHub Pages simultaneously.

### C. Game Jolt (Charged Stickers + Tips)
- **Submit URL:** https://gamejolt.com/dashboard/games/add
- **Upload:** `dist/aegis-pulse-itchio.zip` as HTML5 Browser package (`1280 x 720`).
- **Monetization:** Enable **Charged Stickers** on your game page & short GIF devlogs (fans place daily-quest stickers -> convert to Gems -> `$20` min payout), plus optional PWYW/Supporter Pack download.

### D. Newgrounds (Page Ad Share + Community Discovery)
- **Submit URL:** https://www.newgrounds.com/projects/games/new
- **Upload:** `dist/aegis-pulse-itchio.zip` (`index.html` at root, `960x540` or `1280x720` viewport).

### E. GitHub Pages (Canonical `₹0` Web Landing Page)
- **Settings URL:** https://github.com/Ragknocker/aegispulse-game/settings/pages
- **Source:** Branch `main`, folder `/ (root)` → live at `https://ragknocker.github.io/aegispulse-game/`.
- Link your itch.io page / Ko-fi tip jar from your README and marketing clips.
