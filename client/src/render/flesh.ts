// Muscle over bone: every body in the game, drawn from the joints of a pose, and what happens to it.
// The same shapes make the fighters, the actors of the cutscenes, the shadows and the dead.
import type { Body } from '../sim/types';
import type { Mood } from './motion';
import { hash, type Ctx } from './paint';

export interface Joint { x: number; y: number }
/** Half a limb's thickness at some points along it, in units of the body's `line`: toward the front, and toward the back. */
type Station = readonly [along: number, front: number, back: number];

const UPPER: Station[] = [[-0.14, 0.62, 0.7], [0.08, 1.08, 1.04], [0.26, 0.96, 0.84], [0.5, 0.98, 0.76], [0.8, 0.6, 0.62], [1.04, 0.54, 0.58]];
const FORE: Station[] = [[-0.08, 0.52, 0.56], [0.18, 0.92, 0.8], [0.46, 0.72, 0.62], [0.84, 0.4, 0.4], [1.04, 0.4, 0.4]];
const THIGH: Station[] = [[-0.08, 0.74, 1.04], [0.18, 1.16, 1.14], [0.48, 1.16, 0.92], [0.8, 0.8, 0.6], [1.04, 0.64, 0.56]];
const SHIN: Station[] = [[-0.06, 0.6, 0.52], [0.14, 0.62, 0.68], [0.34, 0.56, 0.88], [0.64, 0.44, 0.54], [0.92, 0.36, 0.38], [1.02, 0.36, 0.4]];
/** The trunk from neck to hip, all the way around: [how far down, how far forward]. */
const TRUNK = [[-0.2, 0.42], [-0.06, 1], [0.04, 1.72], [0.24, 1.96], [0.42, 1.44], [0.7, 0.88], [0.98, 0.98], [1.2, 0.42], [1.16, -0.5], [1.02, -1.14], [0.76, -0.72], [0.42, -1.5], [0.1, -1.86], [-0.06, -1.3], [-0.2, -0.52]] as const;
const FIST = [[-0.3, 0.48], [0.28, 0.78], [0.94, 0.66], [1.16, 0.08], [1.02, -0.52], [0.34, -0.7], [-0.3, -0.46]] as const;
const FOOT = [[-0.35, 0.42], [0.12, 0.72], [0.42, 1.9], [0.78, 2.2], [0.96, 1.9], [0.98, 0.2], [0.86, -0.62], [0.2, -0.56]] as const;

/** A closed shape through the middles between its corners: no corner stays sharp. */
function rounded(pts: readonly (readonly [number, number])[]): Path2D {
  const p = new Path2D(), n = pts.length;
  p.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  for (let i = 0; i < n; i++) { const a = pts[i], b = pts[(i + 1) % n]; p.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2); }
  p.closePath();
  return p;
}
/** The space around a bone: `at(along, front)` is a place on it. */
function space(a: Joint, b: Joint, m: number, way: number) {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = (dy / l) * way * m, ny = (-dx / l) * way * m;
  return (t: number, f: number): [number, number] => [a.x + dx * t + nx * f, a.y + dy * t + ny * f];
}
type Space = ReturnType<typeof space>;
const limb = (at: Space, st: Station[], front = 1) => rounded([...st.map(([t, f, b]) => at(t, front === 1 ? f : -b * front)), ...st.map(([t, , b]) => at(t, -b)).reverse()]);

interface Part { path: Path2D; shade?: Path2D; light?: Path2D; back: boolean }
interface Anatomy { parts: Part[]; bones: Space[]; trunk: Space; hands: Space[] }

