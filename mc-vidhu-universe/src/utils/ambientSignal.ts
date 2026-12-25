/**
 * Optional Web Audio API atmospheric underground signal drone.
 * - Strictly user-initiated (NEVER autoplays).
 * - Uses zero external audio files (so zero copyright risk & 0kb network cost).
 */
class AmbientSignalEngine {
  private ctx: AudioContext | null = null;
  private gain: GainNode | null = null;
  private osc1: OscillatorNode | null = null;
  private osc2: OscillatorNode | null = null;
  private playing = false;

  start() {
    if (this.playing) return;
    try {
      const AudioCtx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return;
      if (!this.ctx) {
        this.ctx = new AudioCtx();
      }
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume();
      }

      const master = this.ctx.createGain();
      master.gain.setValueAtTime(0.0001, this.ctx.currentTime);
      master.gain.exponentialRampToValueAtTime(0.06, this.ctx.currentTime + 1.2);

      const filter = this.ctx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(160, this.ctx.currentTime);

      const o1 = this.ctx.createOscillator();
      o1.type = 'sawtooth';
      o1.frequency.setValueAtTime(48.99, this.ctx.currentTime); // Deep G1

      const o2 = this.ctx.createOscillator();
      o2.type = 'triangle';
      o2.frequency.setValueAtTime(73.42, this.ctx.currentTime); // Fifth D2

      o1.connect(filter);
      o2.connect(filter);
      filter.connect(master);
      master.connect(this.ctx.destination);

      o1.start();
      o2.start();

      this.gain = master;
      this.osc1 = o1;
      this.osc2 = o2;
      this.playing = true;
    } catch {
      this.playing = false;
    }
  }

  stop() {
    if (!this.playing || !this.ctx || !this.gain) return;
    try {
      const now = this.ctx.currentTime;
      this.gain.gain.cancelScheduledValues(now);
      this.gain.gain.setValueAtTime(Math.max(this.gain.gain.value, 0.0001), now);
      this.gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.35);

      const o1 = this.osc1;
      const o2 = this.osc2;
      setTimeout(() => {
        try { o1?.stop(); o1?.disconnect(); } catch { /* ignore */ }
        try { o2?.stop(); o2?.disconnect(); } catch { /* ignore */ }
      }, 420);
    } catch {
      /* ignore */
    }
    this.osc1 = null;
    this.osc2 = null;
    this.playing = false;
  }

  isPlaying() {
    return this.playing;
  }
}

export const ambientSignal = new AmbientSignalEngine();
