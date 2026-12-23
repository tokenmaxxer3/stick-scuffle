// Visual-only stick figure: poses are turned into joint targets, and verlet points chase them
// for the floppy look. Nothing here feeds back into the simulation.
import type { Body } from '../sim/types';
import type { Pose } from './poses';
import type { Mood } from './motion';
import { bloodied, drawBody, glare, skull } from './flesh';
import { dagger, eyes, SKIN } from './jun';
import { LINE, RED } from './kj';
import { darken } from './paint';
import { GOLD_SKIN, stare } from './shinji';

// Joints: 0 head, 1 neck, 2 hip, 3 back elbow, 4 back hand, 5 front elbow, 6 front hand,
//         7 back knee, 8 back foot, 9 front knee, 10 front foot
export const BONES: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10]];
const RAD = Math.PI / 180;

interface Pt { x: number; y: number; px: number; py: number }

export interface Shape {
  pose: Pose;
  rot: number; // whole-body somersault in degrees, positive = forward
  turn: number; // around the vertical axis
  limp: number;
  strike: number; // joint leaving a trail, or -1
  snap?: boolean; // gets into the pose at once
}

/**
 * Joint positions in local space (x toward facing, y up), resting on y = 0 if grounded.
 * After its nine angles a pose may say how high above the ground it is, how far the head is turned on the neck, and how far forward the hips are.
 */
export function solvePose(p: Pose, b: Body, grounded: boolean): [number, number][] {
  const hip: [number, number] = [p[11] ?? 0, 0], look = (p[0] + (p[10] ?? 0)) * RAD;
  const limb = (o: [number, number], a1: number, a2: number, l1: number, l2: number): [[number, number], [number, number]] => {
    const j: [number, number] = [o[0] + Math.sin(a1 * RAD) * l1, o[1] - Math.cos(a1 * RAD) * l1];
    return [j, [j[0] + Math.sin(a2 * RAD) * l2, j[1] - Math.cos(a2 * RAD) * l2]];
  };
  const lean = p[0] * RAD;
  const neck: [number, number] = [hip[0] + Math.sin(lean) * b.torso, Math.cos(lean) * b.torso];
  const head: [number, number] = [neck[0] + Math.sin(look) * (b.neck + b.headR), neck[1] + Math.cos(look) * (b.neck + b.headR)];
  const [be, bh] = limb(neck, p[1], p[1] + p[2], b.upperArm, b.foreArm);
  const [fe, fh] = limb(neck, p[3], p[3] + p[4], b.upperArm, b.foreArm);
  const [bk, bf] = limb(hip, p[5], p[5] - p[6], b.thigh, b.shin);
  const [fk, ff] = limb(hip, p[7], p[7] - p[8], b.thigh, b.shin);
  const pts = [head, neck, hip, be, bh, fe, fh, bk, bf, fk, ff];
  const lift = grounded ? (p[9] ?? 0) - Math.min(...pts.slice(1).map((q) => q[1]), head[1] - b.headR) : (b.thigh + b.shin) * 0.92;
  for (const q of pts) q[1] += lift;
  return pts;
}

/** Spins the whole body: `turn` around its long axis (seen from the side it narrows), then `rot` head over heels. */
function spinBody(pts: [number, number][], s: Shape, b: Body, grounded: boolean) {
  if (!s.rot && !s.turn) return;
  const [c, n, w] = [Math.cos(s.rot * RAD), Math.sin(s.rot * RAD), Math.cos(s.turn * RAD)];
  const mid = pts[2][1] + b.torso * 0.35;
  const hop = grounded ? Math.abs(Math.sin((s.rot * RAD) / 2)) * 16 : 0;
  for (const q of pts) {
    const [x, y] = [q[0] * w, q[1] - mid];
    q[0] = x * c + y * n;
    q[1] = mid + hop - x * n + y * c;
  }
}

const TRAIL_STEPS = 4; // points per frame

