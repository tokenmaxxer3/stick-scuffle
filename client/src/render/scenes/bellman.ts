// Vesper himself, as his cutscene draws him: what he wears and carries goes where his joints are. What it looks like is in ../vesper.ts.
import { COLORS } from '@stick/shared';
import { held, mix, type Who } from '../cinema';
import { tube, type Pt } from '../kj';
import { type Ctx } from '../paint';
import { BONE, breaker, casket, evenfall, GREEN, LINEN, MOSS } from '../vesper';
import type { Draw, Dread } from './drawn';
import { cutout, fist, frame, grab, loose, man, N, open, prey, type Flesh, type Way } from './near';

const RAD = Math.PI / 180, INKY = '#120a1c';
export interface Him {
  rot?: number; time?: number; /** Where the wind blows the end of his hood, and how hard. */ wind?: Pt; flat?: string; face?: Partial<Dread>;
  /** The color of the light on his edge, instead of noon. */ rim?: string; /** And how much of it there is altogether: 0 day, 1 he is nearly black. */ dusk?: number;
  /** The case on his back, with the sword in it, without, or not there at all. */ back?: 'full' | 'empty' | 'none';
  /** What is in his hand, and at which angle: 0 ahead and 90 up. */ hand?: 'evenfall' | 'breaker' | 'casket'; ang?: number; /** The other hand is on it too. */ both?: boolean; amp?: number;
}
/** Puts the palm of a hand on a place: the elbow finds its own. */
export function reach(d: Draw, i: 6 | 9, [x, y]: Pt): Draw { const D = [...d]; for (let n = 0; n < 4; n++) { const p = frame(D)[i === 6 ? 'p1' : 'p2']; D[i] += x - p[0]; D[i + 1] += y - p[1]; } return D; }
/** From his own units to the picture. */
export const place = ([px, py]: Pt, x: number, y: number, s: number, way: number, rot = 0): Pt => { const a = px * s * way, b = (45 - py) * s; return [x + a * Math.cos(rot) - b * Math.sin(rot), y - 45 * s + a * Math.sin(rot) + b * Math.cos(rot)]; };
const posed = (d: Draw, o: Him): Draw => { if (!o.both) return d; const p = frame(d).p1, a = (o.ang ?? 0) * RAD; return reach(d, 9, [p[0] - Math.cos(a) * 11, p[1] - Math.sin(a) * 11]); };
/** The end of what is in his hand; or `dist` along it. */
export const point = (d: Draw, o: Him, x: number, y: number, s: number, way: number, dist = 96): Pt => { const p = frame(posed(d, o)).p1, a = (o.ang ?? 0) * RAD; return place([p[0] + Math.cos(a) * dist, p[1] + Math.sin(a) * dist], x, y, s, way, o.rot); };

