// KJ up close: his head and face, his arms and fists, and the inked look of the animation he comes from.
// The cutscene of his ultimate (cutscene.ts) and his moves (powers.ts) are built from these.
import { canvas, hash, once, TAU, type Ctx } from './paint';

export type Pt = [number, number];
export const RED = '#c82814', SHADE = '#7d170c', LINE = '#b3190f', PINK_RIM = '#ff4f7a';
const RAD = Math.PI / 180;

// ---------- lines ----------

/** A smooth curve through points of any number of values, `n` steps from each to the next. */
export function curve(pts: number[][], n = 7): number[][] {
  const out: number[][] = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [a, b, d, e] = [pts[i - 1] ?? pts[i], pts[i], pts[i + 1], pts[i + 2] ?? pts[i + 1]];
    for (let k = 0; k < n; k++) {
      const t = k / n;
      out.push(b.map((v, j) => 0.5 * (2 * v + (d[j] - a[j]) * t + (2 * a[j] - 5 * v + 4 * d[j] - e[j]) * t * t + (3 * v - a[j] - 3 * d[j] + e[j]) * t * t * t)));
    }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

/** An arm, a leg, a tail of light: a round-ended tube through [x, y, width] points. */
export function outline(pts: number[][], n = 7): Pt[] {
  const s = curve(pts, n), p: Pt[] = [];
  const side = (i: number): Pt => {
    const [a, b] = [s[Math.max(0, i - 1)], s[Math.min(s.length - 1, i + 1)]], d = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
    return [-(b[1] - a[1]) / d, (b[0] - a[0]) / d];
  };
  const cap = (q: number[], [nx, ny]: Pt, way: number) => {
    for (let k = 0; k <= 8; k++) { const [c, n1] = [Math.cos((k / 8) * Math.PI) * way, Math.sin((k / 8) * Math.PI) * way], r = Math.max(0, q[2]) / 2; p.push([q[0] + (nx * c + ny * n1) * r, q[1] + (ny * c - nx * n1) * r]); }
  };
  for (let i = 0; i < s.length; i++) { const [nx, ny] = side(i), r = Math.max(0, s[i][2]) / 2; p.push([s[i][0] + nx * r, s[i][1] + ny * r]); }
  cap(s[s.length - 1], side(s.length - 1), 1);
  for (let i = s.length - 1; i >= 0; i--) { const [nx, ny] = side(i), r = Math.max(0, s[i][2]) / 2; p.push([s[i][0] - nx * r, s[i][1] - ny * r]); }
  cap(s[0], side(0), -1);
  return p;
}
export function tube(pts: number[][], n = 7): Path2D {
  const p = new Path2D();
  for (const [x, y] of outline(pts, n)) p.lineTo(x, y);
  p.closePath();
  return p;
}

/** A closed shape with soft corners. */
export function blob(pts: Pt[], n = 6): Path2D {
  const s = curve([pts[pts.length - 1], ...pts, pts[0], pts[1]], n).slice(n, -n), p = new Path2D();
  for (const [x, y] of s) p.lineTo(x, y);
  p.closePath();
  return p;
}

/** A pen stroke: thin where it starts and ends, `w` wide in between. */
export function ink(c: Ctx, pts: Pt[], w: number, heavy = 0.5) {
  const s = curve(pts, 6), m = s.length - 1;
  c.fill(tube(s.map(([x, y], i) => { const t = i / m; return [x, y, w * (0.12 + 0.88 * Math.sin(Math.PI * t ** (Math.log(0.5) / Math.log(heavy))) ** 0.7)]; }), 1));
}

/** The outline of a shape gone wild: every point thrown out by up to `amp`, mostly sideways for `flat` near 1. */
export function spiky(pts: number[][], cx: number, cy: number, amp: number, seed: number, flat = 0): Path2D {
  const p = new Path2D();
  pts.forEach(([x, y], i) => {
    const d = Math.hypot(x - cx, y - cy) || 1, k = i % 2 ? hash(seed + i) ** 1.6 * amp : -hash(seed + i * 3) * amp * 0.12;
    p.lineTo(x + ((x - cx) / d) * k, y + ((y - cy) / d) * k * (1 - flat));
  });
  p.closePath();
  return p;
}

// ---------- head and face ----------

/** His head: a white ball with a red rim. `lum` is how much light there is, 0 to 1. */
export function ball(c: Ctx, x: number, y: number, r: number, lum = 1, rim: string[] = ['#93605a', '#a8402f', '#d0493b']) {
  let g = c.createLinearGradient(x - r, y, x + r, y);
  rim.forEach((s, i) => g.addColorStop(i / Math.max(1, rim.length - 1), s));
  c.fillStyle = g;
  c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill();
  c.fillStyle = '#ffffff';
  c.beginPath(); c.arc(x, y, r * 0.92, 0, TAU); c.fill();
  g = c.createRadialGradient(x + r * 0.3, y + r * 0.03, r * 0.72, x + r * 0.3, y + r * 0.03, r * 1.24);
  g.addColorStop(0, 'rgba(116,52,46,0)'); g.addColorStop(0.5, 'rgba(116,52,46,0.1)'); g.addColorStop(1, 'rgba(116,52,46,0.8)');
  c.fillStyle = g;
  c.fill();
  if (lum < 1) { c.fillStyle = `rgba(8,7,8,${1 - lum})`; c.beginPath(); c.arc(x, y, r + 1, 0, TAU); c.fill(); }
}

/** An expression, in units of his head's radius with (0, 0) the middle of the face. The left eye mirrors the right one. */
export interface Look {
  yaw: number; pitch: number; roll: number; // where the head is turned, degrees: right, down, clockwise
  brow: [number, number, number]; // height of the inner end, the outer end, and how far it bows
  eye: [number, number]; // upper and lower lid; shut when they meet
  wink: number; // how much more one eye is closed than the other
  look: Pt; // where the pupils sit in the eye
  under: number; // tired lines beneath the eyes
  frown: number; // folds between the brows
  mouth: [number, number, number, number, number]; // x, y, width, how far open, tilt
  teeth: number; // 0 a mouth full of dark, 1 clenched
}
export const LOOK: Look = { yaw: 0, pitch: 0, roll: 0, brow: [0.16, -0.12, 0.02], eye: [-0.07, 0.36], wink: 0, look: [0, 0], under: 0, frown: 0.5, mouth: [0, 0.62, 0.42, 0.02, 0], teeth: 0 };
export const blend = (a: Look, b: Look, t: number): Look => {
  const mix = (p: number, q: number) => p + (q - p) * t;
  return Object.fromEntries((Object.keys(a) as (keyof Look)[]).map((k) => { const [p, q] = [a[k], b[k]]; return [k, Array.isArray(p) ? p.map((v, i) => mix(v, (q as number[])[i])) : mix(p, q as number)]; })) as unknown as Look;
};

/** The two letters he has for pupils. */
export function letters(c: Ctx, x: number, y: number, h: number, color: string, w = 0.13) {
  c.save();
  c.translate(x - h * 0.62, y - h / 2);
  c.scale(h, h);
  c.strokeStyle = color;
  c.lineWidth = w;
  c.lineCap = c.lineJoin = 'round';
  c.beginPath();
  c.moveTo(0.06, 0); c.lineTo(0, 1);
  c.moveTo(0.56, 0.02); c.lineTo(0.03, 0.56); c.lineTo(0.58, 0.98);
  c.moveTo(1.22, 0); c.lineTo(1.18, 0.74); c.quadraticCurveTo(1.1, 1.08, 0.82, 0.86);
  c.stroke();
  c.restore();
}

/** His face, drawn on the ball so it turns with it. `boil` picks one of a few slightly different drawings. */
export function face(c: Ctx, x: number, y: number, r: number, L: Look, color = LINE, boil = 0, thick = 1, lips = color) {
  const [cy, sy, cp, sp, cr, sr] = [Math.cos(L.yaw * RAD), Math.sin(L.yaw * RAD), Math.cos(L.pitch * RAD), Math.sin(L.pitch * RAD), Math.cos(L.roll * RAD), Math.sin(L.roll * RAD)];
  let nth = 0;
  const on = (u: number, v: number): Pt => {
    u += (hash(boil * 7 + ++nth) - 0.5) * 0.012; v += (hash(boil * 11 + nth) - 0.5) * 0.012;
    const z = Math.sqrt(Math.max(0, 1 - u * u - v * v)), x1 = u * cy + z * sy, z1 = z * cy - u * sy, y1 = v * cp + z1 * sp;
    return [x + (x1 * cr - y1 * sr) * r * 0.93, y + (x1 * sr + y1 * cr) * r * 0.93];
  };
  const w = r * 0.021 * thick;
  const line = (pts: Pt[], k = 1, heavy = 0.5) => ink(c, pts.map(([u, v]) => on(u, v)), w * k, heavy);
  c.fillStyle = color;
  for (const s of [-1, 1]) {
    const [inn, outer, bow] = L.brow;
    line([[s * 0.76, outer], [s * 0.45, (inn + outer) / 2 - 0.1 - bow], [s * 0.12, inn]], 1.15, 0.6);
    line([[s * 0.42, (inn + outer) / 2 + 0.03 - bow * 0.5], [s * 0.2, inn - 0.02]], 0.7);
    const shut = L.wink * (s > 0 ? 1 : -1), [top, low] = [L.eye[0] + Math.max(0, shut), L.eye[1] - Math.max(0, shut) * 0.4], mid = (top + low) / 2;
    if (low - top < 0.09) { // shut: one curve, with a second under it
      line([[s * 0.8, mid - 0.06], [s * 0.5, mid + 0.05], [s * 0.15, mid + 0.06]], 1.25);
      line([[s * 0.76, mid + 0.01], [s * 0.5, mid + 0.09], [s * 0.2, mid + 0.07]], 0.8);
    } else {
      line([[s * 0.86, mid - 0.08], [s * 0.68, top + 0.05], [s * 0.42, top], [s * 0.2, mid - 0.09], [s * 0.15, mid + 0.03]], 1.2);
      line([[s * 0.86, mid - 0.1], [s * 0.74, low - 0.09], [s * 0.5, low], [s * 0.26, low - 0.02]], 1.2);
      if (low - top > 0.17) {
        const [px, py] = on(s * 0.48 + L.look[0], mid + L.look[1]), [qx, qy] = on(s * 0.48 + L.look[0] + 0.1, mid + L.look[1]);
        c.save();
        c.translate(px, py);
        c.rotate(Math.atan2(qy - py, qx - px));
        c.scale(Math.max(0.35, Math.min(1, Math.hypot(qx - px, qy - py) / (r * 0.09))), 1);
        letters(c, 0, 0, r * 0.11, color);
        c.restore();
      }
      c.fillStyle = color;
    }
    for (let i = 0; i < 3 * L.under; i++) line([[s * (0.8 - i * 0.06), low - 0.02 + i * 0.045], [s * 0.55, low + 0.045 + i * 0.05], [s * (0.24 + i * 0.08), low + 0.02 + i * 0.05]], 0.75);
    if (L.frown) { line([[s * 0.04, L.brow[0] - 0.05], [s * 0.075, L.brow[0] + 0.03]], 0.7 * L.frown); line([[s * 0.13, L.brow[0] + 0.03], [s * 0.16, L.brow[0] + 0.12]], L.frown); }
    if (L.frown > 0.8) line([[s * 0.1, L.brow[0] - 0.24], [s * 0.05, L.brow[0] - 0.1]], 0.7);
  }
  if (L.frown > 0.6) for (const [a, b] of [[-0.05, 0.02], [-0.03, 0.06]]) line([[a, L.brow[0] + 0.1 + b], [0, L.brow[0] + 0.13 + b], [-a, L.brow[0] + 0.1 + b]], 0.6);
  c.fillStyle = color = lips;
  const [mx, my, mw, open, tilt] = L.mouth, lip = (k: number, dy: number): Pt => [mx + k * mw * 0.5, my - k * tilt + dy];
  if (open < 0.06) {
    line([lip(-1, 0.05), lip(-0.1, -0.03), lip(0.55, 0)], 1);
    line([lip(0.7, 0), lip(1, 0.05)], 0.9);
  } else {
    const up = [lip(-1, 0.02), lip(-0.6, -open * 0.55), lip(0.1, -open * 0.72), lip(0.8, -open * 0.62), lip(1, -0.02)], low = [lip(0.92, open * 0.32), lip(0.3, open * 0.62), lip(-0.4, open * 0.66), lip(-0.92, open * 0.34)];
    const shape = blob([...up, ...low].map(([u, v]) => on(u, v)), 4);
    c.fillStyle = L.teeth >= 1 ? '#ffffff' : color;
    c.fill(shape);
    if (L.teeth < 1) { // two rows of teeth, with fangs
      c.save();
      c.clip(shape);
      c.fillStyle = '#ffffff';
      const t = 0.14 + L.teeth * 0.4;
      c.fill(blob([lip(-1.1, -open), lip(1.1, -open), lip(1, -open * (0.42 - t)), lip(0.72, -open * (0.2 - t)), lip(0.6, -open * (0.42 - t)), lip(0, -open * (0.4 - t)), lip(-0.62, -open * (0.34 - t)), lip(-0.76, -open * (0.05 - t)), lip(-0.92, -open * (0.3 - t))].map(([u, v]) => on(u, v)), 3));
      c.fill(blob([lip(-1, open), lip(1, open), lip(0.9, open * (0.36 - t * 0.5)), lip(0.4, open * (0.42 - t * 0.5)), lip(-0.5, open * (0.46 - t * 0.5)), lip(-0.74, open * (0.2 - t * 0.5))].map(([u, v]) => on(u, v)), 3));
      c.restore();
    }
    c.fillStyle = color;
    line([...up], 1.2);
    line([lip(1, -0.02), ...low, lip(-1, 0.02)], 1.2);
    if (L.teeth >= 1) { line([lip(-0.9, 0.01), lip(0, -0.02), lip(0.9, -0.01)], 0.9); for (const k of [-0.98, 0.98]) line([lip(k, -open * 0.3), lip(k * 0.9, 0), lip(k * 0.93, open * 0.24)], 2.6); }
  }
  line([[mx - 0.12, my + Math.max(0.12, open * 0.75) + 0.05], [mx + 0.02, my + Math.max(0.12, open * 0.75) + 0.08], [mx + 0.16, my + Math.max(0.12, open * 0.75) + 0.03]], 0.8);
}

// ---------- arms and fists ----------

/** How a limb is lit: on white paper ('soft' where it lies on more of him), out in space, or in the dark. */
export type Skin = 'paper' | 'soft' | 'space' | 'plain';
export function flesh(c: Ctx, p: Path2D, skin: Skin, fill: string | CanvasGradient = RED, k = 1) {
  c.lineJoin = 'round';
  if (skin === 'space') for (const [w, a] of [[40, 0.06], [32, 0.08], [24, 0.12], [16, 0.2], [9, 0.5]]) { c.strokeStyle = `rgba(110,232,226,${a})`; c.lineWidth = w * k; c.stroke(p); }
  const soft = () => { for (const [w, a] of [[22, 0.16], [14, 0.24], [7, 0.4]]) { c.strokeStyle = `rgba(146,108,102,${a})`; c.lineWidth = w * k; c.stroke(p); } };
  if (skin === 'soft') soft();
  c.fillStyle = fill;
  c.fill(p);
  if (skin === 'paper') soft();
}

/** An open hand, fingers spread, pointing along `ang` (radians). */
export function claw(c: Ctx, x: number, y: number, r: number, ang: number, bend: number, skin: Skin, fill = RED, side = 1) {
  c.save();
  c.translate(x, y);
  c.rotate(ang);
  c.scale(1, side);
  const p = new Path2D();
  p.addPath(tube([[-r * 0.9, 0, r * 0.95], [0, 0, r * 1.35], [r * 0.45, 0, r * 1.15]]));
  for (const [i, a] of [-0.75, -0.28, 0.16, 0.6].entries()) {
    const l = r * [1.25, 1.55, 1.5, 1.2][i], b = a + bend;
    const k: Pt = [r * 0.5 + Math.cos(a) * l * 0.55, Math.sin(a) * l * 0.75];
    p.addPath(tube([[r * 0.3, Math.sin(a) * r * 0.6, r * 0.42], [...k, r * 0.4], [k[0] + Math.cos(b) * l * 0.6, k[1] + Math.sin(b) * l * 0.6, r * 0.3]]));
  }
  p.addPath(tube([[-r * 0.3, r * 0.4, r * 0.45], [r * 0.1, r * 1.05, r * 0.4], [r * 0.65, r * 1.3, r * 0.3]]));
  flesh(c, p, skin, fill, r / 60);
  c.restore();
}

const ARM: Pt[] = [[-4.4, -0.42], [-3, -0.5], [-1.9, -0.62], [-1.1, -0.86], [-0.4, -1.04], [0.3, -1.08], [0.62, -0.9], [0.7, 0], [0.5, 0.86], [0, 1.02], [-0.7, 0.96], [-1.3, 0.74], [-2, 0.58], [-3, 0.5], [-4.4, 0.42]];
/** The same hand cut off at the wrist, for arms drawn to fit. */
const HAND: Pt[] = [[-1.45, -0.34], [-1.1, -0.72], [-0.4, -1.04], [0.3, -1.08], [0.62, -0.9], [0.7, 0], [0.5, 0.86], [0, 1.02], [-0.7, 0.96], [-1.15, 0.62], [-1.45, 0.34]];
/** Each finger folded over the next: [left, top, right, bottom]. */
const FINGERS = [[0.04, -1.09, 0.98, -0.58], [0.1, -0.62, 1.16, -0.1], [0.08, -0.14, 1.13, 0.36], [0.02, 0.32, 0.98, 0.8]];
/** A fist and the arm behind it, thrown toward +x. Around (0, 0), one unit from the middle to the knuckles. */
export function fist(c: Ctx, skin: Skin, base = RED, shade = SHADE, dark = '#120203', hand = false) {
  const thin = hand ? 0.034 : 0.055, arm = blob(hand ? HAND : ARM), fingers = FINGERS.map(([l, t, r, b]) => { const p = new Path2D(); p.roundRect(l, t, r - l, b - t, [0.12, 0.24, 0.24, 0.12]); return p; });
  const thumb = tube([[-0.95, 0.62, 0.5], [-0.35, 0.72, 0.52], [0.24, 0.62, 0.46], [0.6, 0.5, 0.38]]);
  c.save();
  c.lineJoin = c.lineCap = 'round';
  for (const [w, ink] of skin === 'space' ? [[0.84, 'rgba(70,215,185,0.05)'], [0.68, 'rgba(70,215,185,0.07)'], [0.52, 'rgba(70,215,185,0.1)'], [0.36, 'rgba(80,220,195,0.16)'], [0.2, 'rgba(110,232,226,0.45)']] as const : skin === 'plain' ? [[0.2, PINK_RIM]] as const : []) {
    c.strokeStyle = ink; c.lineWidth = w;
    for (const p of [arm, ...fingers, thumb]) c.stroke(p);
  }
  c.fillStyle = base;
  c.fill(arm);
  c.save();
  c.clip(arm);
  c.fillStyle = shade; // lit from above and ahead
  c.fill(blob([[-4.8, 0.05], [-2.6, 0.16], [-1.4, 0.3], [-0.5, 0.5], [0.3, 0.7], [0.4, 1.3], [-1.4, 1.3], [-4.8, 0.9]]));
  c.fillStyle = dark; // hatching, dragged back along the arm
  for (let i = 0; i < (hand ? 0 : 34); i++) {
    const x = -3.9 + hash(i + 2) * 3.7, up = i % 3 === 0, y = up ? -0.95 + hash(i + 5) * 0.4 : 0.1 + hash(i + 5) * 0.85, l = 0.25 + hash(i + 9) * 0.75, w = 0.025 + hash(i + 4) * 0.07;
    c.beginPath(); c.moveTo(x - l, y - (up ? -0.04 : 0.05)); c.lineTo(x, y - w); c.lineTo(x + 0.08, y + w); c.fill();
  }
  c.restore();
  for (const [i, p] of fingers.entries()) {
    c.fillStyle = base; c.fill(p);
    c.save();
    c.clip(p);
    const [l, t, r, b] = FINGERS[i];
    c.fillStyle = shade;
    c.fillRect(l, b - 0.17, r - l, 0.2); // the underside
    c.fillStyle = 'rgba(255,150,120,0.5)';
    c.fillRect(l + 0.3, t + 0.09, r - l - 0.46, 0.055); // light on the knuckle
    c.restore();
    c.strokeStyle = dark; c.lineWidth = thin; c.stroke(p);
  }
  c.fillStyle = base; c.fill(thumb);
  c.strokeStyle = dark; c.lineWidth = thin; c.stroke(thumb);
  c.fillStyle = dark;
  for (const pts of [[[-0.75, -0.62], [-0.35, -0.7], [0, -0.62]], [[-0.85, -0.2], [-0.4, -0.24], [0.02, -0.14]], [[0.28, 0.52], [0.36, 0.62], [0.32, 0.74]]] as Pt[][]) ink(c, pts, 0.07);
  c.restore();
}
/** The same as a picture, pointing right, its knuckles 40 px from the right edge: his giant fists come by the dozen. */
export const FIST_SPRITE = once(() => {
  const [cv, c] = canvas(420, 260);
  c.translate(300, 128);
  c.scale(78, 78);
  fist(c, 'plain');
  c.setTransform(1, 0, 0, 1, 0, 0);
  const g = c.createLinearGradient(0, 0, 190, 0); // the arm fades into nothing
  g.addColorStop(0, 'rgba(0,0,0,1)'); g.addColorStop(1, 'rgba(0,0,0,0)');
  c.globalCompositeOperation = 'destination-out';
  c.fillStyle = g;
  c.fillRect(0, 0, 190, 260);
  return cv;
});

/** Ink lines racing outward from the middle of a 1024 px square, which stays empty. */
export const SPEED = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(1024, 1024);
  c.translate(512, 512);
  c.fillStyle = '#0a0506';
  for (let i = 0; i < 58; i++) { // in bundles, like strokes of a dry brush
    const a = hash(i + n * 91) * TAU, near = 120 + hash(i + n * 17 + 9) * 170, far = Math.min(508, near + 90 + hash(i + 5) * 420); // all end inside, or the picture has a square edge
    for (let k = 0; k < 9; k++) {
      const b = a + (hash(i * 9 + k + n) - 0.5) * 0.075, [s, e] = [near + hash(i + k * 3) * 60, far - hash(i * 2 + k) * 80], w = 0.002 + hash(i + k) ** 2 * 0.011;
      c.beginPath();
      c.moveTo(Math.cos(b) * s, Math.sin(b) * s);
      c.lineTo(Math.cos(b - w) * (s * 0.4 + e * 0.6), Math.sin(b - w) * (s * 0.4 + e * 0.6));
      c.lineTo(Math.cos(b) * e, Math.sin(b) * e);
      c.lineTo(Math.cos(b + w) * (s * 0.4 + e * 0.6), Math.sin(b + w) * (s * 0.4 + e * 0.6));
      c.fill();
    }
  }
  return cv;
}));

