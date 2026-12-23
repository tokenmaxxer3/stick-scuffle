// The stickmen: round heads, limbs like tubes, balls for fists and feet, and a thick line of ink around all of it.
// The same shapes make the fighters, the actors of the cutscenes, the shadows and the dead.
import type { Body } from '../sim/types';
import { gash, splat } from './gore';
import type { Rig, Stage } from './outfits';
import type { Ctx } from './paint';

export interface Joint { x: number; y: number }
/** Half the thickness of a limb, in units of the body's `line`. */
const ARM = 0.62, LEG = 0.66, TRUNK = 0.74;
/** How big a fist or a foot is. */
export const ball = (b: Body) => b.line * 0.62 + 2.1;

/** The space around a bone: `at(along, front)` is a place on it. */
function space(a: Joint, b: Joint, m: number, way: number) {
  const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1, nx = (dy / l) * way * m, ny = (-dx / l) * way * m;
  return (t: number, f: number): [number, number] => [a.x + dx * t + nx * f, a.y + dy * t + ny * f];
}
/** A round-ended tube. All of them turn the same way, so that they can be filled as one. */
function tube(p: Path2D, a: Joint, b: Joint, r: number) {
  const t = Math.atan2(b.y - a.y, b.x - a.x);
  p.moveTo(a.x + Math.cos(t + Math.PI / 2) * r, a.y + Math.sin(t + Math.PI / 2) * r);
  p.arc(a.x, a.y, r, t + Math.PI / 2, t + Math.PI * 1.5);
  p.arc(b.x, b.y, r, t - Math.PI / 2, t + Math.PI / 2);
  p.closePath();
}
const round = (p: Path2D, q: Joint, r: number) => { p.moveTo(q.x + r, q.y); p.arc(q.x, q.y, r, 0, Math.PI * 2); p.closePath(); };
/** A square fist, for those who are made of blocks. */
function block(p: Path2D, from: Joint, q: Joint, r: number) {
  const t = Math.atan2(q.y - from.y, q.x - from.x), c = Math.cos(t) * r, s = Math.sin(t) * r, k = 0.62;
  const at = (u: number, v: number) => [q.x + u * c - v * s, q.y + u * s + v * c] as const;
  p.moveTo(...at(-0.9, -k)); p.lineTo(...at(-k, -1)); p.lineTo(...at(k * 1.2, -1)); p.lineTo(...at(1.1, -k)); p.lineTo(...at(1.1, k)); p.lineTo(...at(k * 1.2, 1)); p.lineTo(...at(-k, 1)); p.lineTo(...at(-0.9, k));
  p.closePath();
}

/** Every part of a body whose joints are `P` (see figure.ts), `thin` thinner than it is and moved by (`dx`, `dy`): what the light reaches. */
function parts(P: Joint[], b: Body, swell: number, thin = 0, dx = 0, dy = 0) {
  const m = b.line, q = P.map((p) => ({ x: p.x + dx, y: p.y + dy })), r = ball(b), hard = b.accessory === 'helmet';
  const part = (draw: (p: Path2D) => void) => { const p = new Path2D(); draw(p); return p; };
  const fist = (p: Path2D, from: number, i: number) => { const s = r * (i === swell ? 1.5 : 1) - thin; if (hard) block(p, q[from], q[i], s * 1.12); else round(p, q[i], s); };
  const arm = (e: number, h: number) => ({ upper: part((p) => tube(p, q[1], q[e], m * ARM - thin)), fore: part((p) => { tube(p, q[e], q[h], m * ARM - thin); fist(p, e, h); }) });
  const leg = (k: number, f: number) => part((p) => { tube(p, q[2], q[k], m * LEG - thin); tube(p, q[k], q[f], m * LEG - thin); fist(p, k, f); });
  return { backArm: arm(3, 4), backLeg: leg(7, 8), trunk: part((p) => tube(p, q[1], q[2], m * TRUNK - thin)), frontLeg: leg(9, 10), frontArm: arm(5, 6) };
}
type Parts = ReturnType<typeof parts>;
const whole = ({ backArm, backLeg, trunk, frontLeg, frontArm }: Parts) => { const all = new Path2D(); for (const p of [backArm.upper, backArm.fore, backLeg, trunk, frontLeg, frontArm.upper, frontArm.fore]) all.addPath(p); return all; };

export function rigOf(P: Joint[], b: Body, way: number): Rig {
  const m = b.line, s = (i: number, j: number) => space(P[i], P[j], m, way);
  const hand = (e: number, h: number) => { const l = Math.hypot(P[h].x - P[e].x, P[h].y - P[e].y) || 1; return space(P[h], { x: P[h].x + ((P[h].x - P[e].x) / l) * m, y: P[h].y + ((P[h].y - P[e].y) / l) * m }, m, way); };
  return { trunk: s(1, 2), bones: [s(1, 3), s(3, 4), s(2, 7), s(7, 8), s(2, 9), s(9, 10), s(1, 5), s(5, 6)], hands: [hand(3, 4), hand(5, 6)] };
}

