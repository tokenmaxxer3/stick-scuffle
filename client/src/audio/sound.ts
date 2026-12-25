// Plays the sounds from synth.ts. They follow sim events, which the rollback layer already dedupes, so each plays once.
import type { SimEvent } from '../sim/types';
import { ROSTER } from '../sim/characters';
import { BULLET, CLONE, LATE, WEB } from '../sim/constants';
import arsen from './arsen.mp3';
import arsenMoves from './arsen-moves.mp3';
import { CUTS } from './cuts';
import jun from './jun.mp3';
import kj21 from './kj21.mp3';
import shinji from './shinji.mp3';
import { scoreOf } from './scores';
import { everySound, RATE, TAKES, type SoundName, type Wave } from './synth';

/** The recordings: for cutscenes by fighter, and for Arsen's moves, which come from the same video as his cutscene. */
const RECORDINGS = { arsen, jun, kj: kj21, shinji, 'arsen moves': arsenMoves };

/** What goes on all the time around a place, and how loud: just enough to be there. */
const AROUND = { rain: 0.022, sea: 0.014 };
type Around = keyof typeof AROUND;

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
  'comet m1': ['streak', 0.28],
  'comet m2t': ['starfall', 0.42],
  'comet m4': ['nova', 0.45],
  'twine m1': ['cable', 0.32],
  'twine m2': ['lines', 0.35],
  'twine m2t': ['tug', 0.42],
  'twine m3': ['weave', 0.32],
  'twine m4': ['cradle', 0.42],
  'kj m1': ['stoic', 0.4],
  'kj m2t': ['flatten', 0.42],
  'kj m3': ['seasons', 0.34],
  'kj m4': ['twenty', 0.46],
  'kj ult': ['launch', 0.4],
  'jun m1': ['toss', 0.3],
  'jun a3': ['claws', 0.26],
  'jun m2t': ['lightson', 0.42],
  'jun m4': ['inch', 0.46],
  'jun ult': ['pack', 0.42],
  'shinji m1': ['skybreak', 0.42],
  'shinji m3': ['through', 0.4],
  'shinji m4': ['onePunch', 0.44],
  'shinji ult': ['enough', 0.44],
  'arsen m1': ['arsenSwing2', 0.36],
  'arsen m3': ['charge', 0.3],
  'arsen m4': ['blaze', 0.38],
  'arsen ult': ['arsenSwing', 0.42],
  'sen ult': ['senCut', 0.34],
  'sen a4': ['senClick', 0.3],
  'sen up': ['senWell', 0.2, 1.4],
  'sen m1': ['senWell', 0.36],
  'sen m2': ['senCut', 0.22, 1.3],
  'sen m3t': ['senTide', 0.34, 1.7],
  'sen m4': ['senCut', 0.4],
  'vesper m1': ['vesperRope', 0.3, 1.25],
  'vesper m3': ['vesperRope', 0.34],
  'vesper m4': ['vesperHum', 0.34, 1.6],
  'vesper m4t': ['vesperDraw', 0.4, 1.45],
  'vesper ult': ['vesperDraw', 0.44],
  'arsen rush': ['arsenSwing2', 0.36, 0.7],
  'arsen air': ['gun', 0.42, 1.3],
  'ace ult': ['firebird', 0.32],
  'brick ult': ['colossus', 0.4],
  'zip ult': ['cuts', 0.4],
  'volt ult': ['dragon', 0.4],
  'comet ult': ['gather', 0.24],
  'twine ult': ['puppets', 0.36],
};
/** What each blow sounds like when it lands, and how fast it plays. Whatever is missing takes the fighter's light hits in turn. Nobody shares a sound with anybody: see voices.ts. */
export const HITS: Record<string, Record<string, [SoundName, number?]>> = {
  ace: { a1: ['aceA'], a2: ['aceC'], a3: ['aceD'], up: ['aceB'], low: ['aceC', 0.84], rush: ['aceD', 1.12], air: ['aceB', 1.12], dive: ['aceD', 0.86], m2t: ['aceBig', 1.1], counterStrike: ['aceBig', 1.1], m4: ['aceBig'] },
  brick: { a1: ['brickA'], a2: ['brickC'], a3: ['brickD'], up: ['brickB'], low: ['brickB', 0.86], rush: ['brickD', 0.8], air: ['brickC', 0.84], dive: ['brickHeavy', 1.15], m4: ['brickBig'] },
  zip: { a1: ['zipA'], a2: ['zipB'], a3: ['zipC'], a4: ['zipD'], up: ['zipB', 1.2], low: ['zipD', 0.86], rush: ['zipB', 0.84], air: ['zipA', 1.18], dive: ['zipD', 1.16], m2: ['zipHeavy', 1.1], m4: ['zipBig'] },
  volt: { a1: ['voltA'], a2: ['voltC'], a3: ['voltB'], up: ['voltD'], low: ['voltC', 0.8], rush: ['voltB', 1.25], air: ['voltA', 1.2], dive: ['voltD', 0.75], m1: ['voltB', 1.4], m4: ['voltBig'] },
  comet: { a1: ['cometA'], a2: ['cometB'], a3: ['cometC'], a4: ['cometD'], up: ['cometC'], low: ['cometB'], rush: ['cometD'], air: ['cometA'], dive: ['cometC'], m4: ['cometBig'] },
  twine: { a1: ['twineA'], a2: ['twineC'], a3: ['twineB'], up: ['twineD'], low: ['twineB', 0.8], rush: ['twineA', 0.8], air: ['twineC', 1.15], dive: ['twineD', 0.8], m4: ['twineBig'] },
  kj: {},
  sen: { a1: ['senA'], a2: ['senB'], a3: ['senC'], a4: ['senD'], up: ['senC', 1.14], low: ['senD', 1.12], rush: ['senC', 0.86], air: ['senD', 1.25], dive: ['senD', 0.82], m1: ['senD', 1.4], m2: ['senHeavy', 1.1], m3t: ['senHeavy'], m4: ['senBig', 1.1] },
  vesper: { a1: ['vesperA'], a2: ['vesperB'], a3: ['vesperC'], a4: ['vesperD'], up: ['vesperB', 1.18], low: ['vesperC', 0.8], rush: ['vesperC', 1.2], air: ['vesperB', 0.84], dive: ['vesperD', 0.8], m1: ['vesperA', 1.2], m2: ['vesperHeavy', 1.15], m2t: ['vesperHeavy', 1.3], m3t: ['vesperD', 0.9], m4: ['vesperBig', 1.1], m4t: ['vesperToll'] },
  jun: { a1: ['junA'], a2: ['junD'], a3: ['junC'], a4: ['junB'], up: ['junD', 1.15], low: ['junC', 0.86], rush: ['junCut', 1.1], air: ['junC', 1.12], dive: ['junCut', 0.9], m1: ['junCut'], m2t: ['slice'], m4: ['junBig'] }, // in the dark, all you hear is the blade
  shinji: { a1: ['shinjiA'], a2: ['shinjiB'], a3: ['shinjiA', 1.15], a4: ['shinjiC'], up: ['shinjiD'], low: ['shinjiC', 1.15], rush: ['shinjiD', 0.86], air: ['shinjiB', 1.12], dive: ['shinjiC', 0.86], m4: ['shinjiBig'] },
  arsen: { a1: ['arsenA'], a2: ['arsenB'], a3: ['arsenC'], a4: ['arsenA', 0.82], up: ['arsenB', 0.8], low: ['arsenC', 0.84], rush: ['arsenD', 0.8], air: ['arsenB', 1.2], dive: ['arsenA', 0.72], m1: ['arsenC', 1.15], m2t: ['arsenD'], m4: ['arsenBig'] },
};
/** Every hit in a row takes Comet a step up the scale. */
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16, 19];
/** Played exactly as written; everything else is never quite the same twice. */
const TUNED = /^(comet|star|gather|nova|newstar|spark|brim|charge|weave|puppets)/;

