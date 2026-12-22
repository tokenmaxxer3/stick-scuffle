// The main menu's endless brawl on the rooftop. Fighters die for good here: the body goes limp, lands on the pile
// behind the fight and stays there, and somebody new comes in. Visual only; matches never touch any of this.
import { COLORS } from '@stick/shared';
import { Cpu } from '../game/cpu';
import { ROSTER } from '../sim/characters';
import { PHASE, ST } from '../sim/constants';
import { createGame, newFighter, step } from '../sim/sim';
import { STAGES } from '../sim/stages';
import type { Fighter, GameState, SimEvent } from '../sim/types';
import type { Effects } from './effects';
import { BONES, Figure } from './figure';
import { STANCE } from './poses';
import type { Renderer } from './renderer';

/** Room for the title on the left, and the roof low enough for the pile to grow. */
export const VIEW = { x: -75, y: -172, zoom: 1.18 };
const FALL = 0.55; // gravity
const FIGHTERS = 5;
const BIN = 6; // world units per step of the pile's outline
const SLOPE = 0.7; // steeper than this and bodies slide down
const THICK = 16; // the most one body adds to the pile
const TOP = 215; // higher than this and the pile sinks under its own weight
const STAGE = STAGES.findIndex((s) => s.id === 'downpour');
const ROOF = STAGES[STAGE].platforms[0];
/** What the picture of the pile covers, around the roof. */
const BOX = { x: ROOF.x - 90, y: -TOP - 110, w: ROOF.w + 180, h: TOP + 200 };

/** The outline of everybody lying on the roof. */
export class Pile {
  readonly h = new Float64Array(Math.floor(ROOF.w / BIN) + 1);

  /** Where a falling body comes to rest at `x`; nothing beside the roof. */
  floor = (x: number) => {
    const at = (x - ROOF.x) / BIN, i = Math.floor(at);
    if (at < 0 || i >= this.h.length - 1) return Infinity;
    return ROOF.y - this.h[i] - (this.h[i + 1] - this.h[i]) * (at - i);
  };

  /** A body has come to rest: whoever falls next lands on top of it. */
  add(fig: Figure) {
    const { h } = this, was = h.slice();
    for (const [x, y] of fig.along(BIN / 2)) {
      const i = Math.round((x - ROOF.x) / BIN);
      if (i >= 0 && i < h.length) h[i] = Math.max(h[i], Math.min(was[i] + THICK, ROOF.y - y + 5));
    }
    const step = SLOPE * BIN;
    h[0] = Math.min(h[0], step);
    h[h.length - 1] = Math.min(h[h.length - 1], step);
    for (let i = 1; i < h.length; i++) h[i] = Math.min(h[i], h[i - 1] + step);
    for (let i = h.length - 2; i >= 0; i--) h[i] = Math.min(h[i], h[i + 1] + step);
  }

  /** Sinks by `d` where it is too high; true if it did. */
  settle(d: number): boolean {
    if (Math.max(...this.h) <= TOP) return false;
    for (let i = 0; i < this.h.length; i++) this.h[i] = Math.max(0, this.h[i] - d);
    return true;
  }
}

interface Body { fig: Figure; color: string; facing: number; wait: number; age: number; still: number; landed: boolean }

/** The dead lose some of their color, so the living stand out. */
function pale(hex: string, k: number) {
  const n = parseInt(hex.slice(1), 16);
  const mix = (v: number, to: number) => Math.round(v + (to - v) * k);
  return `rgb(${mix((n >> 16) & 255, 44)},${mix((n >> 8) & 255, 50)},${mix(n & 255, 72)})`;
}

export class Brawl {
  readonly state: GameState = createGame({ stage: STAGE, stocks: 0, timer: false, weapons: false, seed: 1, players: [] });
  readonly pile = new Pile();
  dead = 0;
  private cpus: Cpu[] = [];
  /** How much damage each fighter can take. */
  private limits: number[] = [];
  private falling: Body[] = [];
  private resting: Body[] = []; // not in the picture yet
  private sunk = 0;
  private picture: CanvasRenderingContext2D | null = null;

