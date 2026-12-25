// How each of them stands, runs, jumps, lands, blocks and wins: everything a body does when it isn't hitting anybody.
// No two of them share a pose. Feet stay where they are put: legs are worked out from where the hips and the feet have to be.
import { ROSTER } from '../sim/characters';
import type { Body } from '../sim/types';
import { solvePose } from './figure';
import type { Pose } from './poses';

/**
 * Somebody on their feet: [hips forward, hips up (1 = legs straight), back foot forward and up, front foot forward and up,
 * torso lean, head on the neck, back shoulder, back elbow, front shoulder, front elbow]. Pixels and degrees; angles as in a Pose.
 */
export type Stand = number[];
/** One round of standing around: [frame, stand]. It starts over after `frames`. `snap`: no in-between, it jumps from one to the next. */
interface Loop { frames: number; keys: [number, Stand][]; snap?: boolean }

const BODY: Record<string, Body> = Object.fromEntries(ROSTER.map((c) => [c.id, c.body]));
const DEG = 180 / Math.PI, TAU = Math.PI * 2;

/** Hip and knee for a foot at (x, y) from the hip, knee forward. */
function leg(b: Body, x: number, y: number): [number, number] {
  const T = b.thigh, S = b.shin, d = Math.max(Math.abs(T - S) + 4, Math.min(Math.hypot(x, y), (T + S) * 0.998)), to = Math.atan2(x, -y);
  const hip = to + Math.acos((T * T + d * d - S * S) / (2 * T * d)), shin = to - Math.acos((S * S + d * d - T * T) / (2 * S * d));
  return [hip * DEG, (hip - shin) * DEG];
}
/** The pose for a stand: nine angles, then how high above the ground, the head on the neck, and how far forward (see solvePose). */
export function posed(b: Body, s: Stand): Pose {
  const [hx, hh, bx, by, fx, fy, lean, nod, bs, be, fs, fe] = s, up = hh * (b.thigh + b.shin);
  const p: Pose = [lean, bs, be, fs, fe, ...leg(b, bx - hx, by - up), ...leg(b, fx - hx, fy - up), 0, nod, hx];
  p[9] = up - solvePose(p, b, true)[2][1];
  return p;
}
const between = (a: Stand, b: Stand, k: number) => a.map((v, i) => v + (b[i] - v) * k);
/** Where a loop is at frame `t`. Smooth through every key, or with a snap: held, and then there. */
export function round(l: Loop, t: number): Stand {
  const { keys: K, frames: n } = l, at = ((t % n) + n) % n, m = K.length;
  let i = 0;
  while (i < m - 1 && K[i + 1][0] <= at) i++;
  const [t0, a] = K[i], [t1, b] = i < m - 1 ? K[i + 1] : [n + K[0][0], K[0][1]];
  if (l.snap) return between(a, b, Math.max(0, Math.min(1, (at - (t1 - 3)) / 3)));
  const z = K[(i + m - 1) % m][1], c = K[(i + 2) % m][1], k = (at - t0) / (t1 - t0);
  return a.map((v, j) => { // Catmull-Rom
    const m0 = (b[j] - z[j]) / 2, m1 = (c[j] - v) / 2, d = b[j] - v;
    return v + k * (m0 + k * (3 * d - 2 * m0 - m1 + k * (m0 + m1 - 2 * d)));
  });
}

// ---------- standing ----------