export class Figure {
  pts: Pt[] = [];
  /** Where the striking limb or weapon has just been: its tip, and the same moment nearer the body. */
  private trail: [x: number, y: number, ix: number, iy: number][] = [];
  private tip: [angle: number, dist: number, x: number, y: number] | null = null; // around the shoulder or hip, last frame
  private turned = 0; // `turn` last frame
  private whirl = 0; // 1 while spinning around like a top, then fades
  private strike = -1;
  tail: Pt[] = []; // headband tails / scarf
  scarf = '#f4f4f4';
  /** Jun's dagger: in his hand, or in its sheath. */
  drawn = false;
  /** How badly they bleed, 0 to 1. */
  blood = 0;
  /** Big enough on the screen to see every muscle. */
  near = false;
  lastX = 0;
  lastY = 0;
  constructor(private body: Body) {}

  reset(x: number, y: number) {
    this.pts = [];
    this.trail = [];
    this.lastX = x;
    this.lastY = y;
  }

  /** `reach` is how far a held weapon sticks out of the front hand. */
  update(x: number, y: number, facing: number, s: Shape, grounded: boolean, reach = 0) {
    const { limp } = s;
    const local = solvePose(s.pose, this.body, grounded);
    spinBody(local, s, this.body, grounded);
    const targets = local.map(([lx, ly]) => [x + lx * facing, y - ly] as [number, number]);
    if (this.pts.length === 0) {
      this.pts = targets.map(([tx, ty]) => ({ x: tx, y: ty, px: tx, py: ty }));
      this.lastX = x;
      this.lastY = y;
    }
    // Carry the figure along with the body, slightly less when limp so limbs trail.
    const carry = 1 - limp * 0.2;
    if (Math.hypot(x - this.lastX, y - this.lastY) > 45) { // teleported: nothing trails behind
      this.trail = [];
      this.tip = null;
      for (const t of this.tail) { t.x += x - this.lastX; t.px += x - this.lastX; t.y += y - this.lastY; t.py += y - this.lastY; }
    }
    const dx = (x - this.lastX) * carry;
    const dy = (y - this.lastY) * carry;
    this.lastX = x;
    this.lastY = y;
    const striking = s.strike >= 0;
    const k = striking || s.snap ? 0.85 : 0.55 - limp * 0.47; // strikes land on time, the rest swings loosely
    const keep = striking || s.snap ? 0.3 : 0.7;
    for (let i = 0; i < this.pts.length; i++) {
      const p = this.pts[i];
      p.x += dx; p.y += dy; p.px += dx; p.py += dy;
      const vx = (p.x - p.px) * keep;
      const vy = (p.y - p.py) * keep + limp * 0.6;
      p.px = p.x; p.py = p.y;
      p.x += vx + (targets[i][0] - p.x) * k;
      p.y += vy + (targets[i][1] - p.y) * k;
    }
    // Hip is the root: pin it to the target so the figure stays on its hurtbox.
    this.pts[2].x = targets[2][0];
    this.pts[2].y = targets[2][1];
    for (let it = 0; it < 2; it++) {
      for (const [a, b] of BONES) {
        const ta = local[a], tb = local[b];
        const len = Math.hypot(ta[0] - tb[0], ta[1] - tb[1]);
        constrain(this.pts[a], this.pts[b], len, a === 2 ? 0 : b === 2 ? 1 : 0.5);
      }
    }
    this.updateTail(facing);
    const spinning = Math.abs(s.turn - this.turned) > 25 && s.strike >= 0;
    this.turned = s.turn;
    this.whirl = spinning ? 1 : this.whirl * 0.75;
    this.updateTrail(spinning ? -1 : s.strike, reach);
    this.strike = s.strike;
  }

  /** Dead: nothing holds the body together any more but its bones. */
  letGo(vx: number, vy: number, spin: number) {
    const hip = this.pts[2];
    this.trail = [];
    this.strike = -1;
    this.whirl = 0;
    for (const p of this.pts) {
      p.px = p.x - vx + (p.y - hip.y) * spin;
      p.py = p.y - vy - (p.x - hip.x) * spin;
    }
  }

