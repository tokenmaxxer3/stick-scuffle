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
const UPPER: Station[] = [[-0.16, 0.42, 0.4], [0.06, 0.66, 0.6], [0.22, 0.62, 0.6], [0.46, 0.62, 0.5], [0.76, 0.42, 0.42], [1.02, 0.36, 0.4]];
const FORE: Station[] = [[-0.1, 0.34, 0.42], [0.12, 0.6, 0.5], [0.36, 0.54, 0.42], [0.74, 0.32, 0.29], [1.04, 0.25, 0.24]];
const THICK: Station[] = [[-0.1, 0.5, 0.5], [0.2, 0.62, 0.56], [0.55, 0.56, 0.5], [1.04, 0.36, 0.36]];
function bone(c: Ctx, k: Paint, a: Pt, b: Pt, w: number, st: Station[], cuts: [number, number][][], bend: number) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = (dy / l) * w * bend, ny = (-dx / l) * w * bend;
  const at = (t: number, u: number): Pt => [a[0] + dx * t + nx * u, a[1] + dy * t + ny * u], mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
  const p = blob([...st.map(([t, u]) => at(t, u)), ...st.map(([t, , d]) => at(t, -d)).reverse()], 5);
  mass(c, p, k, [mx - w * 0.5, my + w * 0.5, mx + w * 0.42, my - w * 0.5], Math.max(1.5, w * 0.035), w * 0.05);
  c.save(); c.clip(p);
  for (const pts of cuts) cut(c, w * 0.055, ...pts.map(([t, u]) => at(t, u)));
  shine(c, k, w * 0.09, 0.55, at(0.12, 0.34), at(0.36, 0.42), at(0.62, 0.3));
  c.restore();
}
/** Shoulder, elbow, wrist. `bend` 1 or -1: which side the biceps is on. */
export function arm(c: Ctx, k: Paint, s: Pt, e: Pt, h: Pt, w: number, bend = 1) {
  bone(c, k, s, e, w, UPPER, [[[0.1, -0.5], [0.4, -0.12], [0.44, 0.5]], [[0.44, 0.02], [0.66, 0.08], [0.94, 0.02]], [[0.4, -0.4], [0.64, -0.24], [0.86, -0.16]]], bend);
  bone(c, k, e, h, w * 0.86, FORE, [[[-0.02, 0.1], [0.3, 0.16], [0.82, 0.02]], [[0.08, -0.2], [0.36, -0.14], [0.72, -0.1]], [[0.02, 0.44], [0.24, 0.36], [0.5, 0.2]]], bend);
}
/** Any other piece of meat between two points, thick at the first. */
export const slab = (c: Ctx, k: Paint, a: Pt, b: Pt, w: number, bend = 1) => bone(c, k, a, b, w, THICK, [[[0.1, 0], [0.5, 0.1], [0.9, 0]]], bend);

/** A fist, one unit from its middle to the knuckles, `r` pixels to a unit, thrown along `ang`. */
export function knuckles(c: Ctx, k: Paint, x: number, y: number, r: number, ang: number, flip = 1) {
  c.save();
  c.translate(x, y); c.rotate(ang); c.scale(1, flip);
  const S = (pts: Pt[]) => blob(pts.map(([a, b]) => [a * r, b * r] as Pt), 5), line = r * 0.035;
  mass(c, S([[-1.1, -0.42], [-0.6, -0.82], [0.2, -0.98], [0.66, -0.84], [0.8, 0], [0.62, 0.8], [0, 0.94], [-0.7, 0.72], [-1.1, 0.42]]), k, [-r * 0.4, r * 0.9, r * 0.3, -r * 0.8], line, r * 0.05);
  for (const [i, [t, b, out]] of [[-0.98, -0.5, 0.98], [-0.52, -0.04, 1.14], [-0.06, 0.4, 1.12], [0.38, 0.82, 0.96]].entries()) {
    const p = S([[0.12, t + 0.06], [out - 0.24, t + 0.01], [out, (t + b) / 2 - 0.06], [out - 0.1, b - 0.04], [0.2, b]]);
    mass(c, p, k, [r * 0.3, b * r, r * 0.5, t * r - r * 0.1], line * 0.9, 0);
    cut(c, r * 0.05, [out * r * 0.62, (t + 0.08) * r], [out * r * 0.58, (t + 0.24) * r], [out * r * 0.62, (b - 0.1) * r]);
    shine(c, k, r * 0.07, 0.8, [(out - 0.3) * r, (t + 0.12) * r], [(out - 0.14) * r, (t + 0.14) * r], [(out - 0.06) * r, (t + 0.24) * r]);
    if (i < 3) cut(c, r * 0.045, [-0.5 * r, (t + 0.3) * r * 0.8], [-0.1 * r, (t + 0.24) * r], [0.2 * r, (t + 0.22) * r]);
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
    for (const [mx, my, mw] of mids.slice(1, 3)) cut(c, r * 0.035, [(mx - 0.02) * r, (my - mw * 0.36) * r], [(mx + 0.03) * r, my * r], [(mx - 0.02) * r, (my + mw * 0.36) * r]);
  };
  digit(-0.2, 0.5, 0.95, 1.15, 0.42, -0.36);
  mass(c, S([[-1.2, -0.36], [-0.5, -0.64], [0.3, -0.74], [0.62, -0.5], [0.66, 0.36], [0.3, 0.66], [-0.4, 0.62], [-1.2, 0.36]]), k, [-r * 0.2, r * 0.8, r * 0.1, -r * 0.7], line, r * 0.05);
  for (const [i, a] of [-0.34, -0.1, 0.12, 0.36].entries()) {
    digit(0.5, -0.52 + i * 0.3, a, [1.2, 1.4, 1.34, 1.06][i], 0.34, curl);
    cut(c, r * 0.04, [-0.4 * r, (-0.3 + i * 0.18) * r], [0.1 * r, (-0.42 + i * 0.26) * r], [0.44 * r, (-0.5 + i * 0.3) * r]);
  }
  c.restore();
}

