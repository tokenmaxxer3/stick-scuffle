// Sen himself, as his cutscene draws him: the sword goes where his hands and hips are. What it looks like is in ../sen.ts.
import { TAU, type Ctx } from '../paint';
import type { Pt } from '../kj';
import { gaze, HILT, INKY, LONG, NIGHT, DEEP, RIM, ribbon, scabbard, sword, type Gaze } from '../sen';
import type { Draw } from './drawn';
import { fist, frame, grab, loose, man, N, type Flesh, type Tone, type Way } from './near';

const RAD = Math.PI / 180;
export const near: Tone = { color: NIGHT, shade: DEEP, light: RIM, line: INKY }, far: Tone = { color: '#101238', shade: '#06071d', light: '#3b6f86', line: INKY };
const tone = (color: string): Tone => ({ color, shade: color, light: color, line: color });
export interface Him {
  rot?: number; time?: number; wind?: Pt; flat?: string;
  /** Where the mouth of the scabbard is, from his hip, and where the grip points. */ sheath?: [x: number, y: number, ang: number];
  /** How far the sword is out of it, 0 to 1; or at which angle he has it in his hand, 0 ahead and 90 up. */ out?: number; ang?: number;
  /** His hands go where they belong: this one on the grip, the other one at the mouth of the scabbard. */ grip?: boolean; steady?: boolean;
  lit?: number; eyes?: Partial<Gaze>; /** The color of the light on him, instead of dawn; and all around his edge, where it is dark. */ rim?: string; halo?: string;
  /** The sword stands behind the hand along the other side: an underhand grip. */ under?: boolean;
}
/** Puts the palm of a hand on a place: the elbow finds its own. */
function hold(d: number[], i: 6 | 9, [x, y]: Pt) { for (let n = 0; n < 4; n++) { const p = frame(d)[i === 6 ? 'p1' : 'p2']; d[i] += x - p[0]; d[i + 1] += y - p[1]; } }
/** Everything about him that depends on the drawing: where the scabbard and the grip are. */
function gear(d: Draw, o: Him) {
  const D = [...d], [mx, my, a] = o.sheath ?? [11, 4, 14], J = frame(D), mouth: Pt = [J.hip[0] + mx, J.hip[1] + my], ca = Math.cos(a * RAD), sa = Math.sin(a * RAD), along = (l: number): Pt => [mouth[0] + ca * l, mouth[1] + sa * l];
  const pull = (o.out ?? 0) * LONG;
  if (o.steady) hold(D, 9, along(-5));
  if (o.grip) hold(D, 6, along(pull + 10));
  const inHand = o.ang !== undefined, p = frame(D).p1, b = inHand ? o.ang! : a + 180, guard: Pt = inHand ? [p[0] + Math.cos(b * RAD) * 9, p[1] + Math.sin(b * RAD) * 9] : along(pull);
  return { D, mouth, a, b, guard, end: [guard[0] - Math.cos(b * RAD) * HILT, guard[1] - Math.sin(b * RAD) * HILT] as Pt };
}
/** From somebody's own units to the picture. */
export const onto = ([px, py]: Pt, x: number, y: number, s: number, way: number, rot = 0): Pt => { const a = px * s * way, b = (45 - py) * s; return [x + a * Math.cos(rot) - b * Math.sin(rot), y - 45 * s + a * Math.sin(rot) + b * Math.cos(rot)]; };
/** Him at (x, y), `s` pixels to a unit, 100 units tall, like `man`. */
export function sen(c: Ctx, d: Draw, x: number, y: number, s: number, way: number, o: Him = {}) {
  const { rot = 0, flat, time = 0, wind = [0, 0] } = o, g = gear(d, o), inHand = o.ang !== undefined;
  const k: Flesh = flat ? { near: tone(flat), far: tone(flat), flat, head: (q) => { q.fillStyle = flat; q.beginPath(); q.arc(0, 0, 1.03, 0, TAU); q.fill(); } } : { near: o.rim ? { ...near, light: o.rim } : near, far, head: (q) => gaze(q, 0, 0, 1, { yaw: 32, ...o.eyes }, o.rim) };
  const put = (only: Way['only']) => man(c, g.D, x, y, s, way, k, { rot, only, line: 1.1 });
  const inside = ([px, py]: Pt, ang: number, draw: () => void) => { c.save(); c.translate(x, y - 45 * s); c.rotate(rot); c.scale(s * way, s); c.translate(px, 45 - py); c.rotate(-ang * RAD); draw(); c.restore(); };
  const steel = () => inside(g.guard, g.b, () => { if (o.under) c.scale(1, -1); sword(c, o.lit ?? 1, { flat }); }); // it is worn with its edge up
  if (o.halo) { const O = { ...o, halo: undefined, flat: o.halo }; for (const [dx, dy] of [[-0.9 * way, -1.3], [0.3 * way, -1.1]]) sen(c, d, x + dx * s, y + dy * s, s, way, O); }
  put('back');
  if (!inHand) steel();
  inside(g.mouth, g.a, () => scabbard(c, flat));
  put('middle');
  if (inHand) steel();
  ribbon(c, onto(g.end, x, y, s, way, rot), s, time, [wind[0] * way, wind[1]], flat);
  put('front');
}
/** A place on the sword in his hand, `dist` from the guard; or his palm. */
export const tip = (d: Draw, o: Him, x: number, y: number, s: number, way: number, dist = LONG): Pt => { const g = gear(d, o); return onto([g.guard[0] + Math.cos(g.b * RAD) * dist, g.guard[1] + Math.sin(g.b * RAD) * dist], x, y, s, way, o.rot); };

