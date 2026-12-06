/**
 * Privacy-safe telemetry client.
 * - Sends events ONLY when served from local Studio analytics server or explicit ?telemetry=url.
 * - Zero external requests when hosted on Poki/CrazyGames/itch.io (strict portal compliance).
 */

export class AnalyticsClient {
  constructor() {
    this.sessionId = this._makeSessionId();
    this.endpoint = this._resolveEndpoint();
  }

  _makeSessionId() {
    return `ses_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
  }

  _resolveEndpoint() {
    if (typeof window === "undefined") return null;
    try {
      const host = window.location.hostname;
      if (host === "localhost" || host === "127.0.0.1") {
        return `${window.location.origin}/api/event`;
      }
      const params = new URLSearchParams(window.location.search);
      const custom = params.get("telemetry");
      if (custom && custom.startsWith("http")) return custom;
    } catch {
      return null;
    }
    return null;
  }

  track(eventName, payload = {}) {
    if (!this.endpoint || typeof fetch === "undefined") return;
    try {
      const body = JSON.stringify({
        session_id: this.sessionId,
        event_name: eventName,
        platform: typeof window !== "undefined" ? (window.AEGIS_PLATFORM || "standalone") : "node",
        payload,
        ts: new Date().toISOString(),
      });
      fetch(this.endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body,
        keepalive: true,
      }).catch(() => {});
    } catch {
      // Never impact gameplay if analytics endpoint is offline
    }
  }
}
