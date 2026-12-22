// Plays the sounds from synth.ts. They follow sim events, which the rollback layer already dedupes, so each plays once.
import type { SimEvent } from '../sim/types';
import { ROSTER } from '../sim/characters';
import { BULLET } from '../sim/constants';
import { RATE, RECIPES, type SoundName } from './synth';

const TAKES = 3; // recordings of each sound, so repeats aren't identical

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private takes = new Map<string, AudioBuffer>();
  private volume = 0.7;

  /** Browsers only allow audio after a user gesture; call this from one. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      this.out.gain.value = this.volume;
      // Only catches pile-ups; the default settings would flatten every hit.
      const limit = this.ctx.createDynamicsCompressor();
      limit.threshold.value = -8;
      limit.knee.value = 6;
      limit.ratio.value = 8;
      limit.attack.value = 0.002;
      limit.release.value = 0.12;
      this.out.connect(limit).connect(this.ctx.destination);
      // Prepare the sounds one at a time, so the menu doesn't stutter.
      const todo = (Object.keys(RECIPES) as SoundName[]).flatMap((name) => Array.from({ length: TAKES }, (_, i) => [name, i] as const));
      const next = () => {
        const t = todo.pop();
        if (!t) return;
        this.take(...t);
        setTimeout(next, 10);
      };
      next();
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  setVolume(v: number) {
    this.volume = v;
    if (this.out) this.out.gain.value = v;
  }

  private take(name: SoundName, i: number): AudioBuffer {
    let buf = this.takes.get(name + i);
    if (!buf) {
      const wave = RECIPES[name]();
      buf = this.ctx!.createBuffer(1, wave.length, RATE);
      buf.copyToChannel(wave, 0);
      this.takes.set(name + i, buf);
    }
    return buf;
  }

  private start(name: SoundName, gain: number, pan = 0, rate = 1) {
    const c = this.ctx;
    if (!c || c.state !== 'running') return;
    const src = c.createBufferSource();
    src.buffer = this.take(name, Math.floor(Math.random() * TAKES));
    src.playbackRate.value = rate * (0.95 + Math.random() * 0.1);
    const g = c.createGain();
    g.gain.value = gain;
    const p = c.createStereoPanner();
    p.pan.value = pan;
    src.connect(g).connect(p).connect(this.out!);
    src.start();
  }

  /** `pan` is where on the screen it happened, -1 left to 1 right. */
  play(e: SimEvent, pan = 0) {
    const voice = ROSTER[e.char]?.sound ?? 'ace';
    const go = (name: SoundName, gain: number, rate = 1) => this.start(name, gain, pan, rate);
    switch (e.kind) {
      case 'hit': {
        const power = Math.min(1, ((e.dmg ?? 5) / 18) * 0.5 + ((e.kb ?? 30) / 120) * 0.5);
        const gain = 0.35 + power * 0.5;
        if (e.weapon === BULLET) go('bullet', 0.3);
        else if (e.weapon === 1) go('blade', gain * 1.4, 1.1 - power * 0.25);
        else if (e.weapon === 2) go('hammer', gain * 0.7, 1.15 - power * 0.3);
        else go(power > 0.5 ? `${voice}Heavy` : voice, voice === 'zip' ? gain * 0.65 : gain); // his hits come in bunches
        break;
      }
      case 'attack':
        go(e.weapon === 1 ? 'bladeSwing' : e.weapon === 2 ? 'hammerSwing' : `${voice}Swing`, e.heavy ? 0.3 : 0.18, e.heavy ? 0.8 : 1);
        break;
      case 'gun': go('gun', 0.8); break;
      case 'shoot': go('shoot', 0.35); break;
      case 'block': go('block', 0.35); break;
      case 'break': go('break', 1); break;
      case 'armor': go('armor', 0.5); break;
      case 'counter': go('counter', 0.6); break;
      case 'grab': go('grab', 0.45); break;
      case 'dodge': go('dodge', 0.22); break;
      case 'jump': go('jump', 0.2); break;
      case 'walljump': go('walljump', 0.3); break;
      case 'land': go('land', Math.min(0.5, 0.08 + (e.dmg ?? 4) * 0.02)); break;
      case 'throw': go('throw', 0.35); break;
      case 'pickup': go(e.weapon === 1 ? 'bladePickup' : e.weapon === 2 ? 'hammerPickup' : 'gunPickup', 0.4); break;
      case 'crate': go('crate', 0.4); break;
      case 'spawn': go('spawn', 0.18); break;
      case 'ko': go('ko', 0.4); break;
    }
  }

  /** Countdown: n = 2, 1 for Ready / Set, 0 for Fight. */
  beep(n: number) {
    this.start(n > 0 ? 'ready' : 'fight', n > 0 ? 0.5 : 0.6);
  }

  /** Menu buttons. */
  click() {
    this.start('click', 0.15);
  }
}
