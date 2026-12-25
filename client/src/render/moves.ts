// What the moves look like while they are used: fire, stone, wind, lightning, starlight and thread. The things they leave behind are in effects.ts.
import { CLONE_STAY, IN_LEFT, IN_RIGHT, ST, STRUNG } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { heldBy, markOn } from '../sim/sim';
import { strung } from '../sim/combat';
import type { Fighter, GameState, MoveDef, Projectile } from '../sim/types';
import { ARMORY, drawArm } from './armory';
import type { Rack } from './arsen';
import { LIME, MIST } from './sen';
import { NIGHTFALL, worn } from './nightfall';
import { AFTERGLOW, SHADE } from './vesper';
import { ARSENAL } from './arsenal';
import { arcsOf, poke, sweep, trail } from './arcs';
import { actor, blot, claws, crescent, cut, inkOf, rays, wave } from './cinema';
import { canvas, glow as halo } from './downpour';
import { dagger, EMBER, glyph, INK, puff, PUFF, RAGGED } from './jun';
import { burn, streams, tufts, walls } from './fire';
import { flare, FIST_SPRITE, SPEED } from './kj';
import { solvePose } from './figure';
import { ANIMS, HELD, type Pose } from './poses';
import { bolt, clamp01, DASH, easeOut, ELEMENT, GRAVITY, hash, shine as glow, silhouette, smear, thread, twinkle, web } from './powers';
import { CYAN as COLD, FIRE as BLAZE, HEAT, ICE, NIGHT, PALE as WARMTH, SPARK, surge } from './shinji';
import { held as breathHeld, ripples, STILLWATER } from './stillwater';
import { beam, boom, boulder, CLOUDLET, CRUSH, CYAN, DISCHARGE, FIRE, FIREBALL, fireball, firebird, fork, glove, GOLD, GREEN, JETS, lick, PINK, STAR, STARBURST, SUN, VIOLET, WHITE } from './sets';

type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;

export interface Cast {
  f: Fighter;
  mv: MoveDef;
  fr: number; // move frame
  on: number; // frames since it can hit; negative while winding up. Stands still in a hit pause
  since: number; // the same, but it goes on during the pause: for everything that only flashes
  wind: number; // 0..1 through the windup
  fade: number; // 1 until it stops hitting, then down to 0
  held: Fighter | null;
  time: number;
  rack?: Rack; // Arsen's, Sen's and Vesper's: where their weapons are
}
/** Drawn at the fighter's feet with +x the way he faces, behind him and in front of him. */
export type Power = { back?: (c: Ctx, p: Cast) => void; front?: (c: Ctx, p: Cast) => void };
type Draw = (c: Ctx, p: Cast) => void;

const all = (...parts: Draw[]): Draw => (c, p) => { for (const d of parts) d(c, p); };
/** Gathers in front of him and goes off behind everybody, or nobody could see who hit whom. */
const burst = (d: Draw): Power => ({ front: (c, p) => { if (p.on < 0) d(c, p); }, back: (c, p) => { if (p.on >= 0) d(c, p); } });
/** The flash of a finisher is gone after this many frames, pause or not. */
const FLASH = 12;
/** The path a fist or foot takes: a crescent around (x, y) from one angle to the other, there for a moment after the hit. */
const swing = (id: string, x: number, y: number, r: number, from: number, to: number, w: number, late = 0): Draw => (c, { on, time }) => {
  const n = on - late;
  if (n >= -1 && n < 9) sweep(c, id, x, y, r, from, to, w, easeOut((n + 2) / 4), clamp01((n - 1) / 8), time);
};
/** A straight blow, as long as the arm. */
const jab = (id: string, y: number, far = 46, w = 9, late = 0): Draw => (c, { f, on, time }) => {
  const n = on - late;
  if (n >= -1 && n <= 8) poke(c, id, y, far, w, 1 - clamp01((n - 1) / 7), time, f.move + late);
};
const BLASTS: Record<string, (() => HTMLCanvasElement)[]> = { ace: FIREBALL, brick: CRUSH, volt: DISCHARGE, comet: STARBURST };
/** A little burst where it lands. */
const pop = (id: string, x: number, y: number, r: number, frames = 10, late = 0): Draw => (c, { on, f }) => boom(c, BLASTS[id], x, y, r, (on - late + 1) / frames, f.moveFrame * 0.03 + f.move);
const line = (c: Ctx, color: string, w: number, ...pts: [number, number][]) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (const p of pts) c.lineTo(...p); c.stroke(); };
const toHeld = ({ f, held }: Cast): [number, number] => [(held!.x - f.x) * f.facing, held!.y - f.y - 34];
/** Flashes that belong to the blows of a throw: how many frames ago the last one was, or -1. */
const since = (fr: number, blows: number[]) => { const at = blows.filter((b) => b <= fr).pop(); return at === undefined ? -1 : fr - at; };

// ---------- Ace ----------

/** The bird itself carries him up. */
const phoenix: Draw = (c, { on, fade, time, wind }) => {
  c.save();
  c.globalAlpha *= on < 0 ? wind : fade;
  halo(c, FIRE, 4, -44, 150, 0.9);
  c.save(); c.translate(4, -30); c.rotate(Math.PI / 2); beam(c, JETS.fire, 6, 0, on < 0 ? 20 : 40 + 110 * fade, 30, time); c.restore();
  firebird(c, 4, -46, on < 0 ? 0.16 + 0.14 * wind : 0.36 + 0.05 * easeOut(on / 6), -1.32, time, ELEMENT.ace);
  c.restore();
};
/** Running into the grab: he drags the fire along. */
const kindle: Draw = (c, { on, fade, wind, time }) => {
  const k = on < 0 ? wind : fade;
  halo(c, FIRE, 10, -36, 70 * k, 0.8);
  c.save(); c.translate(6, -38); c.scale(-1, 1); beam(c, JETS.fire, -14, 0, 20 + 74 * k, 19 * k, time); c.restore();
  if (on < 0) return;
  sweep(c, 'ace', 6, -40, 46, 1.9, -1.2, 20, easeOut((on + 2) / 5), 1 - fade, time);
};
/** The two of them inside a ball of fire on the way down. */
const fallingStar: Draw = (c, { f, fr, time }) => {
  if (fr > 27) return;
  const heat = clamp01((fr - 2) / 10), down = f.vy >= 0 && fr > 12, r = 40 + 26 * heat;
  halo(c, FIRE, 14, -34, r * 2.6, heat);
  c.save(); c.translate(14, -36); c.rotate(down ? -Math.PI / 2 : Math.PI / 2); beam(c, JETS.fire, -r * 0.5, 0, r * (down ? 5 : 2.6) * heat, r * 0.92, time); c.restore();
  if (down) { c.save(); c.globalAlpha *= 0.92; fireball(c, 14, -34, r * 0.9, time); c.restore(); }
};
const fireRing = (front: boolean): Draw => (c, { f, on, fade, wind, time }) => {
  const k = on < 0 ? wind : fade, r = on < 0 ? 18 + wind * 22 : 40 + 16 * easeOut((on + 1) / 5), size = on < 0 ? 5 + wind * 6 : 17 * fade;
  if (!front) {
    halo(c, FIRE, 2, -36, 110, 0.7 * k);
    // While he can still counter, there is more than one of him.
    if (on < 0) for (const s of [-1, 1]) silhouette(c, ROSTER[f.char].body, DASH, s * (14 + 30 * wind) + Math.sin(time * 1.9) * 2, 0, s, ELEMENT.ace[1], 0.3 + 0.35 * hash(Math.floor(time / 5) + s));
  }
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * TAU + time * 0.16;
    if (Math.sin(a) > 0 === front) lick(c, 2 + Math.cos(a) * r, -28 + Math.sin(a) * r * 0.4, size * (0.95 + 0.5 * hash(i)), -Math.PI / 2 - Math.cos(a + 0.6) * 0.5, time + i * 3, 3.4);
  }
  if (on >= 0 && front) for (const [turn, w] of [[0, 26], [Math.PI, 20]]) sweep(c, 'ace', 2, -36, 62, turn - 1.4 + on * 0.5, turn + 1.4 + on * 0.5, w, 1, 1 - fade, time);
};
const sunCannon: Draw = (c, { on, since, fade, wind, mv, time }) => {
  if (on < 0) { // a sun of his own, held at his hip
    const r = 6 + wind * 17 + Math.sin(time) * 1.5, [x, y] = [-15, -35];
    halo(c, FIRE, x, y, r * 5, 0.9);
    c.save(); c.globalAlpha *= 0.55 * wind; rays(c, x, y, ELEMENT.ace[1], Math.floor(time / 5), 100 - 30 * wind); c.restore();
    for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + time * 0.16, d = r + 40 * (1 - ((time * 0.07 + i / 8) % 1)); lick(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 4.6, a, time + i, 3); }
    c.save(); c.translate(x, y); c.rotate(time * 0.15); c.drawImage(SUN(), -r, -r, r * 2, r * 2); c.restore();
    return;
  }
  const len = 150 * easeOut((on + 1) / 3), w = on < mv.active ? 33 + Math.sin(time * 1.7) * 3 : 33 * fade * fade;
  if (w < 1) return;
  halo(c, FIRE, 40, -38, 130 * fade, 0.9);
  beam(c, JETS.fire, 16, -38, len + 40, w, time);
  c.save(); c.globalAlpha *= 0.85; beam(c, JETS.fire, 20, -38, len + 20, w * 0.45, time * 1.7); c.restore();
  for (const [i, d] of [0, 26, 52].entries()) { const k = ((on * 0.09 + i / 3) % 1); c.save(); c.globalAlpha *= (1 - k) * fade; c.strokeStyle = i % 2 ? '#ffffff' : ELEMENT.ace[2]; c.lineWidth = 3.4; c.beginPath(); c.ellipse(36 + d + k * 34, -38, 7 + 5 * k, w * (1.1 + 0.55 * k), 0, 0, TAU); c.stroke(); c.restore(); }
  if (since < FLASH) flare(c, 24, -38, 16 * (1 - since / FLASH), 130 + since * 14, '255,190,90');
};

/** Where it ends, everything burns. Behind the one it hits. */
const sunCannonEnd: Draw = (c, { on, fade, mv, time }) => {
  if (on < 0 || fade < 0.1) return;
  const x = 24 + 150 * easeOut((on + 1) / 3), r = (62 + 7 * Math.sin(time)) * fade;
  halo(c, FIRE, x, -38, 170 * fade, 1);
  fireball(c, x, -38, r * 0.9, time);
};

// ---------- Brick ----------

/** A small black hole, and the light that goes round it. */
function hole(c: Ctx, x: number, y: number, r: number, time: number, a: number) {
  c.save();
  c.globalAlpha *= a;
  halo(c, VIOLET, x, y, r * 4, 1);
  c.save(); c.globalAlpha *= 0.7; rays(c, x, y, GRAVITY[1], Math.floor(time / 5), r * 3.2); c.restore();
  const ring = (from: number) => { for (const [col, w] of [[GRAVITY[0], 0.5], [GRAVITY[1], 0.28], [GRAVITY[2], 0.1]] as const) { c.strokeStyle = col; c.lineWidth = r * w; c.beginPath(); c.ellipse(x, y, r * 1.75, r * 0.5, -0.32, from, from + Math.PI); c.stroke(); } };
  ring(Math.PI);
  c.fillStyle = '#08030f'; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.strokeStyle = GRAVITY[2]; c.lineWidth = r * 0.09; c.stroke();
  ring(0);
  c.restore();
}
/** Stones going round somebody, behind them or in front. */
const orbit = (c: Ctx, x: number, y: number, r: number, time: number, front: boolean, n = 6, size = 8) => { for (let i = 0; i < n; i++) { const a = (i / n) * TAU + time * 0.12; if (Math.sin(a) > 0 === front) boulder(c, i, x + Math.cos(a) * r, y + Math.sin(a) * r * 0.36 + Math.sin(i * 2.1) * r * 0.4, size * (0.7 + 0.7 * hash(i)), time * 0.08 + i); } };
const gripReach: Draw = (c, { on, wind, fade, time }) => {
  const far = on < 0 ? 34 + wind * wind * 92 : 126, a = on < 0 ? wind : fade;
  c.save();
  c.globalAlpha *= a;
  for (let i = 0; i < 12; i++) { // the air is pulled out of the way
    const k = (time * 0.06 + hash(i)) % 1, off = (hash(i + 5) - 0.5) * 70, x = 30 + (far - 30) * k;
    cut(c, x, -44 + off * (1 - k), -off * 0.004, 1 + 2 * k, 1, [GRAVITY[i % 3]], 9 + 18 * k);
  }
  c.restore();
  hole(c, far, -42, 8 + 9 * a, time, a);
  orbit(c, far, -42, 34, time, true, 5, 6 * a);
};
const gripHold = (front: boolean): Draw => (c, p) => {
  if (!p.held) return;
  const [x, y] = toHeld(p), { time, fr } = p, k = clamp01(fr / 6);
  if (!front) {
    halo(c, VIOLET, x, y, 130, 0.9 * k);
    c.save(); c.globalAlpha *= 0.5; rays(c, x, y, GRAVITY[1], Math.floor(time / 5), 150); c.restore();
    orbit(c, x, y, 50, time, false, 9, 11 * k);
    return;
  }
  line(c, GRAVITY[1], 4, [22, -60], [x, y]); line(c, GRAVITY[2], 1.6, [22, -60], [x, y]);
  hole(c, 26, -62, 7, time, k);
  for (let i = 0; i < 3; i++) { const q = 1 - ((time * 0.05 + i / 3) % 1); c.save(); c.globalAlpha *= (1 - q) * 0.9; wave(c, x, y, 24 + 58 * q, 3, GRAVITY[1 + (i % 2)], 0.62, 0.3); c.restore(); }
  orbit(c, x, y, 50, time, true, 9, 11 * k);
};
const meteor: Draw = (c, { f, on, wind, time }) => {
  if (on >= 0) return; // the rest is the explosion in effects.ts
  const t = clamp01((wind - 0.2) / 0.8) ** 2;
  c.save(); // where it will land
  c.globalAlpha *= f.grounded ? 0.45 + 0.45 * wind : 0;
  for (const [col, r] of [['#2a0c08', 1], ['#ff4a1c', 0.86]] as const) { c.fillStyle = c.strokeStyle = col; c.lineWidth = 3; c.beginPath(); c.ellipse(58, -1, (18 + 46 * t) * r, (5 + 8 * t) * r, 0, 0, TAU); if (r === 1) c.fill(); else c.stroke(); }
  c.restore();
  if (!t) return;
  const [x, y] = [58 - 250 * (1 - t), -34 - 510 * (1 - t)], ang = Math.atan2(-510, -250);
  halo(c, FIRE, x, y, 190, 1);
  c.save(); c.translate(x, y); c.rotate(ang); beam(c, JETS.fire, -30, 0, 250, 46, time); c.restore();
  fireball(c, x, y, 40, time);
  boulder(c, 1, x, y, 38, time * 0.16);
  halo(c, FIRE, x + 16, y + 22, 40, 0.9);
};
const stonePop: Draw = (c, { f, on, fade }) => {
  if (on < 0) return;
  const h = easeOut((on + 1) / 4);
  if (!f.grounded) return boulder(c, 2, 25, -26 - 34 * h, 19 * fade, on * 0.2);
  for (const [i, x, r, up] of [[0, 27, 19, 48], [1, 13, 13, 24], [2, 42, 12, 26]]) boulder(c, i, x, r - up * h * fade, r * Math.min(1, fade + 0.4), i + on * 0.04);
};
/** A blow with a rock around it: chips and dust fly on. */
const knock = (x: number, y: number): Draw => (c, { on }) => {
  if (on < 0 || on > 9) return;
  const k = on / 9;
  for (let i = 0; i < 6; i++) { const a = (hash(i) - 0.5) * 1.8, d = 40 * easeOut(k); boulder(c, i, x + Math.cos(a) * d, y + Math.sin(a) * d + 16 * k * k, 5.5 * (1 - k), on * 0.3 + i); }
};

