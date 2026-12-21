// Visual-only stick figure: poses are turned into joint targets, and verlet points chase them
// for the floppy look. Nothing here feeds back into the simulation.
import type { Body, Pose } from '../sim/types';

// Joints: 0 head, 1 neck, 2 hip, 3 back elbow, 4 back hand, 5 front elbow, 6 front hand,
//         7 back knee, 8 back foot, 9 front knee, 10 front foot
export const BONES: [number, number][] = [[0, 1], [1, 2], [1, 3], [3, 4], [1, 5], [5, 6], [2, 7], [7, 8], [2, 9], [9, 10]];
const RAD = Math.PI / 180;

interface Pt { x: number; y: number; px: number; py: number }

export function lerpPose(a: Pose, b: Pose, t: number): Pose {
  return a.map((v, i) => v + (b[i] - v) * t);
}

/** Joint positions in local space (x toward facing, y up) with the lowest foot at y = 0 if grounded. */
export function solvePose(p: Pose, b: Body, grounded: boolean): [number, number][] {
  const hip: [number, number] = [0, 0];
  const limb = (o: [number, number], a1: number, a2: number, l1: number, l2: number): [[number, number], [number, number]] => {
    const j: [number, number] = [o[0] + Math.sin(a1 * RAD) * l1, o[1] - Math.cos(a1 * RAD) * l1];
    return [j, [j[0] + Math.sin(a2 * RAD) * l2, j[1] - Math.cos(a2 * RAD) * l2]];
  };
  const lean = p[0] * RAD;
  const neck: [number, number] = [Math.sin(lean) * b.torso, Math.cos(lean) * b.torso];
  const head: [number, number] = [neck[0] + Math.sin(lean) * (b.neck + b.headR), neck[1] + Math.cos(lean) * (b.neck + b.headR)];
  const [be, bh] = limb(neck, p[1], p[1] + p[2], b.upperArm, b.foreArm);
  const [fe, fh] = limb(neck, p[3], p[3] + p[4], b.upperArm, b.foreArm);
  const [bk, bf] = limb(hip, p[5], p[5] - p[6], b.thigh, b.shin);
  const [fk, ff] = limb(hip, p[7], p[7] - p[8], b.thigh, b.shin);
  const pts = [head, neck, hip, be, bh, fe, fh, bk, bf, fk, ff];
  const lift = grounded ? -Math.min(bf[1], ff[1], bk[1], fk[1]) : (b.thigh + b.shin) * 0.92;
  for (const q of pts) q[1] += lift;
  return pts;
}

export class Figure {
  pts: Pt[] = [];
  tail: Pt[] = []; // headband tails / scarf
  lastX = 0;
  lastY = 0;
  constructor(private body: Body) {}

  reset(x: number, y: number) {
    this.pts = [];
    this.lastX = x;
    this.lastY = y;
  }

  update(x: number, y: number, facing: number, pose: Pose, grounded: boolean, limp: number) {
    const local = solvePose(pose, this.body, grounded);
    const targets = local.map(([lx, ly]) => [x + lx * facing, y - ly] as [number, number]);
    if (this.pts.length === 0) {
      this.pts = targets.map(([tx, ty]) => ({ x: tx, y: ty, px: tx, py: ty }));
      this.lastX = x;
      this.lastY = y;
    }
    // Carry the figure along with the body, slightly less when limp so limbs trail.
    const carry = 1 - limp * 0.2;
    const dx = (x - this.lastX) * carry;
    const dy = (y - this.lastY) * carry;
    this.lastX = x;
    this.lastY = y;
    const k = 0.55 - limp * 0.47;
    for (let i = 0; i < this.pts.length; i++) {
      const p = this.pts[i];
      p.x += dx; p.y += dy; p.px += dx; p.py += dy;
      const vx = (p.x - p.px) * 0.7;
      const vy = (p.y - p.py) * 0.7 + limp * 0.6;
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

  draw(ctx: CanvasRenderingContext2D, color: string, dark: string, facing: number, alpha: number, glow = 0) {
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
    // Tail behind the body.
    if (this.tail.length) {
      ctx.strokeStyle = b.accessory === 'scarf' ? '#f4f4f4' : dark;
      ctx.lineWidth = b.accessory === 'scarf' ? 5 : 3;
      ctx.beginPath();
      ctx.moveTo(this.tailAnchor.x, this.tailAnchor.y);
      for (const t of this.tail) ctx.lineTo(t.x, t.y);
      ctx.stroke();
    }
    const limbs = [[1, 3, 4], [2, 7, 8], [1, 2], [2, 9, 10], [1, 5, 6]];
    for (const pass of [0, 1]) {
      ctx.strokeStyle = pass ? color : dark;
      ctx.lineWidth = b.line + (pass ? 0 : 3);
      for (const chain of limbs) {
        ctx.beginPath();
        ctx.moveTo(P[chain[0]].x, P[chain[0]].y);
        for (let i = 1; i < chain.length; i++) ctx.lineTo(P[chain[i]].x, P[chain[i]].y);
        ctx.stroke();
      }
    }
    // Head
    const h = P[0];
    ctx.fillStyle = color;
    ctx.strokeStyle = dark;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.arc(h.x, h.y, b.headR, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;
    drawAccessory(ctx, b, h.x, h.y, facing, dark, color);
    // Eye shows facing.
    ctx.fillStyle = '#fff';
    ctx.beginPath();
    ctx.arc(h.x + facing * b.headR * 0.45, h.y - b.headR * 0.15, Math.max(1.6, b.headR * 0.2), 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}

function constrain(a: Pt, b: Pt, len: number, wa: number) {
  const dx = b.x - a.x, dy = b.y - a.y;
  const d = Math.hypot(dx, dy) || 0.0001;
  const diff = (d - len) / d;
  a.x += dx * diff * wa;
  a.y += dy * diff * wa;
  b.x -= dx * diff * (1 - wa);
  b.y -= dy * diff * (1 - wa);
}

export function drawAccessory(ctx: CanvasRenderingContext2D, b: Body, x: number, y: number, facing: number, dark: string, color: string) {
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
    case 'helmet':
      ctx.fillStyle = dark;
      ctx.beginPath();
      ctx.moveTo(x - r * 1.25, y - r * 0.1);
      ctx.lineTo(x - r * 1.0, y - r * 1.15);
      ctx.lineTo(x + r * 1.0, y - r * 1.15);
      ctx.lineTo(x + r * 1.25, y - r * 0.1);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = color;
      ctx.fillRect(x - r * 0.9, y - r * 0.75, r * 1.8, r * 0.18);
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
