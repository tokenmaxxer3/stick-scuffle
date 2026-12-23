// A body up close: skull, jaw, tendons, muscle and hands, in a few hard tones under one light from ahead and above.
// Portraits and the close-ups of the cutscenes are made of these. Everyone looks to the right.
import { DRIED, FRESH } from './flesh';
import { blob, ink, type Pt } from './kj';
import { hash, once, canvas, poly, TAU, type Ctx } from './paint';

/** Skin from the light into the dark, and the light of their element that catches it from behind. */
export interface Paint { color: string; shade: string; light: string; rim: string }
export type Face = 'angry' | 'hurt' | 'out' | 'calm' | 'roar';
export const DEEP = '#0b0508';

/** A piece of a body: dark at (x0, y0), lit at (x1, y1), a thin line around it and the rim along its back. */
export function mass(c: Ctx, p: Path2D, k: Paint, [x0, y0, x1, y1]: number[], line = 4, rim = 5) {
  c.save();
  c.lineJoin = c.lineCap = 'round';
  c.strokeStyle = DEEP; c.lineWidth = line * 2; c.stroke(p);
  c.clip(p);
  if (rim) { c.fillStyle = k.rim; c.fill(p); c.translate(rim, rim * 0.35); }
  const g = c.createLinearGradient(x0, y0, x1, y1);
  g.addColorStop(0, k.shade); g.addColorStop(0.42, k.shade); g.addColorStop(0.6, k.color); g.addColorStop(0.86, k.color); g.addColorStop(1, k.light);
  c.fillStyle = g; c.fill(p);
  c.restore();
}
/** A line where one muscle meets the next. */
const cut = (c: Ctx, w: number, ...pts: Pt[]) => { c.fillStyle = DEEP; ink(c, pts, w, 0.4); };
const shine = (c: Ctx, k: Paint, w: number, a: number, ...pts: Pt[]) => { const was = c.globalAlpha; c.globalAlpha = was * a; c.fillStyle = k.light; ink(c, pts, w, 0.5); c.globalAlpha = was; };
const dusk = (c: Ctx, p: Path2D, a: number) => { const was = c.globalAlpha; c.globalAlpha = was * a; c.fillStyle = DEEP; c.fill(p); c.globalAlpha = was; };

// ---------- limbs ----------

type Station = [along: number, up: number, down: number];
const UPPER: Station[] = [[-0.16, 0.4, 0.38], [0.08, 0.55, 0.5], [0.34, 0.54, 0.49], [0.64, 0.44, 0.41], [0.86, 0.37, 0.36], [1.02, 0.34, 0.36]];
const FORE: Station[] = [[-0.1, 0.34, 0.38], [0.16, 0.5, 0.44], [0.42, 0.45, 0.38], [0.78, 0.31, 0.28], [1.04, 0.25, 0.24]];
const THICK: Station[] = [[-0.1, 0.46, 0.46], [0.2, 0.56, 0.52], [0.55, 0.5, 0.46], [1.04, 0.36, 0.36]];
function bone(c: Ctx, k: Paint, a: Pt, b: Pt, w: number, st: Station[], cuts: [number, number][][], bend: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (dy / l) * w * bend, ny = (-dx / l) * w * bend;
  const at = (t: number, u: number): Pt => [a[0] + dx * t + nx * u, a[1] + dy * t + ny * u], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const p = blob([...st.map(([t, u]) => at(t, u)), ...st.map(([t, , d]) => at(t, -d)).reverse()], 5);
  mass(c, p, k, [mx - w * 0.5, my + w * 0.5, mx + w * 0.42, my - w * 0.5], Math.max(1.5, w * 0.035), w * 0.05);
  c.save(); c.clip(p);
  for (const pts of cuts) cut(c, w * 0.04, ...pts.map(([t, u]) => at(t, u)));
  shine(c, k, w * 0.09, 0.55, at(0.12, 0.34), at(0.36, 0.42), at(0.62, 0.3));
  c.restore();
}
/** Shoulder, elbow, wrist. `bend` 1 or -1: which side the biceps is on. */
export function arm(c: Ctx, k: Paint, s: Pt, e: Pt, h: Pt, w: number, bend = 1) {
  bone(c, k, s, e, w, UPPER, [[[0.34, -0.26], [0.52, -0.08], [0.74, -0.02]]], bend);
  bone(c, k, e, h, w * 0.86, FORE, [[[0.08, -0.12], [0.36, -0.1], [0.66, -0.06]]], bend);
}
/** Any other piece of meat between two points, thick at the first. */
export const slab = (c: Ctx, k: Paint, a: Pt, b: Pt, w: number, bend = 1) => bone(c, k, a, b, w, THICK, [[[0.1, 0], [0.5, 0.1], [0.9, 0]]], bend);

