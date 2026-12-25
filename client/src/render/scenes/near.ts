// Close enough to have hands: figures for the shots in between, waist up or whole, whose fingers take hold of somebody; and Jun's own face.
// A figure is a `Draw` with two hands added to it, so all of it still blends from one key drawing into the next.
import { ROSTER } from '../../sim/characters';
import { held as every, lerp, mix, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { AMBER, CREAM, EMBER, INK, SHADE, SKIN } from '../jun';
import { blob, ink, tube, type Pt } from '../kj';
import { behindHead, drawHead, HIDE } from '../outfits';
import { canvas, hash, once, poly, TAU, type Ctx } from '../paint';
import { bent, D, DREAD, dread, globe, ragged, type Dread, type Draw } from './drawn';

// ---------- hands ----------

/** How a hand is held: turned away from the forearm, fingers spread (below 0 the thumb is on the other side), bent at the knuckles, bent further out, the thumb away from them, and whether it is a fist. */
export type Hand = readonly [turn: number, spread: number, curl: number, hook: number, thumb: number, fist: number];
const held = (spread: number, curl: number, hook: number, thumb: number, fist = 0) => (turn = 0, side = 1): Hand => [turn, spread * side, curl, hook, thumb, fist];
export const fist = held(0.1, 0, 0, 0, 1), open = held(0.3, 0.02, 0.1, 1.1), blade = held(0.06, 0, 0.05, 0.5), claw = held(0.32, 0.3, 0.62, 1.25), grab = held(0.1, 0.72, 0.72, 0.9), loose = held(0.12, 0.42, 0.34, 0.5), press = held(0.24, -0.18, -0.1, 1.2);

/** A key drawing: like `D`, and what the hand on this side and the one behind are doing. The legs come last, since they are often not in the picture. */
export const N = (neck: Pt, hip: Pt, tip: number, round: number, h1: number[], a: Hand, h2: number[], b: Hand, f1: number[] = [10, 0, 0.8], f2: number[] = [-11, 0, 0.8]): Draw => [...D(neck, hip, tip, round, h1 as [number, number], h2 as [number, number], f1 as [number, number], f2 as [number, number]), ...a, ...b];

/** What somebody is painted with: skin, the side away from the light, the edge that catches it, and the ink around them. */
export interface Tone { color: string; shade: string; light: string; line: string }
export interface Flesh { near: Tone; far: Tone; /** Around (0, 0) with a radius of 1, looking right. */ head: (c: Ctx) => void; /** Nothing but this color. */ flat?: string }

/** One piece of a body: ink around it, shade below, light above. `up` is where the light is, as long as the shade is deep. */
export function piece(c: Ctx, p: Path2D, t: Tone, up: Pt, line: number, around: Path2D | null = p, over?: string | CanvasGradient, much = 0) {
  if (line && around) { c.strokeStyle = t.line; c.lineWidth = line; c.stroke(around); }
  c.save(); c.clip(p);
  c.fillStyle = t.shade; c.fill(p);
  c.translate(up[0], up[1]); c.fillStyle = t.light; c.fill(p);
  c.translate(up[0] * -0.52, up[1] * -0.52); c.fillStyle = t.color; c.fill(p);
  if (over && much > 0) { c.translate(up[0] * -0.48, up[1] * -0.48); c.globalAlpha *= much; c.fillStyle = over; c.fill(p); }
  c.restore();
}
const FINGERS = [[-0.48, 1.12, 0.37], [-0.16, 1.3, 0.39], [0.17, 1.22, 0.37], [0.47, 0.94, 0.33]];
/** A hand on a wrist at (x, y), pointing along `ang`, `r` big. `hot` 0..1: what is in it has made it glow, from the tips down. */
export function hand(c: Ctx, x: number, y: number, ang: number, r: number, h: Hand, t: Tone, up: Pt, line: number, flat?: string, hot = 0) {
  const side = h[1] < 0 ? -1 : 1, spread = Math.abs(h[1]), a = ang + h[0], [ca, sa] = [Math.cos(a), Math.sin(a)];
  c.save(); c.translate(x, y); c.rotate(a); c.scale(r, r * side);
  const u: Pt = [(up[0] * ca + up[1] * sa) / r, ((-up[0] * sa + up[1] * ca) / r) * side], w = line / r; // the light stays where it is while the hand turns
  let over: CanvasGradient | undefined;
  if (hot > 0 && !flat) { over = c.createLinearGradient(-0.4, 0, 2.1, 0); over.addColorStop(0, 'rgba(255,70,40,0.55)'); over.addColorStop(0.5, '#ffc3a4'); over.addColorStop(1, '#ffffff'); }
  const put = (p: Path2D) => { if (flat) { c.fillStyle = flat; c.fill(p); } else piece(c, p, t, u, w, p, over, hot); };
  if (h[5] > 0.5) {
    const S = (...pts: Pt[]) => blob(pts.map(([q, v]) => [q * 0.92 + 0.95, v * 0.86] as Pt), 5);
    put(S([-1.1, -0.42], [-0.6, -0.86], [0.2, -1], [0.66, -0.86], [0.8, 0], [0.62, 0.8], [0, 0.94], [-0.7, 0.74], [-1.1, 0.42]));
    if (!flat) { for (const [q, b, far] of [[-1, -0.5, 1], [-0.54, -0.02, 1.16], [-0.06, 0.44, 1.14], [0.38, 0.86, 0.98]]) put(S([0.1, q + 0.06], [far - 0.24, q + 0.01], [far, (q + b) / 2 - 0.06], [far - 0.1, b - 0.04], [0.18, b])); put(S([-0.8, 0.46], [-0.2, 0.36], [0.4, 0.36], [0.8, 0.28], [0.9, 0.5], [0.62, 0.78], [0, 0.9], [-0.7, 0.88])); }
    c.restore(); return;
  }
  const digit = (px: number, py: number, q: number, l: number, wide: number, bends: number[]) => {
    const pts = [[px - Math.cos(q) * 0.3, py - Math.sin(q) * 0.3, wide * 0.96], [px, py, wide * 1.06]];
    for (const [i, part] of [0.44, 0.31, 0.25].entries()) { q += bends[i]; px += Math.cos(q) * l * part; py += Math.sin(q) * l * part; pts.push([px, py, wide * [0.98, 0.9, 0.66][i]]); }
    put(tube(pts, 4));
  };
  digit(0.34, 0.42, 0.25 + h[4] * 0.8, 1.02, 0.42, [0, -0.35 - 0.25 * h[2], -0.25 - 0.4 * h[3]]); // the thumb
  for (const [v, l, wide] of FINGERS) digit(1.12, v, v * spread * 2.1, l, wide, [h[2], h[3], h[3] * 0.85]);
  put(blob([[-0.12, -0.36], [0.5, -0.6], [1.06, -0.7], [1.3, -0.42], [1.34, 0.1], [1.22, 0.62], [0.6, 0.68], [-0.12, 0.38]], 5));
  c.restore();
}

// ---------- the figure ----------

export const ROUND = 10, PALM = 5;
const UPPER = 19, THIGH = 25;
export interface Frame { head: Pt; neck: Pt; mid: Pt; hip: Pt; s1: Pt; s2: Pt; e1: Pt; h1: Pt; e2: Pt; h2: Pt; k1: Pt; f1: Pt; k2: Pt; f2: Pt; /** The middle of each palm. */ p1: Pt; p2: Pt; ang: number }
export function frame(d: Draw): Frame {
  const [nx, ny, px, py, tip, round, ax, ay, ab, bx, by, bb, fx, fy, fb, gx, gy, gb] = d, l = Math.hypot(nx - px, ny - py) || 1, [ux, uy] = [(nx - px) / l, (ny - py) / l], up = Math.atan2(ux, uy) + tip;
  const s1: Pt = [nx - ux * 5.5 - uy * 2.2, ny - uy * 5.5 + ux * 2.2], s2: Pt = [nx - ux * 5.5 + uy * 2.6, ny - uy * 5.5 - ux * 2.6], e1 = bent(s1, [ax, ay], UPPER, ab), e2 = bent(s2, [bx, by], UPPER, bb);
  const grip = (e: Pt, h: Pt, turn: number): Pt => { const a = Math.atan2(h[1] - e[1], h[0] - e[0]) - turn; return [h[0] + Math.cos(a) * PALM, h[1] + Math.sin(a) * PALM]; };
  return { neck: [nx, ny], hip: [px, py], ang: up, head: [nx + Math.sin(up) * 12, ny + Math.cos(up) * 12], mid: [(nx + px) / 2 - uy * round * 9, (ny + py) / 2 + ux * round * 9], s1, s2, e1, e2, h1: [ax, ay], h2: [bx, by], f1: [fx, fy], k1: bent([px + 0.6, py - 1], [fx, fy + 5], THIGH, fb), f2: [gx, gy], k2: bent([px, py - 1], [gx, gy + 5], THIGH, gb), p1: grip(e1, [ax, ay], d[18]), p2: grip(e2, [bx, by], d[24]) };
}
export interface Way {
  rot?: number; /** Which layer: the arm behind, everything but the arms, the arm in front. All of them without it. */ only?: 'back' | 'middle' | 'front'; legs?: boolean;
  /** How much light is in each hand. */ hot?: [number, number]; line?: number;
}
/** Somebody at (x, y), `s` pixels to a unit, 100 units tall. */
export function man(c: Ctx, d: Draw, x: number, y: number, s: number, way: number, k: Flesh, o: Way = {}) {
  const J = frame(d), rot = o.rot ?? 0, line = o.line ?? 1.5, F = ([px, py]: Pt, r: number): number[] => [px, -py, r], M = (a: Pt, b: Pt, q: number): Pt => [lerp(a[0], b[0], q), lerp(a[1], b[1], q)], up: Pt = [-Math.sin(rot) * way * 1.7 + 0.5, -Math.cos(rot) * 1.7];
  c.save();
  c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(0, 45); c.lineJoin = c.lineCap = 'round';
  const put = (p: Path2D, t: Tone, around: Path2D | null = p, over?: CanvasGradient, much = 0) => { if (k.flat) { c.fillStyle = k.flat; c.fill(p); } else piece(c, p, t, up, line, around, over, much); };
  const arm = (sh: Pt, e: Pt, h: Pt, t: Tone, i: number, hot: number) => {
    const pts = [F(sh, 8.6), F(M(sh, e, 0.42), 9), F(e, 7.3), F(M(e, h, 0.36), 7.9), F(h, 5.5)], ang = Math.atan2(-(h[1] - e[1]), h[0] - e[0]), p = tube(pts, 6), from = pts[0];
    let over: CanvasGradient | undefined;
    if (hot > 0 && !k.flat) { over = c.createLinearGradient(h[0], -h[1], e[0], -e[1]); over.addColorStop(0, 'rgba(255,120,80,0.95)'); over.addColorStop(0.45, 'rgba(230,40,30,0.6)'); over.addColorStop(1, 'rgba(200,20,20,0)'); }
    hand(c, h[0], -h[1], ang, PALM, d.slice(i, i + 6) as unknown as Hand, t, up, line, k.flat, hot);
    put(p, t, tube([[lerp(from[0], pts[1][0], 0.8), lerp(from[1], pts[1][1], 0.8), 8.7], ...pts.slice(1)], 6), over, hot); // no ring around the shoulder
  };
  const leg = (kn: Pt, f: Pt, t: Tone) => {
    const an: Pt = [f[0], f[1] + 5], a = Math.atan2(an[0] - kn[0], -(an[1] - kn[1])), pts = [F(J.hip, 12.4), F(M(J.hip, kn, 0.45), 11.6), F(kn, 8.8), F(M(kn, an, 0.36), 9), F(an, 6)];
    c.save(); c.translate(f[0], -f[1] - 4); c.rotate(-a * 0.75); put(blob([[-4.4, 0.6], [-3.4, -3.4], [1.6, -3.8], [6, -1], [11.4, 1.4], [11.6, 4], [3, 4.4], [-4, 4.2]], 5), t); c.restore();
    put(tube(pts, 6), t, tube([[...M([pts[0][0], pts[0][1]], [pts[1][0], pts[1][1]], 0.8), 11.7], ...pts.slice(1)], 6));
  };
  const all = !o.only;
  if (all || o.only === 'back') arm(J.s2, J.e2, J.h2, k.far, 24, o.hot?.[1] ?? 0);
  if (all || o.only === 'middle') {
    if (o.legs !== false) leg(J.k2, J.f2, k.far);
    put(tube([F(M(J.neck, J.hip, -0.02), 7), F(M(J.neck, J.head, 0.62), 6.8)], 4), k.near);
    const chest: Pt = [J.mid[0] + (J.neck[0] - J.hip[0]) * 0.22, J.mid[1] + (J.neck[1] - J.hip[1]) * 0.22];
    put(tube([F(M(J.neck, J.hip, 0.06), 11), F(M(J.neck, chest, 0.62), 17.6), F(chest, 17.4), F(M(J.mid, J.hip, 0.36), 13), F(M(J.mid, J.hip, 0.8), 13.2), F(J.hip, 12.6)], 7), k.near);
    if (o.legs !== false) leg(J.k1, J.f1, k.near); // over the hip, so nothing ends in a ring there
    if (!k.flat) { c.fillStyle = k.near.shade; const [dx, dy] = [(J.neck[0] - J.hip[0]) / 30, (J.neck[1] - J.hip[1]) / 30], Q = (along: number, front: number): Pt => [chest[0] + dx * along + dy * front, -(chest[1] + dy * along - dx * front)]; ink(c, [Q(-0.5, -1), Q(-3.6, 2.6), Q(-3.2, 6), Q(-0.4, 8)], 1.3); ink(c, [Q(-7, 5.6), Q(-10, 5), Q(-15, 5.4)], 0.9); } // the chest, and the middle of the belly
    c.save(); c.translate(J.head[0], -J.head[1]); c.rotate(J.ang); c.scale(ROUND, ROUND); k.head(c); c.restore();
  }
  if (all || o.only === 'front') arm(J.s1, J.e1, J.h1, k.near, 18, o.hot?.[0] ?? 0);
  c.restore();
}
/** A browser takes up to 70 ms for its first glowing arm, but only 5 when an easier gradient came before. So this comes before the fight. */
export const WARM = once(() => {
  const [cv, c] = canvas(96, 96), g = c.createLinearGradient(0, 0, 60, 0); g.addColorStop(0, 'rgba(255,120,80,0.95)'); g.addColorStop(1, 'rgba(200,20,20,0)');
  c.save(); c.clip(tube([[4, 16, 10], [30, 14, 12], [60, 16, 9]], 5)); c.fillStyle = g; c.fillRect(0, 0, 60, 30); c.restore();
  for (const hot of [0.46, 1]) man(c, N([0, 76], [0, 46], 0, 0, [30, 60], open(), [20, 50], fist()), 40, 92, 1, 1, { near: RED, far: REDDER, head: () => {} }, { hot: [hot, hot] });
  return cv;
});
/** Where a point of the figure is on the picture; `p1` and `p2` are the middles of the palms. */
export function where(d: Draw, j: keyof Omit<Frame, 'ang'>, x: number, y: number, s: number, way: number, rot = 0): Pt {
  const [px, py] = frame(d)[j], a = px * s * way, b = (45 - py) * s;
  return [x + a * Math.cos(rot) - b * Math.sin(rot), y - 45 * s + a * Math.sin(rot) + b * Math.cos(rot)];
}
/** Two people who have hold of each other: whose arms are in front changes from arm to arm. */
export function locked(c: Ctx, a: () => Parameters<typeof man>, b: () => Parameters<typeof man>, bFirst = false) {
  const [p, q] = bFirst ? [b(), a()] : [a(), b()], draw = (m: Parameters<typeof man>, only: Way['only']) => { const [, d, x, y, s, way, k, o] = m; man(c, d, x, y, s, way, k, { ...o, only }); };
  draw(p, 'back'); draw(q, 'back'); draw(p, 'middle'); draw(q, 'middle'); draw(p, 'front'); draw(q, 'front');
}

// ---------- who they are ----------

export const RED: Tone = { color: SKIN, shade: SHADE, light: '#c23a43', line: INK }, REDDER: Tone = { color: '#560c18', shade: '#29040a', light: '#84202b', line: INK };
const one = (color: string): Tone => ({ color, shade: color, light: color, line: color });
/** Jun against Jun: the one it happens to has gone pale, or nobody could tell them apart. */
const ASHEN = { ...HIDE.jun, color: '#9a7a80', dark: '#4e3840' };
/** The one it happens to, with whatever is on their face. */
export function prey(w: Who, M: Partial<Dread>, boil = 0, wounds = 0): Flesh {
  const item = ROSTER[w.char].body.accessory, h = item === 'jun' ? ASHEN : HIDE[item], near: Tone = { color: h.color, shade: mix(h.color, h.dark, 0.62), light: mix(h.color, '#ffffff', 0.42), line: '#150d22' }, far: Tone = { color: mix(h.color, h.dark, 0.62), shade: h.dark, light: mix(h.color, h.dark, 0.2), line: '#150d22' };
  return { near, far, head: (c) => { c.scale(1 / 40, 1 / 40); dread(c, w, 0, 0, 40, { ...DREAD, yaw: 26, ...M }, boil, 0, wounds, h); } };
}
/** That one at (x, y), `t` the time for the way their face is drawn. */
export const them = (c: Ctx, d: Draw, x: number, y: number, s: number, way: number, w: Who, M: Partial<Dread> = {}, t = 0, o: Way & { wounds?: number } = {}) => man(c, d, x, y, s, way, prey(w, M, every(t, 5), o.wounds ?? 0.2), o);
/** Out for blood, and at the top of their voice. */
export const MAD: Partial<Dread> = { eye: [0.42, 0.9], mouth: [0, 0.5, 0.42, 0.12, 0.05], teeth: 1 }, ROAR: Partial<Dread> = { eye: [0.5, 1], mouth: [0.02, 0.5, 0.52, 0.42, 0.05], teeth: 0.7 };
/** The mouth of somebody drawn by `man`. */
export const mouthOf = (d: Draw, x: number, y: number, s: number, way: number): Pt => [x + (d[0] + 13) * s * way, y - (d[1] + 9) * s];
/** Somebody who is nothing but one color. */
export const cutout = (w: Who, color: string): Flesh => ({ near: one(color), far: one(color), flat: color, head: (c) => { const item = ROSTER[w.char].body.accessory; behindHead(c, item, 1, 1, color, true); drawHead(c, item, 1, 1, color, true, 'calm'); } });

/** Jun's face: two slits of light, a line that runs through them, and what he keeps behind his lips. */
export interface Snarl {
  yaw: number; pitch: number; roll: number;
  wake: number; // how much light is in his eyes
  open: number; // 0.1 nearly shut, 1 wide
  mean: number; // how steep they are
  streak: number; // how far the line reaches, in radii
  star: number; // they flare up
  mouth: [x: number, y: number, w: number, open: number, tilt: number];
  fangs: number; // 0 he only speaks, 1 every tooth
  crease: number; // a nose wrinkled like a dog's
  under: number; // light from below: his own hands
}
export const SNARL: Snarl = { yaw: 24, pitch: 4, roll: 0, wake: 1, open: 0.5, mean: 0.6, streak: 1.7, star: 0, mouth: [0, 0.52, 0.5, 0, 0], fangs: 0.6, crease: 0, under: 0 };
export const STAR = halo('255,214,60');
export function snarl(c: Ctx, x: number, y: number, r: number, M: Snarl, boil = 0) {
  const at = globe(x, y, r * 0.95, M.yaw, M.pitch, M.roll), P = (...p: Pt[]) => p.map(([u, v]) => at(u, v)), pen = (color: string, w: number, ...p: Pt[]) => { c.fillStyle = color; ink(c, P(...p.map(([u, v], i): Pt => [u + (hash(boil * 7 + i + u * 9) - 0.5) * 0.016, v + (hash(boil * 11 + i + v * 9) - 0.5) * 0.016])), r * w); };
  c.fillStyle = INK; c.beginPath(); c.arc(x, y, r * 1.045, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(x, y, r, 0, TAU); c.clip();
  c.fillStyle = SHADE; c.fillRect(x - r, y - r, r * 2, r * 2);
  const s = M.yaw < 0 ? -1 : 1;
  c.fillStyle = '#c23a43'; c.beginPath(); c.arc(x + s * r * 0.12, y - r * 0.15, r * 0.96, 0, TAU); c.fill();
  c.fillStyle = SKIN; c.beginPath(); c.arc(x + s * r * 0.075, y - r * 0.085, r * 0.96, 0, TAU); c.fill();
  // Shade brushed in from behind, and into the holes his eyes are in.
  c.fillStyle = SHADE; c.beginPath(); c.arc(x, y, r * 1.1, Math.PI / 2 - s * 0.1, Math.PI * 1.36 - (s > 0 ? 0 : Math.PI * 0.72), s < 0);
  for (let i = 0; i <= 12; i++) { const q = i / 12, a = lerp(Math.PI * (s > 0 ? 1.36 : 1.64), Math.PI / 2 - s * 0.1 + (s > 0 ? 0 : TAU), q), deep = Math.sin(Math.PI * q) * (0.12 + (i % 2) * 0.26 * hash((boil % 3) * 40 + i)); c.lineTo(x + Math.cos(a) * r * (1 - deep), y + Math.sin(a) * r * (1 - deep)); } c.fill();
  if (M.under > 0) { const g = c.createLinearGradient(x, y + r, x, y - r * 0.2); g.addColorStop(0, `rgba(255,150,96,${0.85 * M.under})`); g.addColorStop(1, 'rgba(255,60,40,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  c.fillStyle = '#2a0309'; ragged(c, P([-0.86, -0.2], [-0.5, -0.32], [-0.1, -0.1], [0.1, -0.1], [0.5, -0.32], [0.86, -0.2], [0.66, 0.14], [0.26, 0.16], [0, 0.04], [-0.26, 0.16], [-0.66, 0.14]), r * 0.09, boil * 3 + 2, r * 0.07);
  for (const q of [-1, 1]) {
    pen('#3d0710', 0.05, [q * 0.12, -0.24], [q * 0.4, -0.44], [q * 0.8, -0.36]); // brows
    pen(SHADE, 0.034, [q * 0.72, 0.2], [q * 0.5, 0.3], [q * 0.3, 0.22]);
    if (M.crease > 0.05) for (const [i, v] of [0.02, 0.11, 0.2].entries()) pen('#2a0309', 0.034 * M.crease, [q * 0.03, v], [q * (0.12 + i * 0.03), v - 0.03], [q * (0.2 + i * 0.05), v + 0.07]);
  }
  const [mx, my, mw, gap, tilt] = M.mouth, L = (k: number, v: number): Pt => [mx + k * mw * 0.5, my - Math.abs(k) ** 1.5 * tilt + v];
  if (gap > 0.025) {
    const top = [L(-1, 0), L(-0.66, -gap * 0.42), L(-0.24, -gap * 0.52), L(0, -gap * 0.44), L(0.24, -gap * 0.52), L(0.66, -gap * 0.42), L(1, 0)], low = [L(0.76, gap * 0.42), L(0.36, gap * 0.7), L(0, gap * 0.76), L(-0.36, gap * 0.7), L(-0.76, gap * 0.42)];
    c.fillStyle = INK; ragged(c, P(...top, ...low), r * (0.03 + 0.04 * gap), boil * 9, r * 0.06);
    c.save(); c.beginPath(); for (const p of P(...[...top, ...low].map(([u, v]): Pt => [mx + (u - mx) * 0.95, my + (v - my) * 0.92]))) c.lineTo(...p); c.clip();
    c.fillStyle = '#1d0206'; c.fillRect(x - r, y - r, r * 2, r * 2);
    c.fillStyle = '#9a1722'; const [tx, ty] = at(mx, my + gap * 0.74); c.beginPath(); c.ellipse(tx, ty, r * mw * 0.28, r * gap * 0.32, 0, 0, TAU); c.fill();
    for (const [dir, edge] of [[-1, -0.54], [1, 0.76]] as const) for (let i = 0; i < 8; i++) { // small ones in front, and four that aren't
      const a = -1 + i / 4, b = a + 0.25, dog = i === 1 || i === 6, long = gap * Math.abs(edge) * (dog ? 1.5 : lerp(0.3, 0.8, M.fangs)), root = my + gap * edge * 1.15 - (Math.abs(a + 0.125) ** 1.5) * tilt, mid = (a + b) / 2;
      c.fillStyle = dog ? '#ffffff' : CREAM; const e = root - dir * (long + 0.02); poly(c, at(mx + (a - (dog ? 0.03 : 0)) * mw * 0.5, root), at(mx + (b + (dog ? 0.03 : -0.02)) * mw * 0.5, root), at(mx + (dog ? mid + 0.02 : b - 0.05) * mw * 0.5, e), at(mx + (dog ? mid - 0.02 : a + 0.04) * mw * 0.5, e));
    }
    c.restore();
    for (const q of [-1, 1]) { pen('#2a0309', 0.04, [mx + q * mw * 0.56, my - tilt - 0.14 - gap * 0.3], [mx + q * mw * 0.72, my - tilt + 0.02], [mx + q * mw * 0.6, my + gap * 0.55]); }
  } else if (mw > 0.05) pen(INK, 0.05, L(-1, 0), L(-0.4, 0.015), L(0.4, 0.015), L(1, 0));
  c.restore();
  if (M.wake <= 0) return;
  for (const q of [-1, 1]) {
    const o = Math.min(1.3, M.open), eye = (k: number) => P([q * 0.12, 0.09 + 0.03 * M.mean], [q * 0.3, -0.05 * o * k], [q * 0.76, (-0.14 - 0.2 * M.mean) * (0.6 + 0.4 * o) * (0.7 + 0.3 * k)], [q * 0.62, 0.02 * k], [q * 0.36, 0.06 + 0.12 * o * k]), [ex, ey] = at(q * 0.42, -0.01);
    glow(c, EMBER, ex, ey, r * (0.42 + 0.3 * M.wake), 0.8 * Math.min(1, M.wake));
    c.globalAlpha = Math.min(1, M.wake);
    for (const [color, k, w] of [['#ff7a14', 1.25, 0.05], [AMBER, 1, 0], [CREAM, 0.5, 0]] as const) { c.fillStyle = color; const e = eye(k); c.beginPath(); for (const p of e) c.lineTo(...p); c.closePath(); if (w) { c.strokeStyle = color; c.lineWidth = r * w; c.lineJoin = 'round'; c.stroke(); } c.fill(); }
    if (M.star > 0) { glow(c, STAR, ex, ey, r * 1.5 * M.star, 0.9); for (const [color, l, w] of [['#ffd21f', 0.62, 0.1], ['#ffffff', 0.4, 0.045]] as const) { c.fillStyle = color; poly(c, [ex, ey - r * l * M.star], [ex + r * w, ey], [ex, ey + r * l * M.star], [ex - r * w, ey]); } }
    c.globalAlpha = 1;
  }
  const [ax, ay] = at(0, 0.0), reach = r * (M.streak + 1.8 * M.star);
  if (M.streak > 0) for (const [color, h, l, a] of [[AMBER, 0.03 + 0.07 * M.star, 1, 0.8], [CREAM, 0.012 + 0.03 * M.star, 0.72, 1]] as const) { c.globalAlpha = a * Math.min(1, M.wake); c.fillStyle = color; poly(c, [ax - reach * l, ay + r * 0.03], [ax, ay - r * h], [ax + reach * l, ay - r * 0.05], [ax, ay + r * h]); } // the line
  c.globalAlpha = 1;
}
/** Jun, with whatever is on his face. */
export const wolf = (M: Partial<Snarl> = {}, boil = 0): Flesh => ({ near: RED, far: REDDER, head: (c) => snarl(c, 0, 0, 1, { ...SNARL, ...M }, boil) });
