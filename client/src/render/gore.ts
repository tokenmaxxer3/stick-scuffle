// Blood, smoke and what comes off. Blood is dark, thin and fast: it leaves in a mist and in loops that open, tear and fall as drops.
// Every drawing of it is painted once and stamped, so a room full of it costs next to nothing.
import { tube } from './kj';
import { canvas, hash, once, TAU, type Ctx } from './paint';

/** From the thickest to the thinnest. There is no line around it and no shine on it. */
export const BLOOD = ['#6a0710', '#8c0c17', '#b0131f'];
export const EDGE = '#2b030a', DARK = '#6a0710', FRESH = '#a50f1b';

/** A splat: a round puddle with arms that end in beads. Smooth all the way around. */
export function splatPath(p: Path2D, x: number, y: number, r: number, seed: number, arms = 8, squash = 1) {
  const pts: [number, number][] = [], at = (a: number, d: number) => pts.push([x + Math.cos(a) * d, y + Math.sin(a) * d * squash]);
  for (let i = 0; i < arms; i++) {
    const a = ((i + 0.7 * (hash(seed + i) - 0.5)) / arms) * TAU, l = r * (1.05 + 1.05 * hash(seed + i * 3) ** 1.7), w = (0.2 + 0.12 * hash(seed + i * 5)) * (r / l), gap = Math.PI / arms;
    at(a - gap, r * (0.66 + 0.14 * hash(seed + i * 7))); at(a - w * 0.9, r * 0.92); at(a - w * 0.62, l * 0.84); at(a - w * 0.8, l * 1.02); at(a, l * 1.14); at(a + w * 0.8, l * 1.02); at(a + w * 0.62, l * 0.84); at(a + w * 0.9, r * 0.92);
  }
  const n = pts.length;
  p.moveTo((pts[n - 1][0] + pts[0][0]) / 2, (pts[n - 1][1] + pts[0][1]) / 2);
  pts.forEach((q, i) => { const o = pts[(i + 1) % n]; p.quadraticCurveTo(q[0], q[1], (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); });
  p.closePath();
}
/** Something that runs down and hangs there in a bead: from (x, y), `l` long and `w` wide. */
export function drip(p: Path2D, x: number, y: number, w: number, l: number) {
  const h = w * 0.62, b = w * 0.78, end = y + l;
  p.moveTo(x - w * 1.5, y); p.quadraticCurveTo(x - h, y + w * 0.4, x - h * 0.8, y + Math.min(l * 0.4, w * 2.4));
  p.lineTo(x - h * 0.7, end - b * 1.2); p.quadraticCurveTo(x - b, end - b * 0.7, x - b, end); p.arc(x, end, b, Math.PI, 0, true); p.quadraticCurveTo(x + b, end - b * 0.7, x + h * 0.7, end - b * 1.2);
  p.lineTo(x + h * 0.8, y + Math.min(l * 0.4, w * 2.4)); p.quadraticCurveTo(x + h, y + w * 0.4, x + w * 1.5, y);
  p.closePath();
}
/** A small one on somebody, with a bead that runs down from it. */
export function splat(c: Ctx, x: number, y: number, r: number, seed: number, run: number) {
  const w = r * 0.42;
  c.fillStyle = DARK;
  c.beginPath(); c.ellipse(x, y, r * 1.18, r * 0.98, hash(seed) * 3, 0, TAU); c.fill();
  c.fillRect(x - w, y, w * 2, run); c.beginPath(); c.arc(x, y + run, w * 1.35, 0, TAU); c.fill();
  c.fillStyle = FRESH;
  c.beginPath(); c.ellipse(x - r * 0.1, y - r * 0.12, r * 0.92, r * 0.74, hash(seed) * 3, 0, TAU); c.fill();
  c.fillRect(x - w * 0.6, y, w, run); c.beginPath(); c.arc(x - w * 0.1, y + run - w * 0.1, w * 0.95, 0, TAU); c.fill();
}
/** A cut that bleeds: `w` wide, running down `l`, in two or three beads of different length. */
export function gash(c: Ctx, x: number, y: number, w: number, l: number, seed: number) {
  for (const [ink, k] of [[DARK, 1], [FRESH, 0.66]] as const) {
    const p = new Path2D();
    for (const [i, far] of [1, 0.52, 0.34].entries()) drip(p, x + [0, -0.95, 0.9][i] * w * (0.8 + 0.4 * hash(seed + i)), y, w * [0.5, 0.36, 0.32][i] * k, l * far * (0.85 + 0.3 * hash(seed + i * 3)));
    c.fillStyle = ink; c.fill(p);
    const q = new Path2D(); splatPath(q, x, y, w * 0.92 * k, seed, 7, 0.6); c.fill(q);
  }
}

// ---------- in the air ----------

/** Random, but without jumps: `x` may be any number, the same seed gives the same line. */
const drift = (seed: number, x: number) => { const i = Math.floor(x), k = x - i, q = k * k * (3 - 2 * k); return hash(seed + i) * (1 - q) + hash(seed + i + 1) * q; };
/** A red haze, thickest in the middle. */
function mist(c: Ctx, x: number, y: number, rx: number, ry: number, a: number) {
  c.save(); c.translate(x, y); c.scale(rx, ry);
  const g = c.createRadialGradient(0, 0, 0, 0, 0, 1);
  for (const [q, k] of [[0, 1], [0.35, 0.72], [0.7, 0.22], [1, 0]]) g.addColorStop(q, `rgba(150,10,20,${a * k})`);
  c.fillStyle = g; c.beginPath(); c.arc(0, 0, 1, 0, TAU); c.fill();
  c.restore();
}
/** A drop, `long` times as long as it is wide, lying along `ang`. */
const drop = (p: Path2D, x: number, y: number, r: number, ang = 0, long = 1) => { p.moveTo(x + Math.cos(ang) * r * long, y + Math.sin(ang) * r * long); p.ellipse(x, y, r * long, r, ang, 0, TAU); };
/** A blot: a short stroke of a wet brush through (x, y), `l` long and `w` thick, never twice the same. */
function blotch(p: Path2D, x: number, y: number, ang: number, l: number, w: number, seed: number) {
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)];
  p.addPath(tube([-1, -0.3, 0.35, 1].map((u, j) => { const v = (hash(seed + j * 3) - 0.5) * l * 0.34; return [x + ca * u * l * 0.5 - sa * v, y + sa * u * l * 0.5 + ca * v, Math.max(0.6, w * [0.3, 1, 0.75, 0.25][j] * (0.6 + 0.8 * hash(seed + j * 5)))]; }), 4));
}

