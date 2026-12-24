// From one menu to the next: water in the color of the sign that was pressed floods the screen, its name still on it, and opens again on whatever comes next.
// The fighter you picked last goes through with it. The menus themselves know nothing of this; ui/dom.ts changes them over while they are covered.
import { COLORS } from '@stick/shared';
import { ROSTER } from '../sim/characters';
import type { Who } from './cinema';
import { Figure } from './figure';
import { land, placard, swift } from './lettering';
import { posed, round, type Stand } from './life';
import { darken, hash, TAU, type Ctx } from './paint';
import { lighten, PAINT } from './tropics';

/** `dive`: out of the sign and into the next screen. `back`: up from below, and drained again. `surf`: a wave from side to side. `drop`: comes down over a fight. */
export type Tide = 'dive' | 'back' | 'surf' | 'drop';
/** When everything is covered, and when it is over, in ms. */
export const TIDES: Record<Tide, readonly [covered: number, over: number]> = { dive: [240, 600], back: [190, 500], surf: [270, 620], drop: [140, 400] };
export interface Course { kind: Tide; /** Where it starts, from 0 to 1 across the screen. */ x: number; y: number; color?: string; label?: string; who: Who }

const INK = '#33143a', FOAM = '#fffaf0';
/** A splash seen from above: a rounded blob with fingers, `r` large. */
function blob(c: Ctx, x: number, y: number, r: number, seed: number, turn: number, wild = 0.2) {
  const n = 26, at = (i: number): [number, number] => { const a = (i / n) * TAU + turn, d = r * (1 + wild * ((i % 2 ? 1 : -0.6) * hash(seed + (i % n)) ** 1.4 + 0.5 * Math.sin((i / n) * TAU * 3 + seed))); return [x + Math.cos(a) * d, y + Math.sin(a) * d]; };
  c.beginPath();
  for (let i = 0; i <= n; i++) { const [ax, ay] = at(i), [bx, by] = at(i + 1), mx = (ax + bx) / 2, my = (ay + by) / 2; if (i) c.quadraticCurveTo(ax, ay, mx, my); else c.moveTo(mx, my); }
  c.closePath();
}
/** Water whose surface is at `y`, over the whole width; `up` is the side the air is on. */
function level(c: Ctx, X: number, Y: number, y: number, t: number, seed: number, up = 1) {
  c.beginPath(); c.moveTo(-X - 60, Y * up + 60 * up);
  let [px, py] = [-X - 60, y];
  for (let x = -X - 60, i = 0; x <= X + 130; x += 58, i++) { const q = y + up * (34 * Math.sin(x * 0.009 + t * 0.011 + seed) - 30 * Math.abs(Math.sin(x * 0.0135 - t * 0.008 + seed * 2)) - (i % 2) * 44 * hash(seed + i)); if (i) c.quadraticCurveTo(px, py, (px + x) / 2, (py + q) / 2); else c.lineTo(x, q); [px, py] = [x, q]; }
  c.lineTo(X + 60, Y * up + 60 * up); c.closePath();
}
/** The front of a breaker at `x`: it leans over what is ahead of it. */
function front(c: Ctx, X: number, Y: number, x: number, t: number, seed: number) {
  c.beginPath(); c.moveTo(-X - 900, -Y - 60);
  c.lineTo(x + 150, -Y - 60);
  c.bezierCurveTo(x + 290, -Y * 0.72, x + 250, -Y * 0.36, x + 96, -Y * 0.42 + 14 * Math.sin(t * 0.02 + seed));
  c.bezierCurveTo(x + 40, -Y * 0.1, x - 40, Y * 0.3, x + 130, Y + 60);
  c.lineTo(-X - 900, Y + 60); c.closePath();
}
/** What is left when all writing is gone: bands of darker and lighter water on their way. */
function bands(c: Ctx, X: number, Y: number, t: number, color: string) {
  for (const [col, y, seed, v] of [[lighten(color, 0.16), -Y * 0.55, 1, 0.9], [darken(color, 0.82), -Y * 0.05, 4, -1.2], [darken(color, 0.66), Y * 0.5, 8, 1.6]] as const) {
    c.fillStyle = col; c.beginPath(); c.moveTo(-X - 60, Y + 60);
    for (let x = -X - 60; x <= X + 60; x += 44) c.lineTo(x, y + x * -0.16 + 46 * Math.sin(x * 0.0062 + seed + t * 0.006 * v) + 16 * Math.sin(x * 0.017 - t * 0.009 * v));
    c.lineTo(X + 60, Y + 60); c.fill();
  }
}
const drops = (c: Ctx, x: number, y: number, far: number, k: number, seed: number, n = 16, from = 0, to = TAU) => {
  for (let i = 0; i < n; i++) {
    const a = from + (to - from) * hash(seed + i), d = far * (0.6 + 0.75 * hash(seed + i + 40)) * swift(k), r = (5 + 20 * hash(seed + i + 80) ** 2) * (1 - k * 0.8), px = x + Math.cos(a) * d, py = y + Math.sin(a) * d + 260 * k * k;
    for (const [col, m] of [[INK, 1.35], [FOAM, 1]] as const) { c.fillStyle = col; c.beginPath(); c.arc(px, py, r * m, 0, TAU); c.fill(); }
  }
};