// ---------- Zip ----------

const cyclone = (front: boolean): Draw => (c, { f, on, wind, fade, time }) => {
  const open = on < 0 ? wind * 0.7 : fade;
  c.save();
  if (!front) {
    halo(c, GREEN, 0, -40, 130 * open, 0.55);
    for (let i = 0; i < 3; i++) { const a = time * 0.5 + (i / 3) * TAU; if (Math.sin(a) < 0.2) silhouette(c, ROSTER[f.char].body, DASH, Math.cos(a) * 34 * open, 6 - i * 9, Math.sin(a) > 0 ? 1 : -1, ELEMENT.zip[0], 0.6 * open); }
  }
  for (let i = 0; i < 10; i++) {
    const y = 16 - i * 12.5, r = (12 + i * 6.4) * open, x = Math.sin(time * 0.35 + i * 0.6) * (10 - i) * 0.9, a = time * 0.6 + i * 1.3;
    c.save();
    c.translate(x, y); c.scale(1, 0.3); c.globalAlpha *= 0.92 * open;
    crescent(c, 0, 0, r, (front ? 0 : Math.PI) + (a % 0.7), (front ? 0 : Math.PI) + 2.4 + (a % 0.7), 9 + i * 2.4, 1, 0, [ELEMENT.zip[0], ELEMENT.zip[1], '#ffffff']);
    c.restore();
  }
  if (front) for (let i = 0; i < 9; i++) { const a = time * 0.42 + i * 2.4, h = (time * 0.03 + hash(i)) % 1, r = (16 + h * 62) * open; c.save(); c.globalAlpha *= open; cut(c, Math.cos(a) * r, 10 - h * 118 + Math.sin(a) * r * 0.3, -0.2, 2.2, 1, ['#ffffff'], 11); c.restore(); }
  c.restore();
};
/** The step itself is over before anyone sees it. What is left is the line he took. */
const flashStep: Draw = (c, { on, fade }) => {
  if (on < 0) return;
  const k = clamp01(1 - on / 12);
  cut(c, 4, -36, -0.16, 15 * k, 1, [ELEMENT.zip[0], ELEMENT.zip[1], '#ffffff'], 170);
  sweep(c, 'zip', 6, -38, 54, -2.3, 1.1, 24, easeOut((on + 2) / 4), 1 - Math.min(fade, k), on * 2);
};
/** Night around the two of them, and a cut from each side. */
const DANCE = [5, 9, 13, 17, 21];
const night: Draw = (c, p) => {
  if (!p.held) return;
  const [x, y] = toHeld(p);
  c.save(); c.globalAlpha *= 0.62 * clamp01(p.fr / 4); c.drawImage(DUSK(), x - 150, y - 150, 300, 300); c.restore();
};
const dance: Draw = (c, p) => {
  const n = since(p.fr, DANCE);
  if (n < 0 || n > 8 || !(p.held || p.fr > 20)) return;
  const i = DANCE.findIndex((d) => d === p.fr - n), [x, y] = p.held ? toHeld(p) : [30, -46], k = n / 8, last = i === 4;
  if (last) for (const a of [-0.7, 0.7]) cut(c, x, y, a, 15, 1 - k, ELEMENT.zip, 200);
  sweep(c, 'zip', x - (i % 2 ? -10 : 10), y, 50 + i * 4, i % 2 ? 4.4 : -1.3, i % 2 ? 1.5 : 1.7, 24, easeOut((n + 2) / 4), k, p.time);
  if (n < 2) twinkle(c, x, y, 34, 0.4 + i, '#ffffff');
};
/** Three copies of him rush through, one per hit; then he goes himself. */
const shadows: Draw = (c, { f, on, fr, wind }) => {
  const b = ROSTER[f.char].body;
  for (let i = 0; i < 3; i++) {
    const t = (fr - (9 + i * 3) + 5) / 10; // passes through the target on its hit
    if (on < 0) silhouette(c, b, DASH, -26 - i * 15 * wind, 0, 1, ELEMENT.zip[0], 0.7 * wind);
    if (t <= 0 || t >= 1.5) continue;
    const x = -44 + 170 * t, y = [-4, -26, 12][i] * Math.sin(Math.min(1, t) * Math.PI);
    if (t < 1) for (let k = 4; k >= 0; k--) silhouette(c, b, DASH, x - k * 14, y, 1, k ? ELEMENT.zip[1] : '#120a30', k ? 0.36 - k * 0.07 : 0.95);
    if (t > 0.35) cut(c, 38, -34, [0.5, -0.62, 0.08][i], 12, clamp01((1.5 - t) / 1.1), [ELEMENT.zip[0], ELEMENT.zip[1], '#ffffff'], 135);
  }
  if (on > 9) {
    const k = clamp01((on - 9) / 13);
    cut(c, 46, -36, -0.3, 26, 1 - k, ELEMENT.zip, 230);
    sweep(c, 'zip', 16, -36, 76, -2.2, 1.2, 40, easeOut((on - 8) / 3), k, on * 2);
  }
};
const DUSK = (() => { let cv: HTMLCanvasElement | undefined; return () => { if (!cv) { const [made, c] = canvas(128, 128), g = c.createRadialGradient(64, 64, 10, 64, 64, 64); g.addColorStop(0, 'rgba(14,6,44,1)'); g.addColorStop(0.7, 'rgba(14,6,44,0.75)'); g.addColorStop(1, 'rgba(14,6,44,0)'); c.fillStyle = g; c.fillRect(0, 0, 128, 128); cv = made; } return cv; }; })();

// ---------- Volt ----------

const jolts = (c: Ctx, x: number, y: number, r: number, n: number, time: number, w = 5) => { const s = Math.floor(time / 5) * 7; for (let i = 0; i < n; i++) { const a = hash(s + i * 5) * TAU, d = r * (0.6 + 0.5 * hash(s + i)); fork(c, x + Math.cos(a) * r * 0.15, y + Math.sin(a) * r * 0.15, x + Math.cos(a) * d, y + Math.sin(a) * d, w, s + i * 3); } };
const lash: Draw = (c, { on, wind, fade, time }) => {
  const seed = Math.floor(time / 5) * 11;
  if (on < 0) { // whirling over his head before it cracks
    const a = -2.8 + wind * 9;
    halo(c, CYAN, -8, -74, 60 * wind, 0.8);
    fork(c, -10, -72, -10 + Math.cos(a) * 62, -72 + Math.sin(a) * 24, 5 + 3 * wind, seed);
    sweep(c, 'volt', -10, -72, 60, a - 1.9, a, 14, 1, 0, time);
    return;
  }
  const len = 84 * easeOut((on + 1) / 2) * fade;
  for (let i = 0; i < 3; i++) fork(c, 22, -42, 24 + len, -36 + (i - 1) * 5, 13 * fade + 2, seed + i * 5);
  halo(c, CYAN, 24 + len, -36, 80 * fade, 1); boom(c, DISCHARGE, 24 + len, -36, 44, (on + 1) / 12, on * 0.1);
};
const lashHold: Draw = (c, p) => {
  if (!p.held) return;
  const [x, y] = toHeld(p), n = since(p.fr, [10, 14, 18, 21]), hot = n >= 0 && n < 3, seed = Math.floor(p.time / 2) * 11;
  for (let i = 0; i < 2; i++) fork(c, 20, -42, x, y + i * 6, hot ? 13 : 8, seed + i);
  halo(c, CYAN, x, y, hot ? 150 : 70, 1);
  if (hot) { c.save(); c.globalAlpha *= 0.8; rays(c, x, y, ELEMENT.volt[1], seed, 170); c.restore(); boom(c, DISCHARGE, x, y, 66, (n + 1) / 9, seed); }
  jolts(c, x, y, hot ? 86 : 44, hot ? 8 : 4, p.time, hot ? 8 : 4);
};
const dome: Draw = (c, { on, wind, fade, time }) => {
  if (on > 2) return; // he has blinked away
  const r = on < 0 ? 22 * wind : 62;
  halo(c, CYAN, 2, -34, r * 2.4, on < 0 ? wind : fade);
  if (on >= 0) { boom(c, DISCHARGE, 2, -34, 66, (on + 1) / 9); for (const k of [0.7, 1]) wave(c, 2, -34, r * k * (0.7 + on * 0.18), 4, k === 1 ? '#ffffff' : ELEMENT.volt[1]); }
  jolts(c, 2, -34, r * 1.25, on < 0 ? 5 : 10, time, on < 0 ? 4 : 8);
};
const stormCall: Draw = (c, { on, wind, time }) => {
  if (on >= 0) return; // the strike itself is in effects.ts
  const seed = Math.floor(time / 5) * 17, w = easeOut(wind * 1.4);
  halo(c, CYAN, 56, -226, 150 * w, 0.35 + 0.65 * hash(seed));
  c.save(); c.globalAlpha *= Math.min(1, w * 1.4);
  c.drawImage(CLOUDLET(), 56 - 118 * w, -290 + 14 * (1 - w), 236 * w, 118 * w);
  c.drawImage(CLOUDLET(), 56 - 60 * w + Math.sin(time * 0.1) * 5, -262, 150 * w, 74 * w);
  c.restore();
  if (wind > 0.35) for (let i = 0; i < 2; i++) fork(c, 56 + (hash(seed + i) - 0.5) * 130, -226, 56 + (hash(seed + i + 5) - 0.5) * 60, -226 + 70 * wind, 6, seed + i * 3);
  fork(c, 14, -92, 50, -214, 5 + wind * 5, seed + 3);
  for (const k of [1, 0.6]) wave(c, 56, -1, (46 - 26 * wind) * k + 4, 3, ELEMENT.volt[1], 0.22);
};
const charge: Draw = (c, { on, wind, time }) => {
  if (on >= 0) return;
  orb(c, -24 + 40 * wind ** 4, -62 - 8 * wind, 4 + 11 * wind, time);
};
/** A ball of lightning: Volt Ball in his hand and in the air. */
export function orb(c: Ctx, x: number, y: number, r: number, time: number) {
  halo(c, CYAN, x, y, r * 4, 1);
  jolts(c, x, y, r * 2.7, 5, time, r * 0.4);
  c.save(); c.translate(x, y);
  for (const [turn, k] of [[0.3, 1.7], [-0.44, 1.35]]) { c.rotate(time * turn); c.drawImage(DISCHARGE[0](), -r * k, -r * k, r * k * 2, r * k * 2); }
  c.restore();
  halo(c, WHITE, x, y, r * 1.5, 1);
}

// ---------- Comet ----------