export interface Skin {
  color: string;
  /** In the shade: the edge of everything, and the arm and the leg on the far side. */
  dark: string;
  /** Lines around the body, from the outside in: [color, how far it reaches past the skin]. */
  edges: readonly (readonly [string, number])[];
  flat?: boolean; // a silhouette
  blood?: number; // 0..1
  swell?: number; // the joint that strikes: its fist is bigger
  /** Called whenever a part is finished: for what they wear on it. */
  wear?: (stage: Stage, rig: Rig) => void;
}

/** The whole body but the head. */
export function drawBody(c: Ctx, P: Joint[], b: Body, way: number, s: Skin) {
  const swell = s.swell ?? -1, full = parts(P, b, swell), all = whole(full), was = c.globalAlpha, rig = s.wear || s.blood ? rigOf(P, b, way) : (null as unknown as Rig);
  c.lineJoin = c.lineCap = 'round';
  for (const [ink, reach] of s.edges) { c.strokeStyle = ink; c.lineWidth = reach * 2; c.stroke(all); }
  c.fillStyle = s.flat || was < 1 ? s.color : s.dark;
  c.fill(all);
  c.shadowBlur = 0;
  if (was < 1 && !s.wear) return;
  const done = (stage: Stage) => { if (s.wear) { s.wear(stage, rig); c.globalAlpha = was; } };
  if (s.flat) { for (const stage of ['backArm', 'backLeg', 'trunk', 'frontLeg', 'frontArm'] as const) done(stage); return; }
  // Light from above and ahead: the same body again, a little thinner and a little closer to it. The far arm and leg stay in the shade.
  const lit = parts(P, b, swell, b.line * 0.13, way * b.line * 0.07, -b.line * 0.09);
  done('backArm'); done('backLeg');
  c.fillStyle = s.color;
  c.fill(lit.frontLeg);
  c.fill(lit.trunk);
  done('trunk'); done('frontLeg');
  if (s.blood) wounds(c, b.line, rig, s.blood, false);
  // The near arm goes over the body with a line of its own, from the elbow on.
  c.strokeStyle = s.edges[0]?.[0] ?? s.dark; c.lineWidth = Math.min(2.6, b.line * 0.5);
  c.stroke(full.frontArm.fore);
  c.fillStyle = s.dark; c.fill(full.frontArm.fore); c.fill(full.frontArm.upper);
  c.fillStyle = s.color; c.fill(lit.trunk); c.fill(lit.frontArm.upper); c.fill(lit.frontArm.fore);
  done('frontArm');
  if (s.blood) wounds(c, b.line, rig, s.blood, true);
  c.globalAlpha = was;
}

/** All of somebody as one shape, head included, for shadows and after-images. */
export function outline(P: Joint[], b: Body): Path2D {
  const all = whole(parts(P, b, -1));
  round(all, P[0], b.headR);
  return all;
}

/** Where blood shows first, and where it runs down from there: [bone or -1 for the trunk, along, front]. */
const SPOTS: [number, number, number][] = [[-1, 0.3, 0.2], [7, 0.8, 0], [-1, 0.66, -0.1], [4, 0.6, 0.1], [6, 0.4, 0], [5, 0.3, 0], [-1, 0.9, 0.2], [2, 0.5, 0], [1, 0.8, 0], [4, 0.2, 0.2], [0, 0.5, 0], [3, 0.4, 0]];
function wounds(c: Ctx, m: number, { trunk, bones }: Rig, level: number, arm: boolean) {
  SPOTS.forEach(([bone, t, f], i) => {
    if (arm !== (bone === 6 || bone === 7)) return;
    const k = Math.min(1, (level - (i / SPOTS.length) * 0.85) * 4);
    if (k <= 0) return;
    const [x, y] = (bone < 0 ? trunk : bones[bone])(t, f);
    splat(c, x, y, m * (0.42 + 0.1 * (i % 3)) * k, i * 7 + 3, m * (0.9 + 0.7 * ((i * 5) % 4)) * k * level);
  });
}
/** Blood on a head of radius `r` around (0, 0): out of the mouth, and from a cut over the eye. */
export function bloodied(c: Ctx, r: number, way: number, level: number) {
  if (level <= 0.12) return;
  gash(c, way * r * 0.62, r * 0.52, r * 0.16, r * (0.34 + 0.4 * level), 5);
  if (level > 0.4) gash(c, -way * r * 0.34, -r * 0.62, r * 0.2, r * 1.15 * level, 11);
  if (level > 0.7) gash(c, way * r * 0.3, -r * 0.82, r * 0.17, r * 0.6, 17);
}