/** What marks sound like when the finisher sets them off. */
const POPS: Record<string, SoundName> = { ace: 'fireball', brick: 'slam', zip: 'cuts', volt: 'skybolt', comet: 'starfall', twine: 'cradle', jun: 'ripple', shinji: 'late', arsen: 'arsenA', sen: 'senD', vesper: 'vesperD' };
/** The last hit of each ultimate. */
const BLASTS: Record<string, SoundName> = { ace: 'sunburst', brick: 'slam', zip: 'bloom', volt: 'skybolt', comet: 'newstar', twine: 'shears', kj: 'flex', jun: 'gameover', shinji: 'aftermath', arsen: 'arsenBig', sen: 'senBig', vesper: 'vesperFall' };

/** The sounds with a volume of their own, and one of each to hear while setting it. */
export const GROUPS = {
  attacks: { label: 'Attacks and ultimates', sample: ['beam', 0.45] },
  hits: { label: 'Hits and knockouts', sample: ['aceHeavy', 0.5] },
  movement: { label: 'Jumps and dashes', sample: ['dash', 0.1] },
  items: { label: 'Pickups and orbs', sample: ['bladePickup', 0.4] },
  ambience: { label: 'Sea, rain and thunder', sample: ['rumble', 0.25] },
  menu: { label: 'Menu and countdown', sample: ['ready', 0.5] },
} as const satisfies Record<string, { label: string; sample: readonly [SoundName, number] }>;
export type Group = keyof typeof GROUPS;
export type Mix = Record<Group, number>;
/** Any event not named here is an attack. */
const GROUP_OF: Partial<Record<SimEvent['kind'], Group>> = {
  hit: 'hits', block: 'hits', break: 'hits', armor: 'hits', grab: 'hits', ko: 'hits', pop: 'hits',
  jump: 'movement', walljump: 'movement', land: 'movement', dash: 'movement', dodge: 'movement', spawn: 'movement',
  clash: 'hits', parry: 'hits', tech: 'hits', slip: 'movement',
  crate: 'items', pickup: 'items', throw: 'items', orb: 'items', catch: 'items',
};

