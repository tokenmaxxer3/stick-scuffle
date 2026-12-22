// Plays the sounds from synth.ts. They follow sim events, which the rollback layer already dedupes, so each plays once.
import type { SimEvent } from '../sim/types';
import { ROSTER } from '../sim/characters';
import { BULLET } from '../sim/constants';
import { RATE, rainLoop, RECIPES, type SoundName } from './synth';

const TAKES = 3; // recordings of each sound, so repeats aren't identical
const RAIN = 0.022;

/** What each power sounds like, how loud, and how fast it plays. Everything else is a swing. */
export const POWERS: Record<string, [SoundName, number, number?]> = {
  'ace m1': ['phoenix', 0.4],
  'ace m2t': ['fireball', 0.4],
  'ace m3': ['blaze', 0.4],
  'ace m4': ['beam', 0.45],
  'brick m1': ['pillar', 0.45],
  'brick m2': ['gravity', 0.35],
  'brick m2t': ['quake', 0.35, 1.2],
  'brick m3': ['quake', 0.42],
  'brick m4': ['meteor', 0.45],
  'zip m1': ['cyclone', 0.12],
  'zip m2': ['slice', 0.18],
  'zip m4': ['shadows', 0.14],
  'volt m1': ['zap', 0.4],
  'volt m2': ['lash', 0.4],
  'volt m2t': ['zap', 0.35, 1.2],
  'volt m4': ['thunder', 0.45],
  'ace ult': ['firebird', 0.32],
  'brick ult': ['colossus', 0.4],
  'zip ult': ['cuts', 0.4],
  'volt ult': ['dragon', 0.4],
};
/** The last hit of each ultimate. */
const BLASTS: Record<string, SoundName> = { ace: 'sunburst', brick: 'slam', zip: 'bloom', volt: 'skybolt' };

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private takes = new Map<string, AudioBuffer>();
  private volume = 0.7;
  private rainGain: GainNode | null = null;
  private raining = false;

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

  private start(name: SoundName, gain: number, pan = 0, rate = 1, delay = 0) {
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
    src.start(c.currentTime + delay);
  }

  /** Rain fades in and out with the stage it falls on. */
  rain(on: boolean) {
    const c = this.ctx;
    if (!c || on === this.raining) return;
    this.raining = on;
    if (!this.rainGain) {
      const buf = c.createBuffer(2, 7 * RATE, RATE);
      for (const side of [0, 1]) buf.copyToChannel(rainLoop(7), side); // a different one in each ear, so it surrounds you
      const src = c.createBufferSource();
      src.buffer = buf;
      src.loop = true;
      this.rainGain = c.createGain();
      this.rainGain.gain.value = 0;
      src.connect(this.rainGain).connect(this.out!);
      src.start();
    }
    this.rainGain.gain.setTargetAtTime(on ? RAIN : 0, c.currentTime, 0.5);
  }

  /** The sound of lightning reaches you a moment after the flash. */
  thunder(gain: number, delay: number) {
    this.start('rumble', gain, Math.random() - 0.5, 1, delay);
  }

  /** `pan` is where on the screen it happened, -1 left to 1 right. */
  play(e: SimEvent, pan = 0) {
    const voice = ROSTER[e.char]?.sound ?? 'ace';
    const go = (name: SoundName, gain: number, rate = 1) => this.start(name, gain, pan, rate);
    switch (e.kind) {
      case 'hit': {
        if (e.move === 'ult' && (e.dmg ?? 0) > 12) return go('splat', 0.3); // the blast says it all
        const power = Math.min(1, ((e.dmg ?? 5) / 18) * 0.5 + ((e.kb ?? 30) / 120) * 0.5);
        const gain = (0.35 + power * 0.5) * (e.move === 'ult' ? 0.5 : 1);
        if (e.weapon === BULLET) go('bullet', 0.3);
        else if (e.weapon === 1) go('blade', gain * 1.4, 1.1 - power * 0.25);
        else if (e.weapon === 2) go('hammer', gain * 0.7, 1.15 - power * 0.3);
        else go(power > 0.5 ? `${voice}Heavy` : voice, voice === 'zip' ? gain * 0.65 : gain); // his hits come in bunches
        if (power > 0.35 && e.weapon !== BULLET) go('splat', 0.25 * power);
        break;
      }
      case 'attack': {
        const power = e.weapon ? undefined : POWERS[`${ROSTER[e.char].id} ${e.move}`];
        if (power) go(...power);
        else go(e.weapon === 1 ? 'bladeSwing' : e.weapon === 2 ? 'hammerSwing' : `${voice}Swing`, e.heavy ? 0.1 : 0.06, e.heavy ? 0.8 : 1);
        break;
      }
      case 'blink': go(voice === 'zip' ? 'vanish' : voice === 'volt' ? 'warp' : 'puff', voice === 'volt' ? 0.3 : 0.12); break;
      case 'gun': go('gun', 0.8); break;
      case 'shoot': go('shoot', 0.35); break;
      case 'block': go('block', 0.35); break;
      case 'break': go('break', 1); break;
      case 'armor': go('armor', 0.5); break;
      case 'counter': go('counter', 0.6); break;
      case 'grab': go('grab', 0.45); break;
      case 'dodge': go('dodge', 0.07); break;
      case 'dash': go('dash', 0.1); break;
      case 'jump': go('jump', 0.07); break;
      case 'walljump': go('walljump', 0.12); break;
      case 'land': go('land', Math.min(0.5, 0.08 + (e.dmg ?? 4) * 0.02)); break;
      case 'throw': go('throw', 0.12); break;
      case 'pickup': go(e.weapon === 1 ? 'bladePickup' : e.weapon === 2 ? 'hammerPickup' : 'gunPickup', 0.4); break;
      case 'crate': go('crate', 0.4); break;
      case 'spawn': go('spawn', 0.18); break;
      case 'orb': go('orb', 0.3); break;
      case 'catch': go('catch', 0.4); break;
      case 'ult': go('stop', 0.4); break;
      case 'blast': go(BLASTS[ROSTER[e.char].id], 0.4); break;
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