const star = (c: Ctx, x: number, y: number, r: number, time: number) => { c.save(); c.translate(x, y); for (const [turn, a] of [[0.05, 1], [-0.12, 0.5]]) { c.rotate(time * turn); c.globalAlpha *= a; c.drawImage(STAR(), -r, -r, r * 2, r * 2); } c.restore(); };
/** He is the head of a shooting star, and its tail is as long as he is fast. */
const shootingStar: Draw = (c, { f, on, fade, wind, time }) => {
  if (on < 0) { halo(c, PINK, 0, -20, 60 + 70 * wind, wind); return; }
  const back = Math.atan2(-f.vy, -f.vx * f.facing), [ca, sa] = [Math.cos(back), Math.sin(back)];
  halo(c, PINK, 6, -36, 160 * fade, 0.9);
  c.save(); c.translate(6, -36); c.rotate(back);
  beam(c, JETS.light, -34, 0, 60 + 150 * fade, 34 * fade, time);
  crescent(c, -4, 0, 44, Math.PI - 1.35, Math.PI + 1.35, 20, 1, 1 - fade, [ELEMENT.comet[1], '#ffffff']); // the air piles up in front of him
  c.restore();
  for (let i = 0; i < 10; i++) {
    const k = (time * 0.05 + i / 10) % 1, d = 24 + k * 190, off = (hash(i) - 0.5) * 66 * (0.4 + k);
    twinkle(c, 6 + ca * d - sa * off, -36 + sa * d + ca * off, 11 * (1 - k) * fade, time * 0.1 + i, i % 2 ? ELEMENT.comet[1] : '#ffffff');
  }
};
const stardash: Draw = (c, { on, fade, wind, time }) => {
  const k = on < 0 ? wind : fade;
  halo(c, PINK, 6, -36, 90 * k, 0.8);
  c.save(); c.translate(8, -38); c.scale(-1, 1); beam(c, JETS.light, -12, 0, 24 + 76 * k, 17 * k, time); c.restore();
};
/** The kick, the empty air where he was, and the light that comes down with his fists. */
const hammer: Draw = (c, p) => {
  const { fr, time } = p;
  if (fr >= 4 && fr < 12) sweep(c, 'comet', 6, -36, 58, 1.5, -1.7, 30, easeOut((fr - 2) / 3), clamp01((fr - 6) / 6), time);
  if (fr < 12 || fr > 26) return;
  const down = clamp01((fr - 17) / 5), r = 10 + clamp01((fr - 11) / 6) * 18;
  if (p.held && down) { // a column of light drives them into the ground
    const [x, y] = toHeld(p);
    halo(c, PINK, x, y, 130, 1);
    c.save(); c.translate(x, y + 26); c.rotate(-Math.PI / 2); beam(c, JETS.light, -10, 0, 60 + 200 * down, 40, time); c.restore();
  }
  const [x, y] = [30 * down, -98 + 76 * down];
  halo(c, PINK, x, y, r * 4, 1);
  star(c, x, y, r, time);
  twinkle(c, x, y, r * 2.8, time * 0.1, '#ffffff');
  if (down) sweep(c, 'comet', -4, -52, 66, -2.1, 0.9, 32, down, clamp01((fr - 21) / 6), time);
};
/** A ring of light he shoots through. */
const barrage: Draw = (c, { mv, fr, on, fade, time }) => {
  const k = on < 0 ? easeOut(fr / 7) : fade, [x, y] = [40, -43];
  c.save();
  c.globalAlpha *= k;
  halo(c, PINK, x, y, 90, 0.8);
  for (const [r, w, col] of [[38, 3.4, ELEMENT.comet[0]], [33, 1.4, '#ffffff'], [23, 2, ELEMENT.comet[1]]] as const) { c.strokeStyle = col; c.lineWidth = w; c.beginPath(); c.ellipse(x, y, r * 0.34 * k, r * k, 0, 0, TAU); c.stroke(); }
  c.save(); c.translate(x, y); c.scale(0.34, 1); c.strokeStyle = '#ffffff'; c.lineWidth = 2.4; c.beginPath(); for (let i = 0; i <= 5; i++) { const a = time * 0.06 + i * TAU * 0.4; c.lineTo(Math.cos(a) * 32 * k, Math.sin(a) * 32 * k); } c.stroke(); c.restore();
  c.restore();
  for (const [i, [at]] of mv.projectile!.volley!.entries()) { const q = (fr - at) / 7; if (q >= 0 && q < 1) { boom(c, STARBURST, x + 6, y + (i % 2 ? -5 : 4), 40, q, i); twinkle(c, x + 6, y, 44 * (1 - q), time * 0.2 + i, '#ffffff'); } }
};
/** A star between his hands that swells for as long as he holds it. */
const supernova: Draw = (c, { f, on, since, wind, fade, mv, time }) => {
  const full = f.charge / mv.charge!.max, [, gold, white] = ELEMENT.comet;
  if (on < 0) {
    const r = 6 + wind * 11 + full * 27 + Math.sin(time * 0.9) * (1 + full * 2), [x, y] = [30 + full * 12, -44 - full * 8];
    halo(c, PINK, x, y, r * 5, 1);
    c.save(); c.globalAlpha *= 0.35 + 0.5 * full; rays(c, x, y, gold, Math.floor(time / 5), 90 + 90 * full); c.restore();
    for (let i = 0; i < 10 + Math.round(full * 14); i++) { // light falls in from all around
      const k = 1 - ((time * (0.035 + full * 0.03) + hash(i)) % 1), a = hash(i + 9) * TAU + (1 - k) * 0.7, d = r + k * (50 + full * 100);
      c.save(); c.globalAlpha *= 1 - k; cut(c, x + Math.cos(a) * d, y + Math.sin(a) * d, a, 1.2 + full * 1.4, 1, [i % 3 ? gold : white], 8 + 14 * full); c.restore();
    }
    star(c, x, y, r, time);
    halo(c, WHITE, x, y, r * 0.9, 1);
    twinkle(c, x, y, r * (2 + full * 0.7), time * 0.06, white);
    if (full) for (let i = 0; i < 2; i++) wave(c, x, y, r * (1.6 + i * 0.35), 2.4, i ? white : gold, 0.28, time * (i ? -0.05 : 0.07) + i);
    return;
  }
  if (fade < 0.05) return;
  const power = 1 + mv.charge!.power * full, r = 62 * power, [x, y] = [58 * power, -40], k = clamp01((on + 1) / (mv.active + 14));
  halo(c, PINK, x, y, r * 2.6 * fade, 1);
  for (let i = 0; i < 5; i++) { const a = i * 1.26 + full; boom(c, STARBURST, x + Math.cos(a) * r * 0.5 * k, y + Math.sin(a) * r * 0.5 * k, r * (0.9 + 0.2 * hash(i)), k, a); }
  halo(c, WHITE, x, y, r * 1.1 * (1 - k), 1);
  twinkle(c, x, y, r * 2.4 * (1 - k * 0.8), 0.2 + on * 0.02, white); twinkle(c, x, y, r * 1.5 * (1 - k), 0.98 - on * 0.03, gold);
  if (since < FLASH) flare(c, x, y, 20 * power * (1 - since / FLASH), (150 + since * 30) * power, '255,120,190');
};

// ---------- Twine ----------

/** A needle as long as his arm, with the thread still in it. */
const needle = (y: number, up = 0): Draw => (c, { on, fade, time }) => {
  if (on < -1) return;
  const far = 40 + 26 * easeOut((on + 2) / 3) * fade, tip = y - up * easeOut((on + 1) / 4), ang = Math.atan2(tip - y - 4, far - 14);
  c.save(); c.globalAlpha *= Math.min(1, fade * 1.6);
  cut(c, far - 14, tip, ang, 4.6, 1, [ELEMENT.twine[0], ELEMENT.twine[1], '#ffffff'], 34);
  thread(c, 20, y + 6, far - 46, tip + 2, 8 * Math.sin(time * 0.5), 1.4);
  if (on < 5) twinkle(c, far + 16, tip, 18 * (1 - on / 6), 0.2, '#ffffff');
  c.restore();
};
const skyhook = (front: boolean): Draw => (c, { on, wind, fade, time }) => {
  const h = on < 0 ? easeOut(wind) : 1;
  if (front) { if (on >= 4) sweep(c, 'twine', 4, -52, 62, 2.6, -0.7, 26, easeOut((on - 3) / 6), 1 - fade, time); return; }
  c.save();
  c.globalAlpha *= on < 0 ? 1 : fade;
  halo(c, GREEN, 8, -92, 60, 0.8);
  for (const d of [-5, 0, 5]) thread(c, 8 + d, -92, 8 + 90 * h + d * 2, -92 - 620 * h, Math.sin(time * 0.5 + d) * 5 * fade, 1.7);
  c.restore();
};
const cast: Draw = (c, { on, wind, fade, time }) => {
  if (on < 0) { for (let i = 0; i < 6; i++) thread(c, -26 - i * 3, -52 - i * 7, -44 - i * 2, -84 + i * 6, 12 * wind, wind * 1.2); return; }
  const far = 62 * easeOut((on + 1) / 2) * fade;
  halo(c, GREEN, 34 + far, -44, 60 * fade, 0.8);
  for (let i = -3; i <= 3; i++) { thread(c, 30, -48, 30 + far, -42 + i * 9 * fade, Math.sin(time * 0.6 + i) * 10, 1.5 * fade + 0.1); twinkle(c, 32 + far, -42 + i * 9 * fade, 7 * fade, i, '#ffffff'); }
};
/** A hand far bigger than his does the work, up where the audience can't see it. */
const puppet: Draw = (c, p) => {
  if (!p.held) return;
  const { time, fr, f } = p, [x, y] = toHeld(p), k = clamp01(fr / 7), n = since(fr, [16, 29, 37]);
  c.save();
  c.globalAlpha *= k;
  halo(c, GREEN, x, y - 90, 130, 0.7);
  c.translate(x, y - 176 + 26 * (1 - k)); c.scale(0.62, 0.62);
  const tips = glove(c, 0, 0, f.facing, time * 2.4, 1.2, 230).map(([a, b]) => [x + a * 0.62, y - 176 + 26 * (1 - k) + b * 0.62]);
  c.restore();
  [[-17, -2], [-11, 26], [0, -28], [11, 26], [17, -2]].forEach(([dx, dy], i) => thread(c, tips[i][0], tips[i][1], x + dx, y + dy, Math.sin(time * 0.6 + i) * 4, 1.5));
  thread(c, 22, -70, x, y - 170, 10, 0.8);
  if (n >= 0 && n < 7) { cut(c, x, y + 30, 0, 9, 1 - n / 7, ELEMENT.twine, 90); twinkle(c, x, y + 24, 40 * (1 - n / 7), 0.4, '#ffffff'); }
};
const flick: Draw = (c, { on, wind, fade, time }) => {
  if (on < 0) { halo(c, GREEN, -22 + 10 * wind, -70 - 18 * wind, 44 * wind, 0.9); return web(c, -22 + 10 * wind, -70 - 18 * wind, 9 + wind * 10, time * 0.25); }
  if (on < 8) { sweep(c, 'twine', 6, -46, 46, -1.7, 0.7, 14, easeOut((on + 2) / 4), on / 8, time); for (let i = -2; i <= 2; i++) thread(c, 32, -46, 32 + 78 * fade, -40 + i * 10, Math.sin(time + i) * 6, fade * 1.2); }
};
const STRANDS = 13;
/** A net spun strand by strand between two huge hands; then they pull. */
const cradle: Draw = (c, { on, since, wind, fade, time }) => {
  const shut = on < 0 ? 0 : easeOut((on + 1) / 3), flat = 1 - shut * 0.66;
  const at = (i: number): [number, number] => { const a = (i / STRANDS) * TAU, d = 1 + shut * 0.12; return [80 + Math.cos(a) * 62 * d, -44 + Math.sin(a) * 50 * flat]; };
  c.save();
  c.globalAlpha *= on < 0 ? 1 : fade;
  halo(c, GREEN, 84, -44, on < 0 ? 90 * wind : 170, on < 0 ? 0.6 : 0.95);
  for (let i = 0; i < STRANDS * wind; i++) { const [p, q] = [at(i * 5), at((i + 1) * 5)]; thread(c, p[0], p[1], q[0], q[1], on < 0 ? 4 * Math.sin(time * 0.5 + i) : 0, 1.4 + shut * 1.8); }
  for (const s of [-1, 1]) { // the hands
    const x = 80 + s * (76 + 34 * shut), a = clamp01(wind * 1.6);
    c.save(); c.globalAlpha *= a; c.translate(x, -44); c.rotate((s * Math.PI) / 2); c.scale(0.4, 0.4); glove(c, 0, -80, s, time, on < 0 ? 1 : 0.2, 230); c.restore();
  }
  if (on >= 0 && since < FLASH + 4) {
    const k = 1 - since / (FLASH + 4);
    for (const a of [-0.34, 0.34, 0]) cut(c, 84, -44, a, a ? 8 : 15, k, ELEMENT.twine, 125);
    for (const [x, r] of [[112, 54], [74, 34], [40, 24]]) twinkle(c, x, -44, r * k, 0.4, '#ffffff');
  }
  c.restore();
};

// ---------- KJ ----------