export class Sound {
  private ctx: AudioContext | null = null;
  private out: GainNode | null = null;
  private takes = new Map<string, AudioBuffer>(); // what maker.ts has finished so far
  private volume = 0.7;
  private mix: Mix | null = null;
  private groups = {} as Record<Group, GainNode>;
  private sampling: AudioBufferSourceNode | undefined;
  private around: Partial<Record<Around, GainNode>> = {};
  private heard: Around | null = null;
  private clips = new Map<string, AudioBuffer>(); // RECORDINGS, once they have arrived
  private rows = new Map<number, [n: number, frame: number]>(); // how many hits in a row each fighter has landed
  private scenes: { from: number; srcs: AudioBufferSourceNode[]; out: GainNode } | null = null;

  /** Making all the sounds takes seconds, so another thread does it, from the moment the page opens. */
  constructor() {
    const maker = new Worker(new URL('./maker.ts', import.meta.url), { type: 'module' });
    maker.onmessage = (e: MessageEvent<[string, Wave]>) => this.keep(...e.data);
    maker.onerror = () => { // then here after all, one at a time
      const all = everySound();
      const next = () => {
        const s = all.next();
        if (s.done) return;
        this.keep(...s.value);
        setTimeout(next, 10);
      };
      next();
    };
  }

  private keep(id: string, wave: Wave) {
    const buf = new AudioBuffer({ length: wave.length, sampleRate: RATE });
    buf.copyToChannel(wave, 0);
    this.takes.set(id, buf);
  }

  /** Browsers only allow audio after a user gesture; call this from one. */
  unlock() {
    if (!this.ctx) {
      const AC = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      this.ctx = new AC();
      this.out = this.ctx.createGain();
      for (const g of Object.keys(GROUPS) as Group[]) (this.groups[g] = this.ctx.createGain()).connect(this.out);
      this.applyVolumes();
      // Only catches pile-ups; the default settings would flatten every hit.
      const limit = this.ctx.createDynamicsCompressor();
      limit.threshold.value = -8;
      limit.knee.value = 6;
      limit.ratio.value = 8;
      limit.attack.value = 0.002;
      limit.release.value = 0.12;
      this.out.connect(limit).connect(this.ctx.destination);
      for (const [id, url] of Object.entries(RECORDINGS)) fetch(url).then((r) => r.arrayBuffer()).then((b) => this.ctx!.decodeAudioData(b)).then((b) => { this.clips.set(id, b); }).catch((e) => console.warn('no recording', e));
    }
    if (this.ctx.state === 'suspended') void this.ctx.resume();
  }

  /** `volume` is for everything (0-1), `mix` for each group on top of that (1 = as designed). */
  setVolumes(volume: number, mix: Mix) {
    this.volume = volume;
    this.mix = mix;
    this.applyVolumes();
  }

  private applyVolumes() {
    if (!this.out) return;
    this.out.gain.value = this.volume;
    for (const g of Object.keys(GROUPS) as Group[]) this.groups[g].gain.value = this.mix?.[g] ?? 1;
  }