export const IDLE: Record<string, Loop> = {
  // A boxer: never flat on his feet, the front hand measuring, the head never where it was.
  ace: { frames: 54, keys: [
    [0, [1, 0.88, -13, 0, 13, 0, 10, -4, 28, 122, 52, 82]],
    [10, [5, 0.97, -12, 4, 13, 2, 14, -8, 36, 114, 66, 64]],
    [21, [4, 0.84, -13, 0, 14, 0, 17, -9, 30, 126, 48, 92]],
    [35, [-4, 0.96, -13, 1, 12, 4, 3, 3, 24, 126, 50, 84]],
    [45, [-5, 0.85, -14, 0, 13, 0, 1, 4, 22, 128, 44, 94]],
  ] },
  // A mountain breathing: it takes its time, and everything goes up with it.
  brick: { frames: 150, keys: [
    [0, [0, 0.8, -15, 0, 15, 0, 34, -24, -2, 14, 30, 18]],
    [48, [-2, 0.87, -15, 0, 15, 0, 23, -14, -18, 34, 16, 40]],
    [74, [-1, 0.88, -15, 0, 15, 0, 22, -13, -20, 38, 14, 44]],
    [112, [3, 0.76, -15, 0, 15, 0, 40, -30, 10, 6, 42, 8]],
    [130, [2, 0.77, -15, 0, 15, 0, 39, -28, 8, 8, 40, 10]],
  ] },
  // Coiled: one hand on the ground, one on the blade, and always about to be gone.
  zip: { frames: 72, keys: [
    [0, [1, 0.62, -20, 0, 17, 0, 42, -36, -74, 44, 18, 14]],
    [12, [7, 0.56, -20, 0, 17, 0, 48, -44, -84, 52, 28, 6]],
    [20, [6, 0.58, -20, 0, 17, 0, 46, -20, -82, 50, 26, 8]],
    [38, [-5, 0.68, -20, 0, 17, 0, 34, -26, -62, 36, 6, 34]],
    [45, [-6, 0.66, -20, 0, 17, 0, 35, -46, -64, 38, 6, 32]],
    [58, [0, 0.6, -20, 0, 17, 0, 43, -38, -76, 46, 20, 12]],
  ] },
  // Hangs in the air. There is no in-between: he is in one pose, and then he is in another.
  volt: { frames: 176, snap: true, keys: [
    [0, [0, 1.36, -6, 16, 3, 11, -5, 4, -24, 26, 20, 32]],
    [44, [1, 1.38, -7, 17, 4, 11, -9, -10, -40, 40, 44, 84]],
    [70, [0, 1.37, -6, 17, 2, 11, -4, 18, -36, 34, 48, 92]],
    [112, [-1, 1.4, -5, 18, 5, 12, -12, -6, -64, 34, 66, 30]],
    [124, [0, 1.36, -7, 16, 3, 11, -3, 12, -22, 24, 22, 28]],
    [150, [1, 1.37, -8, 18, 3, 11, 2, -14, -18, 30, 12, 44]],
  ] },
  // Throws a star up and catches it again, as if there were no fight. The star is drawn in props.ts, to the same frames.
  comet: { frames: 104, keys: [
    [0, [-3, 0.93, -10, 0, 13, 0, -3, 2, -46, 98, 34, 74]],
    [10, [-2, 0.86, -10, 0, 13, 0, 4, 8, -44, 100, 20, 72]],
    [18, [-1, 0.97, -10, 0, 13, 0, -8, -14, -48, 94, 62, 78]],
    [34, [-3, 0.95, -10, 0, 13, 0, -11, -30, -48, 94, 48, 66]],
    [58, [-4, 0.94, -10, 0, 13, 0, -10, -32, -48, 94, 38, 70]],
    [78, [-3, 0.95, -10, 0, 13, 0, -6, -12, -46, 96, 44, 70]],
    [87, [-2, 0.87, -10, 0, 13, 0, 3, 8, -44, 100, 22, 70]],
  ] },
  // Somebody else seems to be moving him too: hips, chest and head never go the same way.
  twine: { frames: 136, keys: [
    [0, [0, 0.95, -7, 0, 9, 0, 14, 8, 28, 90, 62, 58]],
    [34, [8, 0.91, -7, 0, 9, 0, 2, 26, 56, 62, 40, 92]],
    [68, [2, 0.98, -7, 3, 9, 0, 15, -6, 26, 96, 80, 40]],
    [102, [-8, 0.91, -7, 0, 9, 0, 27, -18, 58, 58, 44, 84]],
  ] },
  // Waiting for this to be over. Only the foot says so.
  kj: { frames: 208, keys: [
    [0, [0, 0.985, -6, 0, 7, 0, -4, 4, 6, 104, -16, 118]],
    [50, [-1, 0.99, -6, 0, 7, 0, -8, 1, 2, 106, -20, 120]],
    [100, [0, 0.985, -6, 0, 7, 0, -4, 6, 6, 104, -16, 118]],
    [108, [0, 0.985, -6, 0, 7, 3, -4, 9, 6, 104, -16, 118]], [116, [0, 0.985, -6, 0, 7, 0, -4, 10, 6, 104, -16, 118]],
    [124, [0, 0.985, -6, 0, 7, 3, -4, 10, 6, 104, -16, 118]], [132, [0, 0.985, -6, 0, 7, 0, -4, 10, 6, 104, -16, 118]],
    [140, [0, 0.985, -6, 0, 7, 3, -4, 10, 6, 104, -16, 118]], [148, [0, 0.985, -6, 0, 7, 0, -4, 8, 6, 104, -16, 118]],
    [180, [1, 0.98, -6, 0, 7, 0, -2, -6, 8, 102, -14, 116]],
  ] },
  // Water: low and wide, the open hand going around, the dagger waiting behind it.
  jun: { frames: 124, keys: [
    [0, [-2, 0.74, -22, 0, 20, 0, 13, -6, -36, 112, 78, 28]],
    [31, [5, 0.68, -22, 0, 20, 0, 19, -11, -48, 104, 64, 58]],
    [62, [3, 0.7, -22, 0, 20, 0, 17, -10, -34, 114, 90, 6]],
    [93, [-7, 0.77, -22, 0, 20, 0, 6, 0, -26, 120, 92, 22]],
  ] },
  // Head down, arms hanging. He has not decided to start yet, and his hand will not keep still.
  shinji: { frames: 160, keys: [
    [0, [0, 0.9, -14, 0, 12, 0, 19, 14, -26, 20, 6, 32]],
    [44, [-2, 0.93, -14, 0, 12, 0, 13, 20, -30, 28, 2, 40]],
    [66, [-2, 0.93, -14, 0, 12, 0, 13, 21, -30, 28, 2, 40]],
    [104, [3, 0.86, -14, 0, 12, 0, 25, 22, -18, 12, 14, 22]],
    [128, [3, 0.86, -14, 0, 12, 0, 25, 20, -18, 12, 14, 22]],
  ] },
  // All the time in the world: leaning on a trident, one foot behind the other, a hand on his hip (what he holds is in arsen.ts).
  arsen: { frames: 176, keys: [
    [0, [1, 0.985, -4, 0, -11, 0, 11, -8, -46, 92, 70, 66]],
    [60, [0, 0.99, -4, 0, -11, 0, 8, -14, -48, 94, 72, 66]],
    [96, [0, 0.99, -4, 0, -11, 0, 8, -15, -48, 94, 72, 66]],
    [130, [2, 0.98, -4, 0, -11, 0, 13, 2, -44, 90, 68, 66]],
  ] },
  // He breathes. That is all there is to see, and it takes a long time.
  sen: { frames: 260, keys: [
    [0, [0, 0.985, -5, 0, 6, 0, 1, 5, -21, 67, 5, 14]],
    [130, [0, 0.992, -5, 0, 6, 0, -1, 4, -20, 66, 4, 15]],
  ] },
  // Waits like somebody who has the keys: sideways, all his weight on the back foot, the blade hanging, the free hand at the strap.
  vesper: { frames: 190, keys: [
    [0, [-4, 0.9, -11, 0, 15, 0, -3, 7, 44, 112, 14, 26]],
    [70, [-5, 0.925, -11, 0, 15, 0, -6, 4, 42, 116, 10, 30]],
    [112, [-5, 0.925, -11, 0, 15, 0, -6, 6, 42, 116, 10, 30]],
    [150, [-3, 0.88, -11, 0, 15, 0, 0, 10, 46, 110, 17, 24]],
  ] },
};