// ---------- the trunk ----------

/** Neck, shoulders, chest and belly around x = 322, the pit of the throat at y = 392. `wide` is how much of it there is. */
export function trunk(c: Ctx, k: Paint, wide = 1) {
  const X = (x: number) => 322 + (x - 322) * wide, S = (...pts: Pt[]) => pts.map(([x, y]) => [X(x), y] as Pt);
  const p = blob(S([268, 262], [252, 332], [176, 366], [92, 396], [66, 468], [98, 548], [124, 640], [136, 760], [506, 760], [520, 640], [552, 552], [586, 470], [560, 396], [470, 364], [396, 330], [386, 262]), 5);
  mass(c, p, k, [X(120), 660, X(520), 340], 4.5, 7);
  c.save(); c.clip(p);
  dusk(c, blob(S([250, 250], [252, 330], [300, 380], [360, 372], [396, 330], [400, 250]), 5), 0.62); // what the jaw keeps from the light
  dusk(c, blob(S([110, 520], [190, 566], [300, 556], [324, 536], [350, 560], [452, 572], [536, 528], [520, 600], [420, 604], [322, 580], [220, 606], [130, 596]), 5), 0.5);
  dusk(c, blob(S([60, 380], [130, 420], [140, 520], [120, 640], [150, 780], [40, 780]), 5), 0.45);
  cut(c, 7, ...S([284, 274], [298, 330], [316, 390])); cut(c, 6, ...S([376, 274], [356, 336], [330, 390]));
  cut(c, 7, ...S([312, 394], [226, 384], [128, 402])); cut(c, 7, ...S([334, 394], [430, 378], [540, 402]));
  cut(c, 7, ...S([322, 400], [325, 470], [322, 548])); cut(c, 9, ...S([134, 520], [210, 568], [318, 544])); cut(c, 9, ...S([328, 544], [440, 574], [526, 522]));
  cut(c, 6, ...S([146, 406], [158, 470], [136, 524])); cut(c, 6, ...S([512, 404], [506, 468], [526, 520]));
  cut(c, 6, ...S([322, 566], [320, 640], [322, 740])); for (const y of [622, 676]) { cut(c, 6, ...S([318, y], [270, y + 8], [232, y - 8])); cut(c, 6, ...S([328, y], [380, y + 8], [418, y - 8])); }
  for (const i of [0, 1, 2]) { cut(c, 5, ...S([150 + i * 6, 604 + i * 34], [184 + i * 4, 616 + i * 34], [210, 604 + i * 34])); cut(c, 5, ...S([498 - i * 6, 604 + i * 34], [462 - i * 4, 616 + i * 34], [438, 604 + i * 34])); }
  for (const [i, s] of [-1, 1].entries()) for (let j = 0; j < 4; j++) cut(c, 3, ...S([322 + s * (34 + j * 9), 430 + j * 22], [322 + s * (80 + j * 12), 436 + j * 24], [322 + s * (120 + j * 6 + i * 8), 424 + j * 26])); // fibres
  shine(c, k, 13, 0.6, ...S([360, 412], [430, 402], [500, 420])); shine(c, k, 10, 0.4, ...S([190, 412], [240, 404], [290, 418])); shine(c, k, 9, 0.5, ...S([402, 344], [450, 366], [520, 386])); shine(c, k, 8, 0.45, ...S([346, 600], [376, 596], [402, 606]));
  c.restore();
}