  constructor(private random: () => number = Math.random) {
    this.state.phase = PHASE.PLAY;
    for (let i = 0; i < FIGHTERS; i++) {
      this.enter(i);
      const f = this.state.fighters[i];
      Object.assign(f, { x: ROOF.x + ROOF.w * (0.2 + 0.15 * i), y: -30, vx: 0, vy: 0 });
    }
    // The fight has been going on for a while.
    for (let i = 0; i < 9; i++) {
      const char = this.pick(ROSTER.length), fig = new Figure(ROSTER[char].body);
      fig.update((this.random() - 0.5) * 520, -160, 1, { pose: STANCE[ROSTER[char].id], rot: 0, turn: 0, limp: 1, strike: -1 }, false);
      this.drop(fig, COLORS[this.pick(COLORS.length)], 1, (this.random() - 0.5) * 8, -4, 0);
      while (this.falling.length) this.fall(null);
    }
  }

  private pick(n: number) { return Math.floor(this.random() * n); }

  /** Somebody new takes this place: from the sky, or up over the edge of the roof. */
  private enter(slot: number) {
    const { fighters } = this.state;
    const free = COLORS.map((_, i) => i).filter((c) => !fighters.some((f, i) => i !== slot && f.color === c));
    const side = this.random() < 0.5 ? -1 : 1;
    const f = newFighter(slot, this.pick(ROSTER.length), free[this.pick(free.length)], 0, 0, 0);
    const from = this.random() < 0.5
      ? { x: (this.random() - 0.35) * ROOF.w * 0.7, y: -560, vx: 0, vy: 9 }
      : { x: side * (ROOF.w / 2 + 70), y: 120, vx: -side * 6, vy: -19 };
    Object.assign(f, from, { state: ST.AIR, grounded: false, ground: -1, facing: from.x < 0 ? 1 : -1 });
    if (this.random() < 0.3) f.weapon = 1 + this.pick(3);
    fighters[slot] = f;
    this.state.projectiles = this.state.projectiles.filter((p) => p.owner !== slot); // what the last one threw was their own move
    for (const o of fighters) { // nobody holds on to, or keeps chasing, whoever was here before
      if (o.grab === slot) o.grab = -1;
      if (o.chase === slot) o.chase = -1;
    }
    this.cpus[slot] = new Cpu(slot, 2, 1 + this.pick(2 ** 31));
    this.limits[slot] = 10 + this.random() * 22;
  }

  private drop(fig: Figure, color: string, facing: number, vx: number, vy: number, wait: number) {
    // However hard the hit, they come down on the roof.
    const time = (Math.sqrt(vy * vy + 2 * FALL * Math.max(0, ROOF.y - fig.pts[2].y)) - vy) / FALL, x = fig.pts[2].x, edge = ROOF.w / 2 - 50;
    fig.letGo(Math.max((-edge - x) / time, Math.min((edge - x) / time, vx)), vy, (this.random() < 0.5 ? -1 : 1) * (0.06 + this.random() * 0.14));
    fig.scarf = '#8a90a6';
    this.falling.push({ fig, color, facing, wait, age: 0, still: 0, landed: false });
  }

  private die(f: Fighter, r: Pick<Renderer, 'takeFigure'>) {
    const fig = r.takeFigure(f.slot);
    this.dead++;
    if (fig?.pts.length) this.drop(fig, COLORS[f.color], f.facing, f.vx + f.lvx, Math.max(-15, Math.min(-6, f.vy + f.lvy)), f.hitstop);
    this.enter(f.slot);
  }

  /** One sim frame. Returns what happened, for the sounds. */
  update(r: Pick<Renderer, 'takeFigure' | 'shake'>, fx: Pick<Effects, 'handle' | 'bleed' | 'dim'>): SimEvent[] {
    const s = this.state;
    const events: SimEvent[] = [];
    step(s, this.cpus.map((c) => c.input(s)), events);
    const shake = r.shake;
    for (const e of events) if (e.kind !== 'ko') fx.handle(e, s, r as Renderer);
    r.shake = shake + (r.shake - shake) * 0.3; // it goes on behind a menu
    fx.dim = 0;
    for (const e of events) {
      const v = e.kind === 'hit' ? s.fighters[e.victim!] : null;
      if (v && v.state === ST.HITSTUN && v.percent >= this.limits[v.slot]) {
        fx.bleed(e.x, e.y, Math.atan2(e.dy ?? 0, e.dx ?? 1) - 0.2, 1.7, 26, 11, e.id);
        this.die(v, r);
      }
    }
    // Off the roof: gone.
    for (const f of s.fighters) if (f.state === ST.DEAD) { r.takeFigure(f.slot); this.dead++; this.enter(f.slot); }
    this.fall(fx);
    if (s.frame % 3 === 0 && this.pile.settle(0.5)) this.sunk += 0.5;
    return events;
  }