/** What they do when nothing has happened for a while: [frame, stand], from and back to standing. */
export const FIDGET: Record<string, { frames: number; keys: [number, Stand][] }[]> = {
  ace: [
    { frames: 84, keys: [ // rolls his shoulders and his neck
      [14, [0, 0.92, -13, 0, 13, 0, 4, 24, 10, 60, 20, 50]], [28, [-2, 0.94, -13, 0, 13, 0, -4, -24, -16, 60, 0, 60]], [42, [0, 0.93, -13, 0, 13, 0, 2, 20, 6, 70, 26, 56]], [56, [2, 0.88, -13, 0, 13, 0, 14, -10, 34, 118, 58, 80]]] },
    { frames: 76, keys: [ // the thumb across his nose
      [16, [2, 0.9, -13, 0, 13, 0, 8, -2, 62, 112, 44, 70]], [24, [2, 0.9, -13, 0, 13, 0, 8, -6, 66, 118, 44, 70]], [30, [4, 0.92, -13, 0, 13, 0, 4, -16, 96, 40, 40, 70]], [44, [3, 0.9, -13, 0, 13, 0, 8, -10, 70, 80, 48, 80]]] },
  ],
  brick: [
    { frames: 96, keys: [ // fist into the palm, twice
      [18, [-2, 0.86, -15, 0, 15, 0, 14, -8, 10, 70, 74, 30]], [26, [2, 0.8, -15, 0, 15, 0, 24, -16, 58, 40, 62, 36]], [40, [-2, 0.86, -15, 0, 15, 0, 14, -6, 0, 80, 74, 30]], [48, [3, 0.78, -15, 0, 15, 0, 27, -18, 58, 40, 62, 36]], [66, [3, 0.78, -15, 0, 15, 0, 28, -10, 56, 44, 62, 40]]] },
    { frames: 80, keys: [ // one foot, and the ground knows
      [20, [-4, 0.88, -15, 0, 13, 17, 14, -10, -40, 40, 50, 40]], [27, [-4, 0.9, -15, 0, 14, 19, 12, -8, -44, 40, 54, 40]], [32, [4, 0.72, -15, 0, 18, 0, 44, -34, 14, 4, 46, 6]], [48, [3, 0.75, -15, 0, 17, 0, 42, -32, 12, 6, 44, 8]]] },
  ],
  zip: [
    { frames: 60, keys: [ // cannot keep still
      [6, [0, 0.8, -16, 4, 14, 2, 28, -24, -40, 60, 20, 70]], [12, [2, 0.68, -16, 0, 12, 9, 30, -26, -50, 60, 30, 70]], [18, [0, 0.82, -14, 9, 14, 0, 28, -24, -30, 70, 10, 80]], [24, [2, 0.68, -16, 0, 12, 10, 30, -26, -50, 60, 30, 70]], [30, [0, 0.82, -14, 9, 14, 0, 28, -24, -30, 70, 10, 80]], [38, [0, 0.8, -16, 3, 14, 3, 30, -30, -60, 50, 20, 40]]] },
    { frames: 66, keys: [ // was that behind him?
      [6, [-3, 0.7, -20, 0, 17, 0, 24, -80, -80, 50, 10, 30]], [30, [-3, 0.7, -20, 0, 17, 0, 24, -84, -80, 50, 10, 30]], [36, [3, 0.6, -20, 0, 17, 0, 44, -44, -80, 50, 22, 12]]] },
  ],
  volt: [
    { frames: 80, keys: [ // draws it up out of the ground
      [10, [0, 1.3, -7, 12, 5, 9, 12, 10, -60, 20, 62, 20]], [40, [0, 1.32, -7, 13, 5, 9, 10, 8, -64, 20, 66, 20]], [46, [0, 1.5, -6, 23, 4, 17, -14, -26, -120, 20, 122, 20]], [62, [0, 1.48, -6, 22, 4, 16, -12, -24, -116, 20, 118, 20]]] },
  ],
  comet: [
    { frames: 86, keys: [ // up on his toes, both arms behind his head
      [20, [-2, 1.0, -10, 3, 13, 2, -12, -14, 150, 96, 158, 90]], [48, [-3, 1.0, -10, 3, 13, 2, -15, -10, 152, 98, 160, 92]], [66, [-2, 0.92, -10, 0, 13, 0, 2, 2, -20, 80, 30, 70]]] },
  ],
  twine: [
    { frames: 104, keys: [ // the strings are cut, and somebody picks them up again
      [10, [0, 0.62, -9, 0, 12, 0, 58, 44, 10, 4, 22, 6]], [18, [0, 0.6, -9, 0, 12, 0, 60, 46, -8, 6, 6, 8]], [46, [0, 0.61, -9, 0, 12, 0, 59, 46, 4, 6, 16, 8]], [54, [0, 1.1, -5, 9, 5, 7, -14, -20, 140, 30, 156, 30]], [64, [0, 1.02, -7, 2, 9, 1, -8, 6, 80, 70, 110, 50]]] },
    { frames: 90, keys: [ // tips his hat
      [22, [-3, 0.95, -7, 0, 9, 0, 0, 10, -50, 60, 98, 88]], [36, [2, 0.9, -7, 0, 12, 0, 34, 16, -84, 40, 108, 84]], [52, [2, 0.9, -7, 0, 12, 0, 36, 18, -88, 40, 110, 82]], [66, [0, 0.95, -7, 0, 9, 0, 6, 6, -20, 70, 90, 70]]] },
  ],
  kj: [
    { frames: 130, keys: [ // yawns
      [26, [-1, 0.99, -6, 0, 7, 0, -10, -16, 4, 104, 66, 126]], [48, [-2, 1.0, -6, 0, 7, 0, -18, -28, 2, 104, 72, 124]], [80, [-2, 1.0, -6, 0, 7, 0, -16, -24, 2, 104, 70, 126]], [98, [0, 0.98, -6, 0, 7, 0, 0, 12, 6, 104, 30, 110]]] },
    { frames: 100, keys: [ // one side of the neck, then the other
      [18, [0, 0.985, -6, 0, 7, 0, 0, 30, 6, 104, -16, 118]], [30, [0, 0.985, -6, 0, 7, 0, 0, 32, 6, 104, -16, 118]], [38, [0, 0.99, -6, 0, 7, 0, -6, -32, 4, 104, -18, 118]], [66, [0, 0.99, -6, 0, 7, 0, -6, -32, 4, 104, -18, 118]]] },
  ],
  jun: [ // the dagger goes around his fingers (see props.ts)
    { frames: 90, keys: [
      [16, [-4, 0.82, -22, 0, 20, 0, 6, 8, 34, 70, 60, 60]], [58, [-4, 0.82, -22, 0, 20, 0, 6, 10, 38, 68, 58, 62]], [70, [2, 0.72, -22, 0, 20, 0, 16, -8, -50, 100, 74, 40]]] },
  ],
  shinji: [
    { frames: 150, keys: [ // looks at his hand, and closes it
      [26, [0, 0.92, -14, 0, 12, 0, 16, 26, -24, 20, 40, 78]], [70, [0, 0.92, -14, 0, 12, 0, 16, 28, -24, 20, 42, 80]], [84, [0, 0.91, -14, 0, 12, 0, 17, 26, -30, 40, 40, 92]], [106, [1, 0.88, -14, 0, 12, 0, 22, -12, -30, 40, 14, 40]], [122, [1, 0.88, -14, 0, 12, 0, 22, -14, -30, 40, 12, 40]]] },
    { frames: 96, keys: [ // wipes his face with his arm
      [20, [-1, 0.91, -14, 0, 12, 0, 14, 20, -20, 20, 104, 118]], [40, [-1, 0.92, -14, 0, 12, 0, 10, 10, -20, 20, 118, 112]], [54, [0, 0.9, -14, 0, 12, 0, 20, 26, -20, 20, 60, 70]]] },
  ],
  sen: [
    { frames: 160, keys: [ // listens to something
      [40, [0, 0.985, -5, 0, 6, 0, 1, -8, -21, 67, 5, 14]], [110, [0, 0.985, -5, 0, 6, 0, 1, -9, -21, 67, 5, 14]]] },
  ],
  vesper: [
    { frames: 140, keys: [ // looks up at the sun, a hand over his eyes: not yet
      [22, [-5, 0.93, -11, 0, 15, 0, -12, -20, 44, 112, 116, 96]], [84, [-5, 0.935, -11, 0, 15, 0, -13, -22, 44, 112, 118, 96]], [106, [-3, 0.87, -11, 0, 15, 0, 6, 14, 46, 108, 12, 24]]] },
    { frames: 120, keys: [ // knocks on the case. Whatever is in there, it is quiet again
      [16, [-4, 0.92, -11, 0, 15, 0, -4, -24, -40, 88, 12, 26]], [24, [-4, 0.92, -11, 0, 15, 0, -5, -26, -52, 104, 12, 26]], [30, [-4, 0.92, -11, 0, 15, 0, -4, -26, -40, 88, 12, 26]], [36, [-4, 0.92, -11, 0, 15, 0, -5, -26, -52, 104, 12, 26]], [84, [-4, 0.925, -11, 0, 15, 0, -5, -28, -44, 92, 12, 26]]] },
  ],
  arsen: [
    { frames: 128, keys: [ // throws a dagger up and catches it without looking, twice
      [14, [-1, 0.97, -9, 0, 9, 0, -2, 8, -44, 92, 26, 62]], [22, [-1, 0.96, -9, 0, 9, 0, 0, -4, -44, 92, 14, 58]], [28, [-1, 0.985, -9, 0, 9, 0, -5, -26, -44, 92, 46, 88]], [50, [-1, 0.985, -9, 0, 9, 0, -5, -16, -44, 92, 40, 80]], [58, [-1, 0.96, -9, 0, 9, 0, 0, 4, -44, 92, 16, 60]],
      [66, [-1, 0.985, -9, 0, 9, 0, -5, -26, -44, 92, 46, 88]], [88, [-1, 0.985, -9, 0, 9, 0, -5, -16, -44, 92, 40, 80]], [96, [-1, 0.96, -9, 0, 9, 0, 0, 4, -44, 92, 16, 60]], [112, [-1, 0.97, -9, 0, 9, 0, 0, 0, -44, 92, 22, 60]]] },
    { frames: 132, keys: [ // looks along a blade
      [18, [-3, 0.95, -13, 0, 10, 0, -6, 10, -20, 40, 104, 40]], [30, [-3, 0.94, -13, 0, 10, 0, -4, 14, 70, 66, 92, 62]], [84, [-3, 0.94, -13, 0, 10, 0, -4, 16, 72, 68, 92, 64]], [98, [2, 0.86, -15, 0, 16, 0, 16, -8, -60, 40, 88, 6]], [112, [2, 0.87, -15, 0, 16, 0, 14, -8, -56, 40, 84, 10]]] },
  ],
};