  /** One frame of falling onto `floor` (the ground's height at an x). */
  fall(floor: (x: number) => number, gravity: number, facing: number): { speed: number; touched: boolean } {
    const b = this.body, P = this.pts;
    let speed = 0, touched = false;
    for (const p of P) {
      const vx = (p.x - p.px) * 0.99, vy = (p.y - p.py) * 0.99;
      p.px = p.x; p.py = p.y;
      p.x += vx; p.y += vy + gravity;
    }
    for (let it = 0; it < 6; it++) {
      BONES.forEach(([i, j], n) => constrain(P[i], P[j], [b.neck + b.headR, b.torso, b.upperArm, b.foreArm, b.upperArm, b.foreArm, b.thigh, b.shin, b.thigh, b.shin][n], 0.5));
      // A spine and joints that don't fold flat.
      for (const [i, j, min] of [[0, 2, b.torso * 1.15], [1, 4, b.upperArm * 1.1], [1, 6, b.upperArm * 1.1], [2, 8, b.thigh * 1.2], [2, 10, b.thigh * 1.2], [7, 9, 9], [3, 5, 9]]) {
        if (Math.hypot(P[i].x - P[j].x, P[i].y - P[j].y) < min) constrain(P[i], P[j], min, 0.5);
      }
      P.forEach((p, i) => {
        const y = floor(p.x) - (i ? b.line / 2 + 1 : b.headR);
        if (p.y <= y) return;
        touched = true;
        p.y = y;
        p.px += (p.x - p.px) * 0.35; // it drags over the others
        p.py = y; // and doesn't bounce
      });
    }
    for (const p of P) speed = Math.max(speed, Math.hypot(p.x - p.px, p.y - p.py));
    this.updateTail(facing);
    return { speed, touched };
  }

  /** Points along every limb, `gap` apart. */
  *along(gap: number): Generator<[number, number]> {
    for (const [i, j] of BONES) {
      const [p, q] = [this.pts[i], this.pts[j]];
      const n = Math.ceil(Math.hypot(q.x - p.x, q.y - p.y) / gap);
      for (let k = 0; k <= n; k++) yield [p.x + ((q.x - p.x) * k) / n, p.y + ((q.y - p.y) * k) / n];
    }
  }

  private updateTrail(strike: number, reach: number) {
    if (strike < 0 || strike !== this.strike) this.tip = null;
    if (strike >= 0) {
      const p = this.pts[strike];
      const mid = this.pts[strike ? strike - 1 : 1];
      const o = this.pts[strike > 6 || !strike ? 2 : 1];
      const k = reach && strike === 6 ? reach / (Math.hypot(p.x - mid.x, p.y - mid.y) || 1) : 0;
      const [x, y] = [p.x + (p.x - mid.x) * k - o.x, p.y + (p.y - mid.y) * k - o.y];
      const to: NonNullable<typeof this.tip> = [Math.atan2(y, x), Math.hypot(x, y), o.x, o.y];
      const from = this.tip ?? to;
      const turn = Math.atan2(Math.sin(to[0] - from[0]), Math.cos(to[0] - from[0]));
      // Fill in the arc between two frames.
      for (let i = 1; i <= TRAIL_STEPS; i++) {
        const t = i / TRAIL_STEPS;
        const a = from[0] + turn * t;
        const d = from[1] + (to[1] - from[1]) * t;
        const [c, n] = [Math.cos(a) * d, Math.sin(a) * d];
        const [ox, oy] = [from[2] + (o.x - from[2]) * t, from[3] + (o.y - from[3]) * t];
        this.trail.push([ox + c, oy + n, ox + c * 0.3, oy + n * 0.3]);
      }
      this.tip = to;
    }
    this.trail.splice(0, Math.max(strike >= 0 ? 0 : TRAIL_STEPS, this.trail.length - 7 * TRAIL_STEPS));
  }