/** How many drawings there are of one, and how many different ones. */
const DRAWINGS = 8, KINDS = 4;
/**
 * Drawing by drawing, how blood leaves a body toward +x, from (40, 180) in a 480x360 picture. `k` is how far along it is.
 * First a scribble and a mist. Then sheets of it swing out in loops, thick where they turn. They get thin, tear, and the beads fly on.
 */
function spill(c: Ctx, seed: number, k: number) {
  const h = (n: number) => hash(seed * 31 + n), far = 1 - (1 - k) ** 2.8;
  if (k < 0.8) { mist(c, 50 + 130 * far, 176, 60 + 150 * far, 46 + 84 * far, 0.62 * (1 - k / 0.8)); mist(c, 44 + 60 * far, 180, 50 + 40 * far, 44 + 30 * far, 0.5 * (1 - k / 0.8)); }
  const loops = [0, 1, 2, 3].map((i) => {
    const a = ([-0.5, 0.26, -0.08, 0.8][i] + (h(i * 7) - 0.5) * 0.5) * (seed % 2 ? 1 : -1), reach = [330, 270, 400, 170][i] * (0.74 + 0.36 * h(i * 7 + 1)) * (0.42 + 0.58 * far), wide = reach * [0.34, 0.2, 0.09, 0.36][i] * (0.7 + 0.7 * h(i * 7 + 2)), lean = (h(i * 7 + 3) - 0.5) * 2.2;
    const x0 = 40 + 26 * h(i * 7 + 5), y0 = 180 + 44 * (h(i * 7 + 6) - 0.5), top = 0.34 + 0.32 * h(i * 7 + 8), kink = seed * 13 + i * 50;
    return (u: number, on = 0): [number, number] => { // out along one side, back along the other; it turns early or late, and never evenly
      const v = u < top ? (u / top) * 0.5 : 0.5 + ((u - top) / (1 - top)) * 0.5, q = Math.sin(Math.PI * v), d = reach * q ** 0.9 * (0.86 + 0.3 * drift(kink, u * 7)) * (1 + on), off = wide * Math.sin(TAU * v) * (0.4 + 1.2 * drift(kink + 20, u * 5)), an = a + lean * q * q * 0.5;
      return [x0 + Math.cos(an) * d - Math.sin(an) * off, y0 + Math.sin(an) * d * 0.72 + Math.cos(an) * off * 0.84 + 34 * k * k * q];
    };
  });
  const N = 60, thick = new Path2D(), thin = new Path2D();
  loops.forEach((at, i) => {
    if (k < 0.5) { const p = new Path2D(); for (let j = 0; j <= N; j++) p.lineTo(...at(j / N)); p.closePath(); c.fillStyle = `rgba(104,6,14,${0.34 * (1 - k * 2)})`; c.fill(p); }
    const w = [17, 12, 9, 8][i] * (0.75 + 0.5 * h(i * 7 + 4)) * (1 - 0.8 * k ** 0.8);
    let run: number[][] = [];
    const end = () => { if (run.length > 2) { thick.addPath(tube(run, 2)); thin.addPath(tube(run.map(([x, y, q]) => [x + 1.5, y + 1, q * 1.9 + 3.4]), 2)); } run = []; };
    for (let j = 0; j <= N; j++) {
      const u = j / N, s = Math.sin(Math.PI * u), here = drift(seed + i * 90, u * 15);
      if (s < 0.22 + (k - 0.1) * 0.9 || here < (k - 0.2) * 1.15) end(); // it lets go of the body, and it tears
      else run.push([...at(u), Math.max(0.7, w * (0.3 + 0.7 * s * s) * (0.35 + 1.1 * drift(seed + i * 40, u * 8)))]);
    }
    end();
  });
  c.fillStyle = `rgba(140,14,22,${0.42 * (1 - k * 0.7)})`; c.fill(thin);
  c.fillStyle = BLOOD[0]; c.fill(thick);
  const dark = new Path2D(), light = new Path2D();
  if (k < 0.62) for (let i = 0; i < 64; i++) { // where it comes from: blots and dashes, all over each other
    const a = (h(i + 200) + h(i + 230) - 1) * 1.8, from = (6 + 84 * h(i + 260) ** 1.3) * (0.7 + 1.5 * far * h(i + 270)), q = 1 - k * 1.5, x = 40 + Math.cos(a) * from, y = 180 + Math.sin(a) * from * 0.9;
    blotch(i % 5 ? dark : light, x, y, a * 0.6 + (h(i + 290) - 0.5) * 1.5, 7 + 34 * h(i + 320) ** 1.8, (3 + 10 * h(i + 350) ** 1.8) * q, seed * 7 + i);
  }
  for (let i = 0; i < 120; i++) { // what tears off the loops, and what never was part of one
    if (h(i + 400) * 0.55 > k + 0.12) continue;
    const u = 0.12 + 0.76 * h(i + 500), [x, y] = loops[i % 4](u, (0.06 + 0.5 * h(i + 600) ** 2) * far), r = (0.9 + 5 * h(i + 700) ** 4) * (1 - 0.35 * k);
    drop(i % 5 ? dark : light, x + (h(i + 800) - 0.5) * 46 * (0.3 + k), y + (h(i + 900) - 0.5) * 60 * (0.3 + k) + 46 * k * k * h(i + 950), r, (h(i + 1000) - 0.5) * 2.4, 1 + 1.3 * h(i + 1100) * (1 - k * 0.6));
  }
  for (let i = 0; i < 2; i++) { const a = (h(i + 60) - 0.6) * 1.3, d = (120 + 210 * h(i + 64)) * (0.3 + 0.9 * far); if (k > 0.06) drop(i ? light : dark, 40 + Math.cos(a) * d, 180 + Math.sin(a) * d * 0.8 + 40 * k * k, 7 + 5 * h(i + 68), 0.4, 1.08); } // the heavy ones
  c.fillStyle = BLOOD[1]; c.fill(light); c.fillStyle = BLOOD[0]; c.fill(dark);
  if (k > 0.1 && k < 0.9) for (let i = 0; i < 5; i++) { // threads of it, thin as a hair
    const [x, y] = loops[i % 4](0.3 + 0.4 * h(i + 1200), 0.12 * i * far), a = h(i + 1210) * TAU, pts: number[][] = [];
    for (let j = 0; j < 5; j++) pts.push([x + Math.cos(a) * j * 7 + (h(i * 5 + j + 1300) - 0.5) * 15, y + Math.sin(a) * j * 6 + (h(i * 5 + j + 1400) - 0.5) * 15, [0.6, 2, 1.5, 2.1, 0.5][j]]);
    c.fill(tube(pts, 4));
  }
}
/** All of them: `GUSH[kind * DRAWINGS + drawing]`. */
export const GUSH = Array.from({ length: KINDS * DRAWINGS }, (_, n) => once(() => {
  const [cv, c] = canvas(480, 360);
  spill(c, Math.floor(n / DRAWINGS) + 1, (n % DRAWINGS) / (DRAWINGS - 0.6));
  return cv;
}));
/** One of them at (x, y) along `ang`, `size` long; `k` 0..1 from the blow to the last drop. */
export function gush(c: Ctx, x: number, y: number, ang: number, size: number, k: number, seed: number) {
  if (k < 0 || k >= 1) return;
  const was = c.globalAlpha, s = size / 330;
  c.save();
  c.globalAlpha = was * Math.min(1, (1 - k) * 4);
  c.translate(x, y + size * 0.3 * k * k);
  c.rotate(ang);
  c.scale(s, s * (seed % 8 < 4 ? 1 : -1));
  c.drawImage(GUSH[(seed % KINDS) * DRAWINGS + Math.floor(k * DRAWINGS)](), -40, -180);
  c.restore();
}

