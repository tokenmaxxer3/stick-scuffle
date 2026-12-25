// Ace himself, as his cutscene draws him: tape around his wrists, a headband whose ends burn for as long as he does, and a face that shows everything he thinks.
import { COLORS } from '@stick/shared';
import { clamp, lerp, mix, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { burn } from '../fire';
import { ink, tube, type Pt } from '../kj';
import { hash, poly, TAU, type Ctx } from '../paint';
import { bone, feather, FEATHERS } from '../ring';
import { ELEMENT } from '../powers';
import { ragged, type Draw } from './drawn';
import { fist, frame, loose, man, N, open, piece, type Flesh, type Tone, type Way } from './near';
import { onto } from './sheath';

const RAD = Math.PI / 180, INKY = '#150a1a';
/** Fire from its edge to its heart, and the light it throws. */
export const HEAT = ['#8f1606', ...ELEMENT.ace] as const, SHINE = halo('255,122,34');
/** His skin with his own fire on it, and once that is out. */
const HOT: [Tone, Tone] = [{ color: '#ff7d1f', shade: '#b83c0c', light: '#ffd08a', line: INKY }, { color: '#c94e10', shade: '#7c260c', light: '#ff9c48', line: INKY }], OUT: [Tone, Tone] = [{ color: '#7d5468', shade: '#3b2a50', light: '#aab6ee', line: INKY }, { color: '#4f3a58', shade: '#282144', light: '#7c88c8', line: INKY }];
const TAPE: Tone = { color: '#efe9f6', shade: '#a49bb8', light: '#ffffff', line: INKY }, TAPE_OUT: Tone = { color: '#9097c4', shade: '#565a8c', light: '#c6cdf4', line: INKY };
const between = (a: Tone, b: Tone, k: number): Tone => (k >= 1 ? b : k <= 0 ? a : { color: mix(a.color, b.color, k), shade: mix(a.shade, b.shade, k), light: mix(a.light, b.light, k), line: INKY });
/** Skin and tape, `lit` 0..1 of the way from cold to burning. */
export const skin = (lit: number, far = false) => between(OUT[far ? 1 : 0], HOT[far ? 1 : 0], lit), tape = (lit: number) => between(TAPE_OUT, TAPE, lit);
export const tintOf = (w: Who) => COLORS[w.color % COLORS.length];

// ---------- his face ----------

export interface Mien {
  yaw: number; pitch: number; roll: number; // where the head is turned, in degrees: right, down, clockwise
  open: number; // 0 shut, 1 wide
  mean: number; // how far the lids come down toward the nose
  look: Pt; // where the light in them sits
  brow: number; // raised
  mouth: [x: number, y: number, w: number, open: number, tilt: number]; // tilt: the corners go up
  smirk: number; // one of them more than the other
  teeth: number; // 0 all throat, 1 clenched
  under: number; // light from below: his own fist
  hurt: number; // what their fist has left on him
}
export const MIEN: Mien = { yaw: 24, pitch: 0, roll: 0, open: 0.62, mean: 0.8, look: [0, 0], brow: 0, mouth: [0.04, 0.5, 0.44, 0, 0], smirk: 0, teeth: 1, under: 0, hurt: 0 };
/** His head around (x, y). `lit` is how much of him burns; `boil` picks one of a few drawings of the same thing. */
export function mien(c: Ctx, x: number, y: number, r: number, o: Partial<Mien>, tint: string, lit = 1, boil = 0) {
  const M = { ...MIEN, ...o }, big = r > 40, T = skin(lit), [cp, sp] = [Math.cos(M.pitch * RAD), Math.sin(M.pitch * RAD)], s0 = M.yaw < 0 ? -1 : 1;
  /** A place on the head: how far around it from the nose, in degrees, and how high. */
  const round = (deg: number, v: number, m = 0.955): Pt => { const q = Math.sqrt(1 - v * v), a = (deg + M.yaw) * RAD; return [Math.sin(a) * q * r * m, (v * cp + Math.cos(a) * q * sp) * r * m]; };
  const P = (...p: Pt[]) => p.map(([u, v]) => round(Math.asin(Math.max(-1, Math.min(1, u / Math.sqrt(1 - v * v)))) / RAD, v)), shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); };
  const pen = (color: string, w: number, ...p: Pt[]) => { c.fillStyle = color; ink(c, P(...p.map(([u, v], i): Pt => [u + (hash(boil * 7 + i + u * 9) - 0.5) * 0.014, v + (hash(boil * 11 + i + v * 9) - 0.5) * 0.014])), r * w); };
  c.save(); c.translate(x, y); c.rotate(M.roll * RAD);
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, r * 1.045, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = T.shade; c.fillRect(-r, -r, r * 2, r * 2);
  c.fillStyle = T.light; c.beginPath(); c.arc(s0 * r * 0.13, -r * 0.13, r * 0.965, 0, TAU); c.fill();
  c.fillStyle = T.color; c.beginPath(); c.arc(s0 * r * 0.075, -r * 0.07, r * 0.955, 0, TAU); c.fill();
  if (big) { c.fillStyle = T.shade; for (let i = 0; i < 9; i++) { const a = Math.PI * (0.62 + i * 0.075) + (s0 < 0 ? -Math.PI * 0.9 : 0), l = 0.16 + 0.2 * hash(i + 3 + (boil % 3) * 9); ink(c, [[Math.cos(a) * r, Math.sin(a) * r], [Math.cos(a + 0.05) * r * (1 - l * 0.6), Math.sin(a + 0.05) * r * (1 - l * 0.6)], [Math.cos(a + 0.12) * r * (1 - l), Math.sin(a + 0.12) * r * (1 - l)]], r * 0.06, 0.3); } }
  if (M.under > 0) { const g = c.createLinearGradient(0, r, 0, -r * 0.35); g.addColorStop(0, `rgba(255,226,130,${0.95 * M.under})`); g.addColorStop(0.45, `rgba(255,170,60,${0.5 * M.under})`); g.addColorStop(1, 'rgba(255,120,30,0)'); c.fillStyle = g; c.fillRect(-r, -r, r * 2, r * 2); }
  // Eyes with a flame in each of them, and brows that do most of the talking.
  for (const s of [-1, 1]) {
    const e = 0.32 * Math.min(1.15, M.open), inn = -e * (1 - 0.8 * M.mean), outer = -e * (1 - 0.8 * Math.max(0, -M.mean)), eye = (k: number, dx = 0, dy = 0): Pt[] => { const u = (a: number, b: number): Pt => [s * lerp(0.42, a, k) + dx, lerp(0, b, k) + dy + 0.02]; return P(u(0.13, 0.07), u(0.17, inn), u(0.68, outer - 0.03), u(0.72, -0.02), u(0.6, e * 0.62), u(0.34, e * 0.72)); };
    c.lineJoin = c.lineCap = 'round';
    if (M.open > 0.06) {
      shape(eye(1)); c.strokeStyle = INKY; c.lineWidth = r * 0.11; c.stroke(); c.fillStyle = mix('#c8cdf0', '#ffb02e', lit); c.fill();
      c.save(); shape(eye(1)); c.clip(); shape(eye(0.74, M.look[0] * 0.12, M.look[1] * 0.1)); c.fillStyle = '#ffffff'; c.fill(); c.restore();
      if (big && lit > 0) { const [gx, gy] = P([s * 0.42 + M.look[0] * 0.1, 0.02])[0]; glow(c, SHINE, gx, gy, r * 0.42, 0.55 * lit); }
      pen(INKY, 0.075, [s * 0.1, inn - 0.015], [s * 0.42, (inn + outer) / 2 - 0.05], [s * 0.78, outer - 0.02]); // the lid
    } else pen(INKY, 0.08, [s * 0.14, 0.06], [s * 0.42, 0.13], [s * 0.7, 0.05]);
    const b = -0.07 * M.brow; pen(INKY, 0.13, [s * 0.08, Math.min(-0.13, inn - 0.09) + b + 0.06 * M.mean], [s * 0.42, outer - 0.14 + b], [s * 0.82, outer - 0.06 + b]);
    if (big) { pen(T.shade, 0.036, [s * 0.68, 0.26], [s * 0.48, 0.33], [s * 0.26, 0.26]); if (M.mean > 0.5) pen(T.shade, 0.045 * M.mean, [s * 0.05, -0.2], [s * 0.07, -0.12], [s * 0.03, -0.04]); }
  }
  // The mouth.
  const [mx, my, mw, gap, tilt] = M.mouth, L = (k: number, v: number): Pt => [mx + k * mw * 0.5, my - Math.abs(k) ** 1.4 * tilt - Math.max(0, k * s0) * M.smirk * 0.16 + v];
  if (gap > 0.03) {
    const top = [L(-1, 0), L(-0.6, -gap * 0.36), L(0, -gap * 0.42), L(0.6, -gap * 0.36), L(1, 0)], low = [L(0.7, gap * 0.46), L(0.3, gap * 0.68), L(-0.3, gap * 0.68), L(-0.7, gap * 0.46)];
    c.fillStyle = INKY; ragged(c, P(...top, ...low), r * 0.035, boil * 9, r * 0.09); shape(P(...top, ...low)); c.strokeStyle = INKY; c.lineWidth = r * 0.075; c.stroke();
    c.save(); shape(P(...top, ...low)); c.clip(); c.fillStyle = '#4a0716'; c.fillRect(-r, -r, r * 2, r * 2);
    const [tx, ty] = P([mx, my + gap * 0.62])[0]; c.fillStyle = '#e0405a'; c.beginPath(); c.ellipse(tx, ty, r * mw * 0.27, r * gap * 0.26, 0, 0, TAU); c.fill();
    const bite = lerp(0.2, 0.62, M.teeth); c.fillStyle = '#ffffff'; shape(P(L(-1.2, -gap), L(1.2, -gap), L(1.2, gap * (bite - 0.42)), L(0, gap * (bite - 0.4)), L(-1.2, gap * (bite - 0.42)))); c.fill(); if (M.teeth > 0.5) { shape(P(L(-1.2, gap), L(1.2, gap), L(1.2, gap * 0.24), L(-1.2, gap * 0.24))); c.fill(); }
    c.strokeStyle = INKY; c.lineWidth = r * 0.018; for (let i = -2; i <= 2; i++) { const [a, b] = P(L(i * 0.34, -gap), L(i * 0.34, M.teeth > 0.5 ? gap : gap * (bite - 0.42))); c.beginPath(); c.moveTo(...a); c.lineTo(...b); c.stroke(); }
    c.restore();
  } else pen(INKY, 0.07, L(-1, 0), L(-0.3, 0.012), L(0.4, 0.008), L(1, 0));
  if (big) pen(T.shade, 0.045, L(1.16 * s0, -0.1), L(1.3 * s0, 0), L(1.18 * s0, 0.12)); // what a grin does to a cheek
  if (M.hurt > 0) {
    c.globalAlpha *= M.hurt; c.fillStyle = 'rgba(120,20,60,0.5)'; const [bx, by] = P([-0.5 * s0, 0.36])[0]; c.beginPath(); c.ellipse(bx, by, r * 0.2, r * 0.14, 0.3, 0, TAU); c.fill();
    const [lx, ly] = P(L(-0.9 * s0, 0.03))[0]; c.fillStyle = '#8c0c17'; c.fill(tube([[lx, ly, r * 0.05], [lx - r * 0.02, ly + r * 0.16, r * 0.035], [lx + r * 0.01, ly + r * 0.3, r * 0.055]], 5)); c.globalAlpha /= M.hurt;
  }
  c.restore();
  // The headband, all the way around.
  const from = -88 - M.yaw, to = 88 - M.yaw, N0 = 12, line = (v: number, bow: number) => Array.from({ length: N0 + 1 }, (_, i) => { const d = lerp(from, to, i / N0); return round(d, v + bow * Math.cos(d * RAD), 1.05); }), dim = mix(tint, '#120820', 0.42 + 0.2 * (1 - lit)), cloth = mix(mix(tint, '#1c1c4c', 0.42), tint, lit);
  shape([...line(-0.78, -0.03), ...line(-0.4, -0.035).reverse()]); c.strokeStyle = INKY; c.lineWidth = r * 0.085; c.lineJoin = 'round'; c.stroke(); c.fillStyle = cloth; c.fill();
  shape([...line(-0.55, -0.03), ...line(-0.4, -0.035).reverse()]); c.fillStyle = dim; c.fill();
  if (big) { c.fillStyle = mix(cloth, '#ffffff', 0.42); ink(c, line(-0.73, -0.03).slice(3, 11), r * 0.035, 0.6); c.fillStyle = dim; for (const [d, l] of [[-64, 26], [-46, 18], [40, 14]]) ink(c, [round(d, -0.72, 1.05), round(d + l * 0.5, -0.64, 1.05), round(d + l, -0.66, 1.05)], r * 0.03, 0.3); }
  c.restore();
}

