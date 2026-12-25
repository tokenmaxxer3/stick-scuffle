// Particles, blood, what powers leave behind, KO bursts and screen shake. Visual only, driven by sim events.
import { COLORS } from '@stick/shared';
import { CLONE, LATE, ST } from '../sim/constants';
import type { GameState, SimEvent } from '../sim/types';
import type { Renderer } from './renderer';
import { ROSTER } from '../sim/characters';
import { STAGES, platformX } from '../sim/stages';
import { BLOOD, cloud, gib, gush, POOL, SPLASH, type Smoke } from './gore';
import { INK, puff } from './jun';
import { SPEED } from './kj';
import { calm, CHEER_FRAMES, darken } from './paint';
import { drawKnockout, KO_FRAMES, type Knockout } from './knockout';
import { ANIMS, type Pose } from './poses';
import { CYAN, FIRE, ICE, surge } from './shinji';
import { EVEN } from './vesper';
import { bolt, DASH, ELEMENT, GRAVITY, hash, rock, silhouette, slash, spike, twinkle } from './powers';
import { cut } from './cinema';
import { bead, splash, WET } from './lake';
import { hueOf, muzzle, plank } from './arms';
import { placard } from './lettering';
import { boom, boulder, CRUSH, DISCHARGE, FIREBALL, fork, lick, STARBURST } from './sets';

const ALL = Object.values(ELEMENT).flat();

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number;
  kind: 'spark' | 'dust' | 'smoke' | 'ring' | 'burst' | 'star' | 'blood' | 'gush' | 'gib' | 'splash' | 'stain' | 'print' | 'scorch' | 'rock' | 'spike' | 'pillar' | 'flame' | 'bolt' | 'ghost' | 'slash' | 'ink' | 'boom' | 'cut' | 'fork' | 'crack' | 'wave' | 'puff' | 'glint' | 'surge' | 'echo' | 'muzzle' | 'plank' | 'word' | 'water' | 'drop';
  color: string;
  size: number;
  ang: number;
  screen: boolean; // drawn in screen space (KO bursts at the edge)
  wait: number; // frames until it appears
  seed: number; // keeps its random shape
  plat: number; // stains and scorch marks move with their platform; x counts from its left edge
  x2: number; y2: number; // where a bolt ends
  char: number; facing: number; // who left this afterimage
  text: string; // what a word says
  eff: string; // id of the event that made it, so rolled-back events can be removed
}

const MAX_STAINS = 160;
const BACK = new Set<Particle['kind']>(['smoke', 'stain', 'print', 'scorch', 'crack', 'spike', 'pillar', 'boom']); // drawn behind the fighters
const BRIGHT = new Set<Particle['kind']>(['star', 'ink', 'gush', 'ring', 'wave', 'fork', 'water']); // too large to go in front of them: right behind them, over their powers

/** Textured blasts, by the color they burn in. */
const BLASTS = new Map<unknown, (() => HTMLCanvasElement)[]>([[ELEMENT.ace[1], FIREBALL], [GRAVITY[1], CRUSH], [ELEMENT.volt[1], DISCHARGE], [ELEMENT.comet[1], STARBURST]]);

/** An impact frame: for a moment the whole fight is flat ink. `age` counts the frames it has been there, `each` is how long every drawing is held, `n` how many there are. */
export interface Impact { /** Sen's: no rays, only a line through all of it, and the upper half slips along it. */ line: boolean; eff: string; x: number; y: number; life: number; age: number; each: number; n: number; colors: readonly string[]; seed: number; between: number[]; /** Only this far around the blow, torn at the edge; 0 is everywhere. */ r: number; /** Which way it is torn. */ ang: number; /** You can see into whoever is hit. */ deep: boolean }
const EACH = 3, IMPACT_GAP = 60, WINDOW = 4, WINDOW_GAP = 8;
const GATHER = 8; // frames before a finisher lands in which the scenery goes dark
/** Shinji's come in his two lights and in blood. */
const SHOCKS = [['#a83a00', FIRE, '#ffffff'], ['#0a4a66', CYAN, '#ffffff'], ['#5c0713', '#d3121f', '#ffffff']];
/** How somebody stands who is not there any more. */
const ECHOES: Pose[] = [ANIMS.shinji.a2.keys[1][1], ANIMS.shinji.a1.keys[1][1], ANIMS.jun.a3.keys[1][1], ANIMS.zip.a2.keys[1][1]];

/** The platform whose top is right at (x, y), or -1. */
function groundAt(s: GameState, x: number, y: number): number {
  return STAGES[s.stage].platforms.findIndex((p) => Math.abs(p.y - y) < 14 && x > platformX(p, s.frame) && x < platformX(p, s.frame) + p.w);
}

const sprites = new Map<string, HTMLCanvasElement>();
/** A white-hot disc or a thin ring of one color, drawn once and stamped from then on: large outlines are slow to draw. */
export function stamp(kind: 'disc' | 'ring', color: string) {
  const key = kind + color;
  let cv = sprites.get(key);
  if (cv) return cv;
  sprites.set(key, (cv = document.createElement('canvas')));
  cv.width = cv.height = kind === 'ring' ? 512 : 64;
  const c = cv.getContext('2d')!;
  const m = cv.width / 2;
  c.fillStyle = c.strokeStyle = color;
  c.lineWidth = 7;
  c.beginPath();
  c.arc(m, m, kind === 'ring' ? m - 5 : m - 1, 0, Math.PI * 2);
  if (kind === 'ring') c.stroke();
  else c.fill();
  return cv;
}

/** The kinds there are many of; low detail leaves most of them out. */
const LOOSE = new Set<Particle['kind'] | undefined>([undefined, 'spark', 'dust', 'smoke', 'blood', 'flame', 'rock']);

export class Effects {
  parts: Particle[] = [];
  kos: Knockout[] = [];
  low = false;
  flash = 0;
  flashColor = '#fff';
  /** Darkens the scenery behind the hardest hits. */
  dim = 0;
  /** Frames left of the kingdom celebrating a KO. */
  cheer = 0;
  private cheerFor = ''; // the KO's event id
  impact: Impact | null = null;
  private rested = WINDOW_GAP; // frames since the last one
  private whole = IMPACT_GAP; // and since the last one that took the whole screen, so they stay something special
  /** % shake per fighter slot, decays over time. */
  hudShake: number[] = [0, 0, 0, 0];

  private soles: number[] = []; // how many bloody footprints each of them still leaves
  clear() {
    this.parts = [];
    this.soles = [];
    this.kos = [];
    this.flash = this.dim = this.cheer = 0;
    this.impact = null;
  }

  /** `r`: a small one, around the blow only. They may come much more often: what must not flicker is the whole screen. */
  private strike(e: SimEvent, x: number, y: number, id: string, r = 0) {
    if (calm || (r ? this.rested < WINDOW_GAP || (this.impact && !this.impact.r) : this.whole < IMPACT_GAP)) return;
    this.rested = 0;
    if (!r) this.whole = 0;
    const deep = id === 'shinji' && e.weapon !== LATE;
    const n = r ? 2 : 3 + (e.dmg ?? 0) * 0.5 >= 8 ? 3 : 2; // it has to fit into the hit pause, or somebody loses time to act
    this.impact = { line: id === 'sen', eff: e.id, x, y, r, deep, n, age: 0, each: r ? WINDOW / 2 : EACH, ang: Math.atan((e.dy ?? 0) / (Math.abs(e.dx ?? 1) + 1)) * Math.sign(e.dx ?? 1) + (e.frame % 7 - 3) * 0.09, life: r ? WINDOW : EACH * n + 1, colors: id === 'shinji' ? SHOCKS[e.weapon === LATE ? 1 : e.move === 'm2t' ? 2 : e.frame % 3] : id === 'brick' ? GRAVITY : ELEMENT[id], seed: e.frame, between: [e.slot, e.victim ?? -1] };
  }

  private add(p: Partial<Particle> & { x: number; y: number; eff: string }) {
    if (this.low && LOOSE.has(p.kind) && Math.random() < 0.6) return;
    this.parts.push({ vx: 0, vy: 0, life: 20, max: 20, kind: 'spark', color: '#fff', size: 4, ang: 0, screen: false, wait: 0, seed: Math.floor(Math.random() * 1000), plat: -1, x2: 0, y2: 0, char: 0, facing: 1, ...p } as Particle);
  }

  /** `n` of something flying off in a cone around `ang`. */
  private spray(n: number, eff: string, x: number, y: number, ang: number, cone: number, speed: number, make: (i: number) => Partial<Particle>) {
    for (let i = 0; i < n; i++) {
      const a = ang + (Math.random() - 0.5) * cone;
      const sp = speed * (0.35 + Math.random() * 0.65);
      this.add({ x, y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, ang: a, eff, ...make(i) });
    }
  }

  /** Every blow of Shinji's stops the world, if only as far as his arm reaches. The late ones come with somebody who has already left. */
  private shock(e: SimEvent, s: GameState, dmg: number) {
    const { x, y, id: eff } = e, way = Math.sign(e.dx ?? 1) || 1, late = e.weapon === LATE;
    this.strike(e, x, y, 'shinji', late ? 74 : e.move === 'm2t' ? 150 : 62 + Math.min(70, dmg * 11));
    if (late) {
      const v = s.fighters[e.victim!];
      this.add({ x: v.x - way * 44, y: v.y, life: 15, max: 15, kind: 'echo', color: CYAN, char: e.char, facing: way, seed: e.frame, eff });
      this.add({ x: v.x - way * 210, y: y - 16, x2: x, y2: y, life: 9, max: 9, kind: 'surge', size: 13, eff });
      this.add({ x, y, life: 12, max: 12, kind: 'cut', color: 'shinji', size: 9, x2: 130, ang: way * (e.frame % 2 ? 0.24 : -0.2), eff });
      this.add({ x, y, life: 13, max: 13, kind: 'ring', color: CYAN, size: 58, eff });
    }
    this.add({ x, y, life: 11, max: 11, kind: 'glint', color: '#ffffff', size: 26 + Math.min(60, dmg * 8), ang: 0.78, eff });
    this.spray(late ? 5 : 3 + Math.min(9, Math.round(dmg)), eff, x, y, way > 0 ? 0 : Math.PI, 1.5, 12, (i) => ({ life: 15, max: 15, color: i % 3 ? FIRE : ICE, size: 3 }));
  }

  bleed(x: number, y: number, ang: number, cone: number, n: number, speed: number, eff: string) {
    if (n > 8) this.add({ x, y, vx: Math.cos(ang) * speed * 0.22, vy: Math.sin(ang) * speed * 0.22, ang, life: 26, max: 26, kind: 'gush', size: 48 + n * 4.5 + speed * 4, eff });
    this.spray(n, eff, x, y, ang, cone, speed, (i) => ({ kind: 'blood', life: 90, max: 90, color: BLOOD[i % 7 ? i % 2 : 2], size: 0.8 + Math.random() ** 3 * 3 }));
  }
  /** It hits the glass between you and them. */
  private spatter(r: Renderer, n: number, eff: string) {
    for (let i = 0; i < n; i++) { // toward the edges, or nobody can see the fight
      const a = Math.random() * Math.PI * 2;
      this.add({ x: r.W * (0.5 + Math.cos(a) * (0.34 + Math.random() * 0.14)), y: r.H * (0.46 + Math.sin(a) * (0.32 + Math.random() * 0.14)), vy: 0.25 * r.scale, wait: i, life: 80, max: 80, kind: 'splash', size: (50 + 110 * Math.random() ** 2) * r.scale, ang: Math.random() * 0.8 - 0.4, screen: true, eff });
    }
  }

