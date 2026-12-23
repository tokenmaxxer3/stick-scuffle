// Blood, smoke and what comes off: cartoon ink, all of it. Thick lines, two flat reds and a wet shine.
// Everything big is painted once and stamped, so a room full of it costs next to nothing.
import { tube } from './kj';
import { canvas, hash, once, TAU, type Ctx } from './paint';

export const BLOOD = ['#d8142c', '#a30a1e', '#f0283c'];
export const EDGE = '#2b030a', DARK = '#8c0818', FRESH = '#dc162e', WET = '#ff6b74';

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
/** Paints a shape the way all blood here is painted: ink, the dark side, the bright side and what shines. `make` gets how much thinner it is drawn. */
function wet(c: Ctx, line: number, make: (thin: number) => Path2D, off = line * 0.6) {
  const p = make(0);
  c.lineJoin = c.lineCap = 'round';
  if (line) { c.strokeStyle = EDGE; c.lineWidth = line * 2; c.stroke(p); }
  c.fillStyle = DARK; c.fill(p);
  c.save(); c.clip(p); c.translate(-off * 0.5, -off); c.fillStyle = FRESH; c.fill(make(off * 0.7)); c.restore();
}
const shine = (c: Ctx, w: number, ...pts: [number, number][]) => { c.strokeStyle = '#ffd6d6'; c.lineWidth = w; c.lineCap = 'round'; c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.stroke(); };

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

/** Blood leaving a body toward +x: ropes of it that end in heavy beads, and the drops that got away. From (40, 192) in a 512x384 picture. */
export const GUSH = [0, 1, 2, 3].map((n) => once(() => {
  const [cv, c] = canvas(512, 384), seed = n * 97 + 5, lights: [number, number][][] = [];
  const rope = (i: number, thin: number) => {
    const a = (hash(seed + i * 3) + hash(seed + i * 3 + 1) - 1) * 0.92, l = 110 + 290 * hash(seed + i * 3 + 2) ** 1.2, w = 9 + 15 * hash(seed + i * 5) ** 1.6, bend = (hash(seed + i * 7) - 0.5) * 0.9, pts: number[][] = [];
    for (let j = 0; j <= 7; j++) { const q = j / 7, d = l * q, an = a + bend * q * q; pts.push([40 + Math.cos(an) * d, 192 + Math.sin(an) * d * 0.82 + d * d * 0.0006, Math.max(1, w * [1.5, 1.05, 0.7, 0.52, 0.44, 0.5, 0.95, 1.15][j] - thin * 2)]); }
    if (!thin) lights.push([1, 2, 3].map((j) => [pts[j][0], pts[j][1] - pts[j][2] * 0.2]), [[pts[7][0] - w * 0.2, pts[7][1] - w * 0.22], [pts[7][0], pts[7][1] - w * 0.26]]);
    return tube(pts, 5);
  };
  const drops = (p: Path2D, from: number, to: number, big: number, thin: number) => {
    for (let i = from; i < to; i++) {
      const a = (hash(seed + i * 9) + hash(seed + i * 9 + 4) - 1) * 1.05, d = 130 + 320 * hash(seed + i * 11) ** 0.8, r = Math.max(0.8, big * (0.35 + 0.65 * hash(seed + i * 13) ** 1.5) - thin), x = 40 + Math.cos(a) * d, y = 192 + Math.sin(a) * d * 0.8 + d * d * 0.0004, t = a + 0.3;
      p.moveTo(x - Math.cos(t) * r * 3, y - Math.sin(t) * r * 3); p.quadraticCurveTo(x + Math.sin(t) * r, y - Math.cos(t) * r, x + Math.cos(t - 1.2) * r, y + Math.sin(t - 1.2) * r); p.arc(x, y, r, t - 1.2, t + 1.2); p.quadraticCurveTo(x - Math.sin(t) * r, y + Math.cos(t) * r, x - Math.cos(t) * r * 3, y - Math.sin(t) * r * 3); p.closePath();
    }
  };
  wet(c, 4.6, (thin) => { const p = new Path2D(); splatPath(p, 52, 192, 34 - thin, seed, 9); for (let i = 0; i < 12; i++) p.addPath(rope(i, thin)); drops(p, 40, 62, 11, thin); drops(p, 70, 110, 4, thin * 0.4); return p; }, 3.4);
  c.globalAlpha = 0.9;
  lights.forEach((l, i) => { if (i % 4 !== 2) shine(c, i % 2 ? 3 : 2.4, ...l); });
  return cv;
}));
/** One of them at (x, y) along `ang`, `size` long; `k` 0..1 from the blow to the last drop. */
export function gush(c: Ctx, x: number, y: number, ang: number, size: number, k: number, seed: number) {
  const open = 1 - (1 - Math.min(1, k * 2.6)) ** 3, was = c.globalAlpha, s = (size / 440) * (0.35 + 0.75 * open), shut = Math.max(0, (k - 0.55) / 0.45);
  c.save();
  c.globalAlpha = was * Math.min(1, (1 - k) * 4);
  c.translate(x + Math.cos(ang) * size * (0.12 * k + 0.3 * shut * shut), y + Math.sin(ang) * size * 0.12 * k + size * 0.34 * k * k);
  c.rotate(ang);
  c.scale(s, s * (seed % 2 ? 1 : -1) * (1 - 0.25 * k - 0.5 * shut)); // it gets thin before it is gone
  c.drawImage(GUSH[seed % 4](), -40, -192);
  c.restore();
}