/** A pillar of light with him on top of it, arms folded. */
const stoic: Draw = (ctx, { f, fr, on, fade, wind, time }) => {
  if (on < 0) {
    glow(ctx, 0, -30, 70 * wind, ELEMENT.kj[1], wind);
    ctx.save();
    ctx.globalAlpha *= wind;
    for (let i = 0; i < 8; i++) { const a = hash(i + 3) * TAU, d = 90 * (1 - wind) + 14; twinkle(ctx, Math.cos(a) * d, -30 + Math.sin(a) * d, 9, a, i % 2 ? '#ffffff' : ELEMENT.kj[1]); }
    ctx.restore();
    return;
  }
  const w = 32 * fade * (0.9 + 0.1 * Math.sin(time * 1.3)), long = Math.min(260, (fr - 5) * 19);
  glow(ctx, 0, 30, 120 * fade, ELEMENT.kj[1], 0.8);
  for (const [c, k] of [[ELEMENT.kj[0], 1.35], [ELEMENT.kj[1], 1], ['#ffffff', 0.62]] as const) {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(-w * k * 0.45, -10);
    for (let i = 1; i <= 5; i++) ctx.lineTo(-w * k * (0.55 + i * 0.09 + 0.12 * hash(Math.floor(time / 5) + i)) - f.vx * f.facing * i, (long * i) / 5);
    for (let i = 5; i >= 1; i--) ctx.lineTo(w * k * (0.55 + i * 0.09 + 0.12 * hash(Math.floor(time / 5) + i + 9)) - f.vx * f.facing * i, (long * i) / 5);
    ctx.lineTo(w * k * 0.45, -10);
    ctx.fill();
  }
  if (on < 7) flare(ctx, 0, 14, 15 * (1 - on / 7), 190 + on * 26);
};
const BLOWS = [6, 10, 14];
const ravage: Draw = (ctx, { f, held, fr, time }) => {
  if (!held) return;
  const [x, y] = [(held.x - f.x) * f.facing, held.y - f.y - 38], at = BLOWS.findIndex((b) => fr >= b && fr < b + 3);
  if (at >= 0) { // each blow is a frame of its own: ink all around where it lands
    const r = [120, 150, 220][at];
    ctx.drawImage(SPEED[at](), x - r, y - r, r * 2, r * 2);
    flare(ctx, x + 8, y, 8 + at * 3, 60 + at * 26);
  } else if (fr > 15 && fr < 28) smear(ctx, x, y, fr < 21 ? Math.PI / 2 : -Math.PI / 2, 66, 26, Math.floor(time / 5)); // hauled up, then down
};
/** [frame it lands, height, size, how high it comes from] of his fists: the last one is the big one. */
const FISTS: [number, number, number, number][] = [[12, -46, 0.62, -30], [13, -18, 0.46, 40], [16, -64, 0.52, -60], [18, -30, 0.7, 10], [20, -58, 0.48, -70], [21, -12, 0.56, 50], [24, -40, 0.72, -10], [26, -70, 0.5, -50], [28, -24, 0.64, 40], [31, -42, 1.22, 0]];
const seasons: Draw = (ctx, { fr, on, wind, time }) => {
  if (on < 0) { glow(ctx, -20, -44, 80 * wind, ELEMENT.kj[1], wind); return; }
  FISTS.forEach(([hit, y, size, from], i) => {
    const t = (fr - hit + 5) / 5, last = i === FISTS.length - 1, gone = clamp01((fr - hit) / (last ? 10 : 5));
    if (t <= 0 || gone >= 1) return;
    const k = easeOut(t), x = -60 + (last ? 168 : 150 + hash(i) * 22) * k + gone * 14, h = y + from * (1 - k), [w, tall] = [420 * size * 0.62, 260 * size * 0.62];
    ctx.save();
    ctx.globalAlpha *= 1 - gone * gone;
    ctx.translate(x, h);
    ctx.rotate(Math.atan2(-from, 190) * (1 - k));
    if (!gone) for (const s of [2, 1]) { ctx.globalAlpha = 0.22; ctx.drawImage(FIST_SPRITE(), -w * 0.9 - s * 34, -tall / 2, w, tall); }
    ctx.globalAlpha = 1 - gone * gone;
    ctx.drawImage(FIST_SPRITE(), -w * 0.9, -tall / 2, w, tall);
    if (fr >= hit && fr < hit + (last ? 7 : 3)) flare(ctx, 0, 0, (last ? 22 : 8) * (1 - gone), last ? 260 : 60);
    ctx.restore();
  });
  if (on < 24) for (let i = 0; i < 6; i++) { // the air goes with them
    const l = 60 + hash(i + 4) * 90, x = -40 + ((time * 26 + hash(i) * 400) % 230);
    ctx.fillStyle = i % 3 ? 'rgba(255,255,255,0.75)' : '#12060a';
    ctx.fillRect(x, -88 + i * 15 + hash(Math.floor(time / 5) + i) * 10, l, 1.6);
  }
};
/** One punch: everything it passes is dragged along with it. */
const twenty: Draw = (ctx, { on, since, wind, fade, time }) => {
  if (on < 0) {
    const [x, y] = [-26, -54];
    glow(ctx, x, y, 22 + 60 * wind, ELEMENT.kj[0], wind);
    ctx.save();
    ctx.globalAlpha *= wind;
    for (let i = 0; i < 12; i++) { // the light around him runs into his fist
      const k = 1 - ((time * 0.055 + hash(i)) % 1), a = hash(i + 7) * TAU, d = 12 + k * 100;
      ctx.fillStyle = i % 3 ? '#ffffff' : '#12060a';
      ctx.save(); ctx.translate(x + Math.cos(a) * d, y + Math.sin(a) * d); ctx.rotate(a); ctx.fillRect(0, -1, 10 + 26 * k, 2); ctx.restore();
    }
    ctx.restore();
    if (wind > 0.8) flare(ctx, x, y, 6, 70 * (wind - 0.8) * 5);
    return;
  }
  if (fade < 0.04) return;
  const far = 44 + 118 * easeOut((on + 1) / 3), w = 46 * fade, seed = Math.floor(time / 5), y = -44;
  if (since < FLASH) { const r = 250 + since * 18; ctx.globalAlpha = 1 - since / (FLASH + 2); ctx.drawImage(SPEED[Math.floor(since / 5) % 3](), 50 - r, y - r, r * 2, r * 2); ctx.globalAlpha = 1; }
  glow(ctx, 70, y, 130 * fade, ELEMENT.kj[1], 0.7);
  for (const [c, k, l] of [[ELEMENT.kj[0], 1, 1], ['#ffffff', 0.72, 0.94], ['#12060a', 0.42, 0.86], [ELEMENT.kj[1], 0.2, 0.8]] as const) { // a ragged cone of force
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.moveTo(26, y - 4);
    for (let i = 1; i <= 7; i++) ctx.lineTo(26 + ((far - 26) * l * i) / 7 - (i % 2) * 12, y - w * k * (0.2 + (i / 7) * (0.7 + 0.5 * hash(seed + i))));
    ctx.lineTo(26 + (far - 26) * l + 16 * hash(seed), y);
    for (let i = 7; i >= 1; i--) ctx.lineTo(26 + ((far - 26) * l * i) / 7 - (i % 2) * 12, y + w * k * (0.2 + (i / 7) * (0.7 + 0.5 * hash(seed + i + 20))));
    ctx.lineTo(26, y + 4);
    ctx.fill();
  }
  ctx.save(); // the air closes behind it in rings
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    const k = easeOut((on - i) / 7);
    if (on < i) continue;
    ctx.globalAlpha = fade * (0.85 - i * 0.2);
    ctx.strokeStyle = i ? ELEMENT.kj[1] : '#ffffff';
    ctx.lineWidth = (7 - i * 2) * fade;
    ctx.beginPath();
    ctx.ellipse(54 + i * 40, y, 9 + 9 * k, (26 + i * 9) * (0.4 + k), 0, 0, TAU);
    ctx.stroke();
  }
  ctx.restore();
  if (since < FLASH) flare(ctx, far * 0.72, y, 20 * (1 - since / FLASH), 160 + since * 30);
};

// ---------- Jun ----------

const [BLOODY, AMBER, CREAM] = ELEMENT.jun, PALE = [AMBER, '#ffffff', '#ffffff'];
/** White prints of him, still hanging where he was a moment ago. */
const prints = (move: string, ...spots: [x: number, y: number, alpha: number][]): Draw => (c, { f, on }) => {
  if (on < 0 || on > 9) return;
  const pose = ANIMS.jun[move].keys.find(([at]) => at >= 1)![1];
  for (const [x, y, a] of spots) silhouette(c, ROSTER[f.char].body, pose, x * (1 + on * 0.06), y, 1, '#ffffff', a * (1 - on / 10), f.grounded);
};
/** The air in front of an open hand, pushed out in rings. */
const press = (x: number, y: number, s = 1): Draw => (c, { on }) => {
  if (on < 0 || on > 10) return;
  const k = easeOut((on + 1) / 10);
  cut(c, x - 24 * s, y, 0, 9 * s * (1 - k), 1, PALE, 46 * s);
  crescent(c, x - 32 * s, y, (36 + 26 * k) * s, -1.05, 1.05, 17 * s * (1 - k * 0.5), 1, k * 0.9, PALE);
  for (let i = 0; i < 2; i++) { c.strokeStyle = i ? AMBER : '#ffffff'; c.lineWidth = 3.6 * s * (1 - k) + 0.2; c.beginPath(); c.ellipse(x + (6 + i * 16) * k * s, y, (6 + 9 * k) * s, (9 + (20 + i * 9) * k) * s, 0, 0, TAU); c.stroke(); }
};
const rake: Draw = (c, { on }) => {
  for (let i = 0; i < 3; i++) {
    const n = on - i * 3;
    if (n < -1 || n > 9) continue;
    const up = i % 2;
    claws(c, 10, -42, 58 + i * 5, up ? 1.5 : -1.9, up ? -1.5 : 1.3, 13 + i * 2, easeOut((n + 2) / 4), clamp01((n - 1) / 8), i < 2 ? [BLOODY, '#ffffff', '#ffffff'] : [BLOODY, AMBER, CREAM]);
    if (n >= 0 && n < 3) twinkle(c, 40, -42 + (up ? -16 : 12), 24 - n * 7, 0.3 + i, '#ffffff');
  }
};
const heaven: Draw = (c, { on }) => {
  if (on < 0 || on > 10) return;
  const k = on / 10;
  cut(c, 20, -74, -1.42, 13 * (1 - k), 1, PALE, 95 + 60 * k);
  twinkle(c, 22, -100, 52 * (1 - k), 0.1, '#ffffff');
};
/** A jaw is a place like any other to put a fist through. */
const jaw: Draw = (c, { on }) => {
  if (on < 0 || on > 11) return;
  const k = on / 11;
  if (on < 4) { const r = 96 + on * 12; c.drawImage(SPEED[on % 3](), 18 - r, -78 - r, r * 2, r * 2); }
  twinkle(c, 24, -92, 40 * (1 - k), 0.4, '#ffffff');
};
/** Everything goes the same way: up. */
const rise: Draw = (c, { on }) => { if (on >= 0 && on <= 11) for (const [x, w] of [[16, 9], [-8, 4], [38, 3]]) cut(c, x, -58 - 50 * (on / 11), -Math.PI / 2, w * (1 - on / 11), 1, PALE, 90 + 8 * on); };
const STEPS = [8, 13];
/** The dagger goes first. He is there when it arrives. */
const knife: Draw = (c, { f, fr, time }) => {
  const way = (f.prevInput & IN_RIGHT ? 1 : f.prevInput & IN_LEFT ? -1 : 0) * f.facing, [ux, uy] = way ? [way * Math.SQRT1_2, -Math.SQRT1_2] : [0, -1];
  STEPS.forEach((at, i) => {
    const from = i ? 9 : 4, n = fr - at;
    if (fr > from && n < 0) {
      const d = 96 * ((fr - from) / (at - from)), a = Math.atan2(uy, ux);
      c.save(); c.translate(ux * d, -38 + uy * d); c.rotate(a);
      cut(c, -d / 2, 0, 0, 4, 1, PALE, d / 2 + 6);
      dagger(c, 1.35);
      c.restore();
      twinkle(c, ux * d, -38 + uy * d, 17, time * 0.3, '#ffffff');
    }
    if (n < 0 || n > 11) return;
    const k = n / 11, big = 1 + i * 0.3;
    if (i && n < 5) { const r = 128 + n * 14; c.drawImage(SPEED[(n >> 2) % 3](), -r, -38 - r, r * 2, r * 2); }
    crescent(c, 0, -38, 62 * big, -2.9 + i, 2.7 + i, 34 * big, easeOut((n + 1.5) / 5), clamp01((n - 3) / 8), PALE);
    wave(c, 0, -38, (22 + 66 * easeOut(k)) * big, 2.6 * (1 - k), '#ffffff');
    cut(c, 0, -38, 0, 5.5 * (1 - k), 1, PALE, 190 * (1 - k * 0.4)); // one long line of light
    twinkle(c, 0, -38, 50 * big * (1 - k), n * 0.04, '#ffffff');
  });
};
const drawn: Draw = (c, { f, on, fade, wind }) => {
  const k = on < 0 ? wind : fade, b = ROSTER[f.char].body;
  cut(c, -70, -34, 0.03, 12 * k, 1, [INK, BLOODY, AMBER], 150 * k);
  for (let i = 3; i > 0; i--) silhouette(c, b, ANIMS.jun.m2.keys[1][1], -i * 24 * k, 0, 1, i % 2 ? BLOODY : INK, (0.75 - i * 0.18) * k, f.grounded);
  if (on >= 0) { crescent(c, 0, -36, 54, 2.7, -0.5, 18, easeOut((on + 2) / 5), 1 - fade, PALE); twinkle(c, -34, -42, 22 * fade, on * 0.2, '#ffffff'); }
};
/** Somebody turns off the world. What is left are the two of them, and lines. */
const BLADES = [11, 15, 19, 23], LINES = [0.42, -0.74, 0.08, -1.24], SHEATHED = 33;
const blackout: Draw = (c, p) => {
  const { fr, time } = p, r = 350 * easeOut(fr / 9) * (1 - clamp01((fr - SHEATHED) / 11) ** 2);
  if (r < 3) return;
  const [x, y] = p.held ? toHeld(p) : [52, -50];
  c.save();
  c.beginPath();
  for (let i = 0; i < 72; i++) { const a = (i / 72) * TAU, d = r * (i % 2 ? 1 : 1 + 0.05 * hash(i + Math.floor(time / 5))); c.lineTo(x * 0.5 + Math.cos(a) * d, -46 + Math.sin(a) * d * 0.82); }
  c.closePath();
  c.fillStyle = '#040106'; c.fill();
  c.strokeStyle = '#ffffff'; c.lineWidth = 2.6; c.stroke();
  c.clip();
  c.globalAlpha = 0.42;
  c.fillStyle = '#ffffff';
  c.beginPath(); // a floor without an end
  for (let i = -9; i <= 9; i++) { c.moveTo(x + i * 9, -10); c.lineTo(x + i * 78 + 1.6, 300); c.lineTo(x + i * 78 - 1.6, 300); }
  c.fill();
  c.globalAlpha = 1;
  halo(c, WHITE, x, y, 150, 0.4);
  c.fillStyle = 'rgba(255,255,255,0.9)'; c.beginPath(); c.ellipse(x, y + 66, 46, 7, 0, 0, TAU); c.fill(); // a spotlight
  if (fr < 12) wave(c, x, y, 34 + 200 * (1 - fr / 12), 3, '#ffffff');
  for (const s of [-1, 1]) silhouette(c, ROSTER[p.f.char].body, HELD, x + s * (7 + 7 * Math.abs(Math.sin(time * 0.5))), y + 36, -1, '#8f90a4', 0.32, false);
  c.restore();
};
const lines: Draw = (c, p) => {
  const { fr } = p, [x, y] = p.held ? toHeld(p) : [52, -52], side = fr >= 28 ? -1 : 1, end = fr - SHEATHED;
  if (end < 4) BLADES.forEach((b, i) => {
    const n = fr - b;
    if (n < 0) return;
    cut(c, x, y, LINES[i] * side, n < 3 ? 9 - n * 2.4 : 1.7, 1, n < 3 ? [BLOODY, '#ffffff', '#ffffff'] : ['#ffffff'], 340 * easeOut((n + 1) / 3));
    if (n < 4) twinkle(c, x, y, 58 - n * 13, 0.3 + i, '#ffffff');
  });
  if (fr >= 28 && end < 0) { twinkle(c, -10, -30, 15 + 5 * Math.sin(fr), 0, AMBER); cut(c, -10, -30, 0, 2, 1, PALE, 70); } // the blade goes home
  if (end < 0 || end > 12) return;
  const k = 1 - end / 12;
  if (end < 5) { const r = 190 + end * 26; c.drawImage(SPEED[end % 3](), x - r, y - r, r * 2, r * 2); }
  for (const a of [-0.72, 0.72]) cut(c, x, y, a, 24 * k, 1, [BLOODY, AMBER, '#ffffff'], 430);
  if (end < 7) flare(c, x, y, 15 * k, 240, '255,190,80');
};
/** Written the right way round whichever way he faces. */
const written = (c: Ctx, f: Fighter, id: string, x: number, y: number, size: number, color: string, k: number) => { c.save(); c.translate(x, y); c.scale(f.facing, 1); glyph(c, id, 0, 0, size, color, k); c.restore(); };
const seal: Draw = (c, { f, fr, on, wind, fade }) => {
  const k = on < 0 ? wind : fade;
  halo(c, EMBER, 12, -44, 62 * k, 0.9);
  c.save(); c.globalAlpha *= k;
  wave(c, 12, -44, 30 - 12 * wind, 2, '#ffffff'); wave(c, 0, -122, 27, 2.2, AMBER);
  written(c, f, '術', 0, -122, 34, CREAM, wind * 1.15);
  c.restore();
  if (on < 6) twinkle(c, 14, -46, 30 * wind, fr * 0.1, '#ffffff');
};
const vanish: Draw = (c, { fr, f }) => { for (const [i, x] of [0, -44, 44].entries()) puff(c, x, -30 + (i ? 14 : 0), i ? 38 : 62, (fr - 6 - i * 2) / 26, f.slot * 7 + i * 5); };
/** What it says behind him while he takes his time. */
const INCH = ['一', '寸', '死', '拳'];
const oneInch: Draw = (c, { f, on, wind, fade }) => {
  const k = on < 0 ? easeOut((wind - 0.12) * 1.7) : clamp01(fade * 1.5);
  if (k <= 0.01) return;
  const [w, h] = [620 * (0.4 + 0.6 * k), 380 * (0.3 + 0.7 * k)];
  c.save();
  c.globalAlpha *= Math.min(1, k * 1.4);
  c.drawImage(RAGGED(), 24 - w / 2, -58 - h / 2, w, h);
  INCH.forEach((id, i) => { const q = clamp01((wind - 0.24 - i * 0.17) * 6); if (q) written(c, f, id, -78, -186 + i * 50, 46 * (1.5 - 0.5 * q), i === 3 && on >= 0 ? '#ffffff' : AMBER, q); });
  c.restore();
};
const inch: Draw = (c, { on, since, wind, fade, time }) => {
  const [x, y] = [34, -41];
  if (on < 0) {
    halo(c, EMBER, x - 6, y, 46 * wind, 0.9);
    for (let i = 0; i < 2; i++) { const q = 1 - ((time * 0.07 + i / 2) % 1); c.save(); c.globalAlpha *= (1 - q) * wind; wave(c, x, y, 6 + 44 * q, 2.4, i ? AMBER : '#ffffff'); c.restore(); }
    if (wind > 0.55) cut(c, 6, -60, 0, 4 * wind, 1, PALE, 110 * wind); // his eyes
    return;
  }
  if (fade < 0.04) return;
  const k = easeOut((on + 1) / 7);
  if (since < FLASH) { const r = 230 + since * 16; c.save(); c.globalAlpha *= 1 - since / (FLASH + 2); c.drawImage(SPEED[Math.floor(since / 5) % 3](), x + 20 - r, y - r, r * 2, r * 2); c.restore(); }
  halo(c, EMBER, x + 30, y, 170 * fade, 0.9);
  crescent(c, x - 60, y, 90 + 70 * k, -0.95, 0.95, 60 * fade, 1, 1 - fade, [BLOODY, AMBER, '#ffffff']);
  crescent(c, x - 20, y, 90 + 110 * k, -0.7, 0.7, 34 * fade, 1, 1 - fade, PALE);
  for (let i = 0; i < 4; i++) { // through them, and out of their back
    const q = clamp01((on - i * 1.5) / 12);
    if (!q || q === 1) continue;
    c.strokeStyle = i % 2 ? AMBER : '#ffffff'; c.lineWidth = (8 - i) * (1 - q);
    c.beginPath(); c.ellipse(x + 6 + (40 + i * 34) * easeOut(q), y, 10 + 12 * q, (20 + i * 11) * (0.4 + 1.1 * easeOut(q)), 0, 0, TAU); c.stroke();
  }
  if (since < FLASH) { flare(c, x, y, 24 * (1 - since / FLASH), 200 + since * 26, '255,180,60'); twinkle(c, x, y, 90 * (1 - since / FLASH), 0.78, '#ffffff'); }
};
const KICKS = [ANIMS.zip.a2.keys[1][1], ANIMS.jun.a3.keys[1][1], ANIMS.jun.m2.keys[1][1]], DROP = [-6, -146, 14, 138, 20, -46, 116, 6, 4];
/** One of him on its way through somebody. */
export function drawClone(c: Ctx, p: Projectile, owner: Fighter, time: number) {
  const way = p.vx < 0 ? -1 : 1, steep = Math.abs(p.vy) > Math.abs(p.vx) * 2, ang = Math.atan2(p.vy, p.vx), b = ROSTER[owner.char].body, sp = Math.hypot(p.vx, p.vy), there = p.life <= CLONE_STAY;
  const pose = steep ? DROP : KICKS[p.id % 3], rot = steep ? 0 : Math.atan2(p.vy, Math.abs(p.vx)) * way;
  c.save();
  c.translate(p.x, p.y);
  c.save(); c.rotate(ang);
  for (const [y, w, l] of [[-14, 3, 80], [0, 7, 120], [13, 3, 90]]) cut(c, -l * 0.62, y, 0, w, 1, [BLOODY, '#ffffff'], l * 0.6);
  if (there) claws(c, 8, 0, 44, -1.5, 1.5, 13, 1, 1 - p.life / CLONE_STAY, PALE);
  c.restore();
  for (let i = 2; i > 0; i--) { c.save(); c.translate((-p.vx / sp) * i * 19, (-p.vy / sp) * i * 19); c.rotate(rot); silhouette(c, b, pose, 0, 30, way, i > 1 ? BLOODY : INK, 0.6 - i * 0.16); c.restore(); }
  actor(c, owner, 0, 0, 1, pose, way, rot);
  if (there) twinkle(c, (p.vx / sp) * 26, (p.vy / sp) * 26, 26, time * 0.1, '#ffffff');
  c.restore();
}

