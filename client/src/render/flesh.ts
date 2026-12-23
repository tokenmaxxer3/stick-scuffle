// Muscle over bone: every body in the game, drawn from the joints of a pose, and what happens to it.
// The same shapes make the fighters, the actors of the cutscenes, the shadows and the dead.
import type { Body } from '../sim/types';
import type { Mood } from './motion';
import type { Rig, Stage } from './outfits';
import { hash, type Ctx } from './paint';

export interface Joint { x: number; y: number }
/** Half a limb's thickness at some points along it, in units of the body's `line`: toward the front, and toward the back. */
type Station = readonly [along: number, front: number, back: number];

const UPPER: Station[] = [[-0.12, 0.54, 0.56], [0.12, 0.84, 0.78], [0.42, 0.8, 0.68], [0.8, 0.56, 0.54], [1.04, 0.5, 0.52]];
const FORE: Station[] = [[-0.08, 0.5, 0.52], [0.2, 0.74, 0.66], [0.5, 0.6, 0.54], [0.86, 0.4, 0.4], [1.04, 0.4, 0.4]];
const THIGH: Station[] = [[-0.08, 0.66, 0.82], [0.2, 0.96, 0.92], [0.52, 0.9, 0.78], [0.84, 0.66, 0.58], [1.04, 0.58, 0.54]];
const SHIN: Station[] = [[-0.06, 0.56, 0.54], [0.18, 0.58, 0.7], [0.4, 0.52, 0.72], [0.72, 0.42, 0.48], [1.02, 0.38, 0.42]];
/** The trunk from neck to hip, all the way around: [how far down, how far forward]. */
const TRUNK = [[-0.2, 0.42], [-0.06, 0.9], [0.05, 1.48], [0.22, 1.6], [0.44, 1.2], [0.74, 0.78], [0.98, 0.84], [1.2, 0.4], [1.17, -0.46], [1.02, -0.92], [0.76, -0.66], [0.44, -1.2], [0.12, -1.54], [-0.05, -1.06], [-0.2, -0.48]] as const;
const FIST = [[-0.3, 0.5], [0.28, 0.8], [0.9, 0.7], [1.14, 0.06], [0.98, -0.6], [0.34, -0.74], [-0.3, -0.48]] as const;
const FOOT = [[-0.35, 0.44], [0.12, 0.7], [0.44, 1.6], [0.76, 1.86], [0.96, 1.6], [0.98, 0.2], [0.88, -0.6], [0.2, -0.56]] as const;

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

interface Part { ends?: Stage; path: Path2D; shade?: Path2D; light?: Path2D; back: boolean }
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
  const arm = (e: number, h: number, back: boolean) => { const from = at(trunk(0.08, back ? -0.82 : 0.56)); bone(from, P[e], UPPER, back); bone(P[e], P[h], FORE, back); fist(P[e], P[h], back, h === swell ? 1.6 : 1.12); };
  const leg = (k: number, f: number, back: boolean) => { const from = at(trunk(1.02, back ? -0.45 : 0.35)); bone(from, P[k], THIGH, back); bone(P[k], P[f], SHIN, back); foot(P[k], P[f], back, f === swell ? 1.4 : 1); };
  const done = (stage: Stage) => { parts[parts.length - 1].ends = stage; };
  arm(3, 4, true); done('backArm');
  leg(7, 8, true); done('backLeg');
  parts.push({ path: rounded(TRUNK.map(([t, f]) => trunk(t, f))), shade: shaded ? rounded(TRUNK.map(([t, f]) => trunk(t, f > 0 ? 0.08 - f * 0.12 : f))) : undefined, light: shaded ? rounded([trunk(-0.02, 0.86), trunk(0.08, 1.32), trunk(0.24, 1.4), trunk(0.4, 1.08), trunk(0.32, 0.72), trunk(0.1, 0.62)]) : undefined, back: false });
  const neck = space(P[1], P[0], m, way);
  parts.push({ path: rounded([neck(-0.2, 0.62), neck(0.3, 0.6), neck(0.9, 0.7), neck(0.9, -0.7), neck(0.3, -0.74), neck(-0.2, -1.1)]), back: false }); done('trunk');
  leg(9, 10, false); done('frontLeg');
  arm(5, 6, false); done('frontArm');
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
  /** Called whenever a part is finished: for what they wear on it. */
  wear?: (stage: Stage, rig: Rig) => void;
}