/** What it leaves on the ground, seen from the side: a pool on top, and what runs down the front. 160x120, the edge at y = 22. */
export const POOL = [0, 1, 2, 3, 4].map((n) => once(() => {
  const [cv, c] = canvas(160, 120), seed = n * 53 + 2;
  wet(c, 2.4, (thin) => {
    const p = new Path2D(), pts = Array.from({ length: 14 }, (_, i) => { const a = (i / 14) * TAU, d = 0.8 + 0.2 * hash(seed + i); return [80 + Math.cos(a) * (72 * d - thin), 18 + Math.sin(a) * (8 * d - thin * 0.6)]; });
    pts.forEach((q, i) => { const o = pts[(i + 1) % 14], m = [(q[0] + o[0]) / 2, (q[1] + o[1]) / 2] as const; if (!i) p.moveTo((pts[13][0] + q[0]) / 2, (pts[13][1] + q[1]) / 2); p.quadraticCurveTo(q[0], q[1], ...m); });
    p.closePath();
    for (let i = 0; i < 5; i++) drip(p, 30 + 25 * i + 14 * (hash(seed + i * 3) - 0.5), 20, Math.max(1, 3.2 + 3.6 * hash(seed + i * 5) - thin), 14 + 66 * hash(seed + i * 7) ** 1.5);
    return p;
  }, 2.2);
  c.globalAlpha = 0.85; shine(c, 2.2, [44, 14.5], [70, 13]); shine(c, 2.2, [80, 13], [85, 13.2]);
  return cv;
}));
/** A splash on the glass between you and them. 256x256. */
export const SPLASH = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(256, 256), seed = n * 71 + 9;
  wet(c, 4, (thin) => {
    const p = new Path2D();
    splatPath(p, 128, 104, 48 - thin, seed, 11);
    for (let i = 0; i < 5; i++) drip(p, 92 + 18 * i + 8 * (hash(seed + i * 3) - 0.5), 118, Math.max(1, 4 + 4 * hash(seed + i * 5) - thin), 34 + 84 * hash(seed + i * 7) ** 1.4);
    for (let i = 0; i < 12; i++) { const a = hash(seed + i * 9) * TAU, d = 78 + 34 * hash(seed + i * 11), r = Math.max(0.6, 2 + 6 * hash(seed + i * 13) ** 2 - thin); const x = 128 + Math.cos(a) * d, y = 104 + Math.sin(a) * d * 0.86; p.moveTo(x + r, y); p.arc(x, y, r, 0, TAU); p.closePath(); }
    return p;
  }, 5);
  c.globalAlpha = 0.9; shine(c, 6, [100, 84], [108, 76], [120, 71]); shine(c, 6, [133, 70], [135, 70]);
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
const TONES = { soot: ['#120e13', '#352d38', '#5c5160'], dust: ['#5a4433', '#a98a68', '#dcc39c'], ash: ['#3b3a48', '#8d8b9c', '#cfcddb'], steam: ['#8fa3b8', '#dbe6f0', '#ffffff'] } as const;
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