// ---------- Shinji ----------

const BOLT = ELEMENT.shinji.map((c, i) => (i === 1 ? COLD : c)), GLEAM = ['#a84a00', BLAZE, '#ffffff'], posed = (move: string, at: number): Pose => ANIMS.shinji[move].keys.find(([w]) => w >= at)![1];
/** He is lightning between one place and the next: this is what is left of him on the way. */
const echoes = (move: string, ...spots: [x: number, y: number, alpha: number][]): Draw => (c, { f, on }) => {
  if (on < -1 || on > 8) return;
  const k = 1 - clamp01(on / 9), pose = posed(move, 1);
  spots.forEach(([x, y, a], i) => silhouette(c, ROSTER[f.char].body, pose, x * (1.12 - 0.12 * k), y, 1, i % 2 ? ELEMENT.shinji[0] : COLD, a * k, f.grounded));
};
/** One punch: the light in his fist, the air splintering black in front of it, and the lightning that brought it there. */
const straight = (y: number, far: number, s: number, late = 0): Draw => (c, { on }) => {
  const n = on - late;
  if (n < -1 || n > 8) return;
  const k = 1 - clamp01((n - 1) / 7), wide = easeOut((n + 2) / 8);
  if (n >= 0 && n < 4) for (const [i, color] of [NIGHT, BLAZE].entries()) { const r = (92 - i * 30 + n * 16) * s; rays(c, far, y, color, n + i, r); }
  surge(c, -52 * s, y + 9 * s, far - 6, y, (n >> 2) + Math.round(far), 12 * s * k);
  cut(c, far * 0.66, y, 0, 13 * s * k, 1, GLEAM, far * 0.86);
  for (let i = 0; i < 2; i++) { c.strokeStyle = i ? COLD : '#ffffff'; c.lineWidth = (5 - i * 2) * s * k + 0.2; c.beginPath(); c.ellipse(far + (4 + i * 17) * wide * s, y, (5 + 8 * wide) * s, (12 + (24 + i * 12) * wide) * s, 0, 0, TAU); c.stroke(); }
  if (n < 5) twinkle(c, far + 2, y, (34 - n * 6) * s, 0.78, '#ffffff');
};
/** Five more. Nobody has ever counted them. */
const flurry: Draw = (c, p) => {
  const LANDS: [number, number, number][] = [[54, -50, 0.62], [60, -34, 0.66], [52, -62, 0.62], [62, -26, 0.7], [66, -44, 1.15]];
  LANDS.forEach(([x, y, s], i) => straight(y, x, s, i * 2)(c, p));
  if (p.on >= 0 && p.on < 10) for (let i = 0; i < 7; i++) { // the ones in between
    const n = Math.floor(p.time) * 7 + i, y = -70 + 56 * hash(n), x = 26 + 34 * hash(n + 3), l = 22 + 30 * hash(n + 5);
    cut(c, x, y, (hash(n + 9) - 0.5) * 0.3, 3.4, 1, i % 2 ? BOLT : GLEAM, l);
  }
};
/** From behind, and straight up. */
const wrongSide: Draw = (c, { on }) => {
  if (on < -1 || on > 11) return;
  const k = 1 - clamp01(on / 11);
  if (on >= 0 && on < 4) rays(c, 24, -72, NIGHT, on, 130 + on * 14);
  crescent(c, 0, -40, 66, 1.7, -1.75, 40, easeOut((on + 2) / 4), clamp01((on - 1) / 9), BOLT);
  crescent(c, 2, -42, 50, 1.5, -1.7, 20, easeOut((on + 2) / 4), clamp01((on - 1) / 7), GLEAM);
  surge(c, 20, 12, 26, -96 - on * 11, on >> 2, 15 * k);
  if (on >= 0) twinkle(c, 26, -84, 50 * k, 0.2, '#ffffff');
};
const kneeUp: Draw = (c, { on }) => {
  if (on < -1 || on > 11) return;
  const k = 1 - clamp01(on / 11), up = easeOut((on + 1) / 7);
  if (on >= 0 && on < 5) rays(c, 26, -62, on < 2 ? NIGHT : BLAZE, on, 150 + on * 12);
  for (const [x, w, l, set] of [[26, 15, 90, GLEAM], [6, 5, 60, BOLT], [46, 5, 70, BOLT]] as const) cut(c, x, -64 - 34 * up, -Math.PI / 2, w * k, 1, set, l + 60 * up);
  for (let i = 0; i < 2; i++) wave(c, 26, -58 - (24 + 40 * i) * up, (16 + (32 + 12 * i) * up), (6 - i * 2) * k + 0.2, i ? COLD : '#ffffff', 0.3);
  if (on < 6) twinkle(c, 26, -66, 58 * k, 0.78, '#ffffff');
};
/** Left, right, left, right. The lightning itself comes from every step he takes; this is what each of them does when he gets there. */
const TREADS = [5, 8, 11, 15];
const skybreak: Draw = (c, { fr, time }) => {
  TREADS.forEach((at, i) => {
    const n = fr - at, last = i === 3;
    if (n < 0 || n > (last ? 13 : 6)) return;
    const k = 1 - n / (last ? 13 : 6), s = last ? 1.7 : 1, y = last ? -70 : -40;
    if (n < 4) rays(c, 6, y, n < 2 ? NIGHT : last ? BLAZE : COLD, n + i, (120 + n * 20) * s);
    crescent(c, 6, y, 54 * s, i % 2 ? 2.4 : 0.7, i % 2 ? -0.9 : -2.3, 30 * s, easeOut((n + 2) / 4), 1 - k, last ? GLEAM : BOLT);
    if (last) { cut(c, 6, y, -Math.PI / 2, 22 * k, 1, GLEAM, 240); cut(c, 6, y, 0, 9 * k, 1, BOLT, 170); wave(c, 6, y, 40 + 130 * easeOut(n / 12), 6 * k, '#ffffff', 0.34); }
    twinkle(c, 6, y, 46 * s * k, time * 0.05, '#ffffff');
  });
};
const reachFor: Draw = (c, { f, on, wind, fade }) => {
  const k = on < 0 ? wind * wind : fade, pose = posed('m2', 1);
  for (let i = 4; i > 0; i--) silhouette(c, ROSTER[f.char].body, pose, -i * 30 * k, 0, 1, i % 2 ? COLD : ELEMENT.shinji[0], (0.8 - i * 0.16) * k, f.grounded);
  for (const [y, w] of [[-50, 5], [-34, 12], [-16, 5]]) cut(c, -90 * k, y, 0, w * k, 1, BOLT, 150 * k);
  if (on >= 0) surge(c, -150 * fade, -36, 26, -40, on >> 2, 13 * fade);
};
/** Three bones, each heard from another side. */
const SNAPS = [9, 18, 27], BREAKS: [number, number, number][] = [[-18, -14, -0.5], [6, 30, 0.7], [0, 2, 1.5]], FALLS = 37;
const pain: Draw = (c, p) => {
  if (!p.held || p.fr >= FALLS) return;
  const [x, y] = toHeld(p), n = since(p.fr, SNAPS), hit = n >= 0 && n < 4, r = 104 * easeOut(p.fr / 7), seed = Math.floor(p.time / 2);
  blot(c, x, y, r, r * 0.86, 46, seed, hit ? '#c3142a' : COLD);
  blot(c, x, y, r * 0.93, r * 0.8, 40, seed, hit ? '#22020a' : '#03161f');
  if (hit) rays(c, x, y, n < 2 ? '#ffffff' : '#ff3b4d', n, 190);
  else for (let i = 0; i < 7; i++) { const q = (p.time * 0.09 + hash(i)) % 1; cut(c, x + (q * 2 - 1) * r, y + (hash(i + 4) - 0.5) * r * 1.5, 0, 1.6, 1, [i % 2 ? ICE : COLD], 26); }
};
const snap: Draw = (c, p) => {
  const n = since(p.fr, SNAPS), i = SNAPS.indexOf(p.fr - n);
  if (p.held && n >= 0 && n < 8 && p.fr < FALLS) {
    const [hx, hy] = toHeld(p), [bx, by, a] = BREAKS[i], [x, y, k] = [hx + bx, hy + by, 1 - n / 8];
    cut(c, x, y, a, 11 * k, 1, ['#c3142a', '#ffffff'], 130);
    for (let j = 0; j < 5; j++) { const q = a + 1.2 + j * 1.26; surge(c, x, y, x + Math.cos(q) * (26 + 26 * (1 - k)), y + Math.sin(q) * (26 + 26 * (1 - k)), i * 9 + j, 7 * k, ['#5c0713', '#ffffff', '#ffffff']); }
    twinkle(c, x, y, 44 * k, a, '#ffffff');
  }
  const e = p.fr - FALLS;
  if (e < 0 || e > 11) return;
  straight(-44, 62, 1.9)(c, { ...p, on: e * 0.7 });
  if (e < 6) flare(c, 60, -44, 22 * (1 - e / 6), 260, '255,180,60');
};
/** Where he went through them, still hanging in the air. Then not. */
const PASSES = [8, 11, 14, 17, 20], TILTS = [0.1, -0.42, 0.5, -0.14, 0.02];
const nothing: Draw = (c, p) => {
  const { fr, f } = p, n = PASSES.filter((t) => t <= fr).length, over = fr - 22;
  if (fr < 7) { const k = fr / 7; for (const [i, y] of [-54, -38, -20].entries()) cut(c, -60 * k, y, 0, (i === 1 ? 9 : 3) * k, 1, BOLT, 120 * k); return; }
  const gone = clamp01((over - 5) / 9);
  if (gone >= 1) return;
  const x = 70, y = -38;
  if (over < 0) { const r = 88; blot(c, x, y, r * 1.35, r * 0.72, 40, fr >> 2, COLD); blot(c, x, y, r * 1.28, r * 0.66, 34, fr >> 2, '#03161f'); }
  for (let i = 0; i < n; i++) {
    const age = fr - PASSES[i], side = (n - i) % 2 ? 1 : -1, w = age < 3 ? 17 - age * 4 : 2.4 * (1 - gone);
    cut(c, x, y, TILTS[i] * side, w, 1, age < 3 ? BOLT : ['#ffffff'], 190);
    if (age < 3) { rays(c, x, y, i % 2 ? ICE : BLAZE, i + age, 130); surge(c, x - 150, y - Math.sin(TILTS[i] * side) * 130, x + 150, y + Math.sin(TILTS[i] * side) * 130, i * 5 + age, 14); }
  }
  if (over < 0) for (let i = 1; i < 4; i++) silhouette(c, ROSTER[f.char].body, posed('m3', 1), i * 46, 0, -1, i % 2 ? COLD : ICE, 0.75 - i * 0.18, false);
};
/** The air around him gives way first. */
const FISTS_AT = solvePose(posed('m4', 0.9), ROSTER.find((r) => r.id === 'shinji')!.body, true)[6];
const pressure: Draw = (c, { f, on, wind, fade, mv, time }) => {
  const full = f.charge / mv.charge!.max, k = on < 0 ? easeOut(wind * 1.1) : fade, r = (92 + 62 * full) * k, s = Math.floor(time / 5);
  if (r < 4) return;
  halo(c, SPARK, -6, -44, r * 2.2, 0.9 * k); halo(c, HEAT, -6, -40, r * 1.3, 0.9 * k);
  c.save(); c.globalAlpha *= k; rays(c, -6, -44, time & 4 ? COLD : BLAZE, time >> 2, r * 2.4); rays(c, -6, -44, NIGHT, (time >> 2) + 1, r * 1.9); c.restore();
  if (!f.grounded) return;
  for (let i = 0; i < 4 + full * 5; i++) { const x = (hash(s + i) - 0.5) * r * 2.6; surge(c, x, 2, x + (hash(s + i * 3) - 0.5) * 40, -(40 + 120 * hash(s + i * 5)) * k, s + i, 8 * k); } // straight up out of the ground
  for (let i = 0; i < 12; i++) { const q = (time * (0.012 + 0.02 * hash(i)) + hash(i + 4)) % 1; boulder(c, i, (hash(i + 8) - 0.5) * r * 2.4, -q * r * 1.5, (2.5 + 5 * hash(i + 2)) * k * (1 - q), time * 0.06 + i); }
};
const onePunch: Draw = (c, { f, on, since, wind, fade, mv, time }) => {
  const full = f.charge / mv.charge!.max;
  if (on < 0) {
    const [x, y] = [FISTS_AT[0], -FISTS_AT[1]], k = wind * (0.75 + 0.55 * full), s = Math.floor(time / 5);
    halo(c, HEAT, x, y, 74 * k, 1); halo(c, HEAT, x, y, 34 * k, 1);
    for (let i = 0; i < 4 + full * 4; i++) { const a = hash(s * 5 + i) * TAU, d = (26 + 34 * hash(s + i * 3)) * k; surge(c, x + Math.cos(a) * 7, y + Math.sin(a) * 7, x + Math.cos(a + 0.7) * d, y + Math.sin(a + 0.7) * d, s * 3 + i, 6 * k); }
    for (let i = 0; i < 9; i++) { const q = 1 - ((time * 0.06 + hash(i)) % 1), a = hash(i + 7) * TAU, d = 14 + q * 96; cut(c, x + Math.cos(a) * d, y + Math.sin(a) * d, a, 2.2 * k, 1, [i % 3 ? BLAZE : '#ffffff'], 8 + 16 * q); }
    c.fillStyle = WARMTH; c.beginPath(); c.arc(x, y, 8 * k, 0, TAU); c.fill();
    twinkle(c, x, y, (20 + 26 * full) * k * (0.9 + 0.2 * Math.sin(time)), time * 0.06, '#ffffff');
    return;
  }
  if (fade < 0.04) return;
  const s = 1.25 + 0.6 * full, x = 40, y = -43, k = easeOut((on + 1) / 6);
  if (since < FLASH) rays(c, x + 14, y, since < 5 ? NIGHT : BLAZE, Math.floor(since / 5), (190 + since * 16) * s);
  halo(c, HEAT, x + 40, y, 180 * fade * s, 1);
  for (const [color, w, l] of [['#a84a00', 0.5, 300], [BLAZE, 0.4, 270], [WARMTH, 0.26, 226], ['#ffffff', 0.13, 180]] as const) { // all of it goes one way
    c.fillStyle = color; c.beginPath(); c.moveTo(x - 8, y);
    for (let i = 0; i <= 14; i++) { const a = w * (i / 7 - 1), d = l * s * fade * k * (i % 2 ? 0.78 + 0.34 * hash((on >> 2) * 5 + i) : 0.6) * (1 - 0.3 * Math.abs(i / 7 - 1)); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 1.5); }
    c.fill();
  }
  cut(c, x + 26, y, -Math.PI / 2, 15 * s * fade, 1, GLEAM, 150 * s); cut(c, x + 40, y, 0, 24 * s * fade, 1, GLEAM, 230 * s);
  for (let i = 0; i < 3; i++) { const q = clamp01((on - i * 1.5) / 11); if (!q || q === 1) continue; c.strokeStyle = i === 1 ? COLD : '#ffffff'; c.lineWidth = (9 - i * 2) * (1 - q); c.beginPath(); c.ellipse(x + (50 + i * 44) * easeOut(q) * s, y, (9 + 11 * q) * s, (22 + i * 12) * (0.5 + easeOut(q)) * s, 0, 0, TAU); c.stroke(); }
  for (let i = 0; i < 5; i++) surge(c, x, y, x + (90 + 60 * hash(i + (on >> 2))) * s, y + (hash(i * 3 + (on >> 2)) - 0.5) * 150 * s, i * 7 + (on >> 2), 9 * fade);
  if (since < FLASH) flare(c, x + 12, y, 26 * (1 - since / FLASH) * s, 220 + since * 28, '255,190,70');
};
/** His eyes are always a little behind him. */
function gaze(c: Ctx, f: Fighter) {
  const sp = Math.hypot(f.vx, f.vy);
  if (sp < 5.5 || f.state === ST.HITSTUN || f.state === ST.GRABBED) return;
  const h = ROSTER[f.char].stats.height, [x, y] = [f.x + f.facing * 9, f.y - h * (f.state === ST.RUN || f.state === ST.DASH ? 0.8 : 0.88)], l = Math.min(130, sp * 7);
  c.fillStyle = COLD; c.save(); c.globalAlpha *= 0.85;
  for (const [d, w] of [[0, 2.6], [3.4, 1.4]]) { c.beginPath(); c.moveTo(x, y + d - w); c.lineTo(x - (f.vx / sp) * l, y + d - (f.vy / sp) * l); c.lineTo(x, y + d + w); c.fill(); }
  c.restore();
}