/** Every part of a body whose joints are `P` (see figure.ts), from the back to the front. `swell`: the joint that strikes. */
function anatomy(P: Joint[], b: Body, way: number, swell: number, shaded: boolean): Anatomy {
  const m = b.line, trunk = space(P[1], P[2], m, way), parts: Part[] = [], bones: Space[] = [], hands: Space[] = [];
  const at = ([x, y]: [number, number]): Joint => ({ x, y });
  const bone = (from: Joint, to: Joint, st: Station[], back: boolean) => { const s = space(from, to, m, way); bones.push(s); parts.push({ path: limb(s, st), shade: shaded ? limb(s, st, 0.16) : undefined, light: shaded && !back ? rounded([...st.slice(1).map(([t, f]) => s(t, f * 0.96)), ...st.slice(1).map(([t, f]) => s(t, f * 0.42)).reverse()]) : undefined, back }); };
  const fist = (from: Joint, to: Joint, back: boolean, big: number) => {
    const l = Math.hypot(to.x - from.x, to.y - from.y) || 1, end = { x: to.x + ((to.x - from.x) / l) * m, y: to.y + ((to.y - from.y) / l) * m }, s = space(to, end, m, way);
    hands.push((t, f) => s(t * big, f * big));
    parts.push({ path: rounded(FIST.map(([t, f]) => s(t * big, f * big))), back });
  };
  const foot = (from: Joint, to: Joint, back: boolean, big: number) => {
    const l = Math.hypot(to.x - from.x, to.y - from.y) || 1, end = { x: to.x + ((to.x - from.x) / l) * m, y: to.y + ((to.y - from.y) / l) * m }, s = space(to, end, m, way);
    parts.push({ path: rounded(FOOT.map(([t, f]) => s((t + f * 0.12) * big, f * big))), back });
  };
  const arm = (e: number, h: number, back: boolean) => { const from = at(trunk(0.08, back ? -1.05 : 0.7)); bone(from, P[e], UPPER, back); bone(P[e], P[h], FORE, back); fist(P[e], P[h], back, h === swell ? 1.6 : 1.12); };
  const leg = (k: number, f: number, back: boolean) => { const from = at(trunk(1.02, back ? -0.45 : 0.35)); bone(from, P[k], THIGH, back); bone(P[k], P[f], SHIN, back); foot(P[k], P[f], back, f === swell ? 1.4 : 1); };
  arm(3, 4, true);
  leg(7, 8, true);
  parts.push({ path: rounded(TRUNK.map(([t, f]) => trunk(t, f))), shade: shaded ? rounded(TRUNK.map(([t, f]) => trunk(t, f > 0 ? 0.08 - f * 0.12 : f))) : undefined, light: shaded ? rounded([trunk(-0.02, 1), trunk(0.08, 1.62), trunk(0.24, 1.82), trunk(0.38, 1.34), trunk(0.3, 0.84), trunk(0.1, 0.7)]) : undefined, back: false });
  const neck = space(P[1], P[0], m, way);
  parts.push({ path: rounded([neck(-0.2, 0.62), neck(0.3, 0.6), neck(0.9, 0.7), neck(0.9, -0.7), neck(0.3, -0.74), neck(-0.2, -1.1)]), back: false });
  leg(9, 10, false);
  arm(5, 6, false);
  return { parts, bones, trunk, hands };
}

export interface Skin {
  color: string;
  dark: string;
  light?: string;
  /** Lines around the body, from the outside in: [color, how far it reaches past the skin]. */
  edges: readonly (readonly [string, number])[];
  flat?: boolean; // a silhouette
  detail?: boolean; // close enough to see the muscles
  blood?: number; // 0..1
  swell?: number;
}

/** The whole body but the head. Fills change nothing about the context but its style. */
export function drawBody(c: Ctx, P: Joint[], b: Body, way: number, s: Skin) {
  const { parts, bones, trunk, hands } = anatomy(P, b, way, s.swell ?? -1, !s.flat), was = c.globalAlpha;
  c.lineJoin = c.lineCap = 'round';
  if (was < 1 || c.shadowBlur) { // see-through or glowing: all of it at once, or every joint shows
    const all = new Path2D();
    for (const p of parts) all.addPath(p.path);
    if (c.shadowBlur && s.edges.length) { c.strokeStyle = s.edges[0][0]; c.lineWidth = s.edges[0][1] * 2; c.stroke(all); }
    c.fillStyle = s.color;
    c.fill(all);
    c.shadowBlur = 0;
    if (was < 1) return;
  }
  for (const [ink, reach] of s.edges) {
    c.strokeStyle = ink;
    c.lineWidth = reach * 2;
    for (const p of parts) c.stroke(p.path);
  }
  for (const p of parts) {
    c.fillStyle = s.color;
    c.fill(p.path);
    if (s.flat) continue;
    c.fillStyle = s.dark;
    if (p.back) { c.globalAlpha = was * 0.46; c.fill(p.path); }
    if (p.shade) { c.globalAlpha = was * 0.46; c.fill(p.shade); }
    if (p.light && s.light) { c.globalAlpha = was; c.fillStyle = s.light; c.fill(p.light); }
    c.globalAlpha = was;
  }
  if (s.flat) return;
  if (s.detail) carve(c, b.line, s.dark, trunk, bones, hands);
  if (s.blood) wounds(c, b.line, trunk, bones, s.blood);
  c.globalAlpha = was;
}