// ---------- where it lands ----------

/** What it leaves on the ground, seen from the side: hundreds of flat specks that run together in the middle, and what runs down the front. 160x120, the edge at y = 22. */
export const POOL = [0, 1, 2, 3, 4].map((n) => once(() => {
  const [cv, c] = canvas(160, 120), seed = n * 53 + 2, p = new Path2D(), lit = new Path2D();
  for (let i = 0; i < 230; i++) {
    const q = hash(seed + i) + hash(seed + i + 300) + hash(seed + i + 600) - 1.5, x = 80 + q * 52, v = hash(seed + i + 900) - 0.5, near = 1 - Math.min(1, Math.abs(q) / 1.5);
    drop(i % 6 ? p : lit, Math.max(5, Math.min(155, x)), 16 + v * 17 * (0.4 + 0.6 * near), 0.5 + 1.5 * hash(seed + i + 1200) * (0.5 + near), 0, 1.6 + 2.6 * hash(seed + i + 1500) * (0.4 + near));
  }
  for (let i = 0; i < 4; i++) { const x = 40 + 26 * i + 16 * (hash(seed + i * 3) - 0.5), l = 14 + 66 * hash(seed + i * 7) ** 1.5; p.addPath(tube([[x, 18, 5], [x, 18 + l * 0.3, 2.6], [x + 0.6, 18 + l * 0.8, 1.7], [x + 0.4, 18 + l, 3.4]], 5)); }
  c.fillStyle = BLOOD[1]; c.fill(lit); c.fillStyle = BLOOD[0]; c.fill(p);
  return cv;
}));
/** A splash on the glass between you and them. 256x256. */
export const SPLASH = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(256, 256), seed = n * 71 + 9, h = (i: number) => hash(seed + i), dark = new Path2D(), light = new Path2D();
  mist(c, 128, 112, 118, 104, 0.6);
  for (let i = 0; i < 74; i++) { const a = h(i) * TAU, d = 58 * h(i + 50) ** 0.8; blotch(i % 5 ? dark : light, 128 + Math.cos(a) * d, 106 + Math.sin(a) * d * 0.72, a + (h(i + 100) - 0.5) * 1.4, 12 + 46 * h(i + 150) ** 1.8, 6 + 22 * (1 - d / 60) * h(i + 200), seed + i * 9); }
  for (let i = 0; i < 80; i++) { const a = h(i + 300) * TAU, d = 24 + 98 * h(i + 400) ** 0.8; drop(i % 5 ? dark : light, 128 + Math.cos(a) * d, 110 + Math.sin(a) * d * 0.88, 0.8 + 5.2 * h(i + 500) ** 3.4, a, 1 + 1.4 * h(i + 600)); }
  for (let i = 0; i < 3; i++) { const x = 100 + 28 * i + 14 * (h(i + 700) - 0.5), l = 40 + 84 * h(i + 710) ** 1.3; dark.addPath(tube([[x, 116, 9], [x, 116 + l * 0.3, 4.4], [x + 1, 116 + l * 0.85, 2.6], [x + 1, 116 + l, 5]], 5)); }
  for (const [i, th] of [[0, 5], [1, 3.4]]) { const a0 = h(i + 720) * TAU, pts: number[][] = []; for (let j = 0; j <= 9; j++) { const a = a0 + j * 0.27, d = 74 + 18 * h(i * 20 + j + 730); pts.push([128 + Math.cos(a) * d, 110 + Math.sin(a) * d * 0.86, th * Math.sin((Math.PI * (j + 0.4)) / 9.8)]); } dark.addPath(tube(pts, 4)); }
  c.fillStyle = BLOOD[1]; c.fill(light); c.fillStyle = BLOOD[0]; c.fill(dark);
  return cv;
}));

