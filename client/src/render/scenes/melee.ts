// Fights inside the cutscenes: blow after blow in the fighter's own moves, and one of those blows up close.
import { ROSTER } from '../../sim/characters';
import { actor, bleed, blot, clamp, closeUp, cut, ease, fill, held, jolt, lerp, out, paintOf, rays, RED, spark, spray, steady, strobe, wave, type Ink, type Shot, type Who } from '../cinema';
import { glow, halo } from '../downpour';
import { solvePose } from '../figure';
import type { Pt } from '../kj';
import { dressedArm } from '../looks';
import { lerpPose, sample } from '../motion';
import { canvas, hash, poly, TAU, type Ctx } from '../paint';
import { shadowOf, type Face } from '../portrait';
import { ANIMS, STANCE, type Pose } from '../poses';
import { ELEMENT, GRAVITY, silhouette, thread, twinkle } from '../powers';
import { burn } from '../fire';
import { boom, boulder, CRUSH, DISCHARGE, FIREBALL, fork, STARBURST } from '../sets';
import { burst, bust, G, look, shade, stamp } from './stage';

export const GLOW: Record<string, () => HTMLCanvasElement> = { ace: halo('255,130,40'), brick: halo('168,96,255'), zip: halo('80,240,200'), volt: halo('80,190,255'), comet: halo('255,96,190'), twine: halo('94,255,160'), kj: halo('255,60,60'), jun: halo('255,170,40'), shinji: halo('79,227,255'), arsen: halo('255,60,84'), sen: halo('141,255,69') };
const inks = (id: string) => (id === 'brick' ? GRAVITY : ELEMENT[id]);
const rgb: Record<string, string> = { ace: '255,150,40', brick: '180,110,255', zip: '53,214,180', volt: '80,190,255', comet: '255,120,200', twine: '94,255,160' };

