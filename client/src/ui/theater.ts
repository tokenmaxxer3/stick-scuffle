// A small stage of its own: two fighters in the real simulation, drawn by the real renderer, so what a move looks like here
// is what it looks like in a fight. Shows one move or a whole combo over and over. Nothing here touches a match.
import { ROSTER } from '../sim/characters';
import { IN_ATTACK, IN_DOWN, IN_JUMP, IN_MOVES, IN_RIGHT, IN_UP, PHASE, ST } from '../sim/constants';
import { createGame, step } from '../sim/sim';
import { STAGES } from '../sim/stages';
import type { GameState, SimEvent } from '../sim/types';
import { ultOf } from '../render/ultimates';
import { backdrop } from '../render/backdrops';
import { apart } from '../render/background';
import { Effects } from '../render/effects';
import { darken, gradient, type Ctx } from '../render/paint';
import { colorsOf } from '../render/portrait';
import { Renderer } from '../render/renderer';

/** What to show. `keys` are pressed one after the other, each as soon as the one before has landed. */
export interface Act { keys: string[]; weapon?: number }
const KEYS: Record<string, number> = { J: IN_ATTACK, 'W+J': IN_UP | IN_ATTACK, 'S+J': IN_DOWN | IN_ATTACK, 1: IN_MOVES[0], 2: IN_MOVES[1], 3: IN_MOVES[2], 4: IN_MOVES[3], 5: IN_MOVES[4] };
const FLAT = STAGES.findIndex((s) => s.id === 'flatline');

export class Theater {
  private r: Renderer;
  private fx = new Effects();
  state!: GameState;
  private char = 0;
  private color = 0;
  private foe = 1;
  private act: Act = { keys: ['J'] };
  private acts: Act[] = [];
  private t = 0;
  private pressed = 0;
  private armed = true;
  private last = [-1, 0];
  private rest = 0;
  private runs = 0;
  private gap = 46;

  /** `hear` gets what happens the first time a new act is shown. */
  constructor(readonly canvas: HTMLCanvasElement, private wide = 520, private hear: (e: SimEvent[]) => void = () => {}) {
    this.r = new Renderer(canvas, [canvas.width || 640, canvas.height || 360]);
  }

  /** One act again and again, or several taking turns. */
  show(char: number, color: number, foe: number, ...acts: Act[]) {
    Object.assign(this, { char, color, foe, acts, act: acts[0], runs: 0 });
    this.gap = this.measure();
    this.begin();
  }

  /** A bit of everything they have. */
  tour(char: number, color: number, foe: number) {
    this.show(char, color, foe, ...ROSTER[char].combos.slice(0, 1).map((c) => ({ keys: c.keys.split(' ') })), ...['1', '2', '3', '4'].map((k) => ({ keys: [k] })));
  }

  /** True while an ultimate's cutscene fills the whole picture. */
  get scene() { const u = this.state && ultOf(this.state); return !!u?.mv.cutscene && u.fr > u.mv.lead! && u.fr <= u.mv.cutscene; }

  private next() {
    this.runs++;
    if (this.acts.length > 1) { this.act = this.acts[this.runs % this.acts.length]; this.gap = this.measure(); }
    this.begin();
  }

  /** An ultimate is on: the frame of its music, or null. Only the first time it is shown. */
  get music(): [number, string] | null {
    const u = this.runs ? null : ultOf(this.state);
    return u?.mv.cutscene && u.fr <= u.mv.cutscene ? [(u.fr - 1 - u.mv.lead!) / 60, u.id] : null;
  }

  private begin() {
    this.set(this.gap);
    this.fx.clear();
    this.r.reset(this.state);
    this.r.still = this.aim();
  }

  /** Both on their marks, `gap` apart. */
  private set(gap: number) {
    const s = createGame({ stage: FLAT, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: this.char, color: this.color }, { char: this.foe, color: (this.color + 1) % 4 }] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    Object.assign(a, { x: -gap / 2, facing: 1, guts: 2, weapon: this.act.weapon ?? 0, ammo: 6, ult: this.act.keys[0] === '5' && !this.act.weapon });
    Object.assign(v, { x: gap / 2, facing: -1, guts: 0 });
    this.state = s;
    this.t = this.pressed = this.rest = 0;
    this.armed = true;
    this.last = [-1, 0];
  }

  /** How far apart they have to stand for it to work: tried out before anybody looks. */
  private measure() {
    const first = this.act.keys[0], mv = ROSTER[this.char].moves[`m${first}`];
    const gaps = first === 'dash J' ? [170, 130, 210] : mv?.projectile || first === '5' ? [130, 90, 60, 40, 30, 170] : mv ? [62, 46, 34, 24, 90] : [46, 34, 62, 80, 110, 24];
    for (const gap of this.act.keys.length > 1 ? [30, 40, 24, 50] : gaps) {
      this.set(gap);
      const v = this.state.fighters[1];
      for (let i = 0; i < 260; i++) {
        step(this.state, this.inputs(), null);
        this.t++;
        if (v.percent > 0 && this.pressed >= this.act.keys.length) return gap;
      }
    }
    return 46;
  }