  /** One sound of a group, in place of the last sample. */
  sample(group: Group) {
    this.sampling?.stop();
    const [name, gain] = GROUPS[group].sample;
    this.sampling = this.start(group, name, gain);
  }

  /** Nothing if it isn't made yet: better a silent moment than a frozen one. */
  private take(name: SoundName, i: number) {
    return this.takes.get(name + i) ?? this.takes.get(`${name}0`);
  }

  private start(group: Group, name: SoundName, gain: number, pan = 0, rate = 1, delay = 0) {
    const c = this.ctx;
    const buffer = this.take(name, Math.floor(Math.random() * TAKES));
    if (!c || c.state !== 'running' || !buffer) return;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = rate * (TUNED.test(name) ? 1 : 0.95 + Math.random() * 0.1);
    this.route(src, group, gain, pan);
    src.start(c.currentTime + delay);
    return src;
  }

  private route(src: AudioBufferSourceNode, group: Group, gain: number, pan: number) {
    const g = this.ctx!.createGain(), p = this.ctx!.createStereoPanner();
    g.gain.value = gain;
    p.pan.value = pan;
    src.connect(g).connect(p).connect(this.groups[group]);
  }

  /** The recorded sound of what just happened, if this fighter has one and it has arrived. */
  private cut(id: string, what: string, group: Group, gain: number, pan: number) {
    const c = this.ctx, buffer = this.clips.get(`${id} moves`), at = CUTS[what];
    if (!c || c.state !== 'running' || !buffer || !at) return false;
    const src = c.createBufferSource();
    src.buffer = buffer;
    src.playbackRate.value = 0.96 + Math.random() * 0.08;
    this.route(src, group, gain, pan);
    src.start(c.currentTime, ...at);
    return true;
  }

  /** Keeps the sound of a fighter's cutscene with its picture: `at` is the second it has reached, null while there is none. */
  scene(at: number | null, id = '') {
    const c = this.ctx, on = this.scenes;
    if (!c) return;
    if (on && (at === null || Math.abs(c.currentTime - on.from - at) > 0.15)) { // over, paused, taken back or out of step
      on.out.gain.setTargetAtTime(0, c.currentTime, 0.015);
      for (const s of on.srcs) s.stop(c.currentTime + 0.1);
      this.scenes = null;
    }
    if (at === null || this.scenes || c.state !== 'running') return;
    const out = c.createGain(), srcs: AudioBufferSourceNode[] = [];
    out.gain.value = id === 'kj' ? 1 : 0.45; // as loud as his recording
    out.connect(this.groups.attacks);
    for (const [starts, sound, gain, semis = 0, len] of scoreOf(id, this.clips.has(id))) {
      const buffer = sound === 'clip' ? this.clips.get(id) : this.take(sound, 0), rate = 2 ** (semis / 12), late = Math.max(0, at - starts);
      if (!buffer || late >= Math.min(len ?? Infinity, buffer.duration / rate)) continue;
      const src = c.createBufferSource(), g = c.createGain(), when = c.currentTime + Math.max(0, starts - at);
      src.buffer = buffer;
      src.playbackRate.value = rate;
      g.gain.value = gain;
      if (len !== undefined) g.gain.setTargetAtTime(0, when + len - late, 0.04);
      src.connect(g).connect(out);
      src.start(when, late * rate);
      srcs.push(src);
    }
    this.scenes = { from: c.currentTime - at, srcs, out };
  }

  /** Surf and rain fade in and out with the place they belong to. */
  ambience(what: Around | null) {
    const c = this.ctx;
    if (!c || what === this.heard) return;
    const ears = what && [0, 1].map((ear) => this.takes.get(what + ear)); // a different one in each, so it surrounds you
    if (ears && !(ears[0] && ears[1])) return;
    if (what && ears && !this.around[what]) {
      const buf = c.createBuffer(2, ears[0]!.length, RATE);
      ears.forEach((take, side) => buf.copyToChannel(take!.getChannelData(0), side));
      const src = c.createBufferSource(), gain = c.createGain();
      src.buffer = buf;
      src.loop = true;
      gain.gain.value = 0;
      src.connect(gain).connect(this.groups.ambience);
      src.start();
      this.around[what] = gain;
    }
    this.heard = what;
    for (const [name, gain] of Object.entries(this.around)) gain.gain.setTargetAtTime(name === what ? AROUND[what] : 0, c.currentTime, 0.5);
  }