// ---------- all of him ----------

export interface Boxer {
  rot?: number; time?: number; tint: string; /** How much of him burns: 1 all of it, 0 it is out. */ lit?: number;
  /** Fire on this fist and on the one behind, 0..1, and which way it is blown. */ fire?: [number, number]; blow?: number;
  /** Where the ends of the headband go; what burns at them (as much as he does, if nothing is said); and whether they lie still. */ wind?: Pt; band?: number; still?: boolean;
  face?: Partial<Mien>; flat?: string; /** Light all around his edge, where it is dark. */ halo?: string; legs?: boolean;
}
/** The two ends of the headband from its knot at (x, y): `s` pixels to a unit. Returns where the longer one ends. */
export function tails(c: Ctx, [x, y]: Pt, s: number, tint: string, time: number, [wx, wy]: Pt, fire: number, lit: number, o: { still?: boolean; flat?: string } = {}): Pt {
  let end: Pt = [x, y];
  const blow = Math.min(1, Math.hypot(wx, wy)), hang = 1 - blow;
  for (const [n, long, wide] of [[1, 24, 4.2], [0, 32, 4.8]] as const) {
    const at = (k: number): number[] => { const sway = o.still ? Math.sin(k * 5 + n * 2) * 2 : Math.sin(time * 10 + n * 1.9 - k * 5) * k * (1.5 + 4 * blow); return [x + s * (wx * long * k - wy * sway), y + s * (long * k * (wy + hang * 0.9) + wx * sway + (n * 5 - 2) * k), s * wide * (0.62 + 0.5 * k) * (0.55 + 0.45 * Math.abs(Math.cos(k * 4 + n + (o.still ? 0 : time * 5))))]; };
    const pts = Array.from({ length: 9 }, (_, i) => at(i / 8)), p = tube(pts, 4), [ex, ey] = pts[8], a = Math.atan2(wy * 0.6 - 0.75, wx * 0.9);
    if (o.flat) { c.fillStyle = o.flat; c.fill(p); continue; }
    if (fire > 0) { glow(c, SHINE, ex, ey, s * 24 * fire, 0.75); burn(c, ex - s * wx * 3, ey, s * 4.6 * fire, a, time * 60 + n * 13, 5); }
    c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = 1.7 * s; c.stroke(p); const cloth = mix(mix(tint, '#1c1c4c', 0.42), tint, lit); c.fillStyle = n ? mix(cloth, '#120820', 0.35) : cloth; c.fill(p);
    if (!n) { c.save(); c.clip(p); c.fillStyle = mix(cloth, '#120820', 0.35); c.fill(tube(pts.map(([px, py, w]) => [px, py + w * 0.42, w * 0.6]), 4)); c.restore(); }
    const [bx, by, bw] = at(0.9), ux = Math.cos(Math.atan2(ey - by, ex - bx)), uy = Math.sin(Math.atan2(ey - by, ex - bx)), fray = (from: number, m: number) => { c.beginPath(); for (const [l, v] of [[from, -1.1], [0.62, -1.15], [0.3, -0.5], [1, -0.2], [0.44, 0.2], [0.86, 0.6], [0.5, 1.1], [from, 1.1]]) c.lineTo(ex + (ux * l * m - (uy * v) / 2) * bw, ey + (uy * l * m + (ux * v) / 2) * bw); c.closePath(); c.fill(); };
    c.save(); c.lineWidth = 1.6 * s; c.fillStyle = INKY; fray(-0.62, 1.12); c.fillStyle = '#2a0f18'; fray(-0.5, 0.9); if (lit > 0.3) { c.globalAlpha *= lit; c.strokeStyle = HEAT[1]; c.lineWidth = 0.7 * s; c.beginPath(); c.moveTo(ex + (-ux * 0.5 + uy * 0.5) * bw, ey + (-uy * 0.5 - ux * 0.5) * bw); c.lineTo(ex + (-ux * 0.36) * bw, ey - uy * 0.36 * bw); c.lineTo(ex + (-ux * 0.5 - uy * 0.5) * bw, ey + (-uy * 0.5 + ux * 0.5) * bw); c.stroke(); } c.restore(); // burnt at the end
    if (fire > 0) burn(c, ex + s * wx * 1.5, ey + s, s * 3.2 * fire, a, time * 60 + n * 13 + 6, 4.4);
    end = [ex, ey];
  }
  return end;
}
/** Fire on a fist at (x, y), `r` as big as the fist: most of it behind the hand, so that one still sees who it belongs to. */
export function blazing(c: Ctx, x: number, y: number, r: number, k: number, ang: number, time: number, front: boolean, long = 1) {
  if (k <= 0) return;
  if (!front) { glow(c, SHINE, x, y, r * 6.5 * k, 0.85); for (const [d, a, m, l] of [[0.5, -0.5, 0.62, 4.2], [0.5, 0.5, 0.62, 4], [0.1, 0, 0.95, 4.6]]) burn(c, x + Math.cos(ang + Math.PI / 2) * a * r, y + Math.sin(ang + Math.PI / 2) * a * r, r * m * k, ang + a * d * 0.6, time * 60 + a * 40, l * long); }
  else for (const [a, m, l] of [[-0.85, 0.34, 4], [0.85, 0.3, 4.2], [0.1, 0.24, 3.4]]) burn(c, x + Math.cos(ang + Math.PI / 2) * a * r - Math.cos(ang) * r * 0.3, y + Math.sin(ang + Math.PI / 2) * a * r - Math.sin(ang) * r * 0.3, r * m * k, ang, time * 60 + a * 50 + 9, l * long);
}
const one = (color: string): Tone => ({ color, shade: color, light: color, line: color });
/** Him at (x, y), `s` pixels to a unit, 100 units tall, like `man`. Returns where his headband ends. */
export function ace(c: Ctx, d: Draw, x: number, y: number, s: number, way: number, o: Boxer): Pt {
  const { rot = 0, time = 0, lit = 1, flat, wind = [-0.7, 0.1], fire = [0, 0], blow = -Math.PI / 2 } = o, J = frame(d), boil = Math.floor(time * 5);
  if (o.halo) { const O = { ...o, halo: undefined, flat: o.halo, fire: undefined }; for (const [dx, dy] of [[-0.9 * way, -1.2], [0.6 * way, -1.2]]) ace(c, d, x + dx * s, y + dy * s, s, way, O); }
  const k: Flesh = flat ? { near: one(flat), far: one(flat), flat, head: (q) => { q.fillStyle = flat; q.beginPath(); q.arc(0, 0, 1.04, 0, TAU); q.fill(); } } : { near: skin(lit), far: skin(lit, true), head: (q) => mien(q, 0, 0, 1, o.face ?? {}, o.tint, lit, boil) };
  const put = (only: Way['only']) => man(c, d, x, y, s, way, k, { rot, only, line: 1.4, legs: o.legs }), at = (p: Pt) => onto(p, x, y, s, way, rot);
  const wrap = (e: Pt, h: Pt) => { // tape
    if (flat) return;
    const q = (t: number, w: number): number[] => [lerp(e[0], h[0], t), -lerp(e[1], h[1], t), w];
    c.save(); c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(0, 45); piece(c, tube([q(0.5, 8), q(0.72, 7), q(0.96, 6.4)], 5), tape(lit), [0.4, -1.6], 1.3);
    c.strokeStyle = tape(lit).shade; c.lineWidth = 0.7; const [ux, uy] = [(h[0] - e[0]) / 20, -(h[1] - e[1]) / 20]; c.beginPath(); for (const t of [0.58, 0.7, 0.82]) { const [px, py] = q(t, 0); c.moveTo(px - uy * 3.4 - ux * 1.6, py + ux * 3.4 - uy * 1.6); c.lineTo(px + uy * 3.4 + ux * 1.6, py - ux * 3.4 + uy * 1.6); } c.stroke(); c.restore();
  };
  const knot: Pt = [J.head[0] - Math.cos(J.ang) * 9.6 + Math.sin(J.ang) * 4.6, J.head[1] + Math.sin(J.ang) * 9.6 + Math.cos(J.ang) * 4.6];
  const flames = (i: 0 | 1, front: boolean) => { if (!flat && fire[i] > 0) blazing(c, ...at(i ? J.p2 : J.p1), 6.4 * s, fire[i], blow, time + i, front); };
  flames(1, false); put('back'); wrap(J.e2, J.h2); flames(1, true);
  const end = tails(c, at(knot), s, o.tint, time, [wind[0] * way, wind[1]], (o.band ?? lit) * (flat ? 0 : 1), lit, { still: o.still, flat });
  put('middle');
  flames(0, false); put('front'); wrap(J.e1, J.h1); flames(0, true);
  return end;
}