/** The whole body but the head. Fills change nothing about the context but its style. */
export function drawBody(c: Ctx, P: Joint[], b: Body, way: number, s: Skin) {
  const { parts, bones, trunk, hands } = anatomy(P, b, way, s.swell ?? -1, !s.flat), rig = { trunk, bones, hands }, was = c.globalAlpha;
  c.lineJoin = c.lineCap = 'round';
  if (was < 1 || c.shadowBlur) { // see-through or glowing: all of it at once, or every joint shows
    const all = new Path2D();
    for (const p of parts) all.addPath(p.path);
    if (c.shadowBlur && s.edges.length) { c.strokeStyle = s.edges[0][0]; c.lineWidth = s.edges[0][1] * 2; c.stroke(all); }
    c.fillStyle = s.color;
    c.fill(all);
    c.shadowBlur = 0;
    if (was < 1 && !s.wear) return;
  }
  for (const [ink, reach] of s.edges) {
    c.strokeStyle = ink;
    c.lineWidth = reach * 2;
    for (const p of parts) c.stroke(p.path);
  }
  for (const p of parts) {
    c.fillStyle = s.color;
    if (was === 1) c.fill(p.path);
    if (s.flat) { if (p.ends) s.wear?.(p.ends, rig); continue; }
    c.fillStyle = s.dark;
    if (p.back) { c.globalAlpha = was * 0.36; c.fill(p.path); }
    if (p.shade) { c.globalAlpha = was * 0.32; c.fill(p.shade); }
    if (p.light && s.light) { c.globalAlpha = was; c.fillStyle = s.light; c.fill(p.light); }
    c.globalAlpha = was;
    if (p.ends && s.wear) { if (s.detail) carve(c, b.line, s.dark, rig, p.ends); s.wear(p.ends, rig); c.globalAlpha = was; }
  }
  if (s.flat) return;
  if (s.detail && !s.wear) carve(c, b.line, s.dark, rig);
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
/** The few lines a trunk needs up close: the chest, and the middle of the belly. */
const CUTS: Mark[] = [[[0.34, 0.24], [0.4, 0.66], [0.32, 1.12]], [[0.46, 0.44], [0.66, 0.38], [0.86, 0.4]], [[0.03, 0.2], [0.05, 0.6], [0.02, 0.98]]];
/** The same for the bones of an arm and a leg, in the order of `anatomy`. */
const LIMB_CUTS: Mark[][] = [
  [[[0.3, 0.3], [0.52, 0.12], [0.78, 0.02]]],
  [[[0.14, 0.06], [0.4, 0.1], [0.68, 0.02]]],
  [[[0.4, 0.42], [0.68, 0.32], [0.86, 0.12]]],
  [[[0.2, -0.1], [0.46, -0.24], [0.7, -0.08]]],
];
const PARTS: Stage[] = ['backArm', 'backLeg', 'frontLeg', 'frontArm'];
const KNUCKLES: Mark[] = [[[0.96, 0.32], [0.5, 0.36]], [[1.04, -0.02], [0.52, 0.02]], [[0.06, 0.56], [0.48, 0.34], [0.44, -0.06], [0.2, -0.18]]];

/** Muscles, all over or on the part that was just painted (before anything is worn over it). */
function carve(c: Ctx, m: number, dark: string, { trunk, bones, hands }: Rig, only?: Stage) {
  const on = (stage: Stage) => !only || only === stage;
  const was = c.globalAlpha;
  c.strokeStyle = dark;
  c.lineWidth = m * 0.11;
  c.globalAlpha = was * 0.5;
  const line = (at: Space, pts: Mark) => {
    c.beginPath();
    pts.forEach(([t, f], i) => { const [x, y] = at(t, f); if (!i) c.moveTo(x, y); else if (i === pts.length - 1) c.lineTo(x, y); else { const [nx, ny] = at((t + pts[i + 1][0]) / 2, (f + pts[i + 1][1]) / 2); c.quadraticCurveTo(x, y, nx, ny); } });
    c.stroke();
  };
  if (on('trunk')) for (const k of CUTS) line(trunk, k);
  bones.forEach((at, i) => { if (i > 1 && on(PARTS[i >> 1])) for (const k of LIMB_CUTS[[0, 1, 2, 3, 2, 3, 0, 1][i]]) line(at, k); });
  c.lineWidth = m * 0.09;
  hands.forEach((at, i) => { if (on(i ? 'frontArm' : 'backArm')) for (const k of KNUCKLES) line(at, k); });
  c.fillStyle = '#ffffff'; // light from above and ahead
  c.globalAlpha = was * 0.13;
  const lit = (at: Space, pts: Mark) => c.fill(rounded(pts.map(([t, f]) => at(t, f))));
  if (on('trunk')) lit(trunk, [[0.08, 0.7], [0.12, 1.34], [0.25, 1.42], [0.24, 0.8]]);
  for (const i of [6, 4]) if (on(PARTS[i >> 1])) lit(bones[i], [[0.12, 0.3], [0.14, 0.72], [0.44, 0.7], [0.5, 0.3]]);
  for (const i of [7, 5]) if (on(PARTS[i >> 1])) lit(bones[i], [[0.12, 0.3], [0.16, 0.6], [0.5, 0.46], [0.5, 0.2]]);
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
const SKULL = [[-1, -0.2], [-0.92, -0.72], [-0.42, -1.05], [0.34, -1.05], [0.88, -0.7], [1.02, -0.14], [0.96, 0.36], [0.78, 0.8], [0.44, 1.05], [0.02, 1.02], [-0.46, 0.8], [-0.84, 0.36]] as const;

/** Two clear eyes under a straight lid. The harder they mean it, the lower it comes at the nose. */
export function glare(c: Ctx, r: number, way: number, mood: Mood, light: string, dark: string) {
  const was = c.globalAlpha, spent = mood === 'dizzy', hurt = mood === 'hurt';
  const lid = mood === 'angry' ? 0.17 : hurt ? -0.1 : 0.08, h = spent ? 0.07 : hurt ? 0.15 : mood === 'angry' ? 0.23 : 0.26;
  c.save();
  c.scale(way * r, r);
  for (const [x, w, nose] of [[0.66, 0.2, -1], [0.1, 0.25, 1]]) { // `nose`: which way it is
    const top = (k: number) => -0.24 + lid * k * nose, y = -0.24 + h * 2;
    c.fillStyle = light;
    c.globalAlpha = was * (spent ? 0.6 : 1);
    c.beginPath(); c.moveTo(x - w, top(-1)); c.lineTo(x + w, top(1)); c.quadraticCurveTo(x + w * 1.02, y, x, y); c.quadraticCurveTo(x - w * 1.02, y, x - w, top(-1)); c.fill();
    if (spent || mood === 'calm' || mood === 'happy') continue;
    c.fillStyle = dark;
    c.globalAlpha = was * 0.9;
    c.beginPath(); c.moveTo(x - w * 1.2, top(-1.2) + 0.02); c.lineTo(x + w * 1.2, top(1.2) + 0.02); c.lineTo(x + w * 1.1, top(1.1) - 0.12); c.lineTo(x - w * 1.1, top(-1.1) - 0.12); c.fill();
  }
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