// ---------- the four that everybody has: low, out of a run, in the air, and straight down ----------

/** A stream of what he is made of, from (x, y) toward `ang`. */
const tail = (colors: readonly string[], light: () => HTMLCanvasElement, x: number, y: number, ang: number, len: number, w: number): Draw => (c, { on, wind, fade, time }) => {
  const k = on < 0 ? wind * 0.6 : fade;
  halo(c, light, x, y, w * 3.4 * k, 0.8);
  c.save(); c.translate(x, y); c.rotate(ang); beam(c, colors, 0, 0, len * k, w * k, time); c.restore();
};
/** Round and round while it lasts, in two halves that chase each other. */
const wheel = (id: string, x: number, y: number, r: number, w: number, turns = 0.42): Draw => (c, { on, fade, time }) => {
  if (on < 0 || fade <= 0) return;
  for (const s of [0, Math.PI]) sweep(c, id, x, y, r, s + on * turns - 2.3, s + on * turns, w, 1, 1 - fade, time);
};
/** The same flat along the ground, both ways. */
const flat = (id: string, r: number, w: number, y = -9): Draw => (c, { on, fade, time }) => {
  if (on < -1 || fade <= 0) return;
  c.save(); c.translate(4, y); c.scale(1, 0.32);
  sweep(c, id, 0, 0, r, 2.6, -0.9, w, easeOut((on + 2) / 4), 1 - fade, time); sweep(c, id, 0, 0, r * 0.94, -0.5, -4, w, easeOut(on / 4), 1 - fade, time);
  c.restore();
};
/** The air parts around somebody who comes down like that. */
const plunge = (colors: readonly string[], x: number, w: number, h = 120): Draw => (c, { on, fade, time }) => {
  if (on < 0 || fade <= 0) return;
  for (let i = 0; i < 5; i++) { const q = (time * 0.07 + i / 5) % 1, d = (i - 2) * w * 0.5; cut(c, x + d, -20 - q * h * 0.7, -Math.PI / 2, 2.6 * (1 - q) * fade, 1, [colors[i % colors.length]], 34); }
  c.save(); c.globalAlpha *= fade * 0.9; c.strokeStyle = colors[colors.length - 1]; c.lineWidth = 2.4;
  for (const [i, k] of [1, 0.72].entries()) { c.beginPath(); c.arc(x, -6, w * k, 0.35 + i * 0.1, Math.PI - 0.35 - i * 0.1); c.stroke(); }
  c.restore();
};
const quake = (front: boolean): Draw => (c, { on, fade, time }) => { if (on < 0) return; if (front) knock(30, -10)(c, { on } as Cast); else { trail(c, 'brick', 12, 78, easeOut((on + 1) / 6), Math.min(1, fade * 1.3), time, 3); for (const [i, x] of [24, 58].entries()) if (on >= i * 2) boulder(c, i, x, 14 - 32 * easeOut((on - i * 2 + 1) / 4) * fade, 15 * Math.min(1, fade + 0.3), i * 2 + 0.4); } };
const landslide: Draw = (c, p) => { const { on, wind, time, fade } = p, k = on < 0 ? wind : fade; halo(c, VIOLET, 0, -20, 90 * k, 0.8); for (let i = 0; i < 9; i++) { const q = (time * 0.05 + i / 9) % 1; boulder(c, i, (hash(i) - 0.5) * 66, -34 - q * 120, (4 + 8 * hash(i + 4)) * (1 - q) * k, time * 0.1 + i); } plunge(GRAVITY, 0, 34, 150)(c, p); };
const groundWire: Draw = (c, { on, fade, time }) => { if (on < 0 || fade <= 0) return; trail(c, 'volt', 8, 104, clamp01((on + 1) / 5), fade, time); for (const [i, x] of [30, 62, 94].entries()) if (on >= i * 2 && on < i * 2 + 7) { boom(c, DISCHARGE, x, -12, 30, (on - i * 2 + 1) / 8, i); fork(c, x, 0, x + 6, -44 * (1 - (on - i * 2) / 8), 7, i + on); } };
const field: Draw = (c, { on, fade, wind, time }) => { const k = on < 0 ? wind : fade, r = 50 * k; halo(c, CYAN, 0, -32, r * 2.2, 0.8); jolts(c, 0, -32, r * 1.15, 7, time, 6 * k); if (on >= 0) for (const s of [0, 1]) sweep(c, 'volt', 0, -32, r * (0.86 + 0.14 * ((on % 6) / 6)), s * Math.PI + time * 0.2, s * Math.PI + time * 0.2 + 2.9, 12, 1, 0, time); };
const fromTheSky: Draw = (c, { on, fade, time }) => { if (on < 0 || fade <= 0) return; const s = Math.floor(time / 5) * 5; for (let i = 0; i < 2; i++) fork(c, (hash(s + i) - 0.5) * 50, -330, 0, -8, (13 - i * 5) * fade, s + i); halo(c, CYAN, 0, -12, 110 * fade, 1); jolts(c, 0, -8, 54 * fade, 6, time, 6 * fade); };
const tripThread: Draw = (c, { on, wind, fade, time }) => {
  const far = on < 0 ? 24 + 10 * wind : 24 + 104 * easeOut((on + 2) / 4), a = on < 0 ? wind : fade;
  if (a <= 0) return;
  c.save(); c.globalAlpha *= Math.min(1, a * 1.6);
  for (let i = 0; i < 3; i++) thread(c, 26, -40 + i * 2, far, -5 - i * 3, 14 * (on < 0 ? 1 : fade) * Math.sin(time * 0.4 + i), 2);
  if (on >= 0) { thread(c, 24, -4, far, -4, 0, 2.6); for (const x of [40, 78, 116]) if (x < far + 6) wave(c, x, -5, 12, 2, ELEMENT.twine[1], 0.35); twinkle(c, far, -6, 24 * fade, time * 0.1, '#ffffff'); }
  c.restore();
};
const swingIn = (front: boolean): Draw => (c, { on, fade, wind, time }) => { const k = on < 0 ? wind : fade; if (front) return swing('twine', 8, -36, 52, 0.4, -1.8, 20)(c, { on, time } as Cast); for (const d of [-3, 3]) thread(c, 6 + d, -78, -60 + d, -78 - 420 * k, 4 * Math.sin(time * 0.5), 1.8 * k); };
const pins: Draw = (c, { on, fade, time }) => { if (on < -1 || fade <= 0) return; const far = 26 + 44 * easeOut((on + 2) / 4); for (const [i, a] of [-0.34, -0.1, 0.14, 0.38].entries()) { const [x, y] = [14 + Math.cos(a) * far, -36 + Math.sin(a) * far]; cut(c, x, y, a, 3.2 * fade, 1, [ELEMENT.twine[0], ELEMENT.twine[1], '#ffffff'], 24); thread(c, 12, -36, x - Math.cos(a) * 20, y - Math.sin(a) * 20, 5 * Math.sin(time * 0.6 + i), 1.2 * fade); if (on < 4) twinkle(c, x + Math.cos(a) * 22, y + Math.sin(a) * 22, 13 * fade, i, '#ffffff'); } };
const yoyo: Draw = (c, { on, wind, fade, time }) => { const k = on < 0 ? wind : fade; for (const d of [-2, 2]) thread(c, d, -52, d * 6, -52 - 330 * k, 3 * Math.sin(time * 0.6 + d), 1.8 * k); if (on >= 0) for (const s of [0, Math.PI]) sweep(c, 'twine', 0, -26, 40, s + time * 0.5 - 2.4, s + time * 0.5, 18, 1, 1 - fade, time); };
/** KJ does not need more than this: ink where it lands, and the air giving way. */
const stamp = (x: number, y: number, r: number): Draw => (c, { on }) => { if (on < 0 || on > 6) return; const k = 1 - on / 7; if (on < 4) c.drawImage(SPEED[on % 3](), x - r, y - r, r * 2, r * 2); cut(c, x - r * 0.3, y, 0, r * 0.11 * k, 1, [ELEMENT.kj[0], '#ffffff'], r * 0.8); wave(c, x, y, r * (0.25 + 0.6 * easeOut(1 - k)), 5 * k, on & 2 ? ELEMENT.kj[1] : '#ffffff'); if (on < 5) flare(c, x, y, r * 0.12 * k, r * 1.1); };
const getDown: Draw = (c, p) => { const { on, fade, time } = p; if (on < 0 || fade <= 0) return; for (const [color, k] of [[ELEMENT.kj[0], 1], ['#ffffff', 0.62], ['#12060a', 0.34]] as const) { c.fillStyle = color; c.beginPath(); c.moveTo(-24 * k, -8); for (let i = 1; i < 6; i++) c.lineTo((-24 + i * 1.5 + 9 * hash(Math.floor(time / 5) + i)) * k, -8 - i * 26 * fade); c.lineTo(8 * k, -190 * k * fade); for (let i = 5; i > 0; i--) c.lineTo((26 - i * 1.5 - 9 * hash(Math.floor(time / 5) + i + 7)) * k, -8 - i * 26 * fade); c.lineTo(30 * k, -8); c.fill(); } plunge([ELEMENT.kj[1], '#ffffff'], 6, 32)(c, p); };
/** Jun's blade draws a line; the light on it is all that is seen. */
const edge = (x: number, y: number, ang: number, len: number, w = 8): Draw => (c, { on }) => { if (on < -1 || on > 10) return; const k = 1 - clamp01((on - 1) / 9); cut(c, x, y, ang, w * k, 1, [BLOODY, AMBER, '#ffffff'], len * easeOut((on + 2) / 4)); if (on >= 0 && on < 6) twinkle(c, x + Math.cos(ang) * len * 0.4, y + Math.sin(ang) * len * 0.4, 26 * k, 0.3, '#ffffff'); };
const nail: Draw = (c, p) => { const { on, fade, time } = p; if (on < 0 || fade <= 0) return; cut(c, 10, -46, -Math.PI / 2, 8 * fade, 1, [BLOODY, AMBER, '#ffffff'], 120); plunge([AMBER, '#ffffff'], 10, 22)(c, p); twinkle(c, 11, 2, 26 * fade, time * 0.08, '#ffffff'); };
const heel: Draw = (c, p) => { const { on, fade, time } = p; if (on < 0 || fade <= 0) return; surge(c, -8, -210, 8, -2, Math.floor(time / 5), 17 * fade); cut(c, 8, -60, -Math.PI / 2, 9 * fade, 1, GLEAM, 110); plunge([COLD, '#ffffff'], 8, 28)(c, p); halo(c, HEAT, 8, -4, 60 * fade, 1); };
const EVERYBODY: Record<string, Record<string, Power>> = {
  ace: {
    low: { back: (c, { on, fade, time }) => trail(c, 'ace', 10, 58, easeOut((on + 2) / 5), on < -1 ? 0 : fade, time), front: flat('ace', 46, 20) }, rush: { back: tail([], FIRE, 6, -34, Math.PI - 0.12, 96, 17), front: pop('ace', 26, -44, 40) },
    air: { front: all(wheel('ace', 4, -34, 48, 24), pop('ace', 26, -34, 26)) }, dive: { back: tail([], FIRE, 6, -14, -Math.PI / 2 - 0.2, 130, 24), front: plunge(ELEMENT.ace, 10, 28) },
  },
  brick: { low: { back: quake(false), front: quake(true) }, rush: { back: (c, { on, wind, fade, time }) => orbit(c, 6, -36, 40, time * 2, false, 7, 9 * (on < 0 ? wind : fade)), front: all((c, { on, wind, fade, time }) => orbit(c, 6, -36, 40, time * 2, true, 7, 9 * (on < 0 ? wind : fade)), knock(38, -44)) }, air: { front: all(swing('brick', 2, -42, 58, -2.3, 1.1, 36), knock(26, -26)) }, dive: { back: landslide } },
  zip: { low: { front: flat('zip', 40, 22) }, rush: { back: (c, { f, on, fade }) => { if (on >= -2) for (let i = 3; i > 0; i--) silhouette(c, ROSTER[f.char].body, DASH, -i * 22 * fade, 0, 1, ELEMENT.zip[i & 1], (0.6 - i * 0.14) * fade); }, front: all(jab('zip', -36, 58, 9), swing('zip', 2, -34, 46, -1.6, 1.2, 18, 1)) }, air: { front: all(wheel('zip', 2, -30, 44, 24, 0.7)) }, dive: { back: tail(['#3a2a7a', '#35d6b4', '#e6fff7'], GREEN, 8, -14, -Math.PI / 2 - 0.5, 110, 15), front: plunge(ELEMENT.zip, 12, 24) } },
  volt: { low: { front: groundWire }, rush: { back: tail(JETS.charge, CYAN, -10, -18, Math.PI, 130, 15), front: (c, { on, fade, time }) => { if (on >= 0) { sweep(c, 'volt', 30, -20, 26, -1.5, 1.5, 12, 1, 1 - fade, time); jolts(c, 24, -20, 46 * fade, 5, time, 6 * fade); } } }, air: { front: field }, dive: { back: fromTheSky } },
  comet: { low: { front: flat('comet', 42, 22) }, rush: { back: tail(JETS.light, PINK, 8, -36, Math.PI, 110, 19), front: pop('comet', 32, -38, 36) }, air: { back: (c, { on, wind, fade, time }) => { const k = on < 0 ? wind : fade; halo(c, PINK, 4, -32, 80 * k, 0.9); star(c, 4, -32, 25 * k, time * 3); }, front: wheel('comet', 4, -32, 44, 20, 0.5) }, dive: { back: tail(JETS.light, PINK, 2, -10, -Math.PI / 2, 150, 22), front: (c, p) => { const { on, wind, fade, time } = p, k = on < 0 ? wind : fade; star(c, 2, 0, 15 * k, time * 2); twinkle(c, 2, 0, 38 * k, time * 0.08, '#ffffff'); } } },
  twine: { low: { front: tripThread }, rush: { back: swingIn(false), front: swingIn(true) }, air: { front: pins }, dive: { back: yoyo } },
  kj: { low: { front: stamp(32, -12, 52) }, rush: { front: stamp(38, -42, 92) }, air: { front: all(stamp(34, -44, 60), stamp(-30, -44, 34)) }, dive: { back: getDown } },
  jun: { low: { back: prints('low', [-14, 0, 0.5]), front: edge(26, -10, 0.04, 62, 7) }, rush: { back: prints('rush', [-24, 0, 0.6], [-50, 0, 0.32]), front: edge(20, -40, -0.14, 104, 10) }, air: { back: prints('air', [-10, 10, 0.4]), front: all(swing('jun', 4, -40, 60, -2.3, 1.2, 30), edge(28, -36, 0.7, 60, 6)) }, dive: { front: nail } },
  shinji: { low: { back: echoes('low', [-18, 0, 0.6]), front: (c, { on }) => { if (on < -1 || on > 8) return; const k = 1 - clamp01(on / 9); surge(c, -14, -6, 46, -10, on >> 2, 9 * k); cut(c, 28, -10, 0.02, 7 * k, 1, GLEAM, 44); if (on < 4) twinkle(c, 36, -10, 26 * k, 0.7, '#ffffff'); } }, rush: { back: echoes('rush', [-34, 0, 0.8], [-70, 0, 0.5], [-108, 0, 0.3]), front: straight(-42, 46, 1.35) }, air: { back: echoes('air', [-12, 0, 0.6]), front: all(straight(-46, 40, 0.6), straight(-30, 44, 0.6, 3), straight(-52, 42, 0.6, 6), straight(-38, 46, 1, 8)) }, dive: { back: heel } },
};