const JUMP: [number, Stand][] = [[0, [0, 0.7, -14, 0, 12, 0, 30, -20, -70, 30, 60, 60]], [10, [0, 1, -20, 20, 14, 26, 10, -20, 150, 20, 168, 10]], [20, [0, 0.8, 10, 34, 22, 40, 70, 20, 100, 60, 90, 90]], [34, [0, 1, -10, 4, -6, 0, 6, -10, 172, 4, 176, 4]]]; // off, a somersault, and hands first
const LEAP: [number, Stand][] = [[0, [0, 1, -8, 0, 6, 4, 0, -20, 160, 10, 172, 6]], [14, [0, 0.8, -4, 34, 20, 30, -10, -30, -130, 30, 140, 30]], [30, [0, 0.9, -20, 12, 18, 20, 14, 10, -80, 40, 80, 40]]];
const RIDE: [number, Stand][] = [[0, [-2, 0.66, -26, 0, 24, 0, 26, -20, -96, 20, 84, 26]], [16, [3, 0.58, -26, 0, 24, 0, 34, -26, -110, 30, 98, 16]], [36, [0, 0.7, -26, 0, 24, 0, 18, -16, -90, 16, 80, 30]]];
const loop = (keys: [number, Stand][]) => ({ frames: 9999, keys: [...keys, [9998, keys[keys.length - 1][1]]] as [number, Stand][] });

