/**
 * Procedural Web Audio API sound synthesizer.
 * Zero external audio assets needed (<3 KB), instant load, mute-safe.
 */

export class SynthAudio {
  constructor(muted = false) {
    this.muted = muted;
    this.ctx = null;
    this._lastShotAt = 0;
  }

  setMuted(muted) {
    this.muted = Boolean(muted);
  }

  unlock() {
    if (this.muted || typeof window === "undefined") return;
    try {
      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (AudioCtx) this.ctx = new AudioCtx();
      }
      if (this.ctx && this.ctx.state === "suspended") {
        this.ctx.resume().catch(() => {});
      }
    } catch {
      // AudioContext unavailable in headless environments
    }
  }

  _tone({ freq = 440, endFreq = 220, duration = 0.09, type = "sine", gain = 0.08 }) {
    if (this.muted || !this.ctx) return;
    try {
      const now = this.ctx.currentTime;
      const osc = this.ctx.createOscillator();
      const vol = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now);
      osc.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration);

      vol.gain.setValueAtTime(gain, now);
      vol.gain.exponentialRampToValueAtTime(0.001, now + duration);

      osc.connect(vol);
      vol.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + duration + 0.01);
    } catch {
      // Ignore audio errors
    }
  }

  playShot(towerType) {
    const nowMs = performance.now();
    if (nowMs - this._lastShotAt < 45) return; // Prevent audio clipping during 2x speed bursts
    this._lastShotAt = nowMs;

    if (towerType === "pulse") {
      this._tone({ freq: 620, endFreq: 260, duration: 0.06, type: "triangle", gain: 0.05 });
    } else if (towerType === "arc") {
      this._tone({ freq: 880, endFreq: 340, duration: 0.08, type: "sawtooth", gain: 0.045 });
    } else if (towerType === "cryo") {
      this._tone({ freq: 520, endFreq: 780, duration: 0.11, type: "sine", gain: 0.05 });
    } else if (towerType === "rail") {
      this._tone({ freq: 240, endFreq: 75, duration: 0.16, type: "sawtooth", gain: 0.08 });
    }
  }

  playBuild() {
    this._tone({ freq: 380, endFreq: 660, duration: 0.09, type: "triangle", gain: 0.07 });
  }

  playWaveStart() {
    this._tone({ freq: 320, endFreq: 520, duration: 0.14, type: "sine", gain: 0.07 });
  }

  playCardPick() {
    this._tone({ freq: 520, endFreq: 880, duration: 0.13, type: "triangle", gain: 0.08 });
  }

  playCoreHit() {
    this._tone({ freq: 150, endFreq: 55, duration: 0.18, type: "square", gain: 0.09 });
  }

  playEnd(won) {
    if (won) {
      this._tone({ freq: 440, endFreq: 880, duration: 0.28, type: "triangle", gain: 0.09 });
    } else {
      this._tone({ freq: 240, endFreq: 70, duration: 0.35, type: "sawtooth", gain: 0.09 });
    }
  }
}