const beams = new Map<string, HTMLCanvasElement>();
/** A beam that narrows to nothing at both ends, white in the middle, with a soft glow. */
function beam(glow: string) {
  let cv = beams.get(glow);
  if (cv) return cv;
  const [W, H, rgb] = [512, 128, glow.split(',').map(Number)], [made, c] = canvas(W, H), img = c.createImageData(W, H);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const e = 1 - Math.abs(x - W / 2 + 0.5) / (W / 2), d = Math.abs(y - H / 2 + 0.5) / (H / 2), past = Math.max(0, d - e * 0.16) / (0.12 + 0.88 * e), at = (y * W + x) * 4;
    const white = Math.max(0, 1 - past * 9), a = Math.max(white, Math.min(1, Math.exp(-past * past * 11) * 0.72 * Math.min(1, e * 5)) * Math.min(1, (1 - d) * 4));
    for (let i = 0; i < 3; i++) img.data[at + i] = 255 * white + rgb[i] * (1 - white);
    img.data[at + 3] = a * 255;
  }
  c.putImageData(img, 0, 0);
  beams.set(glow, (cv = made));
  return cv;
}
/** A white flare in the shape of a cross, `w` thick and `reach` long each way. */
export function flare(c: Ctx, x: number, y: number, w: number, reach = 1300, glow = '255,70,120') {
  const h = w / 0.16;
  c.save();
  c.translate(x, y);
  for (const turn of [0, Math.PI / 2]) { c.rotate(turn); c.drawImage(beam(glow), -reach, -h / 2, reach * 2, h); }
  c.restore();
}

