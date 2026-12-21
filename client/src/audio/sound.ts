// Every sound is synthesized with the Web Audio API; there are no audio files.
// Sounds follow sim events, which the rollback layer already dedupes, so each plays once.
import type { SimEvent } from '../sim/types';
import { ROSTER } from '../sim/characters';

type Voice = 'ace' | 'brick' | 'zip' | 'volt';

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private noiseBuf: AudioBuffer | null = null;
  private volume = 0.7;

  /** Browsers only allow audio after a user gesture; call this from one. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.volume;
      const comp = this.ctx.createDynamicsCompressor();
      this.out.connect(comp).connect(this.ctx.destination);
      const n = this.ctx.sampleRate;
      this.noiseBuf = this.ctx.createBuffer(1, n, n);
      const d = this.noiseBuf.getChannelData(0);
      for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.out) this.out.gain.value = v;
  }

  // ---------- building blocks ----------

  private tone(type: OscillatorType, f0: number, f1: number, dur: number, gain: number, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const o = c.createOscillator();
    const g = c.createGain();
    o.type = type;
    o.frequency.setValueAtTime(f0, t);
    o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(this.out!);
    o.start(t);
    o.stop(t + dur + 0.02);
    return o;
  }

  private noise(filter: BiquadFilterType, f0: number, f1: number, dur: number, gain: number, q = 1, delay = 0) {
    const c = this.ctx!;
    const t = c.currentTime + delay;
    const src = c.createBufferSource();
    src.buffer = this.noiseBuf;
    src.loop = true;
    const bq = c.createBiquadFilter();
    bq.type = filter;
    bq.Q.value = q;
    bq.frequency.setValueAtTime(f0, t);
    bq.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.004);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    src.connect(bq).connect(g).connect(this.out!);
    src.start(t, Math.random() * 0.5);
    src.stop(t + dur + 0.02);
  }

  /** A buzzing tone: a sawtooth whose volume is chopped by a fast square wave. */
  private buzz(freq: number, dur: number, gain: number) {
    const c = this.ctx!;
    const t = c.currentTime;
    const o = c.createOscillator();
    o.type = 'sawtooth';
    o.frequency.setValueAtTime(freq, t);
    o.frequency.exponentialRampToValueAtTime(freq * 0.6, t + dur);
    const amp = c.createGain();
    amp.gain.value = 0.5;
    const lfo = c.createOscillator();
    lfo.type = 'square';
    lfo.frequency.value = 55;
    const depth = c.createGain();
    depth.gain.value = 0.5;
    lfo.connect(depth).connect(amp.gain);
    const g = c.createGain();
    g.gain.setValueAtTime(0.0001, t);
    g.gain.exponentialRampToValueAtTime(gain, t + 0.005);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(amp).connect(g).connect(this.out!);
    o.start(t);
    lfo.start(t);
    o.stop(t + dur + 0.02);
    lfo.stop(t + dur + 0.02);
  }

  // ---------- per-character hits and swings ----------

  private hit(v: Voice, power: number) {
    // power 0..1 from damage and knockback
    const g = 0.25 + power * 0.45;
    const len = 1 + power * 0.8;
    switch (v) {
      case 'brick': // deep thud
        this.tone('sine', 110, 38, 0.22 * len, g);
        this.noise('lowpass', 500, 120, 0.16 * len, g * 0.8);
        break;
      case 'zip': // sharp snap
        this.noise('highpass', 3500, 2000, 0.05 * len, g * 0.9);
        this.tone('square', 1400, 500, 0.045 * len, g * 0.35);
        break;
      case 'volt': // electric buzz
        this.buzz(240, 0.16 * len, g * 0.55);
        this.noise('bandpass', 2600, 1400, 0.1 * len, g * 0.6, 3);
        break;
      default: // ace: in between
        this.tone('triangle', 200, 80, 0.13 * len, g * 0.9);
        this.noise('bandpass', 1400, 500, 0.1 * len, g * 0.8, 1.2);
    }
  }

  private swing(v: Voice, heavy: boolean) {
    const g = heavy ? 0.12 : 0.07;
    const base = { brick: 500, ace: 900, volt: 1100, zip: 1800 }[v];
    this.noise('bandpass', base * (heavy ? 0.7 : 1), base * 2.2, heavy ? 0.16 : 0.08, g, 1.5);
  }

  // ---------- events ----------

  play(e: SimEvent) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    const voice = ROSTER[e.char]?.sound ?? 'ace';
    switch (e.kind) {
      case 'hit':
        this.hit(voice, Math.min(1, ((e.dmg ?? 5) / 18) * 0.5 + ((e.kb ?? 30) / 120) * 0.5));
        break;
      case 'attack':
        this.swing(voice, !!e.heavy);
        break;
      case 'jump':
      case 'walljump':
        this.tone('sine', 320, 640, 0.08, 0.06);
        break;
      case 'land':
        this.noise('lowpass', 300, 100, 0.06, 0.08);
        break;
      case 'dodge':
        this.noise('highpass', 1800, 5000, 0.14, 0.07, 0.8);
        break;
      case 'counter':
        this.tone('sine', 1320, 1300, 0.35, 0.18);
        this.tone('sine', 1980, 1960, 0.3, 0.1);
        break;
      case 'armor':
        this.tone('square', 320, 260, 0.09, 0.12);
        this.noise('bandpass', 2600, 1800, 0.08, 0.2, 4);
        break;
      case 'block':
        this.tone('square', 210, 170, 0.07, 0.1);
        this.noise('bandpass', 1500, 900, 0.07, 0.18, 3);
        break;
      case 'break':
        this.noise('highpass', 2500, 900, 0.35, 0.3);
        this.tone('square', 900, 120, 0.4, 0.14);
        break;
      case 'grab':
        this.noise('lowpass', 900, 250, 0.09, 0.22);
        this.tone('triangle', 160, 120, 0.1, 0.16);
        break;
      case 'gun':
        this.noise('lowpass', 5000, 300, 0.12, 0.35);
        this.tone('square', 180, 50, 0.08, 0.2);
        break;
      case 'shoot':
        this.buzz(700, 0.18, 0.12);
        this.tone('sawtooth', 1200, 300, 0.18, 0.06);
        break;
      case 'ko':
        this.tone('sine', 90, 28, 0.9, 0.55);
        this.noise('lowpass', 1800, 80, 0.8, 0.5);
        this.tone('triangle', 660, 220, 0.5, 0.12, 0.05);
        break;
      case 'spawn':
        this.tone('sine', 440, 880, 0.25, 0.06);
        break;
      case 'pickup':
        this.tone('triangle', 520, 1040, 0.1, 0.1);
        break;
      case 'throw':
        this.noise('bandpass', 700, 2200, 0.18, 0.12, 1.5);
        break;
      case 'crate':
        this.tone('triangle', 260, 240, 0.12, 0.1);
        break;
    }
  }

  /** Countdown beeps: n = 3, 2, 1 for Ready / Set, 0 for Fight. */
  beep(n: number) {
    if (!this.ctx || this.ctx.state !== 'running') return;
    if (n > 0) this.tone('square', 440, 440, 0.12, 0.08);
    else this.tone('square', 880, 880, 0.3, 0.1);
  }

  /** Soft click for menu buttons. */
  click() {
    if (!this.ctx || this.ctx.state !== 'running') return;
    this.tone('triangle', 900, 700, 0.04, 0.05);
  }
}