/** Something that was part of somebody: a bone with meat around it. `r` across, turned by `ang`. */
export function gib(c: Ctx, x: number, y: number, r: number, ang: number, seed: number, skin: string) {
  c.save();
  c.translate(x, y); c.rotate(ang);
  const l = r * (1.5 + hash(seed)), line = Math.max(1, r * 0.2), bone = new Path2D(), meat = new Path2D(), hide = new Path2D();
  bone.rect(-l, -r * 0.2, l, r * 0.4); for (const s of [-1, 1]) { bone.moveTo(-l + r * 0.24, s * r * 0.24); bone.arc(-l, s * r * 0.24, r * 0.3, 0, TAU); }
  splatPath(meat, -r * 0.1, 0, r * 0.72, seed, 6);
  hide.ellipse(r * 0.42, 0, r * 0.72, r * 0.6, 0, 0, TAU);
  c.lineJoin = 'round'; c.strokeStyle = EDGE; c.lineWidth = line * 2;
  c.stroke(bone); c.stroke(meat); c.stroke(hide);
  c.fillStyle = '#fff1dc'; c.fill(bone); c.fillStyle = skin; c.fill(hide); c.fillStyle = DARK; c.fill(meat);
  c.scale(0.76, 0.76); c.translate(-r * 0.08, -r * 0.1); c.fillStyle = FRESH; c.fill(meat);
  c.restore();
}

