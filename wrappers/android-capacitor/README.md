# Google Play Android Wrapper (Phase 2 — `$25` Registration Fee)

Wraps `../../game` directly into a signed Android App Bundle (`.aab`) using **Capacitor**.

## Prerequisites
- Reinvest **`$25 USD`** from Phase 1 revenue into a Google Play Console developer account.
- Install Android Studio + SDK (`API 34+`).

## Build Steps
```powershell
cd wrappers\android-capacitor
npm install
npx cap add android
npx cap sync android
npx cap open android
```

## Monetization Hook
- Install `@capacitor-community/admob` and wire `window.AdMob` rewarded ads into `PlatformSDKAdapter.showRewardedBoost()` (`game/src/platform/sdk_adapter.js`) so `+75 Overclock` remains strictly opt-in.
