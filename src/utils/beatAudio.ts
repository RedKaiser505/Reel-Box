/**
 * Lightweight Web Audio synthesizer producing a gentle studio tempo pulse
 * matched to a trend's BPM (no external audio assets required).
 */
class BeatPreviewEngine {
  private ctx: AudioContext | null = null;
  private timer: number | null = null;
  private currentId: string | null = null;
  private step = 0;

  public start(trendId: string, bpm: number, onStop?: () => void): void {
    this.stop();
    const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return;

    try {
      this.ctx = new AudioCtx();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }
    } catch {
      onStop?.();
      return;
    }

    this.currentId = trendId;
    this.step = 0;
    const safeBpm = Math.max(70, Math.min(165, bpm || 120));
    const eighthMs = (60 / safeBpm / 2) * 1000;

    const tick = () => {
      if (!this.ctx || this.currentId !== trendId) return;
      const now = this.ctx.currentTime;
      const beatIndex = this.step % 8;

      if (beatIndex === 0 || beatIndex === 4) {
        // Warm subtle studio kick
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(118, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.14);
        gain.gain.setValueAtTime(0.18, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (beatIndex === 2 || beatIndex === 6) {
        // Soft rim click
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(620, now);
        osc.frequency.exponentialRampToValueAtTime(220, now + 0.045);
        gain.gain.setValueAtTime(0.06, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.055);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.06);
      } else {
        // Delicate shaker pulse
        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(1400, now);
        gain.gain.setValueAtTime(0.015, now);
        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.03);
        osc.connect(gain);
        gain.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.035);
      }

      this.step += 1;
    };

    tick();
    this.timer = window.setInterval(tick, eighthMs);
  }

  public stop(): void {
    if (this.timer !== null) {
      window.clearInterval(this.timer);
      this.timer = null;
    }
    this.currentId = null;
    if (this.ctx) {
      try {
        void this.ctx.close();
      } catch {
        // Ignore close errors in restricted contexts
      }
      this.ctx = null;
    }
  }

  public getActiveId(): string | null {
    return this.currentId;
  }
}

export const beatPreview = new BeatPreviewEngine();