  /** What the two of them press on this frame. */
  private inputs(): [number, number] {
    const { t, act, state } = this, [a] = state.fighters, at = t - 24;
    if (at < 0) return [0, 0];
    if (!this.pressed) {
      const first = act.keys[0];
      if (first === 'dash J') { if (at === 14) this.pressed = 1; return [at === 0 || (at >= 3 && at < 14) ? IN_RIGHT : at === 14 ? IN_RIGHT | IN_ATTACK : 0, 0]; }
      if (first === 'jump J') { if (at === 15) this.pressed = 1; return [at < 6 ? IN_JUMP : at === 15 ? IN_ATTACK : 0, at < 6 ? IN_JUMP : 0]; }
      if (first === 'jump S+J') { if (at === 20) this.pressed = 1; return [at < 9 ? IN_JUMP : at === 20 ? KEYS['S+J'] : 0, 0]; }
      this.pressed = 1;
      const counter = ROSTER[this.char].moves[`m${first}`]?.counter;
      this.rest = counter ? -1 : 0;
      return [KEYS[first] ?? 0, 0];
    }
    if (this.rest === -1 && a.state === ST.ATTACK && a.moveFrame > 1) { this.rest = 0; return [0, IN_ATTACK]; } // somebody has to walk into it
    if (a.moveFrame < this.last[1] || a.move !== this.last[0]) this.armed = true;
    this.last = [a.move, a.moveFrame];
    if (this.pressed < act.keys.length && this.armed && a.state === ST.ATTACK && a.moveHit) { this.armed = false; return [KEYS[act.keys[this.pressed++]] ?? 0, 0]; }
    return [0, 0];
  }

  private tick() {
    const s = this.state, [a, v] = s.fighters, events: SimEvent[] = [];
    step(s, this.inputs(), events);
    this.t++;
    for (const e of events) if (e.kind !== 'ko') this.fx.handle(e, s, this.r);
    if (!this.runs) this.hear(events);
    const cam = this.r.still!, to = this.aim(), k = this.t < 24 ? 0.12 : 0.09;
    this.r.still = { x: cam.x + (to.x - cam.x) * k, y: cam.y + (to.y - cam.y) * k, zoom: cam.zoom + (to.zoom - cam.zoom) * 0.06 };
    this.r.update(s);
    this.fx.update(s);
    // Everything pressed and everybody back on their feet: once more.
    if (this.t > 30 && this.pressed >= this.act.keys.length && a.state !== ST.ATTACK && (v.grounded || v.state === ST.DEAD || v.state === ST.RESPAWN) && !s.projectiles.length) this.rest++; else if (this.rest > 0) this.rest = 0;
    if (this.rest > 34 || this.t > 1700 || v.state === ST.RESPAWN) this.next();
  }

  private aim() {
    const [a, v] = this.state.fighters, far = Math.abs(a.x - v.x), tall = Math.max(0, -Math.min(a.y, v.y)), wide = Math.max(this.wide, far + 260, (tall + 190) * (this.r.W / this.r.H));
    const zoom = this.r.W / this.r.scale / Math.min(1100, wide), high = this.r.H / this.r.scale / zoom;
    return { x: (a.x + v.x) / 2, y: Math.max(-tall / 2 - 40, 0) - high * 0.32 - (tall > 60 ? tall * 0.28 : 0), zoom };
  }

  /** The fighter's own place instead of a map, with something to stand on. */
  private place = (c: Ctx, W: number, H: number) => {
    const { r } = this, [deep, mid] = colorsOf(this.char), [, y] = r.toScreen(0, 0), slide = r.cam.x * 0.25 * r.scale;
    c.save();
    c.translate(-slide, 0);
    if (!backdrop(c, ROSTER[this.char].id, W * 1.4, H, 0)) { c.fillStyle = gradient(c, 0, H, darken(deep, 0.5), deep, darken(deep, 0.4)); c.fillRect(-W, 0, W * 3, H); }
    c.restore();
    c.fillStyle = 'rgba(6,3,14,0.42)'; c.fillRect(0, 0, W, H);
    c.fillStyle = gradient(c, y, y + H * 0.5, darken(deep, 0.5), '#07040d'); c.fillRect(0, y, W, H - y);
    c.fillStyle = mid; c.globalAlpha = 0.75; c.fillRect(0, y - 1, W, Math.max(1.5, H * 0.006)); c.globalAlpha = 1;
  };

  /** Moves on by `steps` frames and draws. `w` x `h` in pixels. */
  draw(steps: number, w: number, h: number) {
    if (!this.state) return;
    if (this.canvas.width !== w || this.canvas.height !== h) { this.r = new Renderer(this.canvas, [w, h]); this.begin(); }
    for (let i = 0; i < steps; i++) this.tick();
    apart(() => this.r.draw(this.state, { fx: this.fx, hud: null, debug: null, place: this.place }));
  }
}