// ---------- running and walking ----------

export interface Gait {
  stride: number; // pixels from one step of the front foot to its next: this is what keeps the feet from sliding
  down: number; // share of that time a foot is on the ground: over 0.5 is walking
  ahead?: number; // share of its way on the ground that lies before the hips
  hip: number; // how high the hips are (1 = legs straight)
  bob: number; // pixels they go up over a standing leg; below 0 they sink into it, as in a run
  lift: number; // how high a foot comes through, pixels
  kick: number; // how far it is thrown up behind first
  lean: number; rock: number; // torso, and how much it nods with every step
  nod: number;
  arms: (a: number) => number[]; // back shoulder and elbow, front shoulder and elbow; `a` is 0 when the front foot lands
  limp?: number; // the back leg is that much weaker
}
const STEPS = 24;
/** Arms going against the legs: around `mid`, `wide` each way, elbows bent by `bend` and `more` of it in front. */
const pump = (mid: number, wide: number, bend: number, more = 20) => (a: number) => { const k = Math.cos(a); return [mid + wide * k, bend + more * k, mid - wide * k, bend - more * k]; };
/** A foot: on the ground it goes back as fast as the body goes forward; then it is thrown up behind and swings through. */
function footAt(g: Gait, p: number, weak = 1): [number, number] {
  p -= Math.floor(p);
  const span = g.stride * g.down, front = span * (g.ahead ?? 0.5);
  if (p < g.down) return [front - g.stride * p, 0];
  const u = (p - g.down) / (1 - g.down), m = -g.stride * (1 - g.down) * 0.55, back = front - span, u2 = u * u, u3 = u2 * u;
  return [(2 * u3 - 3 * u2 + 1) * back + (u3 - 2 * u2 + u) * m + (3 * u2 - 2 * u3) * front + (u3 - u2) * m, (g.lift * Math.sin(Math.PI * u) + g.kick * Math.sin(Math.PI * Math.min(1, u * 1.5)) ** 2) * weak];
}
/** The gait at `p`: 0 when the front foot lands, 0.5 when the back one does. */
export function gaitAt(b: Body, g: Gait, p: number): Pose {
  const a = p * TAU, f = footAt(g, p), k = footAt(g, p + 0.5, 1 - (g.limp ?? 0)), mid = Math.cos(2 * TAU * (p - g.down / 2));
  const up = g.hip + (g.bob * mid - (g.limp ?? 0) * 5 * Math.max(0, Math.cos(TAU * (p - 0.5 - g.down / 2)))) / (b.thigh + b.shin);
  return posed(b, [0, up, ...k, ...f, g.lean + g.rock * Math.cos(2 * TAU * (p - 0.06)), g.nod - g.rock * 0.6 * Math.cos(2 * TAU * (p - 0.12)), ...g.arms(a)]);
}
const steps = (id: string, g: Gait) => Array.from({ length: STEPS }, (_, i) => gaitAt(BODY[id], g, i / STEPS));