/** His drawings. He faces right, and never stands quite still. */
export const ACES = {
  guard: N([5, 75], [-3, 45], 0.12, 0.28, [23, 70, -1.2], fist(), [30, 64, -1.1], fist(), [15, 0, 0.9], [-16, 1, 0.8]),
  bounce: N([6, 78], [-2, 48], 0.1, 0.22, [24, 74, -1.2], fist(), [31, 67, -1.1], fist(), [13, 3, 0.8], [-14, 4, 0.7]),
  slip: N([-7, 64], [-9, 39], 0.35, 0.5, [13, 62, -1.2], fist(), [20, 56, -1.1], fist(), [16, 0, 1.1], [-20, 0, 0.9]),
  dip: N([20, 52], [-8, 34], 0.35, 0.6, [20, 40, -1.2], fist(), [36, 48, -1.1], fist(), [18, 0, 1.2], [-28, 1, 1]),
  body: N([22, 58], [-4, 40], 0.3, 0.35, [52, 50, -0.35], fist(), [24, 58, -1.2], fist(), [24, 0, 1.1], [-26, 1, 0.6]),
  jab: N([14, 72], [-2, 45], 0.18, 0.15, [16, 66, -1.2], fist(), [54, 76, 0], fist(), [20, 0, 0.9], [-22, 1, 0.5]),
  load: N([0, 72], [-5, 43], 0.2, 0.35, [-12, 60, -1.2], fist(), [26, 68, -1.1], fist(), [15, 0, 1], [-20, 0, 0.9]),
  cross: N([22, 68], [1, 44], 0.25, 0.1, [58, 68, 0], fist(), [12, 60, -1.2], fist(), [20, 0, 1], [-30, 2, 0.4]),
  lean: N([-16, 70], [-4, 45], 0.45, 0.35, [4, 56, -1.1], fist(), [12, 50, -1.1], fist(), [16, 0, 0.7], [-14, 0, 1]),
  hook: N([16, 70], [0, 45], 0.2, 0.1, [44, 72, 0.5], fist(), [10, 60, -1.2], fist(), [20, 0, 1], [-24, 2, 0.6]),
  easy: N([-2, 78], [0, 47], -0.08, -0.05, [16, 46, -0.9], loose(), [-9, 45, -0.8], loose(), [10, 0, 0.6], [-10, 0, 0.7]), // hands down: who is going to hit him?
  easy2: N([-3, 80], [0, 49], -0.1, -0.05, [22, 53, -1], open(0.3), [-12, 50, -0.9], open(0.2), [10, 2, 0.6], [-10, 3, 0.7]),
  struck: N([-18, 70], [-1, 46], -0.9, -0.5, [8, 50, -1], loose(), [-22, 54, -0.8], loose(), [14, 0, 0.5], [-10, 0, 0.8]),
  falling: N([-30, 54], [2, 48], -0.7, -0.7, [-30, 84, 0.4], loose(), [-52, 62, 0.3], loose(), [34, 24, 0.6], [22, 8, 0.5]),
  lies: N([2, 76], [-2, 44], 0.36, 0, [31, 56, 0.7], loose(0.2), [-33, 52, -0.7], loose(0.3), [16, 1, 0.9], [-12, 0, -0.35]), // seen from above
  spread: N([0, 76], [0, 44], 0.1, 0, [36, 74, 0.35], open(0.1), [-36, 74, -0.35], open(0.1), [10, 0, 0.25], [-10, 0, -0.25]),
  coil: N([18, 44], [-10, 32], 0.3, 0.55, [-14, 22, -1], fist(), [34, 46, -1.1], fist(), [18, 0, 1.3], [-34, 1, 1]),
  upper: N([12, 78], [2, 50], -0.35, -0.6, [27, 116, -0.25], fist(), [-12, 50, -1.1], fist(), [12, 6, 0.8], [-18, 0, 0.35]),
  soar: N([8, 80], [0, 50], -0.3, -0.5, [22, 118, -0.2], fist(), [-16, 54, -1], fist(), [8, 6, 1.1], [-10, -2, 0.4]),
  float: N([0, 80], [0, 50], -0.1, -0.15, [34, 88, 0.4], open(0.1), [-34, 88, -0.4], open(0.1), [6, 2, 0.6], [-9, 6, 0.9]),
  dive: N([26, 58], [-6, 48], 0, -0.2, [64, 56, 0], fist(), [-12, 52, -1], fist(), [-34, 52, 0.5], [-48, 40, 0.3]),
  pound: N([20, 50], [-8, 42], 0.55, 0.5, [40, 16, -0.3], fist(), [-12, 62, -1], fist(), [22, 0, 1.2], [-30, 0, 1]),
  look: N([3, 78], [0, 47], 0.42, 0.12, [23, 66, -1], fist(), [-6, 46, -0.8], loose(), [8, 0, 0.6], [-9, 0, 0.7]),
  walk1: N([4, 78], [0, 47], 0.12, 0.15, [-8, 47, -0.8], loose(), [13, 48, -0.8], loose(), [16, 0, 0.4], [-15, 3, 0.7]),
  walk2: N([4, 80], [1, 48.5], 0.12, 0.15, [3, 45, -0.8], loose(), [4, 46, -0.8], loose(), [2, 8, 1], [1, 0, 0.5]),
  walk3: N([4, 78], [0, 47], 0.12, 0.15, [13, 48, -0.8], loose(), [-8, 47, -0.8], loose(), [-15, 3, 0.7], [16, 0, 0.4]),
};
/** Where his fist has been on somebody: four knuckles and a thumb, burnt in, that go on glowing. `k` how bright. */
export function brand(c: Ctx, x: number, y: number, r: number, k: number, ang = 0) {
  if (k <= 0) return;
  const hot = clamp(k), print = (m: number) => { c.beginPath(); for (let i = 0; i < 4; i++) { const w = r * 0.27 * m, h = r * (0.44 - 0.05 * Math.abs(i - 1.3)) * m, X = (i - 1.5) * 0.58 * r, Y = r * (-0.26 + 0.05 * (i - 1.3) ** 2); c.moveTo(X + w, Y); c.ellipse(X, Y, w, h, 0, 0, TAU); } c.moveTo(r * 0.62, r * 0.46); c.ellipse(-0.06 * r, r * 0.46, r * 0.68 * m, r * 0.22 * m, 0.12, 0, TAU); c.fill(); };
  glow(c, SHINE, x, y, r * (1.8 + 1.4 * k), 0.6 * hot);
  c.save(); c.translate(x, y); c.rotate(ang);
  c.fillStyle = 'rgba(40,6,14,0.7)'; print(1.55); c.fillStyle = mix('#6a0f0a', '#c42808', hot); print(1.2); c.fillStyle = mix('#c43a10', '#ff8a24', hot); print(0.94); c.fillStyle = mix('#ff7a1c', '#fff3b8', hot); print(0.5);
  c.restore();
}