  private updateTail(facing: number) {
    const anchor = this.body.accessory === 'scarf' ? this.pts[1] : this.pts[0];
    const n = this.body.accessory === 'scarf' ? 5 : this.body.accessory === 'headband' ? 4 : 0;
    if (!n) return;
    if (this.tail.length !== n) this.tail = Array.from({ length: n }, () => ({ x: anchor.x, y: anchor.y, px: anchor.x, py: anchor.y }));
    const seg = this.body.accessory === 'scarf' ? 7 : 6;
    this.tailAnchor = { x: anchor.x - facing * (this.body.accessory === 'headband' ? this.body.headR : 2), y: anchor.y };
    let prev: { x: number; y: number } = this.tailAnchor;
    for (const t of this.tail) {
      const vx = (t.x - t.px) * 0.85 - facing * 0.25;
      const vy = (t.y - t.py) * 0.85 + 0.25;
      t.px = t.x; t.py = t.y;
      t.x += vx; t.y += vy;
      const d = Math.hypot(t.x - prev.x, t.y - prev.y) || 1;
      t.x = prev.x + ((t.x - prev.x) / d) * seg;
      t.y = prev.y + ((t.y - prev.y) / d) * seg;
      prev = t;
    }
  }
  private tailAnchor = { x: 0, y: 0 };