const GAITS: Record<string, Gait> = {
  // Shoulders first, fists high: a sprinter who is already swinging.
  ace: { stride: 172, down: 0.32, ahead: 0.42, hip: 0.9, bob: -3, lift: 9, kick: 15, lean: 24, rock: 3, nod: -12, arms: pump(18, 62, 96, 22) },
  // Every step is a decision, and the ground hears it.
  brick: { stride: 148, down: 0.46, ahead: 0.5, hip: 0.82, bob: -4.5, lift: 13, kick: 3, lean: 34, rock: 7, nod: -24, arms: pump(20, 46, 34, 16) },
  // Arms behind him, head low, hardly touching the ground.
  zip: { stride: 236, down: 0.2, ahead: 0.38, hip: 0.76, bob: -1.5, lift: 8, kick: 14, lean: 58, rock: 1.5, nod: -48, arms: (a) => [-112 + 5 * Math.cos(a * 2), 6, -98 + 5 * Math.cos(a * 2 + 1), 8] },
  volt: { stride: 200, down: 0.3, hip: 1, bob: 0, lift: 6, kick: 4, lean: 20, rock: 0, nod: -8, arms: pump(0, 20, 30) }, // never used on the ground: see GLIDE
  // Bounds, as if he weighed nothing: more in the air than on the ground.
  comet: { stride: 212, down: 0.2, ahead: 0.44, hip: 0.97, bob: -8, lift: 13, kick: 12, lean: 14, rock: 2, nod: -8, arms: pump(10, 78, 62, 34) },
  // On his toes with his knees up to his chest, both hands before him: he is creeping up on you, at a run.
  twine: { stride: 176, down: 0.34, ahead: 0.62, hip: 0.95, bob: -4, lift: 23, kick: 0, lean: -9, rock: 5, nod: 20, arms: (a) => [52 + 16 * Math.cos(a), 88 - 24 * Math.cos(a), 72 - 18 * Math.cos(a), 66 + 26 * Math.cos(a)] },
  // He would call this walking.
  kj: { stride: 178, down: 0.33, ahead: 0.5, hip: 0.95, bob: -2, lift: 8, kick: 7, lean: 9, rock: 1, nod: -2, arms: pump(-12, 20, 16, 8) },
  // A wolf: chest near the ground, eyes up, the empty hand reaching for the next yard.
  jun: { stride: 206, down: 0.25, ahead: 0.44, hip: 0.74, bob: -3, lift: 8, kick: 17, lean: 54, rock: 5, nod: -42, arms: (a) => [-86 + 12 * Math.cos(a), 48, 40 - 52 * Math.cos(a), 40 - 12 * Math.cos(a)] },
  // Head down and everything he has: nobody ever taught him how to run.
  shinji: { stride: 208, down: 0.25, ahead: 0.36, hip: 0.86, bob: -3.5, lift: 9, kick: 20, lean: 42, rock: 5, nod: 4, arms: (a) => { const k = Math.cos(a); return [-22 + 84 * k, 74 + 26 * k, -10 - 88 * k, 66 - 34 * k]; } },
  // Upright and even, one arm behind his back as if somebody had asked him to dance; the scarf does the rest.
  arsen: { stride: 188, down: 0.29, ahead: 0.46, hip: 0.94, bob: -3, lift: 11, kick: 12, lean: 17, rock: 2, nod: -10, arms: (a) => [-52 + 7 * Math.cos(a), 74, 14 - 56 * Math.cos(a), 62 - 18 * Math.cos(a)] },
  sen: { stride: 180, down: 0.33, ahead: 0.5, hip: 0.93, bob: -1.4, lift: 7, kick: 7, lean: 16, rock: 0.6, nod: -8, arms: (a) => [-21, 67, -30 - 8 * Math.cos(a), 24] }, // the upper half has not noticed that he is running
  // Long steps, bent under what he carries; one hand holds the strap, or it would get there before him.
  vesper: { stride: 190, down: 0.3, ahead: 0.46, hip: 0.86, bob: -2.6, lift: 10, kick: 13, lean: 32, rock: 2.6, nod: -20, arms: (a) => [48 + 5 * Math.cos(a), 104, -34 - 20 * Math.cos(a), 34] },
};
/** Volt does not run. He leans, and the current takes him. */
const GLIDE = Array.from({ length: STEPS }, (_, i) => { const a = (i / STEPS) * TAU, k = Math.sin(a), j = Math.sin(a * 2); return posed(BODY.volt, [0, 1.32 + 0.02 * j, -19 - 2 * k, 19 + 2 * k, 2, 11 + 1.5 * j, 24 + 3 * k, -12, -76 + 7 * k, 22, -44 - 8 * k, 30]); });
export const RUN: Record<string, { stride: number; steps: Pose[] }> = Object.fromEntries(Object.entries(GAITS).map(([id, g]) => [id, { stride: g.stride, steps: id === 'volt' ? GLIDE : steps(id, g) }]));