  /** The sound of lightning reaches you a moment after the flash. */
  thunder(gain: number, delay: number) {
    this.start('ambience', 'rumble', gain, Math.random() - 0.5, 1, delay);
  }

  /** `pan` is where on the screen it happened, -1 left to 1 right. */
  play(e: SimEvent, pan = 0, volume = 1) {
    const voice = ROSTER[e.char]?.sound ?? 'ace', id = ROSTER[e.char]?.id ?? 'ace';
    const group = GROUP_OF[e.kind] ?? 'attacks', go = (name: SoundName, gain: number, rate = 1) => { this.start(group, name, gain * volume, pan, rate); };
    /** With a recording, the made one only adds weight. */
    const both = (name: SoundName, gain: number, rate?: number) => go(name, this.cut(id, e.move ? `${e.kind} ${e.move}` : e.kind, group, gain * volume, pan) ? gain * 0.4 : gain, rate);
    switch (e.kind) {
      case 'hit': {
        if (e.move === 'ult' && (e.dmg ?? 0) > 12) return go('splat', 0.3); // the blast says it all
        const power = Math.min(1, ((e.dmg ?? 5) / 18) * 0.5 + ((e.kb ?? 30) / 120) * 0.5);
        const gain = (0.35 + power * 0.5) * (e.move === 'ult' ? 0.5 : 1);
        if (e.weapon === BULLET) go('bullet', 0.3);
        else if (e.weapon === WEB) go('stuck', 0.4);
        else if (e.weapon === LATE) go('late', 0.42, 0.9 + Math.random() * 0.25);
        else if (e.weapon === 1) go('blade', gain * 1.4, 1.1 - power * 0.25);
        else if (e.weapon === 2) go('hammer', gain * 0.7, 1.15 - power * 0.3);
        else {
          const [last, at] = this.rows.get(e.slot) ?? [-1, 0], n = e.frame - at < 50 && e.frame >= at ? last + 1 : 0, own = HITS[id][e.move ?? ''];
          this.rows.set(e.slot, [n, e.frame]);
          const [name, rate = 1]: [SoundName, number?] = own && (power <= 0.5 || /Big|Heavy|Cut|slice|Toll/.test(own[0])) ? own : voice === 'kj' ? [power > 0.5 ? 'kjHeavy' : 'kj'] : [power > 0.5 ? `${voice}Heavy` : `${voice}${(['A', 'C', 'B', 'D'] as const)[n % 4]}`];
          both(name, voice === 'zip' ? gain * 0.8 : gain, voice === 'comet' && power <= 0.5 ? 2 ** (SCALE[Math.min(n, SCALE.length - 1)] / 12) : rate); // Zip's hits come in bunches
        }
        if (e.stance !== undefined && e.stance < 1) go('vesperChime', 0.05 + 0.13 * e.stance, 0.75 + 0.75 * e.stance); // higher and higher, until it gives
        if (e.counter) go('punish', (e.dmg ?? 0) >= 6 ? 0.4 : 0.18);
        if (power > 0.35 && e.weapon !== BULLET) go('splat', 0.25 * power);
        break;
      }
      case 'pop': {
        go('crack', 0.2 + 0.08 * e.marks!);
        go(POPS[ROSTER[e.char].id], 0.1 + 0.08 * e.marks!, 1.15 - 0.06 * e.marks!);
        break;
      }
      case 'attack': {
        const power = e.weapon ? undefined : POWERS[`${ROSTER[e.char].id} ${e.move}`];
        if (power) both(...power);
        else if (e.weapon === 1 || e.weapon === 2) go(e.weapon === 1 ? 'bladeSwing' : 'hammerSwing', e.heavy ? 0.12 : 0.08, e.heavy ? 0.85 : 1);
        else if (voice === 'kj') go('kjSwing', e.heavy ? 0.1 : 0.06, e.heavy ? 0.8 : 1);
        else { const big = e.heavy || /^(a[34]|up|dive|rush)$/.test(e.move!); both(big ? `${voice}Swing2` : `${voice}Swing`, big ? 0.1 : 0.07); }
        break;
      }
      case 'blink': voice === 'jun' ? go('step', 0.2) : voice === 'shinji' ? /m1|m3/.test(e.move!) || go('bolt', 0.2, 0.9 + Math.random() * 0.3) : go(voice === 'volt' || voice === 'comet' ? 'warp' : voice === 'ace' ? 'puff' : 'vanish', voice === 'volt' ? 0.3 : 0.12); break;
      case 'breath': if (e.victim === undefined) go('senStill', 0.12); else { go('senOut', 0.34, 1.8); go('senDrop', 0.24, 0.8); } break;
      case 'gun': go('gun', 0.8); break;
      case 'puff': go('poof', 0.1); break;
      case 'shoot': e.weapon === CLONE ? go('clone', 0.24) : both(voice === 'comet' ? 'spark' : 'shoot', voice === 'comet' ? 0.22 : 0.35); break;
      case 'charge': e.charge! < 1 ? go('charge', 0.12 + 0.12 * e.charge!, 0.8 + e.charge!) : go('brim', 0.3); break;
      case 'block': go('block', 0.35); break;
      case 'break': go('break', 1); break;
      case 'open': go('vesperOpen', 0.5); break;
      case 'armor': go('armor', 0.5); break;
      case 'counter': go('counter', 0.6); break;
      case 'grab': both('grab', 0.45); if (e.move === 'm2t' && voice === 'jun') go('dark', 0.45); break;
      case 'dodge': go('dodge', 0.07); break;
      case 'dash': go(`${voice}Dash`, 0.13); break;
      case 'jump': go('jump', 0.07); break;
      case 'walljump': go('walljump', 0.12); break;
      case 'land': go('land', Math.min(0.5, 0.08 + (e.dmg ?? 4) * 0.02)); break;
      case 'throw': go('throw', 0.12); break;
      case 'pickup': go(e.weapon === 1 ? 'bladePickup' : e.weapon === 2 ? 'hammerPickup' : 'gunPickup', 0.4); break;
      case 'crate': go('crate', 0.4); break;
      case 'spawn': go('spawn', 0.18); break;
      case 'orb': go('orb', 0.3); break;
      case 'catch': go('catch', 0.4); break;
      case 'clash': go('clash', 0.5, e.heavy ? 0.86 : 1); break;
      case 'parry': go('parry', 0.55); break;
      case 'burst': go('breakout', 0.45); break;
      case 'windup': go('windup', 0.32); break;
      case 'slip': go('slip', 0.35); break;
      case 'tech': go('tech', 0.45); break;
      case 'guts': go('guts', 0.16); break;
      case 'ult': go('stop', 0.4); if (ROSTER[e.char]?.id === 'sen') go('senIn', 0.5); break; // his takes exactly one breath
      case 'blast': go(BLASTS[ROSTER[e.char].id], 0.4); break;
      case 'ko': go('ko', 0.4); break;
    }
  }