  /** `swoosh`: the colors of the trail and the wind around a spin, edge and core. */
  draw(ctx: CanvasRenderingContext2D, color: string, dark: string, facing: number, alpha: number, glow = 0, mood: Mood = 'calm', swoosh = [color, '#ffffff']) {
    if (!this.pts.length) return;
    const b = this.body;
    const P = this.pts;
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    if (glow > 0) {
      ctx.shadowColor = '#ffffff';
      ctx.shadowBlur = 18 * glow;
    }
    // The swoosh: a crescent with a bright edge, widest where the strike is now.
    const T = this.trail;
    if (T.length > 1) {
      for (const [c, depth, a] of [[swoosh[0], 0.8, 0.5], [swoosh[1], 0.3, 0.9]] as const) {
        ctx.fillStyle = c;
        ctx.globalAlpha = alpha * a;
        ctx.beginPath();
        T.forEach((q) => ctx.lineTo(q[0], q[1]));
        for (let i = T.length - 1; i >= 0; i--) {
          const k = depth * (i / (T.length - 1)) ** 1.7;
          ctx.lineTo(T[i][0] + (T[i][2] - T[i][0]) * k, T[i][1] + (T[i][3] - T[i][1]) * k);
        }
        ctx.fill();
      }
    }
    // Spinning like a top: rings of wind around the body.
    if (this.whirl > 0.1) {
      for (const [c, w] of [[swoosh[0], 7], [swoosh[1], 3.5]] as const) {
        ctx.strokeStyle = c;
        ctx.lineWidth = w;
        ctx.globalAlpha = alpha * this.whirl * 0.9;
        [P[0], P[1], P[2], P[8]].forEach((q, i) => {
          const r = b.upperArm + b.foreArm + [2, 9, 4, -4][i];
          const a = this.turned * RAD * 0.5 + i * 2;
          ctx.beginPath();
          ctx.ellipse(P[2].x, q.y, r, r * 0.26, 0, a, a + 4);
          ctx.stroke();
        });
      }
    }
    ctx.globalAlpha = alpha;
    // Tail behind the body.
    if (this.tail.length) {
      ctx.strokeStyle = b.accessory === 'scarf' ? this.scarf : dark;
      ctx.lineWidth = b.accessory === 'scarf' ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(this.tailAnchor.x, this.tailAnchor.y);
      for (const t of this.tail) ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
    // Some have a skin of their own; their player's color runs around it as a rim.
    const flat = color === dark, own = OWN_SKIN[b.accessory], lit = own ?? color, skin = flat ? color : shadeOf(lit, 0.92, color), deep = shadeOf(lit, 0.32, dark);
    if (b.accessory === 'jun') { // across the back of his belt
      ctx.save();
      ctx.translate(P[2].x - facing * 4, P[2].y - 3);
      ctx.rotate(Math.atan2(P[2].x - P[1].x, P[1].y - P[2].y) * -1 + (facing > 0 ? Math.PI * 0.86 : Math.PI * 0.14));
      ctx.fillStyle = flat ? color : '#1c0a10'; ctx.fillRect(2, -3, 19, 6);
      if (!flat) { ctx.fillStyle = '#ffb52e'; ctx.fillRect(18, -3, 3, 6); }
      if (!this.drawn) { ctx.scale(-1, 1); ctx.translate(-2, 0); ctx.fillStyle = flat ? color : '#a5192b'; ctx.fillRect(2, -2.2, 9, 4.4); if (!flat) { ctx.fillStyle = '#ffb52e'; ctx.fillRect(0, -4, 2.4, 8); ctx.fillRect(10, -2.6, 2, 5.2); } }
      ctx.restore();
    }
    // Head and body share their lines, so nothing separates one from the other.
    const h = P[0], tilt = Math.atan2(h.x - P[1].x, P[1].y - h.y); // the head turns over with the body
    const edges = flat ? [] : own ? [[dark, 2.4], [color, 1.3]] as const : [[dark, 1.4]] as const;
    ctx.save();
    ctx.translate(h.x, h.y);
    ctx.rotate(tilt);
    const shape = cranium(b, facing);
    for (const [ink, reach] of edges) { ctx.strokeStyle = ink; ctx.lineWidth = reach * 2; ctx.stroke(shape); }
    ctx.restore();
    drawBody(ctx, P, b, facing, { color: skin, dark: deep, light: lit, detail: this.near, edges, flat, blood: this.blood, swell: this.strike });
    ctx.shadowBlur = 0;
    if (this.drawn && b.accessory === 'jun') {
      ctx.save();
      ctx.translate(P[6].x, P[6].y);
      ctx.rotate(Math.atan2(P[6].y - P[5].y, P[6].x - P[5].x));
      ctx.scale(1, facing);
      dagger(ctx, 1.15, flat ? color : undefined);
      ctx.restore();
    }
    ctx.translate(h.x, h.y);
    ctx.rotate(tilt);
    drawFace(ctx, b, b.headR, facing, color, dark, mood, this.blood);
    ctx.restore();
  }
}

const cranium = (b: Body, facing: number) => { if (b.accessory !== 'kj') return skull(b.headR * 0.93, facing); const p = new Path2D(); p.arc(0, 0, b.headR, 0, Math.PI * 2); return p; };
/** A head around (0, 0) for a body whose head is `size` big, without the line around it unless it stands alone. */
export function drawFace(ctx: CanvasRenderingContext2D, b: Body, size: number, facing: number, color: string, dark: string, mood: Mood, blood: number) {
  const ball = b.accessory === 'kj', flat = color === dark, own = OWN_SKIN[b.accessory], lit = own ?? color, r = b.headR * 0.93, was = ctx.globalAlpha, shape = cranium(b, facing);
  ctx.save();
  if (size !== b.headR) { ctx.scale(size / b.headR, size / b.headR); ctx.lineJoin = 'round'; ctx.strokeStyle = own ? color : dark; ctx.lineWidth = 3; ctx.stroke(shape); }
  ctx.fillStyle = flat ? color : ball ? RED : shadeOf(lit, 0.92, color);
  ctx.fill(shape);
  if (flat) { if (!own) drawAccessory(ctx, b, 0, 0, facing, dark, color, mood); ctx.restore(); return; }
  const deep = shadeOf(lit, 0.32, dark);
  if (!ball) { // the back of it lies in shadow, the brow and the jaw in the light
    ctx.save();
    ctx.clip(shape);
    ctx.fillStyle = deep;
    ctx.globalAlpha = was * 0.3;
    ctx.beginPath(); ctx.ellipse(-facing * r * 0.95, r * 0.3, r * 0.95, r * 1.6, facing * 0.25, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = lit;
    ctx.globalAlpha = was;
    ctx.beginPath(); ctx.ellipse(facing * r * 0.42, -r * 0.74, r * 0.46, r * 0.2, facing * 0.36, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  }
  if (!own) glare(ctx, r, facing, mood, '#ffffff', deep);
  drawAccessory(ctx, b, 0, 0, facing, dark, color, mood);
  if (!ball) bloodied(ctx, r, facing, blood);
  ctx.restore();
}

/** Those who look the same in every color. */
const OWN_SKIN: Partial<Record<Body['accessory'], string>> = { kj: RED, jun: SKIN, shinji: GOLD_SKIN };
const shades = new Map<string, string>();
/** The same skin in less light; `or` for colors that are not written as #rrggbb. */
const shadeOf = (skin: string, k: number, or: string) => { if (skin[0] !== '#') return or; const key = skin + k; let v = shades.get(key); if (!v) shades.set(key, (v = darken(skin, k))); return v; };

function constrain(a: Pt, b: Pt, len: number, wa: number) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const diff = (d - len) / d;
  a.x += dx * diff * wa;
  a.y += dy * diff * wa;
  b.x -= dx * diff * (1 - wa);
  b.y -= dy * diff * (1 - wa);
}

export function drawAccessory(ctx: CanvasRenderingContext2D, b: Body, x: number, y: number, facing: number, dark: string, color: string, mood: Mood = 'calm') {
  const r = b.headR;
  ctx.save();
  switch (b.accessory) {
    case 'headband':
      ctx.strokeStyle = dark;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x - r, y - r * 0.25);
      ctx.lineTo(x + r, y - r * 0.25);
      ctx.stroke();
      break;
    case 'helmet': // beaten steel with a painted brow
      ctx.fillStyle = color === dark ? dark : '#3b434e';
      ctx.beginPath();
      ctx.moveTo(x - facing * r * 0.98, y + r * 0.42);
      ctx.quadraticCurveTo(x - facing * r * 1.3, y - r * 1.3, x - facing * r * 0.05, y - r * 1.28);
      ctx.quadraticCurveTo(x + facing * r * 0.95, y - r * 1.16, x + facing * r * 1.02, y - r * 0.3);
      ctx.lineTo(x - facing * r * 0.2, y - r * 0.4);
      ctx.lineTo(x - facing * r * 0.28, y + r * 0.42);
      ctx.fill();
      if (color !== dark) { ctx.fillStyle = '#87919e'; ctx.beginPath(); ctx.ellipse(x + facing * r * 0.36, y - r * 0.92, r * 0.42, r * 0.16, facing * 0.42, 0, Math.PI * 2); ctx.fill(); }
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(x - facing * r * 1.1, y - r * 0.2); ctx.lineTo(x + facing * r * 1.1, y - r * 0.56); ctx.lineTo(x + facing * r * 1.12, y - r * 0.28); ctx.lineTo(x - facing * r * 1.08, y + r * 0.06);
      ctx.fill();
      break;
    case 'scarf':
      ctx.fillStyle = dark;
      for (let i = -1; i <= 1; i++) {
        ctx.beginPath();
        ctx.moveTo(x - facing * r * 0.2 + i * r * 0.45, y - r * 0.7);
        ctx.lineTo(x - facing * r * 0.9 + i * r * 0.35, y - r * 1.7);
        ctx.lineTo(x + facing * r * 0.2 + i * r * 0.45, y - r * 0.85);
        ctx.fill();
      }
      break;
    case 'spikes': // hair swept up and back like a flame
      for (const [c, k] of [[dark, 1], [color, 0.55]] as const) {
        ctx.fillStyle = c;
        ctx.beginPath();
        ctx.moveTo(x + facing * r * 0.95 * k, y - r * 0.45);
        for (const [tx, ty, bx, by] of [[0.95, 1.75, 0.45, 1.05], [0.3, 2.45, -0.05, 1.2], [-0.75, 2.6, -0.5, 1.0], [-1.6, 2.0, -0.8, 0.55], [-1.9, 1.05, -0.95, 0.0]]) {
          ctx.lineTo(x + facing * r * tx * (k + (1 - k) * 0.35), y - r * (0.5 + (ty - 0.5) * (k + (1 - k) * 0.25)));
          ctx.lineTo(x + facing * r * bx * k, y - r * by * (k + (1 - k) * 0.6));
        }
        ctx.lineTo(x - facing * r * 0.7 * k, y + r * 0.1);
        ctx.fill();
      }
      break;
    case 'tophat': // tall, and broken in the middle
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(x - r * 0.85, y - r * 0.6);
      ctx.lineTo(x - r * 0.8 - facing * r * 0.1, y - r * 1.7);
      ctx.lineTo(x - r * 0.95 - facing * r * 0.75, y - r * 2.9);
      ctx.lineTo(x + r * 0.75 - facing * r * 0.75, y - r * 3.1);
      ctx.lineTo(x + r * 0.8 - facing * r * 0.1, y - r * 1.75);
      ctx.lineTo(x + r * 0.85, y - r * 0.6);
      ctx.fill();
      ctx.beginPath();
      ctx.ellipse(x, y - r * 0.6, r * 1.6, r * 0.3, facing * 0.1, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(x - r * 0.84, y - r * 1.16, r * 1.68, r * 0.36);
      break;
    case 'kj': // a white face with red lines for features, and only the rim in his color
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(x, y, r * 0.84, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = LINE;
      ctx.lineWidth = r * 0.17;
      ctx.lineCap = ctx.lineJoin = 'round';
      ctx.beginPath();
      for (const [ex, side] of [[0.56, 1], [-0.12, -1]]) {
        const at = (u: number, v: number): [number, number] => [x + facing * r * (ex + u * side), y + r * v]; // u: away from the nose, which is at 0.22
        if (mood === 'dizzy' || mood === 'hurt') { ctx.moveTo(...at(-0.2, 0.06)); ctx.lineTo(...at(0, 0.1)); ctx.lineTo(...at(0.2, 0.02)); } // shut
        else if (mood === 'angry') { ctx.moveTo(...at(0.24, -0.42)); ctx.lineTo(...at(-0.2, -0.06)); ctx.moveTo(...at(0.2, 0.02)); ctx.lineTo(...at(-0.08, 0.16)); }
        else { ctx.moveTo(...at(-0.2, -0.1)); ctx.lineTo(...at(0.2, -0.16)); ctx.moveTo(...at(0, -0.08)); ctx.lineTo(...at(0, 0.08)); } // bored
      }
      ctx.stroke();
      break;
    case 'jun': // dark, and only his eyes show
      ctx.translate(x, y);
      eyes(ctx, r, facing, mood);
      break;
    case 'shinji': // blank, but for the light in his eyes
      ctx.translate(x, y);
      stare(ctx, r, facing, mood);
      break;
    case 'antenna': {
      ctx.strokeStyle = dark;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(x - facing * r * 0.2, y - r);
      ctx.lineTo(x - facing * r * 0.7, y - r * 2.2);
      ctx.stroke();
      ctx.fillStyle = '#e8fbff';
      ctx.shadowColor = '#7ff6ff';
      ctx.shadowBlur = 10;
      ctx.beginPath();
      ctx.arc(x - facing * r * 0.7, y - r * 2.3, 3.2, 0, Math.PI * 2);
      ctx.fill();
      break;
    }
  }
  ctx.restore();
}