/** How they walk when nobody is after them: in the cutscenes, and wherever there is time. `stride` in pixels at size 1. */
const STROLL: Record<string, Gait> = {
  ace: { stride: 62, down: 0.6, hip: 0.97, bob: 1.6, lift: 4, kick: 3, lean: 5, rock: 1.5, nod: -4, arms: pump(4, 26, 30, 12) },
  brick: { stride: 60, down: 0.64, hip: 0.88, bob: 1.5, lift: 6, kick: 0, lean: 26, rock: 3, nod: -18, arms: pump(12, 18, 16, 4) },
  zip: { stride: 66, down: 0.58, hip: 0.86, bob: 1, lift: 4, kick: 3, lean: 26, rock: 1, nod: -20, arms: (a) => [-58 + 6 * Math.cos(a), 34, -44 - 6 * Math.cos(a), 30] },
  volt: { stride: 60, down: 0.6, hip: 0.99, bob: 1, lift: 3, kick: 2, lean: -5, rock: 0, nod: 4, arms: pump(-6, 14, 18, 6) },
  comet: { stride: 66, down: 0.56, hip: 0.98, bob: 2.6, lift: 6, kick: 3, lean: -2, rock: 2, nod: -6, arms: pump(0, 32, 26, 14) },
  twine: { stride: 78, down: 0.6, ahead: 0.6, hip: 0.96, bob: 2, lift: 14, kick: 0, lean: -6, rock: 4, nod: 14, arms: (a) => [40 + 8 * Math.cos(a), 92, 62 - 8 * Math.cos(a), 74] },
  kj: { stride: 64, down: 0.61, hip: 0.98, bob: 1.4, lift: 3, kick: 3, lean: -3, rock: 0.8, nod: 3, arms: pump(-3, 15, 14, 5) },
  jun: { stride: 64, down: 0.6, hip: 0.94, bob: 1.2, lift: 3, kick: 3, lean: 9, rock: 1, nod: -4, arms: pump(0, 18, 28, 8) },
  // Tired to the bone: he drags the one leg, and his arms only come along.
  shinji: { stride: 50, down: 0.65, hip: 0.95, bob: 1.5, lift: 2.4, kick: 2, lean: 15, rock: 2, nod: 22, arms: pump(6, 11, 12, 4), limp: 0.45 },
  arsen: { stride: 70, down: 0.6, hip: 0.98, bob: 1.6, lift: 4, kick: 3, lean: 2, rock: 1, nod: -2, arms: pump(0, 20, 18, 8) },
  sen: { stride: 62, down: 0.62, hip: 0.985, bob: 1, lift: 3, kick: 3, lean: 1, rock: 0.4, nod: 4, arms: (a) => [-21, 67, 5 - 9 * Math.cos(a), 12] },
  vesper: { stride: 66, down: 0.61, hip: 0.95, bob: 1.8, lift: 4, kick: 3, lean: 4, rock: 1.6, nod: 4, arms: (a) => [44, 112, 10 - 12 * Math.cos(a), 22] },
};
/** Walking, `far` pixels from where it began (at size 1), so that no foot slides. */
export const strolling = (id: string, far: number): Pose => gaitAt(BODY[id], STROLL[id], far / STROLL[id].stride);

// ---------- everything else a body does ----------

const stand = (s: Record<string, Stand>) => Object.fromEntries(Object.entries(s).map(([id, v]) => [id, posed(BODY[id], v)]));
/** Where every move starts and ends. */
export const STANCE: Record<string, Pose> = Object.fromEntries(Object.entries(IDLE).map(([id, l]) => [id, posed(BODY[id], l.keys[0][1])]));