const POWERS: Record<string, Record<string, Power>> = {
  arsen: ARSENAL,
  sen: STILLWATER,
  vesper: NIGHTFALL,
  shinji: {
    a1: { back: echoes('a1', [-22, 0, 0.8], [-44, 0, 0.45]), front: straight(-45, 43, 1) }, a2: { back: echoes('a2', [-26, 0, 0.85], [-52, 0, 0.5]), front: straight(-46, 45, 1.25) },
    a3: { back: echoes('a3', [-14, -6, 0.7], [-20, 6, 0.5], [-40, 0, 0.35]), front: flurry }, a4: { back: echoes('a4', [-12, 14, 0.7], [-22, 30, 0.4]), front: wrongSide },
    up: { back: echoes('up', [-3, 24, 0.75], [-6, 50, 0.45]), front: kneeUp }, m1: { front: skybreak }, m2: { back: reachFor }, m2t: { back: pain, front: snap }, m3: { back: nothing }, m4: { back: (c, p) => { pressure(c, p); burst(onePunch).back!(c, p); }, front: burst(onePunch).front },
  },
  jun: {
    a1: { back: prints('a1', [-13, 0, 0.6], [-26, 0, 0.3]), front: press(44, -44) }, a2: { back: prints('a2', [-15, 0, 0.6], [-30, 0, 0.3]), front: press(42, -46, 1.25) },
    a3: { back: prints('a3', [-16, 0, 0.45]), front: rake }, a4: { back: prints('a4', [-10, 12, 0.6], [-20, 22, 0.32]), front: all(swing('jun', 2, -42, 62, 1.9, -1.8, 34), heaven) },
    up: { back: all(rise, prints('up', [-3, 26, 0.7], [-6, 52, 0.4], [-9, 78, 0.2])), front: all(swing('jun', 2, -46, 58, 1.7, -1.9, 20), jaw) },
    m1: { front: knife }, m2: { back: drawn }, m2t: { back: blackout, front: lines }, m3: { back: seal, front: vanish }, m4: { back: (c, p) => { oneInch(c, p); burst(inch).back!(c, p); }, front: burst(inch).front },
  },
  kj: { m1: { back: stoic }, m2t: { front: ravage }, m3: { front: seasons }, m4: burst(twenty) },
  ace: {
    a1: { front: all(jab('ace', -42), pop('ace', 40, -42, 22)) }, a2: { front: all(jab('ace', -40, 50, 11), pop('ace', 44, -40, 25)) },
    a3: { front: all(swing('ace', 4, -38, 54, 1.5, -1.5, 28), pop('ace', 34, -62, 34)) }, up: { front: all(swing('ace', 4, -44, 50, 1.6, -1.9, 26), pop('ace', 20, -74, 34)) },
    m1: { back: phoenix }, m2: { back: kindle }, m2t: { back: fallingStar }, m3: { back: fireRing(false), front: fireRing(true) }, m4: { back: (c, p) => { sunCannonEnd(c, p); burst(sunCannon).back!(c, p); }, front: burst(sunCannon).front },
    counterStrike: { front: all(swing('ace', 2, -40, 82, -2.5, 1.1, 46), pop('ace', 42, -40, 66, 13)) },
  },
  brick: {
    a1: { front: all(jab('brick', -46, 48, 13), knock(42, -46)) }, a2: { front: all(jab('brick', -50, 44, 15), knock(40, -50)) }, a3: { back: stonePop, front: swing('brick', 6, -44, 50, 1.4, -1.4, 24) },
    up: { front: all(swing('brick', 2, -48, 56, 1.7, -1.9, 32), knock(20, -88)) }, m1: { front: swing('brick', 2, -52, 60, 1.6, -1.7, 34) },
    m2: { front: gripReach }, m2t: { back: gripHold(false), front: gripHold(true) }, m4: { front: meteor },
  },
  zip: {
    a1: { front: jab('zip', -38, 46, 7) }, a2: { front: all(jab('zip', -36, 48, 7), swing('zip', 8, -36, 40, 0.9, -0.7, 12)) },
    a3: { front: all(jab('zip', -44, 52, 6), jab('zip', -30, 52, 6, 3), jab('zip', -38, 56, 7, 6)) }, a4: { front: all(swing('zip', 2, -40, 56, 1.9, -2.2, 24), swing('zip', 2, -40, 40, 2.3, -1.6, 14, 1)) },
    up: { front: swing('zip', 4, -44, 50, 1.6, -1.8, 22) }, m1: { back: cyclone(false), front: cyclone(true) }, m2: { front: flashStep }, m3: { front: swing('zip', 6, -36, 44, 1.6, -1.1, 18) },
    m3t: { back: night, front: dance }, m4: burst(shadows),
  },
  volt: {
    a1: { front: all(jab('volt', -40), pop('volt', 38, -40, 24)) }, a2: { front: all(jab('volt', -40, 48, 10), pop('volt', 42, -40, 28)) }, a3: { front: all(swing('volt', 4, -40, 50, 1.4, -1.5, 22), pop('volt', 26, -60, 42)) },
    up: { front: all(swing('volt', 4, -46, 52, 1.6, -1.8, 24), pop('volt', 24, -82, 42)) }, m1: { front: dome }, m2: { front: lash }, m2t: { front: lashHold }, m3: { front: charge }, m4: { front: stormCall },
  },
  comet: {
    a1: { front: all(jab('comet', -42), pop('comet', 38, -42, 22)) }, a2: { front: all(jab('comet', -40, 48, 10), pop('comet', 42, -40, 25)) },
    a3: { front: all(jab('comet', -50, 56, 7), jab('comet', -32, 54, 7, 2), jab('comet', -42, 60, 8, 4), jab('comet', -54, 52, 6, 6), pop('comet', 46, -42, 38, 14)) },
    a4: { front: all(swing('comet', 2, -42, 58, 1.7, -1.9, 38), pop('comet', 30, -70, 32)) }, up: { front: all(swing('comet', 2, -46, 54, 1.7, -1.9, 30), pop('comet', 18, -84, 34)) },
    m1: { back: shootingStar }, m2: { back: stardash }, m2t: { front: hammer }, m3: { front: barrage }, m4: burst(supernova),
  },
  twine: {
    a1: { front: needle(-48) }, a2: { front: needle(-46) }, a3: { front: all(needle(-52, 56), swing('twine', 6, -44, 54, 1.2, -1.5, 14)) }, up: { front: all(swing('twine', 4, -48, 56, 1.6, -1.8, 18), needle(-60, 60)) },
    m1: { back: skyhook(false), front: skyhook(true) }, m2: { front: cast }, m2t: { front: puppet }, m3: { front: flick }, m4: burst(cradle),
  },
};
/** Blasts and stars somebody's moves are made of, to be painted before the fight. */
export const SPRITES: Record<string, (() => unknown)[]> = {
  arsen: [...ARMORY, ...FIREBALL, ...tufts(), ...walls(), ...streams(), ...arcsOf('ace'), FIRE], kj: [], sen: [() => drawArm(canvas(1, 1)[1], 'tachi'), () => drawArm(canvas(1, 1)[1], 'saya'), LIME, MIST], vesper: [...(['evenfall', 'evenlit', 'daybreak'] as const).map((a) => () => drawArm(canvas(1, 1)[1], a)), AFTERGLOW, SHADE], shinji: [SPARK, HEAT, ...[NIGHT, BLAZE, '#ffffff', COLD, ICE].flatMap((color) => [0, 1, 2].map((n) => () => inkOf(n, color)))], jun: [RAGGED, EMBER, ...PUFF], ace: [...arcsOf('ace'), ...FIREBALL, ...tufts(), ...streams(), SUN, FIRE], brick: [...arcsOf('brick'), ...CRUSH, ...FIREBALL, ...streams(), VIOLET, ...[0, 1, 2].map((n) => () => { const [cv, c] = canvas(8, 8); boulder(c, n, 4, 4, 4, 0); return cv; })],
  zip: [...arcsOf('zip'), DUSK, GREEN], volt: [...arcsOf('volt'), ...DISCHARGE, CLOUDLET, CYAN], comet: [...arcsOf('comet'), ...STARBURST, ...streams(JETS.light), ...tufts(ELEMENT.comet), STAR, PINK, GOLD], twine: [...arcsOf('twine'), GREEN],
};

