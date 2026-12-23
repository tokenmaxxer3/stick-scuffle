// What the big cutscenes are staged with: the camera, the ground, dust, somebody's joints, and somebody up close.
import { ROSTER } from '../../sim/characters';
import { trunk, type Face } from '../bust';
import { clamp, H, out, paintOf, spray, W, type Who } from '../cinema';
import { solvePose } from '../figure';
import { cloud, GUSH, type Smoke } from '../gore';
import type { Pt } from '../kj';
import { torso } from '../looks';
import { canvas, hash, TAU, type Ctx } from '../paint';
import { colorsOf, head } from '../portrait';
import type { Pose } from '../poses';

/** Where feet are, in the wide shots, and where somebody's middle has to be for that at `s` pixels to a unit. */
export const G = 292, on = (s: number) => G - 30 * s;

const made = new Map<string, HTMLCanvasElement>();
/** Skin and muscle take a while to paint, so each piece of somebody is painted once, `res` times as fine, and kept while there is room. */
export function stamp(key: string, w: number, h: number, res: number, paint: (c: Ctx) => void): HTMLCanvasElement {
  let cv = made.get(key);
  if (!cv) {
    if (made.size >= 8) made.delete(made.keys().next().value!);
    const [was, c] = canvas(w * res, h * res);
    c.scale(res, res); paint(c); made.set(key, (cv = was));
  }
  return cv;
}

/** The camera: looking at (x, y) from `z` times as close. */
export const look = (c: Ctx, x: number, y: number, z: number, roll = 0) => { c.translate(W / 2, H / 2); c.rotate(roll); c.scale(z, z); c.translate(-x, -y); };
export const shade = (c: Ctx, x: number, w: number, y = G + 3, a = 0.42) => { c.fillStyle = `rgba(10,3,0,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.15, 0, 0, TAU); c.fill(); };
export const smoke = (c: Ctx, kind: Smoke, x: number, y: number, r: number, a: number, n: number) => { const was = c.globalAlpha; c.globalAlpha = was * clamp(a); c.drawImage(cloud(kind, n), x - r, y - r, r * 2, r * 2); c.globalAlpha = was; };
/** Sand thrown up around (x, y): `k` 0..1. */
export const burst = (c: Ctx, x: number, y: number, wide: number, k: number, seed: number, n = 16, kind: Smoke = 'dust', chips = '#3a2414') => { for (let i = 0; i < n; i++) { const s = hash(seed + i) * 2 - 1; smoke(c, kind, x + s * wide * (0.25 + out(k)), y - 16 - hash(seed + i + 9) * wide * 0.5 * out(k), wide * (0.16 + 0.24 * hash(seed + i + 5)) * (0.5 + k), (1 - k) * 1.5, i); } spray(c, x, y, -Math.PI / 2, 1.5, wide * 1.3, 18, seed, k, chips, 7); };

/** Where joint `j` of somebody is. */
export const joint = (w: Who, pose: Pose, j: number, x: number, y: number, s: number, way: number, rot = 0): Pt => { const [px, py] = solvePose(pose, ROSTER[w.char].body, true)[j], [a, b] = [px * way * s, (30 - py) * s]; return [x + a * Math.cos(rot) - b * Math.sin(rot), y + a * Math.sin(rot) + b * Math.cos(rot)]; };
/** Where somebody's middle has to be for the place between joints `i` and `j` to be at `p`. */
export const onto = (w: Who, pose: Pose, i: number, j: number, p: Pt, s: number, way: number, rot = 0): Pt => { const [a, b] = [joint(w, pose, i, 0, 0, s, way, rot), joint(w, pose, j, 0, 0, s, way, rot)]; return [p[0] - (a[0] + b[0]) / 2, p[1] - (a[1] + b[1]) / 2]; };

/** Folded over a fist, high off the ground; and doubled up with the breath gone. */
export const FOLDED: Pose = [44, 66, 44, 88, 30, 82, 12, 66, 26], CHOKE: Pose = [52, 40, 70, 58, 90, 10, 30, 40, 60], CRAWL: Pose = [84, 70, 10, 96, 20, 20, 110, 70, 140];

/** Neck, shoulders and head of somebody, the head around (x, y), `s` 1 for a radius of 100. */
export function bust(c: Ctx, w: Who, x: number, y: number, s: number, mood: Face, roll = 0, k = paintOf(w), eyes = 1, wide = 1.06) {
  c.save(); c.translate(x, y); c.scale(s, s); c.translate(-334, -236);
  if (!torso(c, ROSTER[w.char].id, k, wide / 1.06)) trunk(c, k, wide);
  head(c, w.char, 334, 236, 101, k, colorsOf(w.char)[1], mood, roll, false, eyes);
  c.restore();
}
/** Smoke and blood, to be painted before they are needed. */
export const PUFFS: (() => unknown)[] = [...[0, 1, 2, 3, 4, 5].map((n) => () => cloud('dust', n)), ...GUSH];