  /** Flames, rubble, a shock ring and a scorch mark. */
  private explode(s: GameState, x: number, y: number, size: number, colors: readonly string[], eff: string, flames = true) {
    if (BLASTS.has(colors[1])) {
      this.add({ x, y: y - size * 0.45, life: 24, max: 24, kind: 'boom', color: colors[1], size: size * 1.35, ang: Math.random() * 6, eff });
      if (size > 80) {
        for (const side of [-1, 1]) this.add({ x: x + side * size * 0.75, y: y - size * 0.3, wait: 2, life: 20, max: 20, kind: 'boom', color: colors[1], size: size * 0.7, ang: Math.random() * 6, eff });
        this.crack(s, x, y, size * 1.5, colors[1], eff);
      }
    } else this.add({ x, y: y - size * 0.3, life: 16, max: 16, kind: 'star', color: colors[0], size, ang: Math.random() * 3, eff });
    for (const k of [1, 1.6]) this.add({ x, y: y - 8, life: 14 * k, max: 14 * k, kind: 'ring', color: colors[1], size: size * 1.3 * k, eff });
    if (flames) this.spray(Math.round(size / 6), eff, x, y - 10, -Math.PI / 2, 2.8, size * 0.13, () => ({ kind: 'flame', life: 20, max: 20, size: size * 0.16 }));
    this.mark(s, x, y, size * 0.75, eff);
  }

  /** The ground splits open and glows, if there is any. */
  private crack(s: GameState, x: number, y: number, size: number, color: string, eff: string) {
    const plat = groundAt(s, x, y);
    if (plat < 0) return;
    this.add({ x, y: STAGES[s.stage].platforms[plat].y, plat, life: 70, max: 70, kind: 'crack', size, color, eff });
    this.add({ x, y: STAGES[s.stage].platforms[plat].y - 2, life: 22, max: 22, kind: 'wave', size: size * 1.4, color, eff });
  }

  /** Scorches the ground under (x, y), if there is any. */
  private mark(s: GameState, x: number, y: number, size: number, eff: string) {
    const plat = groundAt(s, x, y);
    if (plat >= 0) this.add({ x: x - platformX(STAGES[s.stage].platforms[plat], s.frame), y: STAGES[s.stage].platforms[plat].y, plat, life: 260, max: 260, kind: 'scorch', size, eff });
  }