/** All of somebody as one shape, head included, for shadows and after-images. */
export function outline(P: Joint[], b: Body, way: number): Path2D {
  const all = new Path2D();
  for (const p of anatomy(P, b, way, -1, false).parts) all.addPath(p.path);
  all.addPath(skull(b.headR, way), new DOMMatrix([1, 0, 0, 1, P[0].x, P[0].y]));
  return all;
}

type Mark = [number, number][];
/** What a hard life leaves on a trunk: collar bones, chest, ribs, belly, hips. */
const CUTS: Mark[] = [[[0.02, 0.1], [0.05, 0.7], [0.03, 1.3]], [[0.12, 0.5], [0.3, 0.42], [0.36, 0.9], [0.31, 1.5]], [[0.1, 0.42], [0.34, 0.36], [0.66, 0.4], [1.02, 0.5]], [[0.47, 0.42], [0.46, 1.04]], [[0.6, 0.42], [0.59, 0.94]], [[0.73, 0.42], [0.73, 0.84]], [[0.36, -0.5], [0.46, -0.1], [0.44, 0.2]], [[0.48, -0.55], [0.57, -0.14], [0.55, 0.14]], [[0.6, -0.5], [0.68, -0.14], [0.66, 0.1]], [[0.84, -0.7], [0.96, 0], [1.12, 0.36]], [[0.08, -0.8], [0.28, -0.72], [0.4, -1.1]]];
/** The same for the bones of an arm and a leg, in the order of `anatomy`. */
const LIMB_CUTS: Mark[][] = [
  [[[0.04, 0.6], [0.36, 0.16], [0.1, -0.64]], [[0.36, 0.16], [0.6, 0.02], [0.84, -0.08]], [[0.34, 0.6], [0.6, 0.4], [0.82, 0.3]]],
  [[[0.02, 0.1], [0.3, 0.3], [0.72, 0.06]], [[0.12, -0.26], [0.42, -0.2], [0.8, -0.16]]],
  [[[0.1, -0.2], [0.46, -0.32], [0.86, -0.2]], [[0.42, 0.6], [0.7, 0.44], [0.88, 0.16]], [[0.92, 0.34], [1.02, 0.12], [0.98, -0.2]]],
  [[[0.12, 0], [0.44, -0.3], [0.72, -0.1]], [[0.2, 0.34], [0.5, 0.26], [0.86, 0.14]]],
];
const KNUCKLES: Mark[] = [[[0.98, 0.36], [0.42, 0.4]], [[1.08, 0.06], [0.46, 0.1]], [[1.04, -0.22], [0.46, -0.2]], [[0.06, 0.58], [0.5, 0.34], [0.44, -0.08], [0.18, -0.2]]];

function carve(c: Ctx, m: number, dark: string, trunk: Space, bones: Space[], hands: Space[]) {
  const was = c.globalAlpha;
  c.strokeStyle = dark;
  c.lineWidth = m * 0.13;
  c.globalAlpha = was * 0.72;
  const line = (at: Space, pts: Mark) => {
    c.beginPath();
    pts.forEach(([t, f], i) => { const [x, y] = at(t, f); if (!i) c.moveTo(x, y); else if (i === pts.length - 1) c.lineTo(x, y); else { const [nx, ny] = at((t + pts[i + 1][0]) / 2, (f + pts[i + 1][1]) / 2); c.quadraticCurveTo(x, y, nx, ny); } });
    c.stroke();
  };
  for (const k of CUTS) line(trunk, k);
  bones.forEach((at, i) => { if (i > 1) for (const k of LIMB_CUTS[[0, 1, 2, 3, 2, 3, 0, 1][i]]) line(at, k); });
  c.lineWidth = m * 0.1;
  for (const at of hands) for (const k of KNUCKLES) line(at, k);
  c.fillStyle = '#ffffff'; // light from above and ahead
  c.globalAlpha = was * 0.13;
  const lit = (at: Space, pts: Mark) => c.fill(rounded(pts.map(([t, f]) => at(t, f))));
  lit(trunk, [[0.08, 0.7], [0.12, 1.34], [0.25, 1.42], [0.24, 0.8]]);
  for (const i of [6, 4]) lit(bones[i], [[0.12, 0.3], [0.14, 0.72], [0.44, 0.7], [0.5, 0.3]]);
  for (const i of [7, 5]) lit(bones[i], [[0.12, 0.3], [0.16, 0.6], [0.5, 0.46], [0.5, 0.2]]);
  c.globalAlpha = was;
}