/** Coming down, and about to jump. */
export const LAND = stand({
  ace: [0, 0.46, -17, 0, 14, 0, 42, -30, -84, 40, 12, 14],
  brick: [0, 0.52, -21, 0, 21, 0, 52, -36, 6, 6, 32, 8],
  zip: [0, 0.38, -21, 0, 16, 0, 48, -40, -96, 20, 24, 8],
  volt: [0, 1.14, -5, 9, 5, 7, 10, 10, -50, 30, 52, 30],
  comet: [0, 0.5, -15, 0, 15, 0, 20, -10, -58, 40, 60, 40],
  twine: [0, 0.52, -7, 0, 9, 0, -8, 22, -74, 40, 78, 40],
  kj: [0, 0.76, -7, 0, 9, 0, 8, 6, 18, 104, -4, 118],
  jun: [0, 0.4, -25, 0, 20, 0, 34, -26, -70, 70, 30, 24],
  shinji: [0, 0.48, -17, 0, 14, 0, 44, 6, -46, 40, 28, 30],
  arsen: [0, 0.42, -23, 0, 15, 0, 26, -18, -112, 14, 8, 10], // one knee, one hand on the ground
  sen: [0, 0.62, -13, 0, 12, 0, 16, -8, -26, 70, 20, 30],
  vesper: [0, 0.48, -20, 0, 15, 0, 34, -22, 50, 104, -30, 20],
});
/** Sliding to a stop, or turning around at a run. */
export const BRAKE = stand({
  ace: [-7, 0.72, -13, 0, 21, 0, -16, 12, -34, 80, 70, 60],
  brick: [-8, 0.66, -15, 0, 24, 0, -12, 14, -40, 40, 60, 30],
  zip: [-9, 0.42, -13, 0, 25, 0, 6, -8, -96, 20, 34, 10],
  volt: [-4, 1.3, 6, 14, 15, 10, -22, 14, -60, 30, 74, 10],
  comet: [-7, 0.74, -12, 0, 22, 0, -20, 8, -96, 20, 96, 20],
  twine: [-9, 0.8, -8, 0, 24, 0, -28, 34, 96, 40, 120, 30],
  kj: [-4, 0.86, -8, 0, 15, 0, -10, 8, -16, 20, 4, 20],
  jun: [-7, 0.54, -20, 0, 26, 0, 4, 4, -70, 60, 40, 10],
  shinji: [-7, 0.66, -13, 0, 23, 0, -8, 26, -70, 40, 30, 60],
  arsen: [-8, 0.62, -12, 0, 27, 0, -14, 6, -78, 50, 104, 12],
  sen: [-5, 0.76, -10, 0, 20, 0, -8, 6, -26, 70, 14, 16],
  vesper: [-7, 0.66, -14, 0, 25, 0, -14, 12, 40, 110, 60, 20],
});
/** Throwing themselves into it: the first steps of a run. */
export const START = stand({
  ace: [7, 0.78, -20, 0, 9, 8, 36, -20, 70, 90, -50, 80],
  brick: [8, 0.66, -22, 0, 10, 8, 50, -34, 50, 20, -20, 30],
  zip: [10, 0.5, -26, 0, 8, 6, 70, -56, -120, 6, -100, 8],
  volt: [4, 1.28, -16, 18, 0, 12, 32, -14, -90, 20, -60, 30],
  comet: [7, 0.74, -20, 0, 10, 11, 32, -18, 96, 60, -70, 50],
  twine: [-3, 0.86, -12, 0, 11, 24, -16, 24, 60, 90, 90, 50],
  kj: [4, 0.88, -15, 0, 9, 5, 16, -6, 14, 24, -30, 10],
  jun: [9, 0.52, -26, 0, 10, 6, 62, -46, -90, 50, 60, 20],
  shinji: [9, 0.62, -23, 0, 9, 9, 56, 0, 70, 80, -100, 40],
  arsen: [7, 0.7, -25, 0, 10, 9, 40, -28, -56, 74, 72, 40],
  sen: [5, 0.8, -18, 0, 9, 6, 18, -10, -26, 70, -20, 20],
  vesper: [7, 0.7, -24, 0, 10, 8, 40, -26, 52, 100, -56, 30],
});
export const GUARD = stand({
  ace: [-4, 0.82, -15, 0, 12, 0, 8, 16, 62, 116, 76, 98], // both fists before his face
  brick: [-4, 0.78, -17, 0, 14, 0, 14, 22, 92, 82, 104, 76], // two forearms like a wall
  zip: [-5, 0.52, -21, 0, 14, 0, 20, -6, 66, 100, 54, 70], // small, behind the blade
  volt: [-3, 1.28, -9, 14, 0, 10, -14, 4, -40, 40, 92, 4], // one open hand, and nothing gets past it
  comet: [-4, 0.8, -15, 0, 12, 0, -4, 8, 70, 70, 86, 34], // both palms out
  twine: [-6, 0.86, -11, 0, 10, 0, -14, 22, 118, 46, 60, 84], // a thread pulled tight between his hands
  kj: [-2, 0.96, -8, 0, 7, 0, -8, 8, -6, 14, 72, 92], // one forearm. That will do.
  jun: [-6, 0.64, -23, 0, 17, 0, 2, 4, 58, 104, 86, 46], // the dagger across, the palm behind it
  shinji: [-4, 0.72, -17, 0, 12, 0, 24, 30, 88, 106, 96, 100], // makes himself small and lets it rain
  arsen: [-3, 0.7, -21, 0, 16, 0, 12, -4, -70, 60, 88, 18], // behind his shield (see arsen.ts)
  sen: [-3, 0.8, -13, 0, 12, 0, 4, 4, -20, 66, 40, 60], // the scabbard will do
  vesper: [-5, 0.72, -20, 0, 14, 0, 2, 8, 46, 60, 58, 72], // the teeth of the blade before his face, one hand at the end of it
});
/** In the air, on the way up and on the way down. Both feet are off the ground, so these are plain poses. */
export const AIR: Record<string, [up: Pose, down: Pose]> = {
  ace: [[8, -112, 16, -86, 26, -18, 44, 66, 108], [-6, -126, 34, 122, 26, -30, 54, 36, 42]], // pushes himself off with both fists
  brick: [[18, -146, 14, 158, 12, -42, 88, 52, 112], [16, -98, 18, 100, 16, -44, 44, 50, 56]],
  zip: [[26, -142, 8, -128, 10, -34, 104, 74, 136], [44, -128, 10, -108, 12, -62, 72, 46, 104]], // folded up, arms behind him
  volt: [[0, -16, 8, 12, 10, -7, 4, 5, 9], [-8, -86, -8, 84, 10, -14, 14, 8, 22]], // straight as a bolt
  comet: [[12, -26, 34, 172, 4, -18, 16, 46, 102], [-10, -112, 14, 114, 12, -34, 26, 36, 18]], // one fist to the sky, then a star
  twine: [[-10, 146, 22, 164, 14, -12, 30, 18, 58], [2, 124, 34, 138, 30, -18, 34, 30, 52]], // somebody pulls him up, somebody lets him down
  kj: [[-2, 4, 104, -18, 118, -16, 34, 26, 58], [-8, -2, 104, -24, 118, -12, 16, 16, 26]], // does not even unfold his arms
  jun: [[24, -70, 84, 98, 26, -56, 86, 62, 116], [16, -104, 46, 112, 10, -52, 88, 56, 76]],
  shinji: [[30, -128, 28, -64, 48, -62, 72, 78, 124], [-10, -84, 44, 84, 40, -34, 60, 44, 68]],
  arsen: [[14, -96, 20, 128, 14, -48, 22, 68, 118], [2, -118, 22, 104, 22, -46, 74, 28, 20]], // a long step up, and down with open arms
  sen: [[6, -24, 68, -14, 20, -20, 40, 28, 60], [-4, -22, 66, 24, 24, -14, 20, 18, 26]],
  vesper: [[10, 50, 104, 96, 40, -34, 34, 52, 104], [-6, 56, 90, 70, 34, -44, 62, 26, 24]], // the strap in one hand
};
/** The fight is over, and this is how each of them takes it. */
export const CHEER: Record<string, Loop> = {
  ace: { frames: 60, keys: [[0, [0, 0.98, -9, 0, 11, 0, -8, -16, -40, 90, 172, 6]], [16, [0, 0.88, -9, 0, 11, 0, 0, -8, -30, 96, 150, 40]], [26, [0, 1.0, -9, 2, 11, 1, -12, -20, -44, 88, 178, 2]]] }, // the burning fist goes up
  brick: { frames: 64, keys: [[0, [0, 0.9, -17, 0, 17, 0, -10, -24, -30, 118, 60, 96]], [10, [0, 0.88, -17, 0, 17, 0, -8, -26, 30, 100, 90, 40]], [32, [0, 0.9, -17, 0, 17, 0, -12, -24, 32, 104, 60, 96]], [42, [0, 0.88, -17, 0, 17, 0, -8, -26, -40, 60, 34, 118]]] }, // beats his chest
  zip: { frames: 90, keys: [[0, [0, 0.98, -5, 0, 6, 0, -4, 2, 20, 118, 40, 112]], [45, [0, 0.99, -5, 0, 6, 0, -7, -3, 16, 120, 36, 116]]] }, // upright for once, arms crossed
  volt: { frames: 90, keys: [[0, [0, 1.5, -6, 25, 4, 20, -14, -26, -104, 10, 106, 10]], [45, [0, 1.62, -7, 30, 5, 23, -18, -30, -112, 8, 116, 8]]] }, // rises
  comet: { frames: 70, keys: [[0, [0, 0.96, -12, 0, 12, 0, -10, -26, -46, 98, 162, 6]], [35, [0, 1.0, -12, 1, 12, 1, -13, -30, -48, 96, 168, 0]]] }, // points at the sky he is from
  twine: { frames: 130, keys: [[0, [0, 0.98, -7, 0, 9, 0, 0, 8, -70, 50, 88, 40]], [34, [2, 0.86, -9, 0, 14, 0, 62, 22, -108, 30, 58, 100]], [74, [2, 0.86, -9, 0, 14, 0, 64, 24, -110, 30, 60, 98]], [104, [0, 0.99, -7, 0, 9, 0, -8, 0, -60, 50, 110, 40]]] }, // takes his bow
  kj: { frames: 160, keys: [[0, [0, 0.985, -6, 0, 7, 0, -4, 4, 6, 104, -16, 118]], [80, [-1, 0.99, -6, 0, 7, 0, -9, -6, 2, 106, -20, 120]]] }, // was that all?
  jun: { frames: 120, keys: [[0, [0, 0.97, -8, 0, 9, 0, 2, 10, 52, 86, 40, 84]], [60, [0, 0.98, -8, 0, 9, 0, 0, 14, 54, 88, 42, 86]]] }, // one hand seal, eyes closed
  shinji: { frames: 150, keys: [[0, [0, 0.94, -10, 0, 9, 0, 12, 22, -10, 14, 36, 84]], [75, [0, 0.96, -10, 0, 9, 0, 8, 26, -12, 16, 38, 88]]] }, // looks at his hand
  arsen: { frames: 150, keys: [[0, [-2, 0.985, -12, 0, 12, 0, 3, 16, 24, 44, 34, 28]], [75, [-2, 0.995, -12, 0, 12, 0, 1, 20, 24, 44, 34, 28]]] }, // both hands on the pommel of the greatsword
  sen: { frames: 200, keys: [[0, [0, 0.985, -5, 0, 6, 0, 8, 22, -21, 67, 5, 14]], [100, [0, 0.99, -5, 0, 6, 0, 6, 20, -20, 66, 4, 15]]] }, // a small bow
  vesper: { frames: 120, keys: [[0, [0, 0.97, -8, 0, 10, 0, -10, -22, 46, 108, 166, 8]], [40, [0, 0.88, -9, 0, 11, 0, 6, 6, 46, 108, 118, 60]], [56, [0, 0.88, -9, 0, 11, 0, 6, 8, 46, 108, 116, 62]], [84, [0, 0.98, -8, 0, 10, 0, -12, -24, 46, 108, 168, 6]]] }, // rings it: that is all for today
};
/** Where a standing fighter is after `t` frames of it. */
export function idleAt(id: string, t: number): Pose {
  const all = FIDGET[id], wait = 330, turn = 520, base = round(IDLE[id], t), late = t - wait;
  if (late < 0) return posed(BODY[id], base);
  const which = all[Math.floor(late / turn) % all.length], at = late % turn;
  if (at >= which.frames) return posed(BODY[id], base);
  const keys: [number, Stand][] = [[0, base], ...which.keys, [which.frames, base]];
  let i = 0;
  while (keys[i + 1][0] <= at) i++;
  const k = (at - keys[i][0]) / (keys[i + 1][0] - keys[i][0]);
  return posed(BODY[id], between(keys[i][1], keys[i + 1][1], k * k * (3 - 2 * k)));
}
/** Frames into the current fidget, or -1; `n` is which one. */
export function fidgeting(id: string, t: number): [at: number, n: number] {
  const all = FIDGET[id], late = t - 330;
  if (late < 0) return [-1, 0];
  const n = Math.floor(late / 520) % all.length, at = late % 520;
  return at < all[n].frames ? [at, n] : [-1, 0];
}
export const cheerAt = (id: string, t: number): Pose => posed(BODY[id], round(CHEER[id], t));