/** His drawings. He faces right. */
export const SEN = {
  rest: N([0, 83], [0, 52], 0.08, 0.02, [5, 49, -0.8], loose(), [12, 54, -0.45], grab(), [6, 0, 0.5], [-7, 0, 0.6]),
  // They come, and he isn't there.
  duck: N([16, 46], [-10, 32], 0, 0.8, [6, 24, -1], loose(), [2, 32, -0.4], grab(), [18, 0, 1.2], [-32, 0, 1]),
  past: N([10, 77], [-2, 48], 0.1, 0.1, [-4, 44, -1], loose(), [10, 50, -0.45], grab(), [20, 0, 0.7], [-20, 2, 0.6]),
  turn: N([-3, 81], [0, 50], 0.08, 0.05, [2, 48, -0.9], loose(), [10, 52, -0.45], grab(), [9, 0, 0.6], [-10, 0, 0.6]),
  bow: N([26, 53], [-6, 42], -0.1, 0.45, [12, 34, -0.9], loose(), [8, 42, -0.4], grab(), [15, 0, 0.9], [-16, 0, 0.7]),
  jab: N([-9, 81], [0, 49], 0.25, 0.1, [6, 50, -0.8], loose(), [4, 50, -0.45], grab(), [12, 0, 0.8], [-14, 0, 0.5]),
  // Now.
  ready: N([15, 62], [-8, 40], -0.36, 0.3, [18, 44, -1], fist(), [2, 42, -0.4], grab(), [22, 0, 1], [-32, 0, 0.9]),
  low: N([22, 52], [-10, 33], -0.62, 0.4, [18, 38, -1], fist(), [-2, 36, -0.35], grab(), [26, 0, 1.1], [-42, 0, 0.9]),
  drawn: N([20, 60], [-7, 38], -0.62, -0.1, [55, 50, 0.15], fist(), [-18, 48, -1], grab(), [30, 0, 1], [-54, 0, 0.3]),
  after: N([18, 59], [-7, 37], -0.3, 0.15, [52, 44, 0.2], fist(), [-16, 46, -1], grab(), [28, 0, 1], [-52, 0, 0.35]),
  walk1: N([3, 82], [0, 50.5], 0.14, 0.05, [10, 48, -0.8], loose(), [10, 53, -0.45], grab(), [-15, 3, 0.7], [15, 0, 0.4]),
  walk2: N([3, 83.5], [1, 52], 0.14, 0.05, [4, 48, -0.8], loose(), [11, 54, -0.45], grab(), [1, 0, 0.5], [2, 8, 1]),
  walk3: N([3, 82], [0, 50.5], 0.14, 0.05, [-4, 49, -0.8], loose(), [12, 53, -0.45], grab(), [15, 0, 0.4], [-15, 3, 0.7]),
};
/** Whoever it is done to, with the hands they need for it. */
export const foe = (d: Draw, a = fist(), b = fist()): Draw => [...d.slice(0, 18), ...a, ...b];