/** One frame of it on an empty canvas, `ms` after it began. */
export function drawTide(c: Ctx, w: number, h: number, o: Course, fig: Figure, ms: number) {
  const { kind, who } = o, [covered, over] = TIDES[kind], u = Math.min(w / 1280, h / 720), X = w / 2 / u, Y = h / 2 / u, color = o.color ?? PAINT.sea;
  const k = Math.min(1, ms / covered), r = Math.max(0, (ms - covered) / (over - covered)), ox = (o.x * 2 - 1) * X, oy = (o.y * 2 - 1) * Y, far = Math.hypot(X + Math.abs(ox), Y + Math.abs(oy));
  const person = (keys: [number, Stand][], frame: number, x: number, y: number, s: number, way: number, rot = 0, board = false) => {
    c.save(); c.translate(x, y); c.rotate(rot); c.scale(s, s);
    if (board) for (const [col, a, b] of [[INK, 46, 8.5], [FOAM, 42.5, 5.6], [PAINT.coral, 42.5, 1.8]] as const) { c.fillStyle = col; c.beginPath(); c.ellipse(0, 5, a, b, 0, 0, TAU); c.fill(); }
    const tint = COLORS[who.color % COLORS.length];
    fig.update(0, 0, way, { pose: posed(ROSTER[who.char].body, round(loop(keys), frame)), rot: 0, turn: 0, limp: 0, strike: -1, snap: true }, true);
    fig.draw(c, tint, darken(tint), way, 1);
    c.restore(); c.globalAlpha = 1;
  };
  const name = (x: number, y: number, size: number, a = 1) => { if (!o.label || a <= 0) return; c.save(); c.translate(x, y); c.rotate(-0.09); placard(c, o.label, 0, 0, 150, { align: 'center', fill: ['#ffffff', '#fff1cf'], max: 1050 }, size); c.restore(); };
  c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.globalCompositeOperation = 'source-over';
  c.clearRect(0, 0, w, h);
  c.setTransform(u, 0, 0, u, w / 2, h / 2);
  c.lineJoin = 'round';

  if (kind === 'dive') {
    // Out of the sign, one color after the other.
    if (r <= 0) {
      const reach = (late: number) => far * 1.42 * Math.max(0, (k - late) / (1 - late)) ** 1.5;
      for (const [col, late, seed] of [[INK, 0, 3], [FOAM, 0.03, 3], [lighten(color, 0.4), 0.12, 9], [color, 0.2, 14]] as const) { const R = reach(late); if (R > 0) { blob(c, ox, oy, R + 40, seed, k * 0.5); c.fillStyle = col; c.fill(); } }
      if (k >= 0.999) { c.fillStyle = color; c.fillRect(-X, -Y, 2 * X, 2 * Y); }
      if (k > 0.45) { c.save(); blob(c, ox, oy, reach(0.24) + 20, 14, k * 0.5); c.clip(); bands(c, X, Y, ms, color); c.restore(); }
      drops(c, ox, oy, 420, k, 5);
    } else {
      c.fillStyle = color; c.fillRect(-X, -Y, 2 * X, 2 * Y); bands(c, X, Y, ms, color);
    }
    const hx = X * 0.1, hy = 0, R = Math.hypot(X * 1.1, Y) * 1.32 * r ** 1.7;
    if (r > 0) { // and a hole opens in it
      for (const [col, m] of [[lighten(color, 0.4), 96], [FOAM, 54], [INK, 13]] as const) { blob(c, hx, hy, R + m * Math.min(1, r * 6), 21, r * 0.8, 0.16); c.fillStyle = col; c.fill(); }
      c.globalCompositeOperation = 'destination-out'; blob(c, hx, hy, R, 21, r * 0.8, 0.16); c.fill(); c.globalCompositeOperation = 'source-over';
      drops(c, hx, hy, 760, Math.min(1, r * 1.05), 31, 14);
    }
    const q = Math.min(1, ms / (covered + 90)), big = 6.6 * (1 - q * q * 0.86);
    if (q < 1) person(JUMP, q * 34, ox + (hx - ox) * swift(q), oy + 60 + (hy - oy) * q * q - Math.sin(q * Math.PI) * 330 * (1 - q * 0.4), big, ox < 0 ? 1 : -1, (ox < 0 ? 1 : -1) * swift(Math.max(0, q - 0.12)) * 3.0);
    const fly = land(Math.min(1, ms / 150)), gone = Math.max(0, (ms - covered - 40) / 150);
    name(ox * (1 - fly) - gone * gone * X * 2, oy * (1 - fly) + Y * 0.34 * fly, 0.3 + 0.75 * fly);
  } else if (kind === 'back') {
    // The tide comes in from below with somebody on top of it, and runs off again.
    const y = r > 0 ? -Y - 120 + (2 * Y + 260) * r ** 1.6 : Y + 90 - (2 * Y + 230) * swift(k) ** 0.9, at = (m: number) => y + m;
    for (const [col, m, seed] of [[INK, -14, 2], [FOAM, 0, 2], [lighten(color, 0.4), 40, 5], [color, 84, 7]] as const) { level(c, X, Y, at(m), ms, seed); c.fillStyle = col; c.fill(); }
    c.save(); level(c, X, Y, at(100), ms, 7); c.clip(); bands(c, X, Y, ms, color); c.restore();
    const q = Math.min(1, ms / (over - 30)), px = X * 0.3 - q * X * 0.24, py = Y + 60 - Math.sin(Math.min(1, q * 1.08) * Math.PI * 0.86) * (Y * 1.42);
    drops(c, px, Math.min(Y - 40, py + 190), 330, q, 12, 18, -Math.PI, 0);
    if (q < 1) person(LEAP, q * 30, px, py + 120, 4.6, -1, -q * 0.7);
  } else if (kind === 'drop') {
    const y0 = -Y - 160 + (2 * Y + 380) * swift(k) ** 1.1, y1 = -Y - 160 + (2 * Y + 380) * r ** 1.5;
    if (r <= 0) { for (const [col, m, seed] of [[INK, 14, 2], [FOAM, 0, 2], [lighten(color, 0.4), -40, 5], [color, -84, 7]] as const) { level(c, X, Y, y0 + m, ms, seed, -1); c.fillStyle = col; c.fill(); } c.save(); level(c, X, Y, y0 - 100, ms, 7, -1); c.clip(); bands(c, X, Y, ms, color); c.restore(); }
    else { for (const [col, m, seed] of [[INK, -14, 2], [FOAM, 0, 2], [lighten(color, 0.4), 40, 5], [color, 84, 7]] as const) { level(c, X, Y, y1 + m, ms, seed); c.fillStyle = col; c.fill(); } c.save(); level(c, X, Y, y1 + 100, ms, 7); c.clip(); bands(c, X, Y, ms, color); c.restore(); }
    drops(c, 0, -Y * 0.5, 560, ms / over, 8, 18, 0, Math.PI);
  } else {
    // A breaker from the left, and somebody is riding it.
    const x = -X - 460 + (2 * X + 900) * (ms / covered) ** 0.92;
    for (const [col, m, seed] of [[INK, 14, 1], [FOAM, 0, 1], [lighten(color, 0.4), -58, 3], [color, -120, 5]] as const) { front(c, X, Y, x + m, ms, seed); c.fillStyle = col; c.fill(); }
    c.save(); front(c, X, Y, x - 140, ms, 5); c.clip(); bands(c, X, Y, ms, color); c.restore();
    if (r > 0) { // its back, torn off in foam
      const b = -X - 520 + (2 * X + 1050) * r ** 1.35, tail = (m: number) => { c.beginPath(); c.moveTo(-X - 900, -Y - 60); let [px, py] = [b + m, -Y - 60]; for (let y = -Y - 60, i = 0; y <= Y + 120; y += 52, i++) { const q = b + m - y * 0.34 + 40 * Math.sin(y * 0.014 + ms * 0.01) - (i % 2) * 90 * hash(i); if (i) c.quadraticCurveTo(px, py, (px + q) / 2, (py + y) / 2); else c.lineTo(q, y); [px, py] = [q, y]; } c.lineTo(-X - 900, Y + 60); c.closePath(); };
      for (const [col, m] of [[lighten(color, 0.4), 104], [FOAM, 60], [INK, 14]] as const) { tail(m); c.fillStyle = col; c.fill(); }
      c.globalCompositeOperation = 'destination-out'; tail(0); c.fill(); c.globalCompositeOperation = 'source-over';
      drops(c, b, Y * 0.2, 330, r, 17, 12);
    }
    const q = ms / over, px = -X - 150 + (2 * X + 420) * q ** 0.9;
    person(RIDE, q * 36, px, 70 - 90 * Math.sin(q * Math.PI) + 26 * Math.sin(ms * 0.02), 5, 1, -0.24 + 0.3 * q, true);
    drops(c, px - 190, 110, 190, (ms % 200) / 200, 3 + Math.floor(ms / 200), 9, Math.PI * 0.8, Math.PI * 1.6);
    const come = land(Math.min(1, ms / 220)), gone = Math.max(0, (ms - covered - 60) / 200);
    name(-X * 2 * (1 - come) + gone * gone * X * 2.4, Y * 0.72, 0.9);
  }
}
export { Figure };