export const FRESH = '#b80f22', DRIED = '#5c0713';
/** Where blood shows first, and where it runs down from there: [bone or -1 for the trunk, along, front]. */
const SPOTS: [number, number, number][] = [[-1, 0.3, 0.9], [7, 0.9, 0.1], [-1, 0.62, 0.3], [4, 0.6, 0.4], [-1, 0.12, -0.4], [6, 0.4, 0.2], [5, 0.3, -0.2], [-1, 0.86, 0.6], [2, 0.5, 0.2], [1, 0.8, 0], [-1, 0.46, -0.7], [4, 0.2, 0.7], [0, 0.5, 0.2], [3, 0.4, 0.1]];
function wounds(c: Ctx, m: number, trunk: Space, bones: Space[], level: number) {
  SPOTS.forEach(([bone, t, f], i) => {
    const k = Math.min(1, (level - (i / SPOTS.length) * 0.85) * 4);
    if (k <= 0) return;
    const [x, y] = (bone < 0 ? trunk : bones[bone])(t, f), r = m * (0.34 + 0.34 * hash(i + 3)) * k, run = m * (0.8 + 2.4 * hash(i + 9)) * k * level;
    c.fillStyle = i % 3 ? DRIED : FRESH;
    c.beginPath();
    for (let j = 0; j < 9; j++) { const a = (j / 9) * Math.PI * 2, d = r * (0.6 + 0.8 * hash(i * 9 + j)); c.lineTo(x + Math.cos(a) * d, y + Math.sin(a) * d * 0.8); }
    c.fill();
    c.beginPath(); c.moveTo(x - r * 0.42, y); c.lineTo(x - r * 0.12, y + run); c.lineTo(x + r * 0.16, y + run * 0.96); c.lineTo(x + r * 0.36, y); c.fill();
  });
}

// ---------- heads ----------

/** The outline of a head around (0, 0) that looks `way`, half turned to you: skull, brow, jaw and chin. */
export function skull(r: number, way: number): Path2D {
  return rounded(SKULL.map(([x, y]) => [x * r * way, y * r] as const));
}
const SKULL = [[-1.02, -0.2], [-0.94, -0.76], [-0.36, -1.1], [0.36, -1.08], [0.92, -0.68], [1.02, -0.16], [0.94, 0.28], [0.9, 0.78], [0.62, 1.16], [0.2, 1.18], [-0.34, 0.84], [-0.72, 0.52]] as const;

/** Under a dark brow, two slits of light. The more it hurts, the less is left of them. */
export function glare(c: Ctx, r: number, way: number, mood: Mood, light: string, dark: string) {
  const was = c.globalAlpha, spent = mood === 'dizzy', hurt = mood === 'hurt';
  c.save();
  c.scale(way * r, r);
  c.fillStyle = dark;
  c.globalAlpha = was * 0.8;
  c.beginPath(); c.moveTo(-0.42, -0.4); c.lineTo(0.3, -0.16); c.lineTo(1, -0.44); c.lineTo(0.92, 0.1); c.lineTo(0.34, 0.04); c.lineTo(-0.3, 0.12); c.fill();
  c.fillStyle = light;
  c.globalAlpha = was * (spent ? 0.35 : 1);
  const open = spent ? 0.3 : hurt ? 0.5 : mood === 'angry' ? 1.15 : 0.9;
  c.beginPath(); c.moveTo(0.4, 0.02); c.lineTo(0.9, -0.1 - 0.17 * open); c.lineTo(0.84, 0.03); c.lineTo(0.56, 0.08); c.fill();
  if (!hurt) { c.beginPath(); c.moveTo(0.16, 0.03); c.lineTo(-0.34, -0.1 - 0.15 * open); c.lineTo(-0.24, 0.05); c.lineTo(0, 0.09); c.fill(); }
  c.restore();
}
/** Blood out of the mouth, the nose and a cut over the eye. */
export function bloodied(c: Ctx, r: number, way: number, level: number) {
  if (level <= 0.12) return;
  const run = (x: number, y: number, w: number, l: number) => { c.beginPath(); c.moveTo((x - w) * r * way, y * r); c.lineTo((x - w * 0.4) * r * way, (y + l) * r); c.lineTo((x + w * 0.5) * r * way, (y + l * 0.92) * r); c.lineTo((x + w) * r * way, y * r); c.fill(); };
  c.fillStyle = FRESH;
  run(0.6, 0.62, 0.15, 0.3 + 0.5 * level);
  if (level > 0.4) { c.fillStyle = DRIED; run(-0.2, -0.66, 0.2, 1.1 * level); }
  if (level > 0.7) { c.fillStyle = FRESH; run(0.72, 0.24, 0.1, 0.5); run(0.24, -0.9, 0.14, 0.7); }
}