// ---------- the head ----------

const SKULL: Pt[] = [[-0.16, -1.16], [0.38, -1.08], [0.76, -0.76], [0.88, -0.38], [0.82, -0.14], [0.9, 0.12], [0.8, 0.44], [0.7, 0.86], [0.44, 1.16], [0.14, 1.16], [-0.24, 0.92], [-0.56, 0.6], [-0.7, 0.3], [-1, -0.04], [-1.02, -0.56], [-0.7, -0.98]];
export const skullPath = (r: number) => blob(SKULL.map(([x, y]) => [x * r, y * r] as Pt), 6);
/** A bald, hard head around (0, 0), without its eyes. The mouth of a `roar` is open as wide as it goes. */
export function visage(c: Ctx, r: number, k: Paint, mood: Face, mouth = true) {
  const roar = mood === 'roar', drop = roar ? 0.26 : 0, u = r / 100;
  const Y = (y: number) => y + (y > 0.42 ? drop * Math.min(1, (y - 0.42) / 0.5) : 0), S = (...pts: Pt[]) => pts.map(([x, y]) => [x * r, Y(y) * r] as Pt);
  const head = blob(S(...SKULL), 6);
  mass(c, head, k, [-r * 0.85, r * 0.5, r * 0.66, -r * 0.62], 3.6 * u, 6 * u);
  c.save(); c.clip(head);
  dusk(c, blob(S([-0.44, 0.24], [-0.06, 0.3], [0.12, 0.62], [0.1, 0.94], [0.2, 1.3], [-0.6, 1.1], [-0.8, 0.4]), 5), 0.44); // the hollow of the cheek, and under the jaw
  dusk(c, blob(S([-1.2, -0.9], [-0.7, -0.7], [-0.62, -0.1], [-0.6, 0.4], [-1.2, 0.5]), 5), 0.36);
  // The brow keeps the eyes in the dark, and its shadow frays out over the cheeks.
  c.fillStyle = DEEP;
  const low = mood === 'calm' ? 0 : 0.05;
  c.globalAlpha = 0.94;
  c.fill(blob(S([-0.52, -0.34 + low * 0.3], [-0.16, -0.36 + low], [0.24, -0.2 + low * 2], [0.4, -0.12 + low * 2], [0.56, -0.22 + low * 2], [0.94, -0.42 + low], [0.96, -0.02], [0.72, 0.13], [0.5, 0.03], [0.36, 0.06], [0.14, 0.18], [-0.2, 0.14], [-0.46, -0.04]), 5));
  for (let i = 0; i < 16; i++) { const x = -0.46 + i * 0.09, up = i % 2, l = 0.09 + 0.16 * hash(i + 3); if (x > 0.3 && x < 0.52 && !up) continue; poly(c, ...S([x, up ? -0.26 + low : 0.05], [x + 0.055, up ? -0.26 + low : 0.05], [x + (up ? 0.09 : -0.06), up ? -0.26 - l : 0.08 + l])); }
  c.globalAlpha = 1;
  // Nose
  dusk(c, blob(S([0.36, -0.12], [0.46, 0.1], [0.5, 0.34], [0.38, 0.44], [0.24, 0.38], [0.3, 0.14]), 5), 0.6);
  cut(c, 3.4 * u, ...S([0.6, 0.06], [0.68, 0.3], [0.6, 0.42], [0.46, 0.43])); cut(c, 4 * u, ...S([0.27, 0.32], [0.24, 0.4], [0.32, 0.44]));
  shine(c, k, 8 * u, 0.9, ...S([0.5, 0.02], [0.57, 0.18], [0.59, 0.34]));
  // Forehead, cheekbones, the lines beside the mouth
  cut(c, 3 * u, ...S([0.34, -0.42], [0.38, -0.32], [0.36, -0.22])); cut(c, 3 * u, ...S([0.5, -0.44], [0.5, -0.34], [0.54, -0.24]));
  for (const y of [-0.62, -0.78]) cut(c, 2.4 * u, ...S([0.02, y + 0.03], [0.36, y - 0.02], [0.7, y + 0.06]));
  cut(c, 3 * u, ...S([-0.42, -0.62], [-0.3, -0.48], [-0.36, -0.36], [-0.28, -0.26])); // a vein at the temple
  cut(c, 4.4 * u, ...S([-0.42, 0.2], [-0.08, 0.3], [0.12, 0.5])); cut(c, 3.6 * u, ...S([0.22, 0.46], [0.12, 0.6], [0.12, 0.78])); cut(c, 3.2 * u, ...S([0.7, 0.42], [0.74, 0.56], [0.7, 0.7]));
  shine(c, k, 13 * u, 0.75, ...S([0.14, -0.86], [0.44, -0.8], [0.66, -0.56])); shine(c, k, 9 * u, 0.7, ...S([-0.2, 0.24], [0.04, 0.26], [0.2, 0.36])); shine(c, k, 7 * u, 0.8, ...S([0.72, 0.18], [0.82, 0.16], [0.84, 0.28]));
  shine(c, k, 9 * u, 0.6, ...S([0.34, 1], [0.48, 1.02], [0.58, 0.92]));
  if (mouth) jaw(c, r, S, mood, u);
  c.restore();
  // The ear
  const ear = blob(S([-0.66, -0.2], [-0.48, -0.26], [-0.4, -0.08], [-0.46, 0.16], [-0.56, 0.3], [-0.64, 0.1]), 5);
  mass(c, ear, k, [-r * 0.7, r * 0.2, -r * 0.4, -r * 0.2], 2.4 * u, 0);
  cut(c, 3.6 * u, ...S([-0.6, -0.14], [-0.5, -0.16], [-0.46, -0.02], [-0.54, 0.1])); cut(c, 4 * u, ...S([-0.56, 0], [-0.51, 0.04], [-0.55, 0.14]));
}
function jaw(c: Ctx, r: number, S: (...p: Pt[]) => Pt[], mood: Face, u: number) {
  if (mood === 'calm') { cut(c, 5 * u, ...S([0.18, 0.68], [0.42, 0.655], [0.68, 0.64])); cut(c, 3 * u, ...S([0.32, 0.8], [0.44, 0.815], [0.56, 0.79])); return; }
  const roar = mood === 'roar', beaten = mood === 'hurt' || mood === 'out';
  const m = roar ? blob(S([0.1, 0.58], [0.34, 0.5], [0.66, 0.5], [0.76, 0.6], [0.72, 0.86], [0.5, 1.02], [0.26, 0.98], [0.12, 0.8]), 5) : beaten ? blob(S([0.18, 0.66], [0.42, 0.6], [0.68, 0.64], [0.62, 0.82], [0.4, 0.86], [0.22, 0.78]), 5) : blob(S([0.12, 0.62], [0.4, 0.6], [0.72, 0.56], [0.7, 0.74], [0.44, 0.78], [0.16, 0.76]), 5);
  c.fillStyle = '#1d0206'; c.fill(m);
  c.save(); c.clip(m);
  c.fillStyle = beaten ? '#b9a48e' : '#d9cdb6';
  const teeth = (y0: number, y1: number, n: number, x0: number, x1: number) => { for (let i = 0; i < n; i++) { const a = x0 + ((x1 - x0) * i) / n, w = (x1 - x0) / n; if (beaten && i % 3 === 1) continue; const long = i === 1 || i === n - 2 ? 0.05 : 0; const [p, q] = S([a + 0.006, y0], [a + w - 0.006, y1 + long * Math.sign(y1 - y0)]); c.beginPath(); c.roundRect(p[0], Math.min(p[1], q[1]), q[0] - p[0], Math.abs(q[1] - p[1]), r * 0.02); c.fill(); } };
  if (roar) { teeth(0.46, 0.62, 7, 0.12, 0.76); teeth(1.04, 0.9, 6, 0.18, 0.72); c.fillStyle = '#7d1420'; c.beginPath(); c.ellipse(S([0.44, 0.98])[0][0], S([0.44, 0.98])[0][1], r * 0.18, r * 0.09, 0, 0, TAU); c.fill(); }
  else if (beaten) teeth(0.58, 0.68, 6, 0.18, 0.7);
  else { teeth(0.55, 0.675, 7, 0.12, 0.74); teeth(0.82, 0.69, 7, 0.14, 0.72); }
  c.restore();
  c.strokeStyle = DEEP; c.lineWidth = 3.4 * u; c.stroke(m);
  cut(c, 4 * u, ...S([0.04, 0.5], [0.02, 0.66], [0.1, 0.84])); cut(c, 3 * u, ...S([0.3, 0.92], [0.44, 0.95], [0.58, 0.9]));
}
/** Two slits of light under the brow, in their own color. `open` 1 is wide awake. */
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
  run(c, -0.02 * r, -0.62 * r, r * 0.15, r * 1.3, 3, DRIED); run(c, 0.46 * r, 0.42 * r, r * 0.08, r * 0.5, 9); run(c, 0.42 * r, 0.78 * r, r * 0.12, r * 0.6, 14);
  if (mood === 'out') { run(c, 0.3 * r, -0.9 * r, r * 0.2, r * 1.5, 25); run(c, -0.5 * r, -0.2 * r, r * 0.12, r * 0.9, 31, DRIED); }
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