/** A fist, one unit from its middle to the knuckles, `r` pixels to a unit, thrown along `ang`. */
export function knuckles(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, flip = 1) {
  c.save();
  c.translate(x, y); c.rotate(ang); c.scale(1, flip);
  const S = (pts: Pt[]) => blob(pts.map(([a, b]) => [a * r, b * r] as Pt), 5), line = r * 0.035;
  mass(c, S([[-1.1, -0.42], [-0.6, -0.82], [0.2, -0.98], [0.66, -0.84], [0.8, 0], [0.62, 0.8], [0, 0.94], [-0.7, 0.72], [-1.1, 0.42]]), k, [-r * 0.4, r * 0.9, r * 0.3, -r * 0.8], line, r * 0.05);
  for (const [t, b, out] of [[-0.98, -0.5, 0.98], [-0.52, -0.04, 1.14], [-0.06, 0.4, 1.12], [0.38, 0.82, 0.96]]) {
    const p = S([[0.12, t + 0.06], [out - 0.24, t + 0.01], [out, (t + b) / 2 - 0.06], [out - 0.1, b - 0.04], [0.2, b]]);
    mass(c, p, k, [r * 0.3, b * r, r * 0.5, t * r - r * 0.1], line * 0.9, 0);
    shine(c, k, r * 0.07, 0.8, [(out - 0.3) * r, (t + 0.12) * r], [(out - 0.14) * r, (t + 0.14) * r], [(out - 0.06) * r, (t + 0.24) * r]);
  }
  mass(c, S([[-0.8, 0.5], [-0.2, 0.38], [0.4, 0.4], [0.76, 0.3], [0.86, 0.5], [0.6, 0.74], [0, 0.86], [-0.7, 0.86]]), k, [0, r, r * 0.2, r * 0.36], line, 0); // the thumb across them
  cut(c, r * 0.05, [0.3 * r, 0.44 * r], [0.36 * r, 0.58 * r], [0.3 * r, 0.74 * r]);
  c.restore();
}
/** An open hand reaching along `ang`; `curl` bends the fingers. */
export function palm(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, curl = 0.3, flip = 1) {
  c.save();
  c.translate(x, y); c.rotate(ang); c.scale(1, flip);
  const line = Math.max(1.2, r * 0.035), S = (pts: Pt[]) => blob(pts.map(([a, b]) => [a * r, b * r] as Pt), 5);
  const digit = (px: number, py: number, a: number, l: number, w: number, bend: number) => {
    let [qx, qy, q] = [px, py, a];
    const mids: [number, number, number][] = [[px, py, w]];
    for (const [i, part] of [0.44, 0.32, 0.26].entries()) { q += i ? bend : bend * 0.3; qx += Math.cos(q) * l * part; qy += Math.sin(q) * l * part; mids.push([qx, qy, w * [0.96, 0.86, 0.6][i]]); }
    const side = (s: number) => mids.map(([mx, my, mw], i) => { const n = mids[Math.min(3, i + 1)], o = mids[Math.max(0, i - 1)], d = Math.atan2(n[1] - o[1], n[0] - o[0]); return [mx - Math.sin(d) * mw * 0.5 * s, my + Math.cos(d) * mw * 0.5 * s] as Pt; });
    mass(c, S([...side(-1), [qx + Math.cos(q) * w * 0.3, qy + Math.sin(q) * w * 0.3], ...side(1).reverse()]), k, [px * r, (py + w * 0.6) * r, px * r + r * 0.1, (py - w * 0.6) * r], line, 0);
  };
  digit(-0.2, 0.5, 0.95, 1.15, 0.42, -0.36);
  mass(c, S([[-1.2, -0.36], [-0.5, -0.64], [0.3, -0.74], [0.62, -0.5], [0.66, 0.36], [0.3, 0.66], [-0.4, 0.62], [-1.2, 0.36]]), k, [-r * 0.2, r * 0.8, r * 0.1, -r * 0.7], line, r * 0.05);
  for (const [i, a] of [-0.34, -0.1, 0.12, 0.36].entries()) {
    digit(0.5, -0.52 + i * 0.3, a, [1.2, 1.4, 1.34, 1.06][i], 0.34, curl);
  }
  c.restore();
}