/** Deep space full of dust: soft clouds of color ([x, y, radius, 'r,g,b', strength]) and thousands of specks. 1280x720. */
export const galaxy = (seed: number, sky: string, clouds: [number, number, number, string, number][], suns: Pt[]) => once(() => {
  const [cv, c] = canvas(1280, 720);
  c.fillStyle = sky;
  c.fillRect(0, 0, 1280, 720);
  const puff = (x: number, y: number, r: number, rgb: string, a: number) => {
    const g = c.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, `rgba(${rgb},${a})`); g.addColorStop(0.45, `rgba(${rgb},${a * 0.55})`); g.addColorStop(1, `rgba(${rgb},0)`);
    c.fillStyle = g;
    c.fillRect(x - r, y - r, r * 2, r * 2);
  };
  for (const k of clouds) puff(...k);
  for (let i = 0; i < 26; i++) { const k = clouds[i % clouds.length]; puff(k[0] + (hash(seed + i) - 0.5) * k[2] * 1.3, k[1] + (hash(seed + i + 50) - 0.5) * k[2], 70 + hash(seed + i + 90) * 130, i % 3 ? k[3] : '255,235,250', 0.1); }
  c.lineCap = 'round';
  for (let i = 0; i < 5200; i++) { // specks, each a short dash
    const [x, y, a, l] = [hash(i + seed) * 1280, hash(i + seed + 4000) * 720, hash(i + 9) * TAU, 0.6 + hash(i + 77) ** 2.4 * 6];
    c.strokeStyle = i % 4 ? '#ffffff' : '#ffd7f0';
    c.globalAlpha = 0.25 + hash(i + 31) * 0.75;
    c.lineWidth = 1.2 + hash(i + 13) ** 3 * 2.2;
    c.beginPath(); c.moveTo(x, y); c.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); c.stroke();
  }
  c.globalAlpha = 1;
  for (const [x, y] of suns) { puff(x, y, 34, '255,240,255', 0.9); puff(x, y, 11, '255,255,255', 1); }
  return cv;
});
/** The galaxy he runs through. */
export const PINK_SPACE = galaxy(1, '#1a0b2a', [[160, 330, 620, '226,64,170', 0.75], [420, 120, 460, '196,40,120', 0.6], [1020, 260, 560, '98,70,205', 0.85], [760, 560, 420, '150,60,150', 0.5], [1240, 520, 320, '180,40,110', 0.5], [80, 700, 340, '190,30,50', 0.7]], [[96, 92], [822, 48], [958, 324]]);