/** Three rows of feathers, like on any wing, each hotter than the one behind it: [how long, how wide, edge, vane, light]. */
const ROWS = [[1.04, 1, HEAT[0], '#f23f14', '#ff8a1e'], [0.66, 0.98, '#b92a08', '#ff861c', '#ffc244'], [0.36, 0.9, '#e2600e', '#ffc944', '#fff3b0']] as const;
/** His wings, around the neck at (x, y), `k` pixels to a unit: feathers of fire, `o` 0 folded to 1 wide open. */
export function pinions(c: Ctx, x: number, y: number, k: number, o: number, time: number, { sides = [-1, 1], ang = 0, squash = 1 }: { sides?: number[]; ang?: number; squash?: number } = {}) {
  if (o <= 0) return;
  c.save(); c.translate(x, y); c.rotate(ang); c.scale(k * squash, k);
  const size = Math.min(1, o * 1.6);
  for (const s of sides) {
    glow(c, SHINE, s * 90 * o, -30, 150 * size, 0.7);
    for (const [r, [long, wide, edge, vane, light]] of ROWS.entries()) for (let i = FEATHERS - 1 + r; i >= 0; i--) {
      const p = feather(s, i - r * 0.5, o, 0.045 * Math.sin(time * 5 + i * 0.8 - r)), [bx, by] = p[0], q = p.map(([a, b]): Pt => [(bx + (a - bx) * long) * size, (by + (b - by) * long) * size]), W = 27 * wide * size, far = i / (FEATHERS + r);
      if (r < 1) { const [m, e] = [q[2], q[3]]; burn(c, lerp(m[0], e[0], 0.62), lerp(m[1], e[1], 0.62), 6.5 * size, Math.atan2(e[1] - m[1], e[0] - m[0]), time * 60 + i * 9 + s * 4, 5.6); }
      const w = [0.66, 1, 0.8, 0.02].map((v) => v * W * (1 - 0.18 * far)), vaned = (m: number, d: number) => tube(q.map(([a, b], j) => [a + d * s * w[j], b - Math.abs(d) * w[j] * 0.3, w[j] * m]), 5);
      c.fillStyle = edge; c.fill(tube(q.map(([a, b], j) => [a, b, w[j] + 4.4 * size * (j < 3 ? 1 : 0.6)]), 5)); c.fillStyle = vane; c.fill(vaned(1, 0)); c.fillStyle = light; c.fill(vaned(0.42, 0.2));
    }
    for (const [n, w] of [[1, 1.3], [2, 1.02], [3, 0.6]] as const) { c.fillStyle = HEAT[n]; c.fill(tube([0, 0.3, 0.65, 1].map((t, j) => { const [a, b] = bone(s, t, o); return [a * size, b * size, [10, 13, 10, 4][j] * w * size]; }), 5)); }
    for (let i = 0; i < 6; i++) { const [a, b] = bone(s, 0.1 + i * 0.17, o); burn(c, a * size, (b + 2) * size, 6.5 * size * (0.7 + 0.6 * hash(i + 3)), -Math.PI / 2 + s * (0.3 + 0.12 * i), time * 60 + i * 11 + s * 5, 3.8); }
  }
  c.restore();
}