/** Blows that have not landed yet: a crack of light in whoever they are for, and a ring closing in on the moment. */
function overdue(c: Ctx, f: Fighter, h: number, fuse: number) {
  const near = 1 - clamp01(f.markLeft / fuse), y = f.y - h * 0.55, side = f.marks % 2 ? 1 : -1;
  for (let i = 0; i < f.marks; i++) { const a = i * 2.1 + 0.5, [x, q] = [f.x + Math.cos(a) * 9, y + Math.sin(a) * 17]; halo(c, SPARK, x, q, 16 + 12 * near, 0.6 + 0.4 * near); surge(c, x - Math.cos(a + 1) * 12, q - Math.sin(a + 1) * 12, x + Math.cos(a + 1) * 12, q + Math.sin(a + 1) * 12, f.marks * 7 + i, 4 + 4 * near); }
  c.save();
  c.globalAlpha *= 0.25 + 0.75 * near;
  wave(c, f.x, y, 20 + 46 * (1 - near), 1.4 + 2.2 * near, near > 0.75 ? '#ffffff' : COLD);
  c.globalAlpha *= near * near; // the next one is already on its way
  const b = ROSTER.find((r) => r.id === 'shinji')!.body, x = f.x - side * (96 - 52 * near);
  for (let i = 3; i >= 0; i--) silhouette(c, b, ANIMS.shinji.a2.keys[0][1], x - side * i * 15, f.y, side, i ? COLD : ICE, i ? 0.5 - i * 0.12 : 0.85);
  cut(c, x + side * 7, f.y - 57, 0, 2.4, 1, ['#ffffff'], 16); // two eyes, and nobody behind them
  for (let i = 0; i < 3; i++) surge(c, x - side * 80, f.y - 14 - i * 20, x + side * 6, f.y - 20 - i * 17, f.markLeft * 3 + i, 5);
  c.restore();
}
/** What somebody's moves have left on them, waiting for the finisher. */
function drawMarks(c: Ctx, s: GameState, f: Fighter, time: number) {
  const m = markOn(s, f);
  if (!m || f.state === ST.DEAD || f.state === ST.OUT) return;
  const id = ROSTER[s.fighters[f.markBy].char].id, h = ROSTER[f.char].stats.height, colors = ELEMENT[id];
  if (id === 'arsen') return; // his hang around them, see arsen.ts
  if (id === 'shinji') return overdue(c, f, h, m.fuse!);
  if (id === 'sen') return ripples(c, f, time);
  c.save();
  if (f.markLeft < 60 && f.markLeft % 14 < 6) c.globalAlpha *= 0.35; // about to go
  for (let i = 0; i < f.marks; i++) {
    const a = (i / 3) * TAU + time * 0.07, x = f.x + Math.cos(a) * 25, y = f.y - h * 0.55 + Math.sin(a) * 9, on = [[-7, 0.74], [8, 0.5], [-3, 0.28]][i];
    if (id === 'ace') { halo(c, FIRE, f.x + on[0], f.y - h * on[1], 22, 0.8); lick(c, f.x + on[0], f.y - h * on[1], 7.5, -Math.PI / 2 + Math.sin(time * 0.2 + i) * 0.3, time + i * 9, 3.4); }
    else if (id === 'brick') { halo(c, VIOLET, x, y, 18, 0.9); boulder(c, i, x, y, 7.5, a); }
    else if (id === 'zip') cut(c, f.x + on[0] * 0.5, f.y - h * on[1], [0.7, -0.6, 0.35][i], 3.4 + Math.sin(time * 0.3 + i), 1, [colors[0], colors[1], '#ffffff'], 21);
    else if (id === 'volt') { const n = Math.floor(time / 5) * 3 + i, [p, q] = [hash(n) * TAU, hash(n + 7) * TAU]; halo(c, CYAN, x, y, 16, 0.8); bolt(c, f.x + Math.cos(p) * 18, f.y - h / 2 + Math.sin(p) * h * 0.45, f.x + Math.cos(q) * 18, f.y - h / 2 + Math.sin(q) * h * 0.45, 4, n); }
    else if (id === 'jun') { const [px, py, q] = [f.x + on[0], f.y - h * on[1], (time * 0.03 + i / 3) % 1]; halo(c, EMBER, px, py, 17, 0.9); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(px, py, 2.6, 0, TAU); c.fill(); wave(c, px, py, 4 + 10 * q, 2.2 * (1 - q), colors[1]); cut(c, px, py, 0, 1.2, 1, [colors[2]], 15); }
    else if (id === 'comet') { halo(c, PINK, x, y, 18, 0.9); twinkle(c, x, y, 11, time * 0.1 + i, i % 2 ? colors[1] : '#ffffff'); }
    else { const [px, py] = [f.x + on[0], f.y - h * on[1]]; halo(c, GREEN, px, py, 16, 0.7); for (const d of [-0.8, 0.8]) line(c, colors[2], 1.8, [px - Math.cos(d) * 5.5, py - Math.sin(d) * 5.5], [px + Math.cos(d) * 5.5, py + Math.sin(d) * 5.5]); }
  }
  c.restore();
}

/** The power a fighter is using right now, behind (`back`) or in front of everyone. `paused`: how long each one's move has stood still in hit pauses. */
/** What becomes a swing with a sword or a hammer in hand. */
const SWUNG = new Set(['a1', 'a2', 'a3', 'a4', 'up', 'low', 'rush', 'air', 'dive']);
export function drawPowers(ctx: Ctx, s: GameState, time: number, layer: 'back' | 'front', paused: number[] = [], racks: (Rack | undefined)[] = []) {
  if (layer === 'front') for (const f of s.fighters) drawMarks(ctx, s, f, time);
  for (const f of s.fighters) {
    if (layer === 'front' && f.stance && f.state !== ST.DEAD && f.state !== ST.OUT) { const by = ROSTER[s.fighters[f.stanceBy]?.char]?.stance; if (by && (f.stance < by.max || f.state === ST.BREAK)) worn(ctx, f, by.max, ROSTER[f.char].stats.height, time); }
    if (layer === 'front' && f.breath && f.state !== ST.DEAD && f.state !== ST.OUT) breathHeld(ctx, f, time);
    if (layer === 'back' && ROSTER[f.char].id === 'shinji' && f.state !== ST.DEAD && f.state !== ST.OUT) gaze(ctx, f);
    const leash = ROSTER[f.char].moves.m2.leash;
    // Whoever is on his thread can see it, and so can he. It gets thinner until it breaks.
    if (leash && layer === 'back') for (const v of s.fighters) {
      if (v === f || heldBy(s, f) === v || !strung(s, f, v, leash)) continue;
      const left = 1 - (s.frame - v.lastHitFrame) / STRUNG, far = Math.hypot(v.x - f.x, v.y - f.y);
      thread(ctx, f.x + f.facing * 26, f.y - 46, v.x, v.y - ROSTER[v.char].stats.height * 0.55, (1 - far / leash) * 60 + Math.sin(time * 0.2) * 5, 0.5 + left * 1.1);
    }
    if (f.state !== ST.ATTACK) continue;
    const ch = ROSTER[f.char];
    const mv = ch.moveList[f.move];
    const key = ch.moveKeys[f.move], draw = (POWERS[ch.id][key] ?? EVERYBODY[ch.id]?.[key])?.[layer];
    if (!draw || ((f.weapon === 1 || f.weapon === 2) && SWUNG.has(key))) continue; // a blade has nothing to do with fire
    const on = f.moveFrame - mv.startup - 1;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(f.facing, 1);
    draw(ctx, {
      f, mv, on, since: on < 0 ? on : on + (paused[f.slot] ?? 0), time, fr: f.moveFrame,
      wind: clamp01(f.moveFrame / (mv.startup + 1)),
      fade: on < mv.active ? 1 : clamp01(1 - (on - mv.active + 1) / Math.min(12, mv.recovery)),
      held: heldBy(s, f), rack: racks[f.slot],
    });
    ctx.restore();
  }
}
