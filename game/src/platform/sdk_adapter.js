/**
 * Unified Web Portal & Monetization SDK Adapter.
 * Automatically detects CrazyGames SDK, Poki SDK, or Standalone/itch.io mode.
 * Resilient to AdBlockers and strict Incognito environments.
 */

export class PlatformSDKAdapter {
  constructor() {
    this.provider = this._detectProvider();
    if (typeof window !== "undefined") {
      window.AEGIS_PLATFORM = this.provider;
    }
  }

  _detectProvider() {
    if (typeof window === "undefined") return "standalone";
    if (window.CrazyGames && window.CrazyGames.SDK) return "crazygames";
    if (window.PokiSDK) return "poki";
    if (window.location.hostname.includes("itch.zone") || window.location.hostname.includes("itch.io")) {
      return "itchio";
    }
    return "standalone";
  }

  isPortalRestricted() {
    // Poki & CrazyGames forbid external donation/store links inside the build
    return this.provider === "poki" || this.provider === "crazygames";
  }

  gameplayStart() {
    try {
      if (this.provider === "crazygames" && window.CrazyGames?.SDK?.game?.gameplayStart) {
        window.CrazyGames.SDK.game.gameplayStart();
      } else if (this.provider === "poki" && window.PokiSDK?.gameplayStart) {
        window.PokiSDK.gameplayStart();
      }
    } catch {
      // AdBlocker or SDK stub safety
    }
  }

  gameplayStop() {
    try {
      if (this.provider === "crazygames" && window.CrazyGames?.SDK?.game?.gameplayStop) {
        window.CrazyGames.SDK.game.gameplayStop();
      } else if (this.provider === "poki" && window.PokiSDK?.gameplayStop) {
        window.PokiSDK.gameplayStop();
      }
    } catch {
      // Safe fallback
    }
  }

  async showRewardedBoost({ onPauseAudio, onResumeAudio } = {}) {
    if (onPauseAudio) onPauseAudio();
    try {
      if (this.provider === "crazygames" && window.CrazyGames?.SDK?.ad?.requestAd) {
        await new Promise((resolve, reject) => {
          window.CrazyGames.SDK.ad.requestAd("rewarded", {
            adFinished: () => resolve(true),
            adError: () => reject(new Error("ad_error")),
          });
        });
        return { granted: true, source: "crazygames_rewarded" };
      }

      if (this.provider === "poki" && window.PokiSDK?.rewardedBreak) {
        const success = await window.PokiSDK.rewardedBreak();
        return { granted: Boolean(success), source: "poki_rewarded" };
      }

      // Standalone / itch.io: legitimate free once-per-run tactical Overclock supply drop
      return { granted: true, source: "standalone_overclock_drop" };
    } catch {
      // Graceful fallback if AdBlocker blocks portal SDK
      return { granted: false, source: "blocked_or_unavailable" };
    } finally {
      if (onResumeAudio) onResumeAudio();
    }
  }
}
