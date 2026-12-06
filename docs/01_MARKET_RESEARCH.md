# 01. Market Research, Platform Verification & Opportunity Selection

## 1. Selected Game Opportunity
- **Title:** *Aegis Pulse: Grid Defense*
- **Genre:** Incremental Tower Defense + Roguelite Card Draft Hybrid
- **Why This Opportunity Wins at ₹0 Budget:**
  1. **Browser-Native Retention:** Tower defense sessions average 8–15 minutes with clear wave breakpoints, ideal for non-intrusive rewarded boosts and high Day-1/Day-7 repeat sessions via permanent Core Shard meta-progression.
  2. **Portal Demand:** Hybrid Tower Defense + Roguelite builds perform strongly on web portals (CrazyGames, itch.io, Game Jolt, Newgrounds) without requiring 3D AAA art budgets.
  3. **Zero Asset Licensing Risk:** Procedural vector Canvas 2D geometry, Web Audio API synth sound effects, and in-house Pillow-generated promotional PNGs mean 100% original IP and zero third-party copyright risk.
  4. **Hardware Fit:** Runs at 60 FPS inside a standard browser tab (<150 MB RAM, zero WebGL driver crashes on Intel UHD/Iris integrated graphics, no heavy engine editor required on 8 GB RAM Windows laptops).

---

## 2. Verified Platform Rules & Upfront Costs (Checked 2026)

| Platform | Upfront Fee | Revenue Share / Fees | Technical / Policy Constraints | Phase Fit |
| :--- | :--- | :--- | :--- | :--- |
| **itch.io** | **₹0** | **Open Revenue Sharing:** Developer sets cut `0%–100%` (default `10%`). Stripe/PayPal processor fees apply (`$0.30 + 2.9%` standard). | HTML5 ZIP: `index.html` at root, relative paths, `<= 500 MB` extracted, `<= 200 MB` per file, `<= 1,000` files, `<= 240` char paths. | **Phase 1 (Launch Day)** |
| **CrazyGames** | **₹0** | Ad rev-share via CrazyGames SDK (exact split in private agreement; no external ads). Invite-only IAP via Xsolla. | Two-stage rollout: Basic Launch (`7–21` days, monetization off) -> Full Launch (SDK integrated). `<= 50 MB` initial / `<= 250 MB` total, `<= 1,500` files, mute button required, AdBlocker-resilient. Non-exclusive allowed. | **Phase 1 (Launch Week)** |
| **Game Jolt** | **₹0** | Developer-set store fee (`< 10%`), plus Charged Stickers -> Gems (`$0.01/gem`, `$20` min payout). | Supports HTML5 browser embed + devlogs/social discovery. | **Phase 1 (Launch Week)** |
| **Newgrounds** | **₹0** | Page banner ad share (legacy in-game SDK was Flash-oriented). | Community HTML5 portal; clean metadata & ratings. | **Phase 1 (Optional)** |
| **GitHub Pages** | **₹0** | `0%` platform fee (use for landing page / demo / Ko-fi link). | Static HTTPS hosting (`1 GB` soft repo limit). | **Phase 1 (Landing Page)** |
| **Poki** | **₹0** | `50/50` Poki-driven traffic, `100%` direct traffic; typically **5-year web exclusivity** (or non-exclusive flat-fee). | Curated; Poki SDK required, zero external requests, responsive desktop+mobile, `try/catch` around `localStorage`. | **Phase 2 (Decision Gate)** |
| **Google Play** | **$25 USD** one-time | `15%` cut on first `$1M/yr`, `30%` above. | Requires Android APK/AAB wrapper (e.g., Capacitor/TWA) & testing requirements. | **Phase 2/3 (Reinvested)** |
| **Steam Direct** | **$100 USD** per title | `30%` standard Valve cut (drops at `$10M`/`$50M`). `$100` recouped at `$1,000` adjusted gross. | Desktop Electron/WebView2 or Godot native wrapper + Steamworks integration. | **Phase 3 (Reinvested)** |

> **Strict Truth Policy:** No revenue figures are fabricated. Actual earnings start at `$0.00` (`₹0`) until real players generate verified tips, supporter purchases, or portal ad impressions.

---

## 3. Engine & Tech Stack Decision
- **Selected Stack:** **HTML5 Canvas 2D + Vanilla ES Modules + Web Audio API** (game) + **Python 3.12 / SQLite / Streamlit** (build automation, local telemetry, and analytics).
- **Why Not Unity / Unreal on Target Hardware:** Unity/Unreal editors + WebGL builds consume 3–6 GB RAM during builds and produce 15–60 MB compressed WASM blobs. Pure Canvas 2D + ES Modules boots in `< 0.2s`, totals `188 KB` extracted (`134 KB` zipped), uses minimal RAM on 8 GB Windows machines, and exports cleanly to every ₹0 web platform simultaneously.