/** The long end of his hood, from the back of his head: it hangs, or goes with the wind. */
function tail(c: Ctx, [x, y]: Pt, s: number, time: number, [wx, wy]: Pt, flat?: string, line = 1.5) {
  const pts: number[][] = [], blow = Math.min(1, Math.hypot(wx, wy)); let [px, py] = [x, y];
  for (let i = 0; i <= 9; i++) {
    const k = i / 9, a = Math.atan2(0.9 * (1 - blow) + wy, wx * 1.2 + 0.0001) + Math.sin(time * (2 + 5 * blow) - i * 0.8) * (0.05 + 0.3 * blow) * k;
    pts.push([px, py, s * (2.9 - 1.5 * k)]); px += Math.cos(a) * 4.3 * s; py += Math.sin(a) * 4.3 * s;
  }
  const p = tube(pts, 5);
  if (flat) { c.fillStyle = flat; c.fill(p); return; }
  c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = line * 2 * s; c.stroke(p); c.fillStyle = BONE; c.fill(p);
  c.save(); c.clip(p); c.fillStyle = LINEN; c.fill(tube(pts.map(([a, b, r]) => [a - r * 0.5, b + r * 0.6, r * 0.8]), 5)); c.restore();
}
/** Him at (x, y), `s` pixels to a unit, 100 units tall, like `man`. */
export function vesper(c: Ctx, w: Who, d0: Draw, x: number, y: number, s: number, way: number, o: Him = {}) {
  const { rot = 0, time = 0, wind = [-0.12, 0], flat, back = o.hand === 'casket' ? 'none' : o.hand === 'evenfall' ? 'empty' : 'full', dusk = 0 } = o, d = posed(d0, o), J = frame(d), band = flat ?? COLORS[w.color % COLORS.length];
  const base = flat ? cutout(w, flat) : prey({ ...w, blood: 0 }, { yaw: 24, ...o.face }, held(time, 5)), dim = (color: string) => mix(color, '#0b1512', dusk * 0.72);
  const k: Flesh = flat ? base : { near: { color: dim(GREEN), shade: dim(MOSS), light: o.rim ?? base.near.light, line: INKY }, far: { color: dim(mix(GREEN, MOSS, 0.55)), shade: dim('#143a2d'), light: o.rim ? mix(o.rim, MOSS, 0.5) : base.far.light, line: INKY }, head: (q) => { base.head(q); if (dusk) { q.globalAlpha *= dusk * 0.5; q.globalCompositeOperation = 'source-atop'; q.globalCompositeOperation = 'source-over'; } } };
  const put = (only: Way['only']) => man(c, d, x, y, s, way, k, { rot, only, line: 1.5 });
  const inside = ([px, py]: Pt, ang: number, draw: () => void) => { c.save(); c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(px, 45 - py); c.rotate(-ang); draw(); c.restore(); };
  const spine = Math.atan2(J.neck[1] - J.hip[1], J.neck[0] - J.hip[0]);
  if (back !== 'none') inside([J.hip[0] - 3, J.hip[1] - 8], spine + 0.56, () => { c.scale(0.76, 0.76); casket(c, { flat, full: back === 'full', open: back === 'empty' ? 1 : 0 }); });
  const [hx, hy] = J.head, a = J.ang, nape: Pt = [hx - Math.cos(a) * 14 + Math.sin(a) * 9, hy + Math.sin(a) * 14 + Math.cos(a) * 9];
  tail(c, place(nape, x, y, s, way, rot), s, time, wind, flat);
  put('back'); put('middle');
  const line = (color: string, lw: number, ...pts: Pt[]) => inside([0, 45], 0, () => { c.translate(0, 45); c.lineCap = 'butt'; c.strokeStyle = color; c.lineWidth = lw; c.beginPath(); for (const [px, py] of pts) c.lineTo(px, -py); c.stroke(); });
  const u: Pt = [(J.neck[0] - J.hip[0]) / 32, (J.neck[1] - J.hip[1]) / 32], T = (up: number, front: number): Pt => [J.hip[0] + u[0] * up + u[1] * front, J.hip[1] + u[1] * up - u[0] * front];
  if (back !== 'none') { const p = [T(28, -5.4), T(17, 1.5), T(5, 6.6)]; if (!flat) line(INKY, 5.4, ...p); line(flat ?? band, 3, ...p); }
  { const p = [T(1.5, -6.6), T(0.5, 0), T(1.5, 6.6)]; if (!flat) line(INKY, 6, ...p); line(flat ?? dim(LINEN), 3.6, ...p); if (!flat) line('#6f5f3c', 0.9, ...p); }
  if (o.hand) inside(J.p1, (o.ang ?? 0) * RAD, () => { const m = o.hand === 'breaker' ? 0.86 : o.hand === 'casket' ? 0.76 : 0.94; c.scale(m, m); if (o.hand === 'breaker') breaker(c, flat); else if (o.hand === 'casket') casket(c, { flat }); else evenfall(c, { flat, seed: held(time, 12), amp: o.amp }); });
  put('front');
}
/** The case, standing on its foot at (x, y). `pull` how far the sword is out of it, in its own units. */
export function box(c: Ctx, x: number, y: number, s: number, o: { flat?: string; open?: number; pull?: number; full?: boolean; tilt?: number } = {}) {
  c.save(); c.translate(x, y); c.rotate(-Math.PI / 2 + (o.tilt ?? 0)); c.scale(s * 0.76, s * 0.76); c.translate(8, 0);
  casket(c, { flat: o.flat, full: o.full ?? true, open: o.open }); c.restore();
}