// ---------- the trunk ----------

/** Neck, shoulders, chest and belly around x = 322, the pit of the throat at y = 392. `wide` is how much of it there is. */
export function trunk(c: Ctx, k: Paint, wide = 1) {
  const X = (x: number) => 322 + (x - 322) * wide, S = (...pts: Pt[]) => pts.map(([x, y]) => [X(x), y] as Pt);
  const p = blob(S([272, 262], [262, 330], [196, 368], [122, 396], [96, 462], [122, 550], [146, 640], [154, 760], [488, 760], [500, 640], [524, 552], [550, 464], [526, 396], [454, 366], [388, 330], [380, 262]), 5);
  mass(c, p, k, [X(120), 660, X(520), 340], 4.5, 7);
  c.save(); c.clip(p);
  dusk(c, blob(S([250, 250], [258, 330], [302, 374], [352, 368], [390, 330], [394, 250]), 5), 0.4); // what the jaw keeps from the light
  dusk(c, blob(S([140, 522], [204, 562], [300, 552], [324, 536], [350, 556], [440, 566], [516, 528], [500, 586], [420, 588], [322, 566], [220, 590], [150, 580]), 5), 0.24);
  dusk(c, blob(S([60, 380], [132, 420], [146, 520], [134, 640], [160, 780], [40, 780]), 5), 0.3);
  cut(c, 4, ...S([290, 296], [302, 342], [316, 386])); cut(c, 4, ...S([366, 296], [350, 342], [332, 386]));
  cut(c, 5, ...S([306, 396], [232, 390], [162, 404])); cut(c, 5, ...S([340, 396], [424, 386], [506, 404]));
  cut(c, 4.5, ...S([322, 430], [324, 480], [322, 538])); cut(c, 6, ...S([160, 534], [222, 564], [306, 548])); cut(c, 6, ...S([340, 548], [430, 568], [500, 534]));
  cut(c, 4, ...S([322, 590], [321, 650], [322, 730]));
  shine(c, k, 12, 0.55, ...S([360, 414], [426, 406], [488, 422])); shine(c, k, 9, 0.35, ...S([196, 416], [242, 408], [288, 420])); shine(c, k, 8, 0.45, ...S([400, 346], [444, 368], [504, 386]));
  c.restore();
}

// ---------- the head ----------