/** What comes off somebody's blow: `k` 0..1 how long ago, `ang` where it goes. */
export function sting(c: Ctx, id: string, x: number, y: number, ang: number, k: number, size: number, seed: number, t: number) {
  const [deep, mid, hot] = inks(id), [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  glow(c, GLOW[id], x, y, size * 1.7, 0.9 * (1 - k));
  if (id === 'ace') { boom(c, FIREBALL, x + ca * size * 0.6 * k, y + sa * size * 0.6 * k, size, 0.05 + k * 0.9, seed); for (let i = 0; i < 4; i++) { const a = ang + (hash(seed + i) - 0.5) * 1.6; burn(c, x + ca * 8, y + sa * 8, size * 0.24 * (1 - k), a, t * 60 + i * 9, 3 + 2.4 * hash(seed + i)); } }
  else if (id === 'volt') { boom(c, DISCHARGE, x, y, size * 0.8, 0.1 + k * 0.85, seed); if (k < 0.6) for (let i = 0; i < 5; i++) { const a = ang + (hash(seed + i + held(t, 10)) - 0.5) * 2.6, l = size * (1 + hash(seed + i + 4)); fork(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, 11 * (1 - k), seed + i + held(t, 10)); } }
  else if (id === 'comet') { boom(c, STARBURST, x, y, size * 0.95, 0.05 + k * 0.9, seed); for (let i = 0; i < 7; i++) { const a = ang + (hash(seed + i) - 0.5) * 3, d = size * 1.7 * out(k) * (0.4 + hash(seed + i + 3)); twinkle(c, x + Math.cos(a) * d, y + Math.sin(a) * d, size * 0.2 * (1 - k), k * 4 + i, i % 2 ? hot : mid); } }
  else if (id === 'zip') { for (let i = 0; i < 3; i++) cut(c, x, y, ang + (i - 1) * 0.5 + hash(seed + i) * 0.3, 9 * (1 - k), clamp(1 - k * 1.4), [deep, mid, '#ffffff'], size * 2.6); }
  else if (id === 'twine') { for (let i = 0; i < 6; i++) { const a = ang + (hash(seed + i) - 0.5) * 2.4, l = size * 2 * out(k * 2); c.globalAlpha = 1 - k; thread(c, x, y, x + Math.cos(a) * l, y + Math.sin(a) * l, (hash(seed + i + 9) - 0.5) * 60, 2.4); } c.globalAlpha = 1; cut(c, x, y, ang + 0.4, 8, clamp(1 - k * 1.6), [deep, mid, '#ffffff'], size * 2); }
  else if (id === 'brick') { boom(c, CRUSH, x, y, size * 0.8, 0.1 + k * 0.85, seed); for (let i = 0; i < 7; i++) { const a = ang + (hash(seed + i) - 0.5) * 2.4, d = size * 1.8 * out(k) * (0.4 + hash(seed + i + 3)); boulder(c, i, x + Math.cos(a) * d, y + Math.sin(a) * d + 60 * k * k, size * 0.18 * (1 - k * 0.5), k * 6 + i); } }
}
/** The white star of the first two pictures. */
export function flash(c: Ctx, x: number, y: number, r: number, seed: number, color = '#ffffff') {
  c.fillStyle = color;
  for (let i = 0; i < 11; i++) { const a = (i / 11) * TAU + seed, d = r * (0.6 + 0.7 * hash(i + seed * 3)); poly(c, [x + Math.cos(a) * d, y + Math.sin(a) * d], [x + Math.cos(a + 0.17) * r * 0.24, y + Math.sin(a + 0.17) * r * 0.24], [x + Math.cos(a - 0.17) * r * 0.24, y + Math.sin(a - 0.17) * r * 0.24]); }
}

export interface Hit {
  /** When it lands, in seconds after the shot began, and with which of their moves. */
  at: number; move: string;
  /** Where the one who hits stands, how high, and which way they look. */
  x: number; y?: number; way: 1 | -1;
  /** Where the other one is hit, how high, and how it folds them. */
  foe: number; lift?: number; react: Pose; rot?: number; foeWay?: 1 | -1;
  heavy?: boolean;
  /** They are simply there, instead of running. */
  blink?: boolean;
}
interface Place { s?: number; ground?: number; back: (c: Ctx, t: number, u: number) => void; front?: (c: Ctx, t: number, u: number) => void; /** The first pose of the other one, and where they end up. */ start?: Pose; from?: number; end?: [x: number, lift: number, rot: number]; dust?: string; echo?: string }
const STOP = 0.055;
/** A string of blows. Between them everything moves on in one go: whoever hits steps in, whoever is hit flies to where the next one waits. */
export const melee = (plan: Hit[], o: Place): Shot => { const hits = plan.map((h) => ({ ...h, y: (h.y ?? 0) * 0.66, lift: (h.lift ?? 0) * 0.66 })); return (c, t, foe, me, from) => {
  const u = t - from, s = o.s ?? 2.5, ground = o.ground ?? G, id = ROSTER[me.char].id, body = ROSTER[me.char].body, rest = STANCE[id], n = hits.filter((h) => u >= h.at).length - 1, h = hits[Math.max(0, n)], next = hits[n + 1];
  const since = n < 0 ? 0 : u - h.at, live = Math.max(0, since - STOP * (h.heavy ? 1.8 : 1)), gap = next ? next.at - (n < 0 ? 0 : h.at + STOP) : 0.5, wind = Math.min(0.2, gap * 0.62), go = next ? clamp((u - (next.at - wind)) / wind) : 0;
  // Whoever hits.
  const pose = (at: number, move: string) => sample(ANIMS[id][move], at, rest), now = go > 0 && next ? pose(Math.min(0.999, go), next.move) : n < 0 ? { pose: rest, rot: 0, turn: 0 } : pose(1 + clamp(live / 0.34) * 1.8, h.move);
  const step = next ? ease(go * 1.25) : 0, here = n < 0 ? (next?.x ?? 0) - (next?.way ?? 1) * 170 : h.x, x = next ? (next.blink ? (go > 0.35 ? next.x : here) : lerp(here, next.x, step)) : here + h.way * 12 * out(live * 4), way = next && go > 0.3 ? next.way : n < 0 ? next!.way : h.way;
  const high = next ? (next.blink ? (go > 0.35 ? next.y ?? 0 : n < 0 ? 0 : h.y ?? 0) : lerp(n < 0 ? 0 : h.y ?? 0, next.y ?? 0, step)) : lerp(h.y ?? 0, 0, ease(live * 3)), y = ground - 30 * s - high;
  // Whoever is hit.
  const q = next && n >= 0 ? clamp(live / Math.max(0.05, gap)) : clamp(live / 0.5), end = o.end ?? [h.foe + h.way * 170, 20, (h.rot ?? 0) + 1.4];
  const fx = n < 0 ? lerp(o.from ?? next!.foe, next!.foe, clamp(u / Math.max(0.05, next!.at))) : next ? lerp(h.foe, next.foe, out(q)) : lerp(h.foe, end[0], out(q)), fl = n < 0 ? 0 : next ? lerp(h.lift ?? 0, next.lift ?? 0, out(q)) : lerp(h.lift ?? 0, end[1], q) + 60 * Math.sin(Math.PI * q);
  const turn = n < 0 ? 0 : next ? lerp(h.rot ?? 0, (next.rot ?? 0) * 0.4, q) : lerp(h.rot ?? 0, end[2], q), fw = n < 0 ? next!.foeWay ?? (-next!.way as 1 | -1) : h.foeWay ?? (-h.way as 1 | -1), fp = n < 0 ? o.start ?? STANCE[ROSTER[foe.char].id] : h.react;
  const shiver = n >= 0 && since < STOP * 1.8 ? (hash(held(t, 30)) - 0.5) * 7 : 0;
  // The camera stays with them, comes closer at every blow and leans into it.
  const kick = n < 0 ? 0 : clamp(1 - since / 0.22), mid = (x + fx) / 2, z = 1.08 + 0.05 * Math.sin(u * 2) + kick * (h.heavy ? 0.2 : 0.07) + Math.min(0.14, u * 0.05);
  jolt(c, t, kick * (h.heavy ? 1 : 0.55), h.heavy ? 15 : 9);
  look(c, clamp((mid - 250) / 300) * 200 + 300, lerp(204, 152, ease((high + fl) / 150)), z, n < 0 ? 0 : h.way * kick * 0.035);
  o.back(c, t, u);
  shade(c, x, 24 * s, ground + 3); shade(c, fx, 24 * s, ground + 3, 0.42 * clamp(1 - fl / 220));
  const fy = ground - 30 * s - fl, joints = (p: Pose): Pt[] => solvePose(p, body, true).map(([px, py]) => [x + px * way * s, y + (30 - py) * s]);
  if (next && go > 0.05 && Math.abs(next.x - here) + Math.abs((next.y ?? 0) - (h.y ?? 0)) > 70) for (let i = 3; i > 0; i--) { const b = next.blink ? 1 - i * 0.06 : clamp(step - i * 0.16); c.save(); c.translate(lerp(here, next.x, b), ground - 30 * s - lerp(n < 0 ? 0 : h.y ?? 0, next.y ?? 0, b)); c.scale(s, s); silhouette(c, body, now.pose, 0, 30, way, o.echo ?? inks(id)[1], 0.34 / i); c.restore(); } // where they were
  const life = h.heavy ? 0.55 : 0.34, k = clamp(since / life), foot = joints(sample(ANIMS[id][h.move], 1, rest).pose)[ANIMS[id][h.move].limb], cx = h.x + (foot[0] - x) * (way === h.way ? 1 : -1), cy = ground - 30 * s - (h.y ?? 0) + (foot[1] - y), px = lerp(cx, h.foe, 0.4), py = lerp(cy, ground - 34 * s - (h.lift ?? 0), 0.3), ang = h.heavy ? -0.5 : -0.1, away = h.way > 0 ? ang : Math.PI - ang;
  if (n >= 0 && since < life) sting(c, id, px + 34 * Math.cos(away), py + 20 * Math.sin(away), away, k, h.heavy ? 104 : 62, n * 7 + 1, t);
  const them = () => actor(c, foe, fx + shiver, fy, s, n < 0 || !next || q < 0.6 ? fp : lerpPose(fp, next.react, (q - 0.6) * 0.8), fw, turn * fw * -1), him = () => { c.save(); if (now.rot) { c.translate(x, y); c.rotate(((now.rot * Math.PI) / 180) * way); c.translate(-x, -y); } actor(c, me, x, y, s, now.pose, way); c.restore(); };
  them();
  // The way the limb came.
  const limb = ANIMS[id][(go > 0.4 && next ? next : h).move].limb, late = go > 0.4 && next ? go : since < 0.13 && n >= 0 ? 1 + since : 0;
  if (late > 0.5 && limb > 0) {
    const mv = (go > 0.4 && next ? next : h).move, pts: Pt[] = []; for (let i = 0; i <= 9; i++) pts.push(joints(sample(ANIMS[id][mv], Math.max(0.35, Math.min(1, late) - (9 - i) * 0.05), rest).pose)[limb]);
    const fade = late > 1 ? clamp(1 - (late - 1) / 0.13) : 1, [deep, midd, hot] = inks(id);
    for (const [col, w] of [[deep, 1], [midd, 0.66], [hot, 0.34], ['#ffffff', 0.15]] as const) { c.globalAlpha = fade * 0.92; c.fillStyle = col; c.beginPath(); const N = pts.map((p, i) => { const a = pts[Math.max(0, i - 1)], b = pts[Math.min(9, i + 1)], l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1; return [-(b[1] - a[1]) / l, (b[0] - a[0]) / l]; }); const th = (i: number) => s * 7.5 * w * (i / 9) ** 1.4; pts.forEach((p, i) => c.lineTo(p[0] + N[i][0] * th(i), p[1] + N[i][1] * th(i))); for (let i = 9; i >= 0; i--) c.lineTo(pts[i][0] - N[i][0] * th(i), pts[i][1] - N[i][1] * th(i)); c.fill(); }
    c.globalAlpha = 1;
    if (id === 'ace') for (const i of [5, 7, 9]) burn(c, ...pts[i], s * 3.4 * (i / 9) * fade, -Math.PI / 2 - way * 0.5, t * 60 + i * 11, 3);
    if (id === 'volt') fork(c, ...pts[1], ...pts[9], 9 * fade, held(t, 10));
  }
  him();
  if (n >= 0) {
    if (since < life) { bleed(c, px, py, away, k, n + 2, h.heavy ? 0.85 : 0.5); wave(c, px, py, (h.heavy ? 230 : 120) * out(k), (h.heavy ? 11 : 6) * (1 - k), '#ffffff', 0.9); }
    if (since < 0.067) flash(c, px, py, h.heavy ? 150 : 90, n);
    if (h.heavy) spark(c, px, py, clamp(1 - since / 0.3), rgb[id] ?? '255,255,255', 16);
    if (h.heavy || (h.lift ?? 0) < 10) { const d = clamp(since / 0.5); if (d < 1) burst(c, h.x, ground, h.heavy ? 120 : 50, d, n * 3, h.heavy ? 8 : 4, 'dust', o.dust ?? '#3a2414'); }
  }
  o.front?.(c, t, u);
}; };

const flatHead = (w: Who, color: string) => { const key = `flat head ${w.char} ${w.color} ${color}`; return stamp(key, 420, 420, 1, (c) => { const [cv, d] = canvas(420, 420); closeUp(d, w, 210, 230, 96, 'hurt', 0, false); c.drawImage(shadowOf(cv, color), 0, 0); }); };
interface Close { at?: number; back: (c: Ctx, t: number, u: number) => void; drawings: Ink[]; /** From below instead of straight on. */ up?: boolean; /** It is their own arm. */ own?: boolean; color: string; hand?: (c: Ctx, x: number, y: number, r: number, t: number, k: number) => void }
/** One blow to the face, close enough to see what it does. */
export const facePunch = (o: Close): Shot => (c, t, foe, me, from) => {
  const u = t - from, at = o.at ?? 0.16, whose = o.own ? foe : me, id = ROSTER[whose.char].id, mine = ROSTER[me.char].id, landed = u >= at, i = held(u - at, 15), k = clamp((u - at - 0.13) / 0.5), come = clamp(u / at) ** 2.2, ink = landed && i < 2 ? steady(o.drawings)[i] : null;
  const push = landed ? 1 : 0, hx = o.up ? lerp(300, 440, come) + 26 * out(k) : lerp(-120, 392, come) + 44 * out(k), hy = o.up ? lerp(620, 292, come) - 40 * out(k) : lerp(250, 214, come), fx = 540 + push * (18 + 60 * out(k)), fy = 190 - (o.up ? push * (14 + 70 * out(k)) : 6 * k), roll = push * (o.up ? -0.5 : 0.26) * (0.6 + 0.6 * out(k));
  if (ink) {
    fill(c, ink.bg); blot(c, 470, 200, 200 + i * 20, 140, 240, i * 9 + 3, ink.blot); rays(c, 470, 200, ink.rays ?? ink.blot, i, 760);
    c.save(); c.translate(fx, fy); c.rotate(roll); c.scale(-1.62, 1.62); c.drawImage(flatHead(foe, ink.foe), -210, -230); c.restore();
    const p = { color: ink.me, shade: ink.me, light: ink.me, rim: ink.me }; dressedArm(c, id, p, o.up ? [120, 660] : [-160, 330], o.up ? [300, 520] : [90, 330], [hx - 40, hy + (o.up ? 60 : 10)], 118, o.up ? -1.2 : -0.1);
    return;
  }
  if (landed) jolt(c, t, 1 - k, 16); else jolt(c, t, 0.3, 6);
  look(c, 430, 195, 1.02 + 0.08 * come + 0.1 * out(k), landed ? 0.03 * (1 - k) : -0.03);
  o.back(c, t, u);
  glow(c, GLOW[mine], hx + 60, hy, 330, 0.5 + 0.5 * push * (1 - k));
  if (landed) sting(c, mine, hx + 120, hy - 6, o.up ? -1.2 : -0.15, clamp(k * 1.05), 210, 5, t);
  c.save(); c.translate(fx, fy); c.rotate(roll * 0.35); c.scale(-1, 1); c.translate(-fx, -fy); bust(c, foe, fx, fy, 1.45, (landed ? 'hurt' : 'angry') as Face, -roll * 0.75, paintOf(foe), landed ? 0.7 : 1, 1.08); c.restore();
  if (landed) { bleed(c, fx - 60, fy + 50, o.up ? -1.3 : -0.35, clamp(k * 1.1), 4, 1.15); spray(c, fx - 40, fy + 50, o.up ? -1.2 : -0.2, 0.8, 380, 9, 31, clamp(k * 1.2), '#f2ece0', 9); spray(c, fx - 40, fy + 40, o.up ? -1.5 : -0.4, 1.2, 420, 24, 12, clamp(k * 1.1), RED, 8); }
  dressedArm(c, id, paintOf(whose), o.up ? [120, 660] : [-160, 330], o.up ? [300, 520] : [90, 330], [hx - 40, hy + (o.up ? 60 : 10)], 118, o.up ? -1.2 : -0.1);
  o.hand?.(c, hx + (o.up ? 0 : 26), hy + (o.up ? -10 : 4), 70, t, k);
  if (landed && k < 0.12) flash(c, hx + 62, hy, 190, 3);
  if (landed) { wave(c, hx + 60, hy, 520 * out(k), 15 * (1 - k), '#ffffff', 0.94); wave(c, hx + 60, hy, 340 * out(k), 9 * (1 - k), o.color, 0.94); spark(c, hx + 60, hy, 1 - k * 1.5, rgb[mine] ?? '255,255,255', 26); }
};