  /** A foot comes down. */
  step(char: number, pan: number, volume = 1) {
    this.start('movement', `${ROSTER[char].sound}Step`, 0.05 * volume, pan);
  }

  /** Countdown: n = 2, 1 for Ready / Set, 0 for Fight. */
  beep(n: number) {
    this.start('menu', n > 0 ? 'ready' : 'fight', n > 0 ? 0.5 : 0.6);
  }

  /** The versus screen: a fighter's slab lands, "VS" crashes in, the slabs fly apart. */
  intro(cue: 'panel' | 'versus' | 'open') {
    this.start('menu', cue, { panel: 0.4, versus: 0.45, open: 0.2 }[cue]);
  }

  /** A fighter is chosen, and says so in their own way: the hit they are known for. -1 is a random one. */
  pick(char: number) {
    this.start('menu', 'panel', 0.2, 0, 1.35);
    const hit: [SoundName, number?] | undefined = ROSTER[char] && (HITS[ROSTER[char].id].m4 ?? ['kjHeavy']); // KJ's hits are his own
    if (hit) this.start('menu', hit[0], 0.5, 0, hit[1] ?? 1);
  }

  /** Moving through a menu, pressing something, going back. */
  menu(what: 'hover' | 'click' | 'confirm' | 'back') {
    this.start('menu', what, { hover: 0.22, click: 0.15, confirm: 0.4, back: 0.32 }[what]);
  }

  /** The water between two menus: `up` when it goes on, down when it goes back. */
  flood(up: boolean) {
    this.start('menu', 'flood', 0.3, 0, up ? 1.12 : 0.88);
  }
}