  private fall(fx: Pick<Effects, 'bleed'> | null) {
    for (const b of this.falling) {
      if (b.wait > 0) { b.wait--; continue; }
      const { speed, touched } = b.fig.fall(this.pile.floor, FALL, b.facing);
      if (touched && !b.landed) {
        b.landed = true;
        fx?.bleed(b.fig.pts[2].x, b.fig.pts[2].y, -Math.PI / 2, 2.6, 9, 5, '');
      }
      b.age++;
      b.still = speed < 0.35 ? b.still + 1 : 0;
    }
    this.falling = this.falling.filter((b) => {
      if (b.fig.pts[2].y > 700) return false; // over the edge
      if (b.still < 12 && b.age < 300) return true;
      this.pile.add(b.fig);
      this.resting.push(b);
      return false;
    });
  }

  /** The pile and the bodies still falling, in world units, behind the fighters. */
  draw = (ctx: CanvasRenderingContext2D) => {
    this.paint();
    ctx.drawImage(this.picture!.canvas, BOX.x, BOX.y, BOX.w, BOX.h);
    for (const b of this.falling) drawBody(ctx, b);
  };

  /** Bodies that lie still go into one picture, so a thousand of them cost no more than one. */
  private paint() {
    if (!this.picture) {
      const cv = document.createElement('canvas');
      cv.width = BOX.w * 2;
      cv.height = BOX.h * 2;
      this.picture = cv.getContext('2d')!;
    }
    const c = this.picture, { canvas } = c;
    c.setTransform(1, 0, 0, 1, 0, 0);
    if (this.sunk >= 0.5) {
      const px = Math.round(this.sunk * 2), roof = (ROOF.y - BOX.y) * 2 + 4;
      this.sunk = 0;
      c.globalCompositeOperation = 'copy';
      c.drawImage(canvas, 0, px);
      c.globalCompositeOperation = 'source-over';
      c.clearRect((ROOF.x - BOX.x) * 2, roof, ROOF.w * 2, canvas.height - roof);
    }
    if (!this.resting.length) return;
    c.setTransform(2, 0, 0, 2, -BOX.x * 2, -BOX.y * 2);
    for (const b of this.resting) {
      // A shadow on whoever lies underneath.
      c.globalCompositeOperation = 'source-atop';
      c.strokeStyle = 'rgba(8,11,26,0.13)';
      c.lineCap = c.lineJoin = 'round';
      for (const width of [44, 26]) {
        c.lineWidth = width;
        c.beginPath();
        for (const [i, j] of BONES) { c.moveTo(b.fig.pts[i].x, b.fig.pts[i].y); c.lineTo(b.fig.pts[j].x, b.fig.pts[j].y); }
        c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
      drawBody(c, b);
    }
    this.resting = [];
    // No daylight between them.
    c.globalCompositeOperation = 'destination-over';
    c.fillStyle = '#0d1122';
    c.beginPath();
    c.moveTo(ROOF.x, ROOF.y);
    this.pile.h.forEach((h, i) => c.lineTo(ROOF.x + i * BIN, ROOF.y - Math.max(0, h - 14)));
    c.lineTo(ROOF.x + ROOF.w, ROOF.y);
    c.fill();
    c.globalCompositeOperation = 'source-over';
  }
}

function drawBody(ctx: CanvasRenderingContext2D, b: Body) {
  const k = b.landed ? Math.min(0.42, 0.42 * (b.age / 40)) : 0;
  b.fig.draw(ctx, pale(b.color, k), '#0c1022', b.facing, 1, 0, 'dizzy');
}