  /** What a power does to the world at the moment it goes off. */
  private power(e: SimEvent, s: GameState, r: Renderer) {
    const { x, y, id: eff } = e;
    const face = s.fighters[e.slot].facing;
    const chips = (n: number, cx: number, cy: number, speed: number) => this.spray(n, eff, cx, cy, -Math.PI / 2, 2, speed, () => ({ kind: 'rock', life: 34, max: 34, size: 3 + Math.random() * 6 }));
    switch (`${ROSTER[e.char].id} ${e.move}`) {
      case 'ace m1':
        this.explode(s, x, y + 14, 74, ELEMENT.ace, eff);
        break;
      case 'ace m2t':
        this.explode(s, x + face * 26, y, 125, ELEMENT.ace, eff);
        this.add({ x: x + face * 26, y: y - 20, life: 8, max: 8, kind: 'ink', size: 240, eff });
        chips(10, x + face * 26, y, 11);
        r.shake = Math.min(26, r.shake + 15);
        break;
      case 'ace m4':
        this.add({ x: x + face * 34, y: y - 38, life: 16, max: 16, kind: 'ring', color: ELEMENT.ace[1], size: 62, eff });
        this.spray(16, eff, x + face * 60, y - 38, face > 0 ? 0 : Math.PI, 0.9, 15, (i) => ({ life: 22, max: 22, color: ELEMENT.ace[i % 3], size: 4 }));
        r.shake = Math.min(26, r.shake + 10);
        break;
      case 'brick a3':
        chips(6, x + face * 24, y, 8);
        break;
      case 'brick m1':
        this.add({ x, y: y + 21, life: 46, max: 46, kind: 'pillar', size: 150, eff });
        chips(10, x, y + 18, 10);
        r.shake = Math.min(26, r.shake + 10);
        break;
      case 'brick m2t':
        this.explode(s, x + face * 62, y, 118, GRAVITY, eff, false);
        this.add({ x: x + face * 62, y: y - 14, life: 8, max: 8, kind: 'ink', size: 230, eff });
        chips(18, x + face * 62, y, 13);
        r.shake = Math.min(26, r.shake + 16);
        break;
      case 'brick m3':
        for (let i = 0; i < 6; i++) {
          const [far, side, wait] = [i >> 1, i % 2 ? -1 : 1, (i >> 1) * 3];
          const cx = x + side * [30, 74, 114][far];
          const plat = groundAt(s, cx, y);
          if (plat >= 0) this.add({ x: cx, y: STAGES[s.stage].platforms[plat].y, wait, life: 26, max: 26, kind: 'spike', size: [70, 56, 46][far], ang: side * 0.6, eff });
          this.spray(4, eff, cx, y, -Math.PI / 2, 1.6, 9, () => ({ wait, kind: 'rock', life: 30, max: 30, size: 4 + Math.random() * 6 }));
        }
        this.crack(s, x, y, 190, ELEMENT.brick[1], eff);
        for (const side of [-1, 1]) this.spray(7, eff, x + side * 40, y - 4, side > 0 ? -0.2 : Math.PI + 0.2, 0.6, 9, () => ({ kind: 'dust', life: 34, max: 34, color: 'rgba(190,160,130,0.8)', size: 10 + Math.random() * 12 }));
        r.shake = Math.min(26, r.shake + 18);
        break;
      case 'brick m4':
        this.explode(s, x + face * 58, y, 175, ELEMENT.ace, eff);
        this.add({ x: x + face * 58, y: y - 30, life: 8, max: 8, kind: 'ink', size: 330, eff });
        chips(24, x + face * 58, y - 10, 18);
        this.flash = 0.25;
        this.flashColor = '#ffd9a0';
        this.dim = 0.8;
        r.shake = 26;
        break;
      case 'comet m1':
        this.explode(s, x, y + 6, 72, ELEMENT.comet, eff, false);
        this.spray(12, eff, x, y - 10, Math.PI / 2, 1.8, 9, (i) => ({ life: 20, max: 20, color: ELEMENT.comet[i % 3], size: 4 }));
        break;
      case 'comet m2t': {
        const [cx, cy] = [x + face * 30, y + 60]; // the floor they are hammered into
        this.explode(s, cx, cy, 125, ELEMENT.comet, eff, false);
        this.add({ x: cx, y: cy - 20, life: 8, max: 8, kind: 'ink', size: 240, eff });
        this.spray(18, eff, cx, cy - 8, -Math.PI / 2, 2.6, 13, (i) => ({ life: 24, max: 24, color: ELEMENT.comet[i % 3], size: 4 }));
        chips(8, cx, cy, 10);
        r.shake = Math.min(26, r.shake + 13);
        break;
      }
      case 'comet m4': {
        const full = s.fighters[e.slot].charge / ROSTER[e.char].moves.m4.charge!.max;
        const [cx, size] = [x + face * (60 + 25 * full), 90 + 110 * full];
        this.explode(s, cx, y, size, ELEMENT.comet, eff, false);
        this.spray(20 + Math.round(full * 26), eff, cx, y - 40, 0, 7, 12 + full * 12, (i) => ({ life: 26, max: 26, color: ELEMENT.comet[i % 3], size: 4 + full * 2 }));
        if (full > 0.5) chips(12, cx, y, 14);
        this.dim = 0.4 + full * 0.6;
        this.flash = 0.35 * full;
        this.flashColor = '#ffe3f2';
        r.shake = Math.min(26, r.shake + 8 + full * 18);
        break;
      }
      case 'twine m2t':
        for (const a of [0.5, -0.5]) this.add({ x: x + face * 44, y: y - 100, life: 16, max: 16, kind: 'cut', color: 'twine', size: 11, x2: 150, ang: a, eff });
        this.add({ x: x + face * 44, y: y - 100, life: 14, max: 14, kind: 'ring', color: ELEMENT.twine[1], size: 90, eff });
        this.spray(10, eff, x + face * 44, y - 100, 0, 7, 9, (i) => ({ life: 18, max: 18, color: ELEMENT.twine[i % 3], size: 3 }));
        break;
      case 'twine m4':
        for (const [i, cx] of [60, 84, 108].entries()) this.add({ x: x + face * cx, y: y - 44, wait: i, life: 18, max: 18, kind: 'cut', color: 'twine', size: 10, x2: 190, ang: (i - 1) * 0.6 + 0.1, eff });
        for (const k of [1, 1.7]) this.add({ x: x + face * 90, y: y - 44, life: 14 * k, max: 14 * k, kind: 'ring', color: ELEMENT.twine[1], size: 90 * k, eff });
        this.spray(18, eff, x + face * 90, y - 44, 0, 7, 12, (i) => ({ life: 20, max: 20, color: ELEMENT.twine[i % 3], size: 3 }));
        r.shake = Math.min(26, r.shake + 9);
        break;
      case 'kj m1':
        this.explode(s, x, y, 120, ELEMENT.kj, eff, false);
        this.add({ x, y: y + 6, life: 7, max: 7, kind: 'ink', size: 210, eff });
        chips(16, x, y + 4, 15);
        this.flash = 0.18;
        this.flashColor = '#ffe0e6';
        this.dim = 0.6;
        r.shake = Math.min(26, r.shake + 15);
        break;
      case 'kj m2t': { // the floor they are driven into
        const cx = x + face * 40;
        this.explode(s, cx, y, 105, ELEMENT.kj, eff, false);
        this.add({ x: cx, y: y - 8, life: 8, max: 8, kind: 'ink', size: 260, eff });
        chips(16, cx, y, 14);
        for (const side of [-1, 1]) this.spray(6, eff, cx, y - 4, side > 0 ? 0 : Math.PI, 0.4, 12, () => ({ kind: 'dust', life: 30, max: 30, color: 'rgba(255,255,255,0.7)', size: 9 + Math.random() * 9 }));
        this.dim = 0.7;
        r.shake = Math.min(26, r.shake + 17);
        break;
      }
      case 'kj m3':
        r.shake = Math.min(26, r.shake + 6);
        break;
      case 'kj m4':
        this.spray(22, eff, x + face * 50, y - 44, face > 0 ? 0 : Math.PI, 1, 22, (i) => ({ life: 22, max: 22, color: i % 4 ? ELEMENT.kj[i % 3] : '#12060a', size: 5 }));
        for (const k of [1, 1.8]) this.add({ x: x + face * 90, y: y - 44, life: 13 * k, max: 13 * k, kind: 'ring', color: ELEMENT.kj[1], size: 90 * k, eff });
        chips(8, x + face * 40, y, 11);
        this.dim = 0.8;
        r.shake = Math.min(26, r.shake + 16);
        break;
      case 'jun a4':
      case 'jun up':
        this.add({ x: x + face * 18, y: y - 84, life: 16, max: 16, kind: 'ring', color: '#ffffff', size: 62, eff });
        this.spray(9, eff, x + face * 18, y - 80, -Math.PI / 2, 1, 13, (i) => ({ life: 18, max: 18, color: ELEMENT.jun[1 + (i % 2)], size: 3 }));
        break;
      case 'jun m1':
        this.add({ x, y: y - 8, life: 14, max: 14, kind: 'ring', color: '#ffffff', size: 70, eff });
        this.spray(8, eff, x, y - 10, Math.PI / 2, 2.4, 9, (i) => ({ life: 16, max: 16, color: ELEMENT.jun[i % 3], size: 3 }));
        break;
      case 'jun m2t': {
        const [cx, cy] = [x + face * 56, y - 44];
        for (const a of [-0.72, 0.72]) this.add({ x: cx, y: cy, life: 26, max: 26, kind: 'cut', color: 'jun', size: 9, x2: 260, ang: a, eff });
        this.bleed(cx, cy, face > 0 ? -0.5 : Math.PI + 0.5, 1.5, 34, 19, eff);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 13);
        break;
      }
      case 'jun m3':
        for (let i = 0; i < 6; i++) this.add({ x: x + (i - 2.5) * 22, y: y - 14 - (i % 2) * 22, vx: (i - 2.5) * 0.9, vy: -0.5, wait: i % 3, life: 30, max: 30, kind: 'puff', size: 30 + (i % 3) * 7, eff });
        r.shake = Math.min(20, r.shake + 4);
        break;
      case 'jun m4': {
        const [cx, cy] = [x + face * 40, y - 42];
        this.crack(s, cx, y, 170, ELEMENT.jun[1], eff);
        for (const k of [1, 1.8, 2.7]) this.add({ x: cx + face * 24 * k, y: cy, life: 12 * k, max: 12 * k, kind: 'ring', color: k > 2 ? ELEMENT.jun[1] : '#ffffff', size: 72 * k, eff });
        this.spray(24, eff, cx, cy, face > 0 ? 0 : Math.PI, 0.8, 24, (i) => ({ life: 22, max: 22, color: i % 4 ? ELEMENT.jun[1 + (i % 2)] : INK, size: 4.5 }));
        for (const side of [-1, 1]) this.spray(6, eff, x, y - 4, side > 0 ? -0.1 : Math.PI + 0.1, 0.4, 12, () => ({ kind: 'dust', life: 30, max: 30, color: 'rgba(255,240,220,0.7)', size: 9 + Math.random() * 9 }));
        chips(9, cx, y, 11);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 17);
        break;
      }
      case 'arsen a4':
        this.add({ x: x + face * 40, y: y - 70, life: 14, max: 14, kind: 'ring', color: ELEMENT.arsen[1], size: 74, eff });
        chips(4, x + face * 30, y, 9);
        break;
      case 'arsen m1':
        this.spray(14, eff, x, y - 60, 0, 7, 11, (i) => (i % 2 ? { kind: 'flame', life: 20, max: 20, size: 9 } : { life: 16, max: 16, color: '#ffd23f', size: 3.4 }));
        for (const side of [-1, 1]) this.spray(5, eff, x, y - 4, side > 0 ? -0.1 : Math.PI + 0.1, 0.4, 10, () => ({ kind: 'dust', life: 26, max: 26, color: 'rgba(255,240,220,0.7)', size: 8 + Math.random() * 7 }));
        r.shake = Math.min(26, r.shake + 4);
        break;
      case 'arsen m2t': {
        const cx = x + face * 46;
        this.crack(s, cx, y, 170, '#ff8aec', eff);
        for (const k of [1, 1.8]) this.add({ x: cx, y: y - 12, life: 13 * k, max: 13 * k, kind: 'ring', color: k > 1 ? '#ff8aec' : '#ffffff', size: 100 * k, eff });
        for (const side of [-1, 1]) this.spray(5, eff, cx + side * 60, y - 4, side > 0 ? -0.1 : Math.PI + 0.1, 0.4, 14, () => ({ kind: 'dust', life: 28, max: 28, color: 'rgba(255,214,250,0.6)', size: 8 + Math.random() * 8 }));
        this.spray(18, eff, cx, y - 10, -Math.PI / 2, 2.6, 15, (i) => ({ life: 18, max: 18, color: ['#ff8aec', '#ffffff', '#b01ad0'][i % 3], size: 3.8 }));
        chips(6, cx, y, 12);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 17);
        break;
      }
      case 'arsen m3':
        for (let i = 0; i < 5; i++) this.add({ x: x - face * (26 + i * 9), y: y - 40 + (i % 2) * 10, vx: -face * (3 + i), life: 30, max: 30, kind: 'smoke', color: 'rgba(214,234,255,0.8)', size: 11 + i * 2, eff });
        for (const side of [-1, 1]) this.spray(6, eff, x + side * 14, y - 4, side > 0 ? -0.1 : Math.PI + 0.1, 0.4, 12, () => ({ kind: 'dust', life: 30, max: 30, color: 'rgba(210,235,255,0.7)', size: 9 + Math.random() * 9 }));
        this.spray(12, eff, x + face * 90, y - 46, face > 0 ? 0 : Math.PI, 0.7, 24, (i) => ({ life: 16, max: 16, color: i % 2 ? '#54c2ff' : '#ffffff', size: 3.8 }));
        this.dim = 0.9;
        r.shake = Math.min(26, r.shake + 12);
        r.kick = { x: face * 16, y: 0 };
        break;
      case 'arsen m4': {
        const full = s.fighters[e.slot].charge / ROSTER[e.char].moves.m4.charge!.max, k0 = 1 + 0.6 * full, [cx, cy] = [x + face * 78, y - 30];
        this.crack(s, cx, y, 180 * k0, '#ff8a24', eff);
        for (const k of [1, 1.8, 2.8]) this.add({ x: cx + face * 20 * k, y: cy, life: 12 * k, max: 12 * k, kind: 'ring', color: k > 2 ? '#c22c06' : k > 1 ? '#ffb040' : '#ffffff', size: 78 * k * k0, eff });
        this.spray(7 + Math.round(9 * full), eff, cx + face * 50, y - 8, face > 0 ? -0.5 : Math.PI + 0.5, 1.2, 19 * k0, () => ({ kind: 'flame', life: 24, max: 24, size: 8 + Math.random() * 7 }));
        this.spray(20, eff, cx, cy, face > 0 ? -0.2 : Math.PI + 0.2, 1.1, 26 * k0, (i) => ({ life: 24, max: 24, color: ['#ffd23f', '#ffffff', '#ff6a1e'][i % 3], size: 4.4 }));
        for (const side of [-1, 1]) this.spray(4, eff, cx + side * 90, y - 3, side > 0 ? -0.1 : Math.PI + 0.1, 0.3, 14 * k0, () => ({ kind: 'dust', life: 26, max: 26, color: 'rgba(255,220,180,0.6)', size: 7 + Math.random() * 6 }));
        chips(6 + Math.round(8 * full), cx + face * 40, y, 13 * k0);
        this.dim = 1;
        this.flash = 0.12 + 0.14 * full;
        this.flashColor = '#ffd9a0';
        r.shake = Math.min(26, r.shake + 18);
        r.kick = { x: face * -20 * k0, y: 10 };
        break;
      }
      case 'shinji a4':
      case 'shinji up':
        for (const k of [1, 1.7]) this.add({ x: x + face * 24, y: y - 84 * k, life: 13 * k, max: 13 * k, kind: 'ring', color: k > 1 ? CYAN : '#ffffff', size: 60 * k, eff });
        this.spray(12, eff, x + face * 24, y - 70, -Math.PI / 2, 0.8, 18, (i) => ({ life: 18, max: 18, color: i % 2 ? FIRE : ICE, size: 3.4 }));
        r.shake = Math.min(26, r.shake + 5);
        break;
      case 'shinji m1':
        this.crack(s, x, y, 110, CYAN, eff);
        this.spray(12, eff, x, y - 6, Math.PI / 2, 2.4, 13, (i) => ({ life: 16, max: 16, color: i % 2 ? CYAN : ICE, size: 3.4 }));
        chips(6, x, y, 9);
        break;
      case 'shinji m2t': {
        const [cx, cy] = [x + face * 60, y - 44];
        this.bleed(cx, cy, face > 0 ? -0.35 : Math.PI + 0.35, 1.2, 40, 22, eff);
        for (const k of [1, 1.8]) this.add({ x: cx, y: cy, life: 13 * k, max: 13 * k, kind: 'ring', color: k > 1 ? FIRE : '#ffffff', size: 90 * k, eff });
        chips(8, cx, y, 11);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 15);
        break;
      }
      case 'shinji m3':
        this.dim = 0.9;
        for (const side of [-1, 1]) this.spray(5, eff, x + side * 30, y - 4, side > 0 ? 0 : Math.PI, 0.4, 13, () => ({ kind: 'dust', life: 30, max: 30, color: 'rgba(210,240,255,0.7)', size: 9 + Math.random() * 9 }));
        break;
      case 'shinji m4': {
        const full = s.fighters[e.slot].charge / ROSTER[e.char].moves.m4.charge!.max, k0 = 1 + 0.7 * full, [cx, cy] = [x + face * 56, y - 43];
        this.crack(s, cx, y, 170 * k0, FIRE, eff);
        for (const k of [1, 1.8, 2.8]) this.add({ x: cx + face * 26 * k, y: cy, life: 12 * k, max: 12 * k, kind: 'ring', color: k > 2 ? CYAN : k > 1 ? FIRE : '#ffffff', size: 76 * k * k0, eff });
        this.spray(26 + Math.round(18 * full), eff, cx, cy, face > 0 ? 0 : Math.PI, 0.9, 26 * k0, (i) => ({ life: 24, max: 24, color: i % 4 ? [FIRE, '#ffffff'][i % 2] : '#0a0307', size: 4.6 }));
        for (let i = 0; i < 4; i++) this.add({ x: cx, y: cy, x2: cx + face * (170 + 90 * Math.random()) * k0, y2: cy + (Math.random() - 0.5) * 240 * k0, wait: i, life: 11, max: 11, kind: 'surge', size: 15, eff });
        for (const side of [-1, 1]) this.spray(8, eff, x, y - 4, side > 0 ? -0.1 : Math.PI + 0.1, 0.4, 14 * k0, () => ({ kind: 'dust', life: 34, max: 34, color: 'rgba(255,230,190,0.7)', size: 11 + Math.random() * 11 }));
        chips(12 + Math.round(8 * full), cx, y, 13 * k0);
        this.dim = 1;
        this.flash = 0.16 + 0.16 * full;
        this.flashColor = '#ffe2a0';
        r.shake = Math.min(26, r.shake + 18);
        r.kick = { x: face * -20 * k0, y: 0 };
        break;
      }
      case 'vesper m4': {
        const cx = x + face * 66;
        this.crack(s, cx, y, 150, ELEMENT.vesper[1], eff);
        for (const k of [1, 1.8]) this.add({ x: cx, y: y - 20, life: 14 * k, max: 14 * k, kind: 'ring', color: ELEMENT.vesper[k > 1 ? 1 : 2], size: 84 * k, eff });
        chips(14, cx, y, 12);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 17);
        r.kick = { x: 0, y: 12 };
        break;
      }
      case 'vesper m4t': { // one stroke, and then it is evening
        const cx = x + face * 58, cy = y - 42;
        this.bleed(cx, cy, face > 0 ? 0.5 : Math.PI - 0.5, 1.5, 44, 22, eff);
        this.crack(s, cx, y, 210, EVEN[0], eff);
        this.spray(30, eff, cx, cy, face > 0 ? 0.2 : Math.PI - 0.2, 2.2, 22, (i) => ({ life: 30, max: 30, color: [EVEN[1], EVEN[2], EVEN[0]][i % 3], size: 5 }));
        for (const k of [1, 1.8, 2.8]) this.add({ x: cx, y: cy, life: 13 * k, max: 13 * k, kind: 'ring', color: k > 1 ? ELEMENT.vesper[1] : '#ffffff', size: 90 * k, eff });
        this.dim = 1;
        r.shake = Math.min(28, r.shake + 22);
        r.kick = { x: face * -18, y: 14 };
        break;
      }
      case 'sen up':
        this.drops(11, eff, x + face * 34, y - 70, -Math.PI / 2 + face * 0.2, 1, 12);
        break;
      case 'sen m1':
        this.drops(16, eff, x, y - 10, -Math.PI / 2, 2, 11);
        r.shake = Math.min(26, r.shake + 4);
        break;
      case 'sen m3t': { // it bled first; now they do
        const cx = x + face * 54;
        this.bleed(cx, y - 40, -Math.PI / 2 + face * 0.5, 1.4, 30, 17, eff);
        for (const side of [-1, 1]) this.add({ x: cx + side * 54, y: y + 3, wait: 2, life: 24, max: 24, kind: 'water', size: 70, x2: side * 0.7, y2: 1, seed: side + 5, eff });
        this.drops(18, eff, cx, y - 12, -Math.PI / 2, 2.4, 13);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 14);
        break;
      }
      case 'sen m4': { // nothing explodes. It is only that nothing above the line belongs to what is below it any more
        for (let i = 0; i < 5; i++) this.add({ x: x + face * (36 + i * 36), y: y + 3, wait: 3 + i * 2, life: 26, max: 26, kind: 'water', size: 62 - i * 4, x2: face * 0.35, y2: 0.95, seed: i * 3, eff });
        this.drops(20, eff, x + face * 90, y - 42, face > 0 ? 0 : Math.PI, 0.7, 17);
        this.dim = 1;
        r.shake = Math.min(26, r.shake + 9);
        r.kick = { x: face * -16, y: 0 };
        break;
      }
      case 'zip m2':
        this.add({ x: x + face * 8, y: y - 34, life: 20, max: 20, kind: 'cut', color: 'zip', size: 7, x2: 210, ang: -0.16 * face, eff });
        break;
      case 'zip m4':
        for (let i = 0; i < 3; i++) this.add({ x: x + face * 40, y: y - 34, wait: i * 3, life: 26, max: 26, kind: 'cut', color: 'zip', size: 6, x2: 170, ang: [0.5, -0.62, 0.08][i] * face, eff });
        this.dim = 0.9;
        break;
      case 'volt m4': {
        const cx = x + face * 56;
        const plat = groundAt(s, cx, y);
        const floor = plat >= 0 ? STAGES[s.stage].platforms[plat].y : y;
        this.add({ x: cx - face * 26, y: y - 620, x2: cx, y2: floor, life: 18, max: 18, kind: 'fork', size: 46, eff });
        for (const d of [-1, 0, 1]) this.add({ x: cx - face * 14 + d * 20, y: y - 260, x2: cx + d * 90, y2: floor - 20 * Math.abs(d), wait: 1, life: 13, max: 13, kind: 'fork', size: 17, eff });
        this.explode(s, cx, floor, 125, ELEMENT.volt, eff, false);
        this.add({ x: cx, y: floor - 30, life: 8, max: 8, kind: 'ink', size: 260, eff });
        this.spray(16, eff, cx, floor - 6, -Math.PI / 2, 2.8, 13, (i) => ({ life: 16, max: 16, color: ELEMENT.volt[i % 3], size: 3.5 }));
        this.flash = 0.3;
        this.flashColor = '#dff4ff';
        this.dim = 0.9;
        r.shake = Math.min(26, r.shake + 18);
        break;
      }
    }
  }

  /** Water, in drops, from (x, y) toward `ang`. */
  private drops(n: number, eff: string, x: number, y: number, ang: number, wide: number, speed: number) {
    this.spray(n, eff, x, y, ang, wide, speed, (i) => ({ kind: 'drop', life: 26, max: 26, color: i % 3 ? WET[1] : WET[2], size: 1.8 + 2.4 * Math.random() }));
  }

  /** The last hit of an ultimate. The biggest shapes are in ultimates.ts; this is what flies off and stays behind. */
  private blast(e: SimEvent, s: GameState, r: Renderer) {
    const { x, y, id: eff } = e;
    const id = ROSTER[e.char].id;
    const [cx, cy] = [x + s.fighters[e.slot].facing * 60, y - 42];
    const colors = id === 'brick' ? GRAVITY : ELEMENT[id];
    if (!['zip', 'twine', 'jun', 'shinji', 'vesper'].includes(id)) this.explode(s, cx, cy + 30, 230, colors, eff, id === 'ace');
    else if (id === 'zip' || id === 'twine') for (let i = 0; i < 7; i++) this.add({ x: cx + (Math.random() - 0.5) * 90, y: cy + (Math.random() - 0.5) * 80, wait: i, life: 44, max: 44, kind: 'cut', color: id, size: 14, x2: 480, ang: i * 0.47 + 0.2, eff });
    if (id === 'volt') for (let i = 0; i < 4; i++) this.add({ x: cx + (i - 1.5) * 60, y: cy - 700, x2: cx, y2: cy + 30, wait: i * 3, life: 18, max: 18, kind: 'fork', size: 40, eff });
    for (const k of id === 'vesper' ? [3.4] : [2, 3.4]) this.add({ x: cx, y: cy - 30, life: 16 * k, max: 16 * k, kind: 'ring', color: colors[2], size: 150 * k, eff });
    if (id !== 'vesper') this.spray(46, eff, cx, cy - 20, -Math.PI / 2, id === 'zip' ? 7 : 3, 30, (i) => ({ life: 34, max: 34, color: colors[i % 3], size: 4 + Math.random() * 5 }));
    if (id === 'brick') this.spray(34, eff, cx, cy - 10, -Math.PI / 2, 2.4, 24, () => ({ kind: 'rock', life: 70, max: 70, size: 5 + Math.random() * 14 }));
    if (id === 'jun') for (let i = 0; i < 5; i++) this.add({ x: cx + (i - 2) * 46, y: cy - 20, wait: i * 2, life: 46, max: 46, kind: 'cut', color: id, size: 12, x2: 560, ang: [-0.72, 0.72, 0.04, 1.2, -1.2][i], eff });
    if (id === 'shinji') {
      const way = s.fighters[e.slot].facing;
      for (let i = 0; i < 9; i++) this.add({ x: cx, y: cy, x2: cx + way * (300 + 420 * Math.random()), y2: cy + (Math.random() - 0.5) * 620, wait: i, life: 16, max: 16, kind: 'surge', size: 24, eff });
      for (const a of [0, -0.3, 0.26]) this.add({ x: cx + way * 160, y: cy, life: 40, max: 40, kind: 'cut', color: id, size: a ? 9 : 26, x2: 700, ang: a * way, eff });
      this.bleed(cx, cy, way > 0 ? -0.1 : Math.PI + 0.1, 0.9, 60, 30, eff);
      this.crack(s, cx, y, 330, FIRE, eff);
      for (const side of [-1, 1]) this.spray(16, eff, cx, y - 6, side > 0 ? -0.1 : Math.PI + 0.1, 0.5, 20, () => ({ kind: 'dust', life: 60, max: 60, color: 'rgba(255,230,190,0.7)', size: 18 + Math.random() * 22 }));
    }
    if (id === 'ace') this.spray(12, eff, cx, cy - 30, -Math.PI / 2, 5, 22, () => ({ kind: 'flame', life: 34, max: 34, size: 20 }));
    r.shake = 44;
  }

  /** Remove everything spawned by an event that a rollback undid. */
  cancel(effId: string) {
    if (effId === this.cheerFor) this.cheer = 0;
    this.parts = this.parts.filter((p) => p.eff !== effId);
    this.kos = this.kos.filter((k) => k.eff !== effId);
    if (this.impact?.eff === effId) this.impact = null;
  }

  handle(e: SimEvent, s: GameState, r: Renderer) {
    const color = COLORS[(s.fighters[e.slot]?.color ?? 0) % COLORS.length];
    const id = e.id;
    switch (e.kind) {
      case 'hit': {
        const dmg = e.dmg ?? 5;
        const kb = e.kb ?? 30;
        const n = 6 + Math.min(14, Math.floor(dmg));
        const dirA = Math.atan2(e.dy ?? 0, e.dx ?? 1);
        for (let i = 0; i < n; i++) {
          const a = dirA + (Math.random() - 0.5) * (kb > 90 ? 1.6 : 3.2);
          const sp = 4 + Math.random() * (3 + dmg * 0.5);
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 10 + dmg * 0.4, max: 10 + dmg * 0.4, kind: 'spark', color: i % 3 === 0 ? color : e.weapon === LATE ? CYAN : e.weapon ? '#ffffff' : ELEMENT[ROSTER[e.char].id][i % 3], size: 2 + dmg * 0.15, ang: a, eff: id });
        }
        // Blood flies on past the victim, and more of it the harder the hit.
        this.bleed(e.x, e.y, dirA - 0.25 * Math.sign(e.dx ?? 1), kb > 90 ? 1.1 : 1.9, Math.min(32, Math.round(3 + dmg * 1.5 + kb * 0.05) * (e.weapon === 1 ? 1.6 : 1)), 6 + dmg * 0.4 + kb * 0.04, id);
        if (kb > 110 || dmg > 13) { this.bleed(e.x, e.y, dirA + Math.PI, 0.8, 6, 7, id); this.spatter(r, 1 + Math.floor(kb / 110), id); }
        this.add({ x: e.x, y: e.y, life: 10, max: 10, kind: 'ring', color: '#fff', size: 10 + dmg * 1.5, eff: id });
        r.shake = Math.min(26, r.shake + kb * 0.09);
        if (e.victim !== undefined) this.hudShake[e.victim] = Math.min(14, 4 + dmg * 0.6);
        if (kb > 60) {
          const life = 7 + Math.min(10, kb * 0.06);
          this.add({ x: e.x, y: e.y, life, max: life, kind: 'star', color, size: 22 + Math.min(70, kb * 0.3), ang: Math.random() * 3, eff: id });
        }
        if (kb > 120) this.dim = 1;
        if (kb > 70 && !e.weapon) this.add({ x: e.x, y: e.y, life: 6, max: 6, kind: 'ink', size: 110 + Math.min(200, kb), eff: id });
        if (kb > 135 && !e.weapon) this.strike(e, e.x, e.y, ROSTER[e.char].id);
        if (ROSTER[e.char].id === 'shinji' && (!e.weapon || e.weapon === LATE)) this.shock(e, s, dmg);
        if (e.weapon === 1) this.sliced(e, dmg, kb);
        if (e.weapon === 2) this.crushed(e, s, dmg, r);
        if (e.counter) { // caught in the middle of something
          if (dmg >= 6) this.word('Counter!', e.x, e.y - 58, '#ff4d5e', id); // a jab that lands first is nothing to shout about
          for (const k of [1, 1.7]) this.add({ x: e.x, y: e.y, life: 12 * k, max: 12 * k, kind: 'ring', color: k > 1 ? '#ff4d5e' : '#ffffff', size: 70 * k, eff: id });
          this.spray(10, id, e.x, e.y, 0, 7, 13, (i) => ({ life: 16, max: 16, color: i % 2 ? '#ff4d5e' : '#ffffff', size: 4 }));
          r.shake = Math.min(26, r.shake + 6);
        }
        break;
      }
      case 'breath':
        if (e.victim === undefined) { this.add({ x: e.x + s.fighters[e.slot].facing * 6, y: e.y - 32, life: 16, max: 16, kind: 'glint', color: '#ffffff', size: 36, ang: 0.2, eff: id }); break; } // he has enough
        this.word('Exhale', s.fighters[e.slot].x - s.fighters[e.slot].facing * 46, s.fighters[e.slot].y - 104, ELEMENT.sen[1], id); // over him: the count of hits is over them
        this.add({ x: e.x, y: e.y, life: 10, max: 10, kind: 'cut', color: 'sen', size: 6, x2: 150, ang: -0.1 * Math.sign(e.dx || 1), eff: id });
        for (const k of [1, 1.6]) this.add({ x: e.x, y: e.y, life: 13 * k, max: 13 * k, kind: 'ring', color: k > 1 ? WET[1] : '#ffffff', size: 66 * k, eff: id });
        this.drops(14, id, e.x, e.y, 0, 7, 11);
        r.shake = Math.min(26, r.shake + 6);
        break;
      case 'armor':
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 10, max: 10, color: '#ffb347', size: 2.5, ang: a, eff: id });
        }
        r.shake = Math.min(20, r.shake + 4);
        break;
      case 'block':
        this.add({ x: e.x, y: e.y, life: 10, max: 10, kind: 'ring', color: '#ffffff', size: 18, eff: id });
        for (let i = 0; i < 5; i++) {
          const a = Math.random() * Math.PI * 2;
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 9, max: 9, color: '#d6dcff', size: 2.5, ang: a, eff: id });
        }
        r.shake = Math.min(20, r.shake + 3);
        break;
      case 'break':
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          this.add({ x: e.x, y: e.y - 36, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, life: 18, max: 18, color: i % 2 ? '#ff6b6b' : '#ffffff', size: 4, ang: a, eff: id });
        }
        this.add({ x: e.x, y: e.y - 36, life: 18, max: 18, kind: 'ring', color: '#ff6b6b', size: 70, eff: id });
        r.shake = Math.min(26, r.shake + 14);
        break;
      case 'open': // their stance is broken, and only one of them can do something about it
        this.word('Stance broken!', e.x, e.y - 74, ELEMENT.vesper[1], id);
        for (let i = 0; i < 20; i++) { const a = (i / 20) * Math.PI * 2, v = i % 2 ? 11 : 7; this.add({ x: e.x, y: e.y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: 22, max: 22, color: ELEMENT.vesper[1 + (i % 2)], size: 4.4, ang: a, eff: id }); }
        for (const k of [1, 1.5, 2.3]) this.add({ x: e.x, y: e.y, life: 14 * k, max: 14 * k, kind: 'ring', color: k > 1 ? ELEMENT.vesper[1] : '#ffffff', size: 74 * k, eff: id });
        this.add({ x: e.x, y: e.y - 6, life: 16, max: 16, kind: 'glint', color: '#ffffff', size: 96, eff: id });
        this.dim = 0.8;
        r.shake = Math.min(26, r.shake + 15);
        break;
      case 'grab':
        this.add({ x: e.x, y: e.y, life: 12, max: 12, kind: 'ring', color, size: 34, eff: id });
        break;
      case 'counter':
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, life: 14, max: 14, color: '#e8f6ff', size: 3, ang: a, eff: id });
        }
        this.add({ x: e.x, y: e.y, life: 16, max: 16, kind: 'ring', color: '#9fe4ff', size: 50, eff: id });
        this.flash = 0.2;
        this.flashColor = '#bfeaff';
        break;
      case 'ko': {
        // Burst at the screen edge where the fighter left.
        const [sx, sy] = r.toScreen(e.x, e.y);
        const m = 30;
        const cx = Math.max(m, Math.min(r.W - m, sx));
        const cy = Math.max(m, Math.min(r.H - m, sy));
        const inward = Math.atan2(r.H / 2 - cy, r.W / 2 - cx), u = r.scale;
        this.kos.push({ eff: id, age: 0, x: cx / r.W, y: cy / r.H, top: (e.dy ?? 0) < 0, char: e.char, color: s.fighters[e.slot].color, seed: Math.floor(Math.random() * 1000) });
        for (let i = 0; i < 28; i++) {
          const a = inward + (Math.random() - 0.5) * 2.4;
          const sp = (10 + Math.random() * 34) * u;
          this.add({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 26, max: 26, kind: 'burst', color: i % 2 ? color : '#ffffff', size: (5 + Math.random() * 7) * u, ang: a, screen: true, eff: id });
        }
        // Whoever is thrown out there does not come back in one piece.
        for (const a of [-0.5, 0.5, 0]) this.add({ x: cx, y: cy, ang: inward + a, life: 40, max: 40, kind: 'gush', size: (a ? 320 : 480) * u, screen: true, eff: id });
        this.spray(17, id, cx, cy, inward, 2.2, 30 * u, (i) => ({ life: 70, max: 70, kind: 'gib', color: darken(color, 0.5), size: (5 + 13 * Math.random() ** 2) * u, screen: true, x2: i % 2 ? 1 : -1 }));
        this.spatter(r, 4, id);
        r.shake = 34;
        r.kick = { x: Math.cos(inward) * -46, y: Math.sin(inward) * -46 };
        this.flash = 0.2;
        this.flashColor = color;
        this.cheer = CHEER_FRAMES;
        this.cheerFor = id;
        break;
      }
      case 'blink': {
        const [x2, y2] = [e.x + (e.dx ?? 0), e.y + (e.dy ?? 0)];
        const el = ROSTER[e.char].id;
        const face = s.fighters[e.slot].facing;
        if (el === 'shinji') { // he does not go there: he strikes there
          const way = Math.sign(x2 - e.x) || face;
          this.add({ x: e.x, y: e.y - 36, x2, y2: y2 - 36, life: 11, max: 11, kind: 'surge', size: 21, eff: id });
          this.add({ x: e.x, y: e.y, life: 12, max: 12, kind: 'echo', color: CYAN, char: e.char, facing: way, seed: e.frame, eff: id });
          this.add({ x: (e.x + x2) / 2, y: (e.y + y2) / 2, life: 8, max: 8, kind: 'ghost', color: ELEMENT.shinji[0], char: e.char, facing: way, eff: id });
          for (const [x, y] of [[e.x, e.y], [x2, y2]]) { this.add({ x, y: y - 36, life: 11, max: 11, kind: 'glint', color: '#ffffff', size: 40, ang: 0.4, eff: id }); this.spray(4, id, x, y - 34, 0, 7, 9, (i) => ({ life: 12, max: 12, color: i % 2 ? CYAN : ICE, size: 3 })); }
          break;
        }
        for (let i = 0; i < 4; i++) this.add({ x: e.x + ((x2 - e.x) * i) / 4, y: e.y + ((y2 - e.y) * i) / 4, life: 10 + i * 3, max: 26, kind: 'ghost', color: ELEMENT[el][i ? 1 : 0], char: e.char, facing: face, eff: id });
        if (el === 'jun') for (const [x, y] of [[e.x, e.y], [x2, y2]]) { // one long line of light where he left, and one where he is
          this.add({ x, y: y - 36, life: 16, max: 16, kind: 'cut', color: el, size: 3.4, x2: 170, eff: id });
          this.add({ x, y: y - 36, life: 14, max: 14, kind: 'glint', color: '#ffffff', size: 44, eff: id });
        }
        if (el === 'volt') this.add({ x: e.x, y: e.y - 34, x2, y2: y2 - 34, life: 12, max: 12, kind: 'fork', size: 17, eff: id });
        for (const [x, y] of [[e.x, e.y], [x2, y2]]) {
          this.add({ x, y: y - 34, life: 12, max: 12, kind: 'ring', color: ELEMENT[el][1], size: 34, eff: id });
          this.spray(5, id, x, y - 34, 0, 7, 6, (i) => (el === 'ace' ? { kind: 'flame', life: 14, max: 14, size: 7 } : { life: 14, max: 14, color: ELEMENT[el][i % 3], size: 4 }));
        }
        break;
      }
      case 'dash': {
        // Kicks off in a burst of the fighter's element, with streaks of air behind.
        const el = ROSTER[e.char].id;
        const back = e.dx! > 0 ? Math.PI : 0;
        if (s.fighters[e.slot].grounded) this.spray(6, id, e.x, e.y - 3, back + e.dx! * 0.35, 0.8, 7, () => ({ kind: 'dust', life: 20, max: 20, color: 'rgba(255,255,255,0.85)', size: 6 + Math.random() * 5 }));
        else this.add({ x: e.x, y: e.y - 32, life: 12, max: 12, kind: 'ring', color: ELEMENT[el][1], size: 34, eff: id });
        this.spray(6, id, e.x, e.y - 26, back, 0.9, 8, (i) => (el === 'ace' ? { kind: 'flame', life: 16, max: 16, size: 8 } : el === 'brick' ? { kind: 'rock', life: 24, max: 24, size: 5 } : { life: 14, max: 14, color: ELEMENT[el][i % 3], size: 4 }));
        for (const y of [14, 30, 46]) this.add({ x: e.x - e.dx! * 14, y: e.y - y, vx: e.dx! * 5, life: 12, max: 12, color: '#ffffff', size: 3, ang: back, eff: id });
        break;
      }
      case 'attack': // kicking off for a big move
      case 'crate':
      case 'land':
      case 'turn':
      case 'walljump':
        if (e.kind === 'attack' && !e.weapon) this.power(e, s, r);
        if (e.kind === 'attack' && !(e.heavy && s.fighters[e.slot].grounded)) break;
        for (let i = 0; i < (e.kind === 'land' ? 5 + (e.dmg ?? 0) * 0.5 : 3); i++) {
          const side = i % 2 ? 1 : -1;
          this.add({ x: e.x + side * 8, y: e.y - 2, vx: side * (1 + Math.random() * (2 + (e.dmg ?? 0) * 0.12)), vy: -Math.random() * 1.2, life: 22, max: 22, kind: 'dust', color: 'rgba(255,255,255,0.8)', size: 5 + Math.random() * 4, eff: id });
        }
        break;
      case 'jump':
        this.add({ x: e.x, y: e.y - 2, life: 12, max: 12, kind: 'ring', color: 'rgba(255,255,255,0.7)', size: 22, eff: id });
        break;
      case 'dodge':
        this.add({ x: e.x, y: e.y - 32, life: 12, max: 12, kind: 'ring', color, size: 40, eff: id });
        break;
      case 'spawn':
        this.add({ x: e.x, y: e.y - 30, life: 24, max: 24, kind: 'ring', color, size: 70, eff: id });
        break;
      case 'pickup':
        // The crate bursts open around it.
        for (let i = 0; i < 11; i++) { const a = -Math.PI * (0.08 + 0.84 * Math.random()), sp = 4 + Math.random() * 7; this.add({ x: e.x + (Math.random() - 0.5) * 20, y: e.y - 14, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 34, max: 34, kind: 'plank', size: 4 + Math.random() * 6, ang: Math.random() * 6, x2: Math.random() < 0.5 ? 2 : -2, seed: i, eff: id }); }
        for (const [k, c] of [[1, '#ffffff'], [1.6, hueOf(e.weapon ?? 1)[1]]] as const) this.add({ x: e.x, y: e.y - 16, life: 14 * k, max: 14 * k, kind: 'ring', color: c, size: 60 * k, eff: id });
        this.add({ x: e.x, y: e.y - 20, life: 16, max: 16, kind: 'glint', color: '#ffffff', size: 60, ang: 0.2, eff: id });
        this.word(['', 'Sword', 'Hammer', 'Revolver'][e.weapon ?? 0] ?? '', e.x, e.y - 104, hueOf(e.weapon ?? 1)[1], id);
        break;
      case 'clash': // fist against fist
        for (const [k, c] of [[1, '#ffffff'], [1.5, color], [2.1, COLORS[(s.fighters[e.victim ?? 0]?.color ?? 0) % COLORS.length]]] as const) this.add({ x: e.x, y: e.y, life: 9 * k, max: 9 * k, kind: 'ring', color: c, size: 62 * k, eff: id });
        this.add({ x: e.x, y: e.y, life: 9, max: 9, kind: 'star', color: '#ffe08a', size: 58, ang: Math.random() * 3, eff: id });
        this.spray(16, id, e.x, e.y, 0, 7, 12, (i) => ({ life: 15, max: 15, color: i % 3 ? '#ffffff' : '#ffd23f', size: 4 }));
        if (!e.weapon) this.word('Clash!', e.x, e.y - 60, '#ffd23f', id);
        r.shake = Math.min(26, r.shake + 8);
        break;
      case 'parry': // it rings, and everything holds still for it
        this.add({ x: e.x, y: e.y, life: 22, max: 22, kind: 'glint', color: '#ffffff', size: 110, ang: 0.2, eff: id });
        for (const [k, c] of [[1, '#ffffff'], [1.6, '#9fe8ff'], [2.4, color]] as const) this.add({ x: e.x, y: e.y, life: 12 * k, max: 12 * k, kind: 'ring', color: c, size: 80 * k, eff: id });
        this.spray(12, id, e.x, e.y, Math.atan2(0, e.dx ?? 1), 1.4, 13, (i) => ({ life: 16, max: 16, color: i % 2 ? '#9fe8ff' : '#ffffff', size: 4 }));
        this.word('Parry!', s.fighters[e.slot].x, s.fighters[e.slot].y - 108, '#9fe8ff', id);
        this.dim = Math.max(this.dim, 0.8);
        r.shake = Math.min(20, r.shake + 5);
        break;
      case 'burst': // enough
        this.add({ x: e.x, y: e.y - 36, life: 8, max: 8, kind: 'ink', size: 190, eff: id });
        for (const [k, c] of [[1, '#ffffff'], [1.45, color], [2, '#ffffff']] as const) this.add({ x: e.x, y: e.y - 36, life: 13 * k, max: 13 * k, kind: 'ring', color: c, size: 120 * k, eff: id });
        this.add({ x: e.x, y: e.y, life: 24, max: 24, kind: 'wave', color, size: 190, eff: id });
        this.spray(26, id, e.x, e.y - 36, 0, 7, 17, (i) => ({ life: 22, max: 22, color: i % 2 ? color : '#ffffff', size: 5, kind: 'burst' }));
        this.word('Breakout!', e.x, e.y - 116, color, id);
        this.dim = 1;
        r.shake = Math.min(30, r.shake + 14);
        break;
      case 'slip': // it went past his ear
        for (let i = 0; i < 4; i++) this.add({ x: e.x + (e.dx ?? 1) * i * 16, y: e.y, wait: i * 2, life: 15, max: 15, kind: 'ghost', color: i % 2 ? '#ffffff' : color, char: e.char, facing: e.dx ?? 1, eff: id });
        this.add({ x: e.x, y: e.y - 40, life: 16, max: 16, kind: 'glint', color: '#ffffff', size: 60, ang: 0.4, eff: id });
        this.word('Slipped!', e.x, e.y - 108, '#c8ff7a', id);
        break;
      case 'tech': // hands off
        this.add({ x: e.x, y: e.y, life: 10, max: 10, kind: 'star', color: '#ffffff', size: 46, ang: Math.random() * 3, eff: id });
        for (const k of [1, 1.6]) this.add({ x: e.x, y: e.y, life: 11 * k, max: 11 * k, kind: 'ring', color: k > 1 ? color : '#ffffff', size: 56 * k, eff: id });
        this.word('Hands off!', e.x, e.y - 72, '#ffffff', id);
        r.shake = Math.min(20, r.shake + 5);
        break;
      case 'guts': // digging deep: it goes up around them
        for (let i = 0; i < 9; i++) this.add({ x: e.x + (Math.random() - 0.5) * 34, y: e.y - Math.random() * 20, vy: -4 - Math.random() * 6, life: 20, max: 20, color: i % 2 ? '#ffd23f' : '#ffffff', size: 4, ang: -Math.PI / 2, eff: id });
        this.add({ x: e.x, y: e.y, life: 16, max: 16, kind: 'wave', color: '#ffd23f', size: 74, eff: id });
        break;
      case 'gun': {
        const a = Math.atan2(e.dy!, e.dx!);
        const [x, y] = [e.x + e.dx! * 70, e.y + e.dy! * 70];
        this.add({ x, y, life: 16, max: 16, kind: 'muzzle', ang: a, eff: id });
        for (let i = 0; i < 6; i++) {
          const b = a + (Math.random() - 0.5) * 0.7;
          this.add({ x, y, vx: Math.cos(b) * 11, vy: Math.sin(b) * 11, life: 9, max: 9, color: i % 2 ? '#ffd23f' : '#ffffff', size: 3, ang: b, eff: id });
        }
        r.shake = Math.min(20, r.shake + 3);
        break;
      }
      case 'orb':
        this.add({ x: e.x, y: e.y, life: 30, max: 30, kind: 'ring', color: '#ffffff', size: 120, eff: id });
        break;
      case 'catch':
        for (const k of [1, 1.7, 2.6]) this.add({ x: e.x, y: e.y, life: 16 * k, max: 16 * k, kind: 'ring', color: ALL[Math.floor(k * 4)], size: 60 * k, eff: id });
        this.spray(34, id, e.x, e.y, 0, 7, 15, (i) => ({ life: 26, max: 26, color: ALL[i % ALL.length], size: 4 }));
        this.flash = 0.35;
        this.flashColor = '#ffffff';
        break;
      case 'ult':
        r.shake = Math.min(26, r.shake + 14);
        break;
      case 'blast':
        this.blast(e, s, r);
        break;
      case 'pop': { // the marks go off, one after another
        const el = ROSTER[e.char].id, n = e.marks!, colors = el === 'brick' ? GRAVITY : ELEMENT[el];
        for (let i = 0; i < n; i++) {
          const a = i * 2.4 + e.frame, [x, y] = [e.x + Math.cos(a) * 24, e.y + Math.sin(a) * 26];
          if (el === 'jun') { // a point wakes up, and all of them feel it
            this.add({ x, y, wait: i * 3, life: 20, max: 20, kind: 'glint', color: '#ffffff', size: 74, ang: i * 0.4, eff: id });
            for (const k of [1, 1.6]) this.add({ x, y, wait: i * 3 + 2, life: 16 * k, max: 16 * k, kind: 'ring', color: colors[k > 1 ? 1 : 2], size: 60 * k, eff: id });
            this.bleed(x, y, a, 1, 5, 11, id);
          } else if (el === 'shinji') { // all of them at once, from all sides
            const side = i % 2 ? 1 : -1;
            this.add({ x: e.x - side * (46 + i * 10), y: e.y + 36, wait: i, life: 17, max: 17, kind: 'echo', color: i % 2 ? FIRE : CYAN, char: e.char, facing: side, seed: i, eff: id });
            this.add({ x: e.x - side * 230, y: e.y - 60 + i * 50, x2: e.x, y2: e.y, wait: i, life: 12, max: 12, kind: 'surge', size: 20, eff: id });
            this.bleed(e.x, e.y, side > 0 ? 0 : Math.PI, 1, 10, 13, id);
          } else if (el === 'sen') { // the water under them goes still, and then it doesn't
            this.add({ x: e.x + (i - (n - 1) / 2) * 44, y: e.y + 34, wait: 2 + i * 4, life: 26, max: 26, kind: 'water', size: 62 + n * 12, x2: (i - (n - 1) / 2) * 0.3, y2: 1.25, seed: i + e.frame, eff: id });
            this.add({ x: e.x, y: e.y + 34, wait: i * 4, life: 24, max: 24, kind: 'wave', color: i % 2 ? colors[1] : WET[2], size: 100 + i * 40, eff: id });
          } else if (BLASTS.has(colors[1])) this.add({ x, y, wait: i * 3, life: 22, max: 22, kind: 'boom', color: colors[1], size: 62 + n * 14, ang: a, eff: id });
          else this.add({ x, y, wait: i * 2, life: 20, max: 20, kind: 'cut', color: el, size: 9 + n * 3, x2: 190 + n * 40, ang: [0.6, -0.75, 0.05][i] + (el === 'twine' ? 1.2 : 0), eff: id });
          if (el !== 'sen') this.add({ x, y, wait: i * 3, life: 15, max: 15, kind: 'ring', color: colors[1], size: 78 + i * 26, eff: id });
        }
        if (el === 'sen') this.drops(8 + n * 8, id, e.x, e.y + 20, -Math.PI / 2, 2.2, 13 + n * 2);
        this.spray(10 + n * 8, id, e.x, e.y, 0, 7, 14 + n * 3, (i) => (el === 'brick' ? { kind: 'rock', life: 36, max: 36, size: 4 + Math.random() * 7 } : el === 'ace' && i % 3 ? { kind: 'flame', life: 24, max: 24, size: 11 } : { life: 24, max: 24, color: colors[i % 3], size: 4.5 }));
        this.dim = 1;
        r.shake = Math.min(30, r.shake + 8 + n * 5);
        if (n > 1) this.strike(e, e.x, e.y, el);
        break;
      }
      case 'puff':
        this.add({ x: e.x, y: e.y, life: 20, max: 20, kind: 'puff', size: 32, eff: id });
        break;
      case 'shoot':
        if (e.weapon === CLONE) { this.add({ x: e.x, y: e.y, life: 18, max: 18, kind: 'puff', size: 32, eff: id }); this.add({ x: e.x, y: e.y, life: 12, max: 12, kind: 'glint', color: '#ffffff', size: 34, eff: id }); break; }
        this.add({ x: e.x, y: e.y - 36, life: 8, max: 8, kind: 'ring', color: ELEMENT[ROSTER[e.char].id][1], size: 26, eff: id });
        break;
      case 'charge':
        if (e.charge! < 1) break;
        this.add({ x: e.x, y: e.y - 40, life: 14, max: 14, kind: 'ring', color: '#ffffff', size: 90, eff: id });
        this.flash = 0.12;
        this.flashColor = '#ffe3f2';
        r.shake = Math.min(20, r.shake + 6);
        break;
    }
  }

  private word(text: string, x: number, y: number, color: string, eff: string) {
    this.add({ x, y, life: 40, max: 40, kind: 'word', text, color, size: 25, eff });
  }

  /** A sword goes through: one long line of light, and what it opens. */
  private sliced(e: SimEvent, dmg: number, kb: number) {
    const way = Math.sign(e.dx ?? 1) || 1, ang = ({ a1: 0.95, a2: -0.62, a3: 0.06, a4: -1.2, up: -1.36, low: 0.12, rush: 0.02, air: 0.6, dive: 1.5 } as Record<string, number>)[e.move ?? ''] ?? 0.3;
    this.add({ x: e.x, y: e.y, life: 14, max: 14, kind: 'cut', color: 'steel', size: 6 + dmg * 0.7, x2: 120 + kb * 0.7, ang: ang * way, eff: e.id });
    this.add({ x: e.x, y: e.y, life: 12, max: 12, kind: 'glint', color: '#ffffff', size: 40 + dmg * 2, ang: ang * way, eff: e.id });
    for (const side of [0, Math.PI]) this.bleed(e.x, e.y, ang * way + side, 0.25, 4 + Math.round(dmg * 0.5), 9 + dmg * 0.3, e.id);
  }

  /** A hammer does not go through: whatever is behind it has to give. */
  private crushed(e: SimEvent, s: GameState, dmg: number, r: Renderer) {
    const v = e.victim === undefined ? undefined : s.fighters[e.victim];
    this.add({ x: e.x, y: e.y, life: 9, max: 9, kind: 'star', color: hueOf(2)[0], size: 44 + dmg * 3, ang: Math.random() * 3, eff: e.id });
    for (const [k, c] of [[1, '#ffffff'], [1.6, hueOf(2)[1]]] as const) this.add({ x: e.x, y: e.y, life: 10 * k, max: 10 * k, kind: 'ring', color: c, size: (54 + dmg * 2) * k, eff: e.id });
    this.spray(7, e.id, e.x, e.y, Math.atan2(e.dy ?? 0, e.dx ?? 1), 2, 8, () => ({ life: 26, max: 26, kind: 'smoke', color: 'dust', size: 9 + Math.random() * 8, ang: Math.random() * 6 }));
    if (v && groundAt(s, v.x, v.y) >= 0) this.quaked(s, v.x, v.y, 60 + dmg * 5, 5, e.id);
    r.shake = Math.min(26, r.shake + 5);
  }

  /** The floor takes it: it splits, jumps, and comes down again. */
  private quaked(s: GameState, x: number, y: number, size: number, rocks: number, eff: string) {
    if (groundAt(s, x, y) < 0) return;
    this.crack(s, x, y, size, hueOf(2)[0], eff);
    this.spray(rocks, eff, x, y - 6, -Math.PI / 2, 2.2, 11, () => ({ kind: 'rock', life: 40, max: 40, size: 4 + Math.random() * 6 }));
    for (const side of [1, -1]) for (let i = 0; i < 3; i++) this.add({ x: x + side * 10, y: y - 4, vx: side * (3 + i * 2.4), vy: -0.6, life: 22, max: 22, kind: 'dust', color: 'rgba(255,255,255,0.8)', size: 7 + i * 2, eff });
  }

  /** A foot comes down: in a pool it splashes, and the next few leave prints. */
  tread(s: GameState, slot: number, x: number, y: number) {
    const plat = groundAt(s, x, y);
    if (plat < 0) return;
    const q = STAGES[s.stage].platforms[plat], at = x - platformX(q, s.frame), facing = s.fighters[slot].facing;
    if (this.parts.some((p) => p.kind === 'stain' && p.plat === plat && p.size > 5 && Math.abs(p.x - at) < p.size * 1.8)) {
      this.soles[slot] = 7;
      if (!this.low) this.spray(2, '', x, q.y - 2, -Math.PI / 2 - facing * 0.5, 0.9, 3.4, () => ({ kind: 'blood', life: 40, max: 40, color: BLOOD[0], size: 1 + Math.random() }));
    } else if (this.soles[slot] > 0) this.add({ x: at, y: q.y, plat, life: 420, max: 420, kind: 'print', size: 3.2 + 0.55 * this.soles[slot]--, facing, eff: '' });
  }

  /** Per-frame: move particles, add launch trails. */
  update(s: GameState) {
    const plats = STAGES[s.stage].platforms;
    if (s.orb && Math.random() < 0.5) this.spray(1, '', s.orb.x, s.orb.y, 0, 7, 2, () => ({ life: 26, max: 26, color: ALL[Math.floor(Math.random() * ALL.length)], size: 2.6 }));
    for (const f of s.fighters) {
      const key = f.state === ST.ATTACK && f.hitstop === 0 ? `${ROSTER[f.char].id} ${ROSTER[f.char].moveKeys[f.move]}` : '';
      if ((key === 'ace m1' && f.moveFrame < 20) || key === 'ace m2t') this.spray(2, '', f.x, f.y - 16, Math.PI / 2, 2, 2, () => ({ kind: 'flame', life: 16, max: 16, size: 8 }));
      if (key.endsWith(' w2') && f.moveFrame === ROSTER[f.char].moveList[f.move].startup + 1) this.quaked(s, f.x + f.facing * 26, f.y, 190, 16, '');
      if (f.state === ST.DASH && f.stateFrame % 2) this.add({ x: f.x - f.facing * 12, y: f.y, life: 11, max: 16, kind: 'ghost', color: ELEMENT[ROSTER[f.char].id][1], char: f.char, facing: f.facing, eff: '' });
      if (f.state !== ST.HITSTUN || f.hitstop > 0 || f.grounded) continue;
      const [dx, dy] = [f.vx + f.lvx, f.vy + f.lvy];
      const sp = Math.hypot(f.lvx, f.lvy); // only the launch smokes, not the fall after it
      if (sp < 8) continue;
      // A thick trail of dirt and soot, close enough together to look like one cloud.
      const n = Math.ceil(sp / 12);
      for (let i = 0; i < n; i++) {
        const life = 24 + Math.random() * 16;
        this.add({ x: f.x - (dx * i) / n + (Math.random() - 0.5) * 9, y: f.y - 32 - (dy * i) / n + (Math.random() - 0.5) * 9, vy: -0.25, life, max: life, kind: 'smoke', color: 'soot', size: 13 + Math.min(14, sp * 0.4) + Math.random() * 7, ang: Math.random() * 6, eff: '' });
      }
      this.bleed(f.x, f.y - 34, Math.atan2(-dy, -dx), 1.2, 2, 5, '');
    }
    let stains = 0;
    for (const p of this.parts) {
      if (p.wait > 0) {
        p.wait--;
        continue;
      }
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'blood' || p.kind === 'rock') {
        p.vy += 0.45;
        const plat = p.vy > 0 ? plats.findIndex((q) => p.y >= q.y && p.y - p.vy <= q.y && p.x > platformX(q, s.frame) && p.x < platformX(q, s.frame) + q.w) : -1;
        if (plat >= 0) {
          const q = plats[plat];
          if (p.kind === 'rock') {
            p.y = q.y;
            p.vy *= -0.35;
            p.vx *= 0.6;
          } else {
            // Drops that land close together run into one pool, which spreads and hangs lower with each of them.
            const at = p.x - platformX(q, s.frame), size = p.size * (2.2 + Math.random() * 3), pool = this.parts.find((o) => o.kind === 'stain' && o.plat === plat && Math.abs(o.x - at) < 10 + o.x2 * 1.3);
            if (pool) {
              const more = Math.min(90, 1000 - pool.life);
              pool.x += (at - pool.x) * 0.12; pool.x2 = Math.min(27, Math.hypot(pool.x2, size * 0.6)); pool.life += more; pool.max += more; p.life = 0;
            } else Object.assign(p, { kind: 'stain', plat, x: at, y: q.y, vx: 0, vy: 0, life: 1000, max: 1000, seed: Math.floor(Math.random() * 1000), size: 1, x2: Math.max(5, size) });
          }
        }
      }
      if (p.kind === 'drop') p.vy += 0.42;
      if (p.kind === 'gib' || p.kind === 'plank') { p.vy += 0.5; p.ang += 0.16 * p.x2; }
      if (p.kind === 'flame') { p.vx *= 0.9; p.vy = p.vy * 0.9 - 0.25; }
      if (p.kind === 'stain') { stains++; p.size += (p.x2 - p.size) * 0.14; }
      if (p.kind === 'spark' || p.kind === 'burst') { p.vx *= 0.86; p.vy *= 0.86; }
      if (p.kind === 'dust') { p.vx *= 0.9; p.vy -= 0.03; }
      p.life--;
    }
    this.parts = this.parts.filter((p) => p.life > 0 && !(p.kind === 'stain' && stains-- > (this.low ? 40 : MAX_STAINS))); // the oldest stains go first
    for (const k of this.kos) k.age++;
    this.kos = this.kos.filter((k) => k.age < KO_FRAMES);
    this.rested++;
    this.whole++;
    if (this.impact && (this.impact.age++, --this.impact.life <= 0)) this.impact = null;
    if (!this.impact || this.impact.r) { this.flash *= 0.8; this.dim *= 0.9; } // both wait for the picture to come back
    // Everything holds its breath before a finisher.
    for (const f of s.fighters) {
      const mv = f.state === ST.ATTACK ? ROSTER[f.char].moveList[f.move] : null, left = mv ? mv.startup + 1 - f.moveFrame : 0;
      if (mv && left > 0 && left <= GATHER && ROSTER[f.char].moveKeys[f.move] === 'm4') this.dim = Math.max(this.dim, 0.85 * (1 - (left - 1) / GATHER));
    }
    if (this.cheer > 0) this.cheer--;
    for (let i = 0; i < 4; i++) this.hudShake[i] *= 0.82;
  }

  /** Everything behind the fighters: marks on the ground, stone and smoke. */
  drawBack(ctx: CanvasRenderingContext2D, s: GameState) {
    const plats = STAGES[s.stage].platforms;
    ctx.save();
    for (const p of this.parts) {
      if (!BACK.has(p.kind) || p.kind === 'smoke' || p.wait > 0) continue;
      const age = p.max - p.life;
      const q = plats[p.plat];
      const left = q ? platformX(q, s.frame) : 0;
      ctx.globalAlpha = q ? Math.min(1, p.life / 60) : 1;
      if (p.kind === 'boom') { // behind the fighters, so they stand out against it
        ctx.globalAlpha = 1;
        boom(ctx, BLASTS.get(p.color)!, p.x, p.y, p.size, age / p.max, p.ang);
      } else if (p.kind === 'scorch') {
        const w = Math.min(p.size, p.x, q.w - p.x); // not past the edge
        if (w <= 0) continue;
        ctx.globalAlpha *= 0.55;
        ctx.fillStyle = '#2b1712';
        ctx.beginPath();
        ctx.ellipse(left + p.x, p.y + 2, w, 5, 0, 0, Math.PI * 2);
        ctx.fill();
      } else if (p.kind === 'stain') {
        // A flat splash on top that runs down the front.
        const w = Math.min(p.size * 2.2, p.x + 6, q.w - p.x + 6), h = p.size * 2.2 * (0.7 + 0.6 * hash(p.seed));
        if (w > 1) ctx.drawImage(POOL[p.seed % 5](), 0, 0, 160, 30 + 90 * Math.min(1, age / 60), left + p.x - w, p.y - h * 0.24, w * 2, h * 1.5 * (0.25 + 0.75 * Math.min(1, age / 60)));
      } else if (p.kind === 'print') {
        // Where a foot came down after it had been in somebody.
        ctx.globalAlpha = Math.min(1, p.life / 60);
        ctx.fillStyle = BLOOD[0];
        ctx.beginPath(); ctx.ellipse(left + p.x + p.facing * p.size * 0.5, p.y + 0.6, p.size, p.size * 0.3, 0, 0, 6.3); ctx.ellipse(left + p.x - p.facing * p.size * 0.9, p.y + 0.6, p.size * 0.45, p.size * 0.26, 0, 0, 6.3); ctx.fill();
      } else if (p.kind === 'crack') {
        // Splits running outward along the top and down the front, glowing until they cool.
        const grow = Math.min(1, (age + 2) / 6), heat = Math.max(0, 1 - age / 45);
        ctx.globalAlpha = Math.min(1, p.life / 20);
        ctx.lineJoin = 'miter';
        ctx.save();
        ctx.beginPath(); ctx.rect(left, p.y - 1, q.w, 90); ctx.clip();
        for (const [color, w, a] of [['#120a10', 5, 0.85], [p.color, 2.6, heat], ['#ffffff', 1, heat * heat]] as const) {
          if (a < 0.02) continue;
          ctx.globalAlpha = Math.min(1, p.life / 20) * a;
          ctx.strokeStyle = color;
          ctx.lineWidth = w;
          ctx.beginPath();
          for (let i = 0; i < 9; i++) {
            const dir = (i / 8) * 2 - 1, far = p.size * (0.5 + 0.6 * hash(p.seed + i)) * grow;
            ctx.moveTo(p.x, p.y + 1);
            for (let j = 1; j <= 5; j++) ctx.lineTo(p.x + dir * far * (j / 5) + (hash(p.seed + i * 7 + j) - 0.5) * 16, p.y + 2 + (1 - Math.abs(dir)) * far * 0.42 * (j / 5) + (hash(p.seed + i * 5 + j) - 0.3) * 10);
          }
          ctx.stroke();
        }
        ctx.restore();
      } else if (p.kind === 'spike') {
        spike(ctx, p.x, p.y, p.size * 0.6, p.size * Math.min(1, (age + 1) / 3, p.life / 9), p.ang, p.seed);
      } else {
        // The pillar shoots up with Brick on top, then sinks back and breaks.
        const h = Math.min(p.size, 21 * (age + 1)) * Math.min(1, p.life / 12);
        ctx.globalAlpha = Math.min(1, p.life / 8);
        ctx.save();
        ctx.beginPath(); ctx.rect(p.x - 90, p.y - 400, 180, 400); ctx.clip(); // it comes out of the ground
        for (let i = Math.ceil(h / 25); i >= 0; i--) for (const side of [1, -1]) boulder(ctx, i + p.seed + (side > 0 ? 1 : 0), p.x + side * (9 + hash(p.seed + i) * 5), p.y - h + 18 + i * 25 + side * 5, 23 + Math.min(9, i * 1.6), i * 1.7 + p.seed + side);
        ctx.restore();
        for (let i = -2; i <= 2; i++) boulder(ctx, i + 2, p.x + i * 21, p.y - 4 + Math.abs(i) * 2, 13 - Math.abs(i) * 2, i + p.seed);
      }
    }
    ctx.restore();
    this.drawSmoke(ctx);
  }

  private drawSmoke(ctx: CanvasRenderingContext2D) {
    ctx.save();
    for (const p of this.parts) {
      if (p.kind !== 'smoke') continue;
      const t = p.life / p.max, r = p.size * (1.7 - t * 0.7);
      ctx.globalAlpha = Math.min(0.85, t * 1.5);
      ctx.drawImage(cloud(p.color as Smoke, p.seed), p.x - r, p.y - r, r * 2, r * 2);
    }
    ctx.restore();
  }

  /** `bright`: large lights, right behind the fighters. `front`: what flies past them. `screen`: on the glass. */
  draw(ctx: CanvasRenderingContext2D, layer: 'bright' | 'front' | 'screen') {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.parts) {
      if (p.wait > 0 || BACK.has(p.kind) || layer !== (p.screen ? 'screen' : BRIGHT.has(p.kind) ? 'bright' : 'front')) continue;
      const t = p.life / p.max;
      ctx.globalAlpha = Math.min(1, t * 1.5);
      switch (p.kind) {
        case 'spark':
        case 'burst': {
          // A splinter of light: sharp at both ends, and never fat.
          const len = Math.min(70, 8 + p.size * (p.kind === 'burst' ? 9 : 7)) * t, w = Math.min(p.size, 6) * 0.5 * t, [ux, uy] = [Math.cos(p.ang), Math.sin(p.ang)];
          ctx.fillStyle = p.color;
          ctx.beginPath();
          ctx.moveTo(p.x + ux * w * 3, p.y + uy * w * 3); ctx.lineTo(p.x - uy * w, p.y + ux * w); ctx.lineTo(p.x - ux * len, p.y - uy * len); ctx.lineTo(p.x + uy * w, p.y - ux * w);
          ctx.fill();
          break;
        }
        case 'blood': {
          // Round when it hangs, a dash when it is fast.
          const v = Math.hypot(p.vx, p.vy);
          ctx.globalAlpha = 1;
          ctx.fillStyle = p.color;
          ctx.beginPath(); ctx.ellipse(p.x, p.y, p.size * (0.85 + Math.min(1.5, v * 0.13)), p.size * 0.85, Math.atan2(p.vy, p.vx), 0, 6.3); ctx.fill();
          break;
        }
        case 'gush':
          ctx.globalAlpha = 1;
          gush(ctx, p.x, p.y, p.ang, p.size, 1 - t, p.seed);
          break;
        case 'gib':
          ctx.globalAlpha = 1;
          gib(ctx, p.x, p.y, p.size, p.ang, p.seed, p.color);
          break;
        case 'splash':
          ctx.globalAlpha = Math.min(0.9, t * 1.6);
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); ctx.drawImage(SPLASH[p.seed % 3](), -p.size, -p.size, p.size * 2, p.size * 2); ctx.restore();
          break;
        case 'rock':
          rock(ctx, p.x, p.y, p.size * Math.min(1, t * 3), (p.max - p.life) * 0.2 * Math.sign(p.vx || 1), p.seed);
          break;
        case 'flame':
          ctx.globalAlpha = 1;
          lick(ctx, p.x, p.y, p.size * Math.min(1, t * 1.6), Math.atan2(p.vy - 3, p.vx), p.life + p.seed, 3.2);
          break;
        case 'bolt':
          bolt(ctx, p.x, p.y, p.x2, p.y2, p.size * t, p.seed + Math.floor(p.life / 5) * 31);
          break;
        case 'cut':
          ctx.globalAlpha = 1;
          cut(ctx, p.x, p.y, p.ang, p.size, t, p.color === 'steel' ? hueOf(1) : [...ELEMENT[p.color].slice(0, 2), '#ffffff'], p.x2);
          break;
        case 'muzzle':
          ctx.globalAlpha = 1;
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.ang); muzzle(ctx, 1 - t, p.seed); ctx.restore();
          break;
        case 'plank':
          plank(ctx, p.x, p.y, p.size, p.ang, p.seed);
          break;
        case 'word': { // slams down, stays long enough to be read, and is gone
          const age = p.max - p.life, k = 1 + 0.7 * Math.max(0, 1 - age / 5) ** 2, q = Math.min(1, p.life / 7);
          ctx.globalAlpha = q;
          ctx.save(); ctx.translate(p.x, p.y - age * 0.25); ctx.rotate(-0.07); ctx.scale(k, k * (0.4 + 0.6 * q));
          placard(ctx, p.text, 0, 0, p.size * 2, { fill: ['#ffffff', p.color], align: 'center' }, 0.5);
          ctx.restore();
          break;
        }
        case 'puff':
          ctx.globalAlpha = 1;
          puff(ctx, p.x, p.y, p.size, 1 - t, p.seed);
          break;
        case 'surge':
          surge(ctx, p.x, p.y, p.x2, p.y2, p.seed + (p.life >> 2), p.size * t);
          break;
        case 'echo': {
          const b = ROSTER[p.char].body, pose = ECHOES[p.seed % ECHOES.length], on = p.facing * 14 * (1 - t);
          silhouette(ctx, b, pose, p.x + on - p.facing * 11, p.y, p.facing, ELEMENT.shinji[0], t * 0.7);
          silhouette(ctx, b, pose, p.x + on, p.y, p.facing, t > 0.7 ? '#ffffff' : p.color, t);
          break;
        }
        case 'water': // thrown up from (x, y): `x2` is its lean, `y2` how high
          ctx.globalAlpha = 1;
          splash(ctx, p.x, p.y, p.size, 1 - t, p.seed, p.x2, WET, p.y2);
          break;
        case 'drop':
          ctx.globalAlpha = 1;
          bead(ctx, p.x, p.y, p.size * Math.min(1, t * 2), p.color);
          break;
        case 'glint':
          twinkle(ctx, p.x, p.y, p.size * t, p.ang, p.color);
          break;
        case 'fork':
          fork(ctx, p.x, p.y, p.x2, p.y2, p.size * (0.35 + 0.65 * t), p.seed + Math.floor(p.life / 5));
          break;
        case 'wave': { // a ring running along the ground
          const r = p.size * (1 - t * t);
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 7 * t + 1;
          ctx.beginPath();
          ctx.ellipse(p.x, p.y, r, r * 0.16, 0, 0, Math.PI * 2);
          ctx.stroke();
          break;
        }
        case 'ghost': {
          const b = ROSTER[p.char].body;
          silhouette(ctx, b, DASH, p.x, p.y, p.facing, p.color, 0.8);
          break;
        }
        case 'slash':
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.scale(p.facing, 1);
          ctx.rotate(p.ang);
          slash(ctx, 0, 0, p.size, -2.2, 1.1, 1 - t, [...ELEMENT[ROSTER[p.char].id].slice(0, 2), '#ffffff']);
          ctx.restore();
          break;
        case 'ink': { // speed lines around a hit
          const size = p.size * (1.35 - t * 0.35);
          ctx.drawImage(SPEED[(p.seed + (p.life >> 2)) % 3](), p.x - size, p.y - size, size * 2, size * 2);
          break;
        }
        case 'dust': {
          const r = p.size * (3.2 - t * 1.6);
          ctx.globalAlpha = t * 0.7;
          ctx.drawImage(cloud('dust', p.seed), p.x - r, p.y - r, r * 2, r * 2);
          break;
        }
        case 'star': // everything splinters away from the blow: black, then the light in it
          for (const [c, k] of [['#0a0408', 1], [p.color, 0.8], ['#ffffff', 0.56]] as const) {
            ctx.fillStyle = c;
            for (let i = 0; i < 11; i++) {
              const a = p.ang + ((i + 0.7 * hash(p.seed + i)) / 11) * Math.PI * 2, far = p.size * k * (0.5 + 1.5 * hash(p.seed + i * 3) ** 2) * (1.25 - t * 0.35), w = p.size * k * 0.13 * t;
              ctx.beginPath(); ctx.moveTo(p.x + Math.cos(a) * far, p.y + Math.sin(a) * far); ctx.lineTo(p.x - Math.sin(a) * w, p.y + Math.cos(a) * w); ctx.lineTo(p.x - Math.cos(a) * w * 2, p.y - Math.sin(a) * w * 2); ctx.lineTo(p.x + Math.sin(a) * w, p.y - Math.cos(a) * w); ctx.fill();
            }
          }
          break;
        case 'ring':
          if (p.size > 80) {
            const r = p.size * (1 - t * 0.7);
            ctx.drawImage(stamp('ring', p.color), p.x - r, p.y - r, r * 2, r * 2);
            break;
          }
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * t + 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - t * 0.7), 0, Math.PI * 2);
          ctx.stroke();
          break;
      }
    }
    ctx.restore();
  }

  drawFlash(ctx: CanvasRenderingContext2D, W: number, H: number) {
    for (const k of this.kos) drawKnockout(ctx, W, H, k, this.low);
    if (this.flash < 0.02 || (this.impact && !this.impact.r)) return;
    ctx.save();
    ctx.globalAlpha = this.flash;
    ctx.fillStyle = this.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