/** His drawings. He faces right. */
export const V = {
  rest: N([1, 82], [0, 51], 0.12, 0.08, [9, 66, -1.2], grab(), [-6, 48, -0.8], loose(), [7, 0, 0.5], [-8, 0, 0.6]),
  walk1: N([4, 81], [0, 50], 0.18, 0.14, [11, 65, -1.2], grab(), [-13, 51, -0.8], loose(), [-15, 3, 0.7], [15, 0, 0.4]),
  walk2: N([4, 82.5], [1, 51.5], 0.18, 0.14, [11, 66, -1.2], grab(), [-4, 48, -0.8], loose(), [1, 0, 0.5], [2, 8, 1]),
  walk3: N([4, 81], [0, 50], 0.18, 0.14, [11, 65, -1.2], grab(), [7, 50, -0.8], loose(), [15, 0, 0.4], [-15, 3, 0.7]),
  // It lands on what he carries.
  braced: N([9, 75], [-3, 45], 0.3, 0.3, [16, 60, -1.2], grab(), [-6, 45, -0.9], fist(), [18, 0, 0.9], [-19, 0, 0.6]),
  // Down with it.
  swing: N([-5, 78], [0, 47], -0.05, 0.1, [22, 86, -0.7], grab(), [14, 78, -0.8], grab(), [14, 0, 0.8], [-15, 0, 0.7]),
  set: N([10, 71], [-6, 43], 0.42, 0.4, [31, 66, -0.7], grab(), [27, 52, -0.7], grab(), [17, 0, 1], [-20, 0, 0.8]),
  lean: N([5, 78], [-3, 48], 0.3, 0.24, [31, 72, -0.6], grab(), [-8, 46, -0.8], loose(), [10, 0, 0.6], [-11, 0, 0.7]),
  pull: N([7, 80], [-2, 49], 0.05, 0.1, [27, 92, -0.8], fist(), [26, 58, -0.7], grab(), [13, 0, 0.7], [-14, 0, 0.6]),
  drawn: N([2, 82], [-1, 50], -0.12, 0, [19, 112, -0.4], fist(), [24, 62, -0.6], grab(), [12, 0, 0.6], [-13, 0, 0.6]),
  // Twelve. And six.
  twelve: N([-1, 83], [0, 51], -0.24, -0.1, [3, 119, -0.35], fist(), [0, 108, -0.6], fist(), [10, 0, 0.5], [-11, 0, 0.5]),
  coiled: N([-7, 78], [1, 47], -0.3, -0.3, [-6, 114, -0.5], fist(), [-8, 104, -0.7], fist(), [20, 0, 0.9], [-18, 0, 0.6]),
  struck: N([24, 58], [-6, 38], 0.35, 0.5, [46, 30, -0.3], fist(), [36, 38, -0.5], fist(), [31, 0, 1], [-42, 0, 0.4]),
  after: N([22, 56], [-7, 36], 0.55, 0.6, [42, 26, -0.4], fist(), [33, 33, -0.6], fist(), [29, 0, 1.1], [-41, 0, 0.5]),
  putBack: N([4, 80], [-2, 49], 0.4, 0.2, [23, 104, -0.6], fist(), [25, 58, -0.7], grab(), [12, 0, 0.6], [-13, 0, 0.6]),
  shut: N([7, 77], [-3, 47], 0.45, 0.3, [28, 76, -0.7], open(0.1), [25, 54, -0.7], grab(), [13, 0, 0.7], [-14, 0, 0.7]),
};