const SKULL: Pt[] = [[-0.24, -1.1], [0.3, -1.1], [0.74, -0.84], [0.95, -0.42], [0.98, 0.04], [0.9, 0.44], [0.72, 0.78], [0.42, 1.02], [0.08, 1.02], [-0.34, 0.86], [-0.7, 0.54], [-0.94, 0.1], [-1.02, -0.34], [-0.9, -0.76], [-0.6, -1.0]];
export const skullPath = (r: number) => blob(SKULL.map(([x, y]) => [x * r, y * r] as Pt), 6);
export type Mouth = 'smirk' | 'grin' | 'firm' | 'thin' | 'none';
/** A smooth head around (0, 0), without its eyes: light and shadow, a hint of a nose, and a mouth. */
export function visage(c: Ctx, r: number, k: Paint, mood: Face, mouth: Mouth) {
  const u = r / 100, S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, y * r] as Pt), head = skullPath(r);
  mass(c, head, k, [-r * 0.85, r * 0.6, r * 0.6, -r * 0.66], 3.8 * u, 6 * u);
  c.save(); c.clip(head);
  dusk(c, blob(S([-0.5, 0.36], [-0.1, 0.62], [0.2, 0.9], [0.5, 1.2], [-0.6, 1.2], [-1.1, 0.5]), 5), 0.2); // under the jaw
  dusk(c, blob(S([-1.2, -0.9], [-0.82, -0.6], [-0.76, 0], [-0.7, 0.5], [-1.2, 0.6]), 5), 0.2);
  dusk(c, blob(S([0.32, 0.06], [0.4, 0.24], [0.36, 0.36], [0.24, 0.32], [0.28, 0.18]), 5), 0.3); // beside the nose
  cut(c, 3 * u, ...S([0.46, 0.14], [0.52, 0.3], [0.38, 0.36]));
  shine(c, k, 13 * u, 0.7, ...S([0.12, -0.9], [0.42, -0.86], [0.68, -0.6])); shine(c, k, 7 * u, 0.5, ...S([0.74, 0.24], [0.8, 0.34], [0.76, 0.46]));
  if (mouth !== 'none') speak(c, r, S, mood, mouth, u);
  c.restore();
}
function speak(c: Ctx, r: number, S: (...p: Pt[]) => Pt[], mood: Face, mouth: Mouth, u: number) {
  const beaten = mood === 'hurt' || mood === 'out', roar = mood === 'roar';
  if (mood === 'calm' || (!beaten && !roar && (mouth === 'firm' || mouth === 'thin'))) {
    if (mouth === 'firm') cut(c, 6.5 * u, ...S([0.12, 0.66], [0.4, 0.62], [0.68, 0.63]));
    else cut(c, 6.5 * u, ...S([0.08, 0.6], [0.4, 0.68], [0.74, 0.5]));
    cut(c, 3 * u, ...S([0.32, 0.8], [0.44, 0.82], [0.54, 0.79]));
    return;
  }
  const m = blob(S(...(roar ? [[0.02, 0.46], [0.36, 0.42], [0.72, 0.42], [0.72, 0.68], [0.44, 0.88], [0.12, 0.76]] : beaten ? [[0.12, 0.6], [0.4, 0.52], [0.68, 0.6], [0.6, 0.76], [0.4, 0.78], [0.2, 0.74]] : mouth === 'grin' ? [[0, 0.46], [0.36, 0.54], [0.78, 0.38], [0.7, 0.66], [0.42, 0.78], [0.14, 0.7]] : [[0.04, 0.58], [0.38, 0.58], [0.76, 0.42], [0.68, 0.62], [0.42, 0.72], [0.18, 0.68]]) as Pt[]), 5);
  c.fillStyle = '#2a0810'; c.fill(m);
  c.save(); c.clip(m);
  const teeth = (...pts: Pt[]) => { c.fillStyle = '#f2ece0'; c.fill(blob(S(...pts), 5)); };
  if (roar) { c.fillStyle = '#b3283a'; c.beginPath(); c.ellipse(0.4 * r, 0.86 * r, r * 0.22, r * 0.13, 0, 0, TAU); c.fill(); teeth([-0.1, 0.3], [0.8, 0.3], [0.78, 0.5], [0.4, 0.55], [0, 0.55]); }
  else if (beaten) teeth([0, 0.5], [0.8, 0.5], [0.74, 0.64], [0.4, 0.62], [0.1, 0.66]);
  else teeth(...(mouth === 'grin' ? [[-0.1, 0.36], [0.9, 0.28], [0.8, 0.56], [0.42, 0.7], [0.08, 0.62]] : [[-0.1, 0.46], [0.9, 0.34], [0.76, 0.56], [0.42, 0.66], [0.1, 0.64]]) as Pt[]);
  c.restore();
  c.strokeStyle = DEEP; c.lineWidth = 4.4 * u; c.lineJoin = 'round'; c.stroke(m);
}
export interface Look { /** How far the eyes are open. */ open: number; /** How low the brow comes at the nose. */ slant: number }
/** Two bright eyes under a firm brow, in their own color. `open` 1 is wide awake, 0 shut. */
export function stare(c: Ctx, r: number, color: string, { open, slant }: Look, glowing: (x: number, y: number, r: number) => void) {
  for (const [x, w, nose] of [[0.62, 0.23, -1], [-0.04, 0.3, 1]]) {
    const h = 0.17 * open, y = -0.02, top = (q: number) => y - h + slant * 0.13 * q * nose, S = (...pts: Pt[]) => pts.map(([a, b]) => [a * r, b * r] as Pt);
    if (open < 0.2) { cut(c, r * 0.07, ...S([x - w, y], [x, y + 0.05], [x + w, y])); continue; }
    glowing(x * r, y * r, r * 0.36);
    // Flat on top, and drawn in underneath, narrower at the nose.
    const eye = (q: number) => { const P = (a: number, b: number): Pt => [(x + a * w * nose * q) * r, (y + (b - y) * q) * r], p = new Path2D(), low = y + h * 0.95; p.moveTo(...P(-1, top(-nose))); p.lineTo(...P(1, top(nose))); p.lineTo(...P(0.74, low - h * 0.45)); p.quadraticCurveTo(...P(0.5, low), ...P(-0.1, low)); p.quadraticCurveTo(...P(-0.8, low), ...P(-1, top(-nose))); p.closePath(); return p; };
    const p = eye(1);
    c.strokeStyle = DEEP; c.lineWidth = r * 0.05; c.lineJoin = 'round'; c.stroke(p);
    c.fillStyle = color; c.fill(p);
    c.fillStyle = '#ffffff'; c.fill(eye(0.66));
    cut(c, r * 0.12, ...S([x - w * 1.3, top(-1.3) - 0.05], [x, top(0) - 0.09], [x + w * 1.3, top(1.3) - 0.05])); // the brow
  }
}
/** Two slits of light and nothing else, for somebody who is only a shadow. */
export function slits(c: Ctx, r: number, color: string, open: number, glowing: (x: number, y: number, r: number) => void) {
  for (const [x0, x1, tilt] of [[0.5, 0.86, -0.15], [0.3, -0.3, -0.16]]) {
    const y = 0.0, mid = (x0 + x1) / 2, h = 0.105 * open;
    if (open > 0.3) glowing(mid * r, (y - 0.04) * r, r * 0.42);
    for (const [ink, k] of [[color, 1], ['#ffffff', 0.62]] as const) {
      c.fillStyle = ink;
      poly(c, [x0 * r, (y + 0.045 * k) * r], [(mid + (x1 - mid) * k) * r, (y + tilt * 0.62 - h * 0.4 * k) * r], [(mid + (x1 - mid) * k * 0.86) * r, (y + tilt * 0.2 + h * 0.62 * k) * r], [mid * r, (y + h * 0.9 * k) * r]);
    }
  }
}