/** Smoke in a cartoon: heaps of balls with one light on them. [in the shade, itself, where the light is]. 128x128 each, three shapes. */
const TONES = { soot: ['#120e13', '#352d38', '#5c5160'], dust: ['#5a4433', '#a98a68', '#dcc39c'], ash: ['#3b3a48', '#8d8b9c', '#cfcddb'], steam: ['#8fa3b8', '#dbe6f0', '#ffffff'], earth: ['#33231b', '#6a4e3d', '#9c7a5e'] } as const;
export type Smoke = keyof typeof TONES;
const clouds = new Map<string, HTMLCanvasElement>();
export function cloud(kind: Smoke, n: number): HTMLCanvasElement {
  const key = `${kind} ${n % 3}`;
  let cv = clouds.get(key);
  if (cv) return cv;
  const [made, c] = canvas(128, 128), seed = (n % 3) * 41 + 3;
  const heap = (k: number, dx: number, dy: number) => { const p = new Path2D(); for (let i = 0; i < 9; i++) { const a = (i / 8) * TAU + hash(seed + i) * 0.6, d = i ? 25 + 7 * hash(seed + i * 3) : 0, r = (i ? 13 + 9 * hash(seed + i * 5) : 28) * k, x = 64 + Math.cos(a) * d + dx, y = 66 + Math.sin(a) * d * 0.86 + dy; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); } return p; };
  TONES[kind].forEach((tone, k) => { c.fillStyle = tone; if (k) c.clip(heap(1, -3 * k, -4 * k)); c.fill(heap([1, 0.9, 0.7][k], -4 * k, -8 * k)); });
  clouds.set(key, (cv = made));
  return cv;
}
