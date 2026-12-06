# 04. Legitimate Zero-Budget Monetization Guide

## 1. Core Monetization Ethics & Policy Guardrails
- **Zero Pay-to-Win Walls:** All 15 waves, 3 sectors, 4 towers, and 6 Core Lab upgrades are 100% earnable through gameplay.
- **No Unsolicited Popups or Fake Ads:** Rewarded boosts (`+75 Overclock` once per run) are strictly opt-in via player click.
- **Portal Compliance:** `PlatformSDKAdapter` (`game/src/platform/sdk_adapter.js`) automatically hides external supporter/tip links when hosted on CrazyGames or Poki, preventing QA rejection.
- **No Fabricated Revenue:** All revenue metrics remain `$0.00` until real payouts clear and are manually logged in `revenue_ledger` via the Streamlit dashboard.

---

## 2. Phase 1 Revenue Channels (₹0 Upfront)

### A. itch.io Pay-What-You-Want (PWYW) + Optional Supporter Pack
- **Setup:** Set project pricing to **Free / Donations Enabled** (or `$0+` PWYW with suggested `$2` / `$5`), and set itch.io Open Revenue Sharing slider to `0%`–`10%` (creator choice).
- **Processor Costs:** Standard Stripe/PayPal processing (`$0.30 + 2.9%` per transaction).
- **Supporter Pack Idea (Zero Paywall):** Offer a downloadable **$2.99 "Commander Pack"** on itch.io containing `AegisPulse_Standalone.html` (offline Windows copy), high-res wallpapers (`banner_1280x720.png`, `portrait_600x800.png`), and the full GDD PDF/Markdown.

### B. CrazyGames Ad Revenue Share (Basic -> Full Launch)
- **Setup:**
  1. Submit `dist/aegis-pulse-crazygames.zip` for **Basic Launch** (`7–21` days, monetization disabled while retention/engagement are measured).
  2. Upon promotion to **Full Launch**, `sdk_adapter.js` already implements `CrazyGames.SDK.game.gameplayStart()`, `gameplayStop()`, and `CrazyGames.SDK.ad.requestAd("rewarded", ...)` on the `+75 Overclock` button.
- **Compliance:** Zero external ad networks; audio pauses cleanly during ad playback (`onPauseAudio` / `onResumeAudio`).

### C. Game Jolt Charged Stickers & Newgrounds
- **Game Jolt:** Post short GIF devlogs (`3–5`s clips of Arc Pylon chains and Boss kills). Supporters place **Charged Stickers** earned from daily quests -> converts to Gems (`$0.01/gem`, `$20` min payout).
- **Newgrounds:** Free HTML5 hosting with page-level display banner exposure and community ratings for early feedback.

---

## 3. Phase 2 & 3 Reinvestment Path (Funded Only From Real Phase 1 Revenue)
- **At `$25+` Verified Net Revenue:** Register **Google Play Developer Account** (`$25` one-time lifetime fee; `15%` store cut on first `$1M/yr`) and wrap the responsive HTML5 build via Capacitor/TWA with Google AdMob opt-in rewarded ads.
- **At `$100+` Verified Net Revenue (or Poki Flat-Fee / Rev-Share Decision):**
  - Evaluate whether to sign a **Poki 5-year web exclusivity** deal (note: requires removing competing web portals like CrazyGames if exclusive, while keeping Steam/mobile rights) OR keep multi-portal distribution and invest `$100` into **Steam Direct** (`$100` recouped at `$1,000` gross) with an expanded 10-sector desktop edition.