// ---------- damage ----------

/** Blood that has run down over a face or a chest: from (x, y), `l` long. */
export function run(c: Ctx, x: number, y: number, w: number, l: number, seed: number, color = FRESH) {
  c.fillStyle = color;
  c.beginPath();
  for (let j = 0; j < 12; j++) { const a = (j / 12) * TAU, d = w * (0.7 + 0.6 * hash(seed + j)); c.lineTo(x + Math.cos(a) * d * 1.3, y + Math.sin(a) * d * 0.7); }
  c.fill();
  for (let i = 0; i < 4; i++) { const px = x + (i - 1.5) * w * 0.55, q = w * (0.1 + 0.2 * hash(seed + i + 20)), far = l * (0.35 + 0.65 * hash(seed + i + 40)), sway = (hash(seed + i + 60) - 0.5) * w * 0.9; c.beginPath(); c.moveTo(px - q * 1.5, y); c.quadraticCurveTo(px - q * 0.6 + sway * 0.3, y + far * 0.5, px + sway - q * 0.8, y + far); c.arc(px + sway, y + far, q, Math.PI, 0, true); c.quadraticCurveTo(px + q * 0.7 + sway * 0.3, y + far * 0.5, px + q * 1.5, y); c.fill(); }
}
export function battered(c: Ctx, r: number, mood: Face) {
  if (mood !== 'hurt' && mood !== 'out') return;
  c.save(); c.clip(skullPath(r));
  run(c, -0.12 * r, -0.6 * r, r * 0.09, r * 0.9, 3, DRIED); run(c, 0.56 * r, 0.72 * r, r * 0.07, r * 0.5, 9);
  if (mood === 'out') { run(c, 0.3 * r, -0.86 * r, r * 0.13, r * 1.1, 25); }
  c.restore();
}
/** Grain, scratches and dirt, to lay over a finished picture. */
export const GRIT = once(() => {
  const [cv, c] = canvas(320, 320);
  c.fillStyle = '#000000';
  for (let i = 0; i < 2600; i++) { c.globalAlpha = 0.05 + 0.2 * hash(i + 2); const s = 0.6 + 1.7 * hash(i + 5) ** 3; c.fillRect(hash(i) * 320, hash(i + 9000) * 320, s, s); }
  c.strokeStyle = '#000000'; c.lineWidth = 0.8;
  for (let i = 0; i < 90; i++) { const [x, y, a] = [hash(i + 40) * 320, hash(i + 80) * 320, -0.9 + hash(i + 7) * 0.5], l = 6 + 26 * hash(i + 21); c.globalAlpha = 0.08 + 0.14 * hash(i); c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke(); }
  return cv;
});
