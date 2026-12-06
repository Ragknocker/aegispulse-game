/**
 * Safe persistence wrapper compliant with Incognito mode, Poki, and CrazyGames QA rules.
 * Falls back cleanly to in-memory state if localStorage is blocked.
 */

const STORAGE_KEY = "aegis_pulse_save_v1";

export function defaultMetaState() {
  return {
    coreShards: 0,
    totalRuns: 0,
    bestWave: 0,
    bestEndlessLevel: 0,
    bestEndlessWave: 0,
    victories: 0,
    unlockedMaps: ["sector_01"],
    upgrades: {
      start_credits: 0,
      core_integrity: 0,
      global_damage: 0,
      global_rate: 0,
      shard_yield: 0,
      early_bonus: 0,
    },
    muted: false,
    supporterUnlocked: false,
  };
}

export class SafeStorage {
  constructor(backend = null) {
    this._memoryFallback = null;
    this._backend = backend ?? this._detectLocalStorage();
  }

  _detectLocalStorage() {
    try {
      if (typeof window !== "undefined" && window.localStorage) {
        const probe = "__aegis_probe__";
        window.localStorage.setItem(probe, "1");
        window.localStorage.removeItem(probe);
        return window.localStorage;
      }
    } catch {
      return null;
    }
    return null;
  }

  loadMeta() {
    const base = defaultMetaState();
    try {
      const raw = this._backend ? this._backend.getItem(STORAGE_KEY) : this._memoryFallback;
      if (!raw) return base;
      const parsed = JSON.parse(raw);
      return {
        ...base,
        ...parsed,
        unlockedMaps: Array.isArray(parsed.unlockedMaps) && parsed.unlockedMaps.length
          ? parsed.unlockedMaps
          : base.unlockedMaps,
        upgrades: {
          ...base.upgrades,
          ...(parsed.upgrades || {}),
        },
      };
    } catch {
      return base;
    }
  }

  saveMeta(meta) {
    try {
      const payload = JSON.stringify(meta);
      if (this._backend) {
        this._backend.setItem(STORAGE_KEY, payload);
      } else {
        this._memoryFallback = payload;
      }
      return true;
    } catch {
      this._memoryFallback = JSON.stringify(meta);
      return false;
    }
  }
}
