// The three weapons: what they look like, what they leave in the air when they are swung, and the crates they come in. Painted once, then stamped.
import { GUN } from '../sim/constants';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';
import { CLOUDLET } from './sets';
import { halo } from './downpour';
import { twinkle } from './powers';

const RES = 5, OUT = '#0d0f1c';
/** Each lies along +x with the hand at 0,0 and its business side down (+y). [left, top, width, height] of its picture, how far it sticks out of the hand, and the middle of it. */
const FRAME: Record<number, [number, number, number, number]> = { 1: [-18, -13, 82, 26], 2: [-22, -28, 84, 58], 3: [-14, -14, 60, 34] };
export const REACH = [0, 55, 52, 0];
const MIDDLE = [0, 23, 26, 14];
export const SPAN = [0, 76, 72, 48];

const outline = (c: Ctx, path: () => void, fill: string | CanvasGradient, w = 2.4) => { c.beginPath(); path(); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = w; c.stroke(); c.fillStyle = fill; c.fill(); };
const down = (c: Ctx, y0: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
/** Leather, wound around something. */
function wound(c: Ctx, x0: number, x1: number, r: number, dark: string, light: string, step = 3) {
  outline(c, () => c.roundRect(x0, -r, x1 - x0, r * 2, r * 0.7), dark, 2.2);
  c.save(); c.beginPath(); c.roundRect(x0, -r, x1 - x0, r * 2, r * 0.7); c.clip();
  c.strokeStyle = light; c.lineWidth = step * 0.42; c.beginPath(); for (let x = x0 - 4; x < x1 + 4; x += step) { c.moveTo(x, r + 1); c.lineTo(x + step, -r - 1); } c.stroke();
  c.fillStyle = 'rgba(0,0,0,0.35)'; c.fillRect(x0, r * 0.25, x1 - x0, r);
  c.restore();
}

/** One edge, and it has been used: a dark spine, a line of light where it was ground, two notches. */
function sword(c: Ctx) {
  wound(c, -14, 4, 2.7, '#5c0f1c', '#c93a47');
  outline(c, () => c.arc(-15, 0, 2.9, 0, TAU), down(c, -3, 3, '#ffe9a8', '#c98a2a', '#6b3f10'));
  const blade = () => { c.moveTo(6, -3.8); c.quadraticCurveTo(34, -7.4, 51, -5.6); c.lineTo(62, 1.6); c.quadraticCurveTo(46, 6.4, 33.5, 5.7); c.lineTo(32.4, 4.6); c.lineTo(31.4, 5.6); c.quadraticCurveTo(22, 5.2, 20, 5); c.lineTo(19, 4.1); c.lineTo(18.2, 4.8); c.lineTo(6, 4); };
  outline(c, blade, down(c, -7, 6, '#4c5578', '#77829f', '#b9c4dc', '#eef3ff'));
  c.save(); c.beginPath(); blade(); c.clip();
  c.fillStyle = '#2d3350'; c.beginPath(); c.moveTo(6, -6); c.quadraticCurveTo(34, -9, 52, -6.6); c.lineTo(48, -3.6); c.quadraticCurveTo(30, -4.4, 6, -1.8); c.fill(); // the spine
  c.strokeStyle = '#565f86'; c.lineWidth = 0.8; c.beginPath(); c.moveTo(9, -0.2); c.quadraticCurveTo(30, -2.6, 45, -1.8); c.stroke(); // the groove
  c.fillStyle = '#ffffff'; c.beginPath(); c.moveTo(6, 2.6); c.quadraticCurveTo(38, 4.4, 62, 1.6); c.quadraticCurveTo(46, 8, 6, 8); c.fill(); // where it was ground
  c.strokeStyle = 'rgba(255,255,255,0.35)'; c.lineWidth = 0.5; c.beginPath(); for (let i = 0; i < 9; i++) { const x = 9 + i * 5.4; c.moveTo(x, 2.6); c.lineTo(x + 1.6, -1); } c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.5)'; poly(c, [39, -8], [43, -8], [38, 8], [34, 8]);
  c.restore();
  outline(c, () => { c.moveTo(3, -10); c.quadraticCurveTo(9, -9, 8.6, -3.6); c.lineTo(8.6, 3.6); c.quadraticCurveTo(8.4, 9, 12, 11.4); c.quadraticCurveTo(4.6, 11.4, 3.6, 5); c.lineTo(3.4, -4); }, down(c, -10, 11, '#fff0b8', '#d99a34', '#7c4a14'));
  c.fillStyle = '#c9243a'; c.beginPath(); c.arc(6, 0, 1.7, 0, TAU); c.fill(); c.fillStyle = '#ff9aa6'; c.beginPath(); c.arc(5.5, -0.6, 0.6, 0, TAU); c.fill();
}

/** A block of iron on a stick: one side to hit with, one to break things open with. */
function hammer(c: Ctx) {
  outline(c, () => c.roundRect(-18, -2.3, 60, 4.6, 1.6), down(c, -2.4, 2.4, '#a9713f', '#7a4b26', '#3f2412'));
  c.strokeStyle = 'rgba(30,14,6,0.6)'; c.lineWidth = 0.5; c.beginPath(); for (let i = 0; i < 5; i++) { c.moveTo(2 + i * 6, -1 + (i % 3)); c.lineTo(8 + i * 6, -1.3 + (i % 3)); } c.stroke();
  wound(c, -15, 5, 3, '#2a2233', '#6b5a80', 3.4);
  outline(c, () => c.roundRect(-20, -3.6, 5, 7.2, 1.6), down(c, -4, 4, '#cdd5ea', '#5b6383'));
  const steel = c.createLinearGradient(0, -26, 0, 27);
  for (const [at, color] of [[0, '#30364f'], [0.3, '#59617f'], [0.55, '#8c96b5'], [0.8, '#6a7392'], [1, '#30364f']] as const) steel.addColorStop(at, color);
  const head = () => { c.moveTo(33, -10); c.lineTo(40, -25); c.lineTo(45, -25); c.lineTo(55, -10); c.lineTo(56, 12); c.lineTo(32, 12); };
  outline(c, head, steel, 2.8);
  const face = () => { c.moveTo(30, 12); c.lineTo(58, 12); c.lineTo(60, 17); c.lineTo(59, 26); c.lineTo(29, 26); c.lineTo(28, 17); };
  outline(c, face, down(c, 11, 27, '#b9c3dd', '#7d86a5', '#3c4260'), 2.8);
  c.fillStyle = 'rgba(255,255,255,0.7)'; c.fillRect(30.5, 12.8, 27, 1.2); // the edge that catches the light
  c.fillStyle = '#eef3ff'; c.fillRect(30, 24, 28, 1.6);
  c.strokeStyle = 'rgba(10,12,28,0.55)'; c.lineWidth = 0.9; c.beginPath(); for (const [x, y, u, v] of [[34, 18, 37, 23], [37, 23, 36, 26], [50, 15, 53, 19], [53, 19, 51, 22], [44, 20, 45, 25]]) { c.moveTo(x, y); c.lineTo(u, v); } c.stroke(); // it has hit harder things than people
  c.fillStyle = 'rgba(255,255,255,0.28)'; poly(c, [35, -10], [41, -24], [42.5, -24], [38, -10], [38, 11], [35, 11]);
  for (const y of [-7, 6]) { outline(c, () => c.rect(31.4, y - 1.8, 25.4, 3.6), down(c, y - 2, y + 2, '#ffd98a', '#b97a26', '#5f3a10'), 1.4); c.fillStyle = '#fff3cf'; for (const x of [34, 44, 54]) { c.beginPath(); c.arc(x, y, 0.9, 0, TAU); c.fill(); } }
  c.save(); c.shadowColor = '#ff7a1e'; c.shadowBlur = 5 * RES; c.strokeStyle = '#ffb04a'; c.lineWidth = 1.5; c.lineCap = 'round'; c.beginPath(); c.moveTo(40, -3.4); c.lineTo(48, -3.4); c.lineTo(44, 2.6); c.closePath(); c.moveTo(44, -3.4); c.lineTo(44, 2.6); c.stroke(); c.restore();
}

/** Six shots, and it was somebody's grandfather's. */
function revolver(c: Ctx) {
  outline(c, () => { c.moveTo(-3, -3); c.lineTo(5, -1); c.quadraticCurveTo(3, 6, 1, 15); c.quadraticCurveTo(-3, 18, -9, 14.5); c.quadraticCurveTo(-7, 6, -6, 1); }, down(c, -3, 16, '#a85a2c', '#6d3215', '#3a170a'));
  c.strokeStyle = 'rgba(255,190,120,0.4)'; c.lineWidth = 0.6; c.beginPath(); for (let i = 0; i < 4; i++) { c.moveTo(-5 + i * 0.4, 3 + i * 3); c.quadraticCurveTo(-2, 2 + i * 3, 1.4 - i * 0.5, 3.6 + i * 3); } c.stroke();
  c.strokeStyle = OUT; c.lineWidth = 2.8; c.beginPath(); c.arc(8.4, 3.4, 4.6, -0.3, 3.3); c.stroke(); c.strokeStyle = '#d99a34'; c.lineWidth = 1.3; c.stroke(); // around the trigger
  c.strokeStyle = '#c7cfe6'; c.lineWidth = 1.3; c.beginPath(); c.moveTo(7.6, 0); c.quadraticCurveTo(9.4, 3, 7.8, 5); c.stroke();
  const steel = down(c, -10, 1, '#e4eaf9', '#8792b3', '#3d4462');
  outline(c, () => { c.moveTo(13, -9.4); c.lineTo(43, -9.4); c.lineTo(43, -3.6); c.lineTo(38, -3.2); c.lineTo(36, -0.4); c.lineTo(16, -0.4); }, steel); // the barrel, and what pushes the shells out
  c.fillStyle = 'rgba(13,15,28,0.55)'; for (let i = 0; i < 4; i++) c.fillRect(21 + i * 4.4, -8.6, 2.6, 1.1);
  c.fillStyle = 'rgba(13,15,28,0.4)'; c.fillRect(18, -3.7, 19, 0.9); c.fillStyle = 'rgba(255,255,255,0.75)'; c.fillRect(15, -7.1, 27, 0.8);
  outline(c, () => { c.moveTo(38, -9.4); c.lineTo(41.6, -12.6); c.lineTo(42.4, -9.4); }, '#d3122a', 1.4);
  outline(c, () => { c.moveTo(-6, -8); c.lineTo(4, -10.4); c.lineTo(16, -10.4); c.lineTo(16, 1); c.lineTo(-3, 1); }, down(c, -10, 1, '#b7c0d9', '#66708f', '#333a56')); // the frame
  outline(c, () => { c.moveTo(-6, -7); c.lineTo(-11.5, -12.4); c.lineTo(-8.4, -12.8); c.lineTo(-2.4, -9.4); }, '#7d88a8', 1.6); // cocked
  outline(c, () => c.roundRect(3.4, -9.6, 11, 9.4, 2), down(c, -10, 0, '#ffe3a0', '#d99a34', '#74460f'), 1.8); // the drum
  c.strokeStyle = 'rgba(60,30,5,0.8)'; c.lineWidth = 1.3; c.beginPath(); for (const y of [-7.4, -4.6, -1.8]) { c.moveTo(5.4, y); c.lineTo(12.6, y); } c.stroke();
}

const PICTURES: Record<number, () => HTMLCanvasElement> = Object.fromEntries([[1, sword], [2, hammer], [3, revolver]].map(([k, paint]) => [k, once(() => {
  const [x, y, w, h] = FRAME[k as number], [cv, c] = canvas(w * RES, h * RES);
  c.scale(RES, RES); c.translate(-x, -y); (paint as (c: Ctx) => void)(c);
  return cv;
})]));

/** Sword (1), hammer (2) or gun (3): the hand is at 0,0 and it points along +x. */
export function drawWeapon(c: Ctx, kind: number) { const [x, y, w, h] = FRAME[kind]; c.drawImage(PICTURES[kind](), x, y, w, h); }
/** The same with its middle at 0,0 and `size` long, for menus and crates. */
export function weaponIcon(c: Ctx, kind: number, size: number) { c.save(); c.scale(size / SPAN[kind], size / SPAN[kind]); c.translate(-MIDDLE[kind], kind === GUN ? -1 : 0); drawWeapon(c, kind); c.restore(); }

const EMBER = halo('255,120,40'), STEELY = halo('170,205,255'), GOLDEN = halo('255,205,90');
const HUE: Record<number, [string, string, string]> = { 1: ['#4b78ff', '#bcd6ff', '#ffffff'], 2: ['#ff6a1e', '#ffc27a', '#fff3dc'], 3: ['#ffb52e', '#ffe08a', '#ffffff'] };
const GLOWS: Record<number, () => HTMLCanvasElement> = { 1: STEELY, 2: EMBER, 3: GOLDEN };
export const hueOf = (kind: number) => HUE[kind];

/** What is on a weapon while it is held: light running down a blade, a hammer that gets hot when it is swung. `heat` 0..1. */
export function shine(c: Ctx, kind: number, time: number, heat: number) {
  const was = c.globalAlpha;
  if (kind === 1) { const k = (time % 150) / 22; if (k < 1) twinkle(c, 10 + 48 * k, 2.6, 9 * Math.sin(k * Math.PI), 0.4, '#ffffff'); if (heat > 0) { c.globalAlpha = was * heat; c.drawImage(STEELY(), 0, -16, 66, 34); } }
  if (kind === 2) { const r = 20 + 14 * heat; c.globalAlpha = was * (0.35 + 0.15 * Math.sin(time * 0.08) + 0.5 * heat); c.drawImage(EMBER(), 44 - r, 4 - r, r * 2, r * 2); }
  c.globalAlpha = was;
}

/** The air a swung weapon leaves behind, over `pts` of [tip x, tip y, inner x, inner y], oldest first. A sword cuts a thin bright sheet out of it, a hammer drags half of it along. */
export function sweep(c: Ctx, kind: number, pts: [number, number, number, number][], alpha: number) {
  const n = pts.length;
  if (n < 3) return;
  const [deep, mid, hot] = HUE[kind], sheet = (depth: number, from: number, to: number, color: string, a: number, pow = 1.6) => {
    c.fillStyle = color; c.globalAlpha = alpha * a; c.beginPath();
    for (let i = from; i < n; i++) { const q = pts[i], k = to * (i / (n - 1)); c.lineTo(q[0] + (q[2] - q[0]) * k, q[1] + (q[3] - q[1]) * k); }
    for (let i = n - 1; i >= from; i--) { const q = pts[i], k = Math.max(to * (i / (n - 1)), depth * (i / (n - 1)) ** pow); c.lineTo(q[0] + (q[2] - q[0]) * k, q[1] + (q[3] - q[1]) * k); }
    c.fill();
  };
  if (kind === 1) {
    sheet(0.86, 0, 0, deep, 0.4); sheet(0.6, 0, 0, mid, 0.55); sheet(0.16, Math.floor(n * 0.25), 0, hot, 1);
    for (const [k, from] of [[0.34, 0.5], [0.52, 0.62], [0.7, 0.74]] as const) { // the lines in it
      c.strokeStyle = hot; c.globalAlpha = alpha * 0.7; c.lineWidth = 1.4; c.beginPath();
      for (let i = Math.floor(n * from); i < n; i++) { const q = pts[i]; c.lineTo(q[0] + (q[2] - q[0]) * k, q[1] + (q[3] - q[1]) * k); }
      c.stroke();
    }
    return;
  }
  sheet(0.95, 0, 0, '#1b1626', 0.34, 1.1); sheet(0.7, 0, 0, deep, 0.5, 1.4); sheet(0.42, Math.floor(n * 0.3), 0.04, mid, 0.8, 1.8); sheet(0.2, Math.floor(n * 0.55), 0.06, hot, 1, 2);
  for (let i = Math.floor(n * 0.1); i < n; i += 4) { const q = pts[i], k = i / n, r = 6 + 9 * (1 - k); c.globalAlpha = alpha * 0.5 * k; c.drawImage(CLOUDLET(), q[0] - r, q[1] - r, r * 2, r * 2); }
}

/** What comes out of the front of a gun, for `k` 0..1: a tongue, two ears and a lot of smoke. Along +x. */
export function muzzle(c: Ctx, k: number, seed: number) {
  if (k < 0.55) {
    const s = 1 - k / 0.55, flame = (a: number, len: number, w: number, color: string) => { c.save(); c.rotate(a); c.fillStyle = color; c.beginPath(); c.moveTo(-2, -w * 0.5); c.quadraticCurveTo(len * 0.35, -w, len, 0); c.quadraticCurveTo(len * 0.35, w, -2, w * 0.5); c.fill(); c.restore(); };
    c.drawImage(GOLDEN(), -46 * s, -46 * s, 92 * s, 92 * s);
    for (const [color, m] of [['#ff6a1e', 1], ['#ffd23f', 0.72], ['#ffffff', 0.44]] as const) {
      flame(0, (64 + 14 * hash(seed)) * m * s, 11 * m, color);
      for (const side of [1, -1]) { flame(side * (1.05 + 0.2 * hash(seed + side)), 27 * m * s, 6 * m, color); flame(side * 0.42, (30 + 10 * hash(seed + 5 + side)) * m * s, 6 * m, color); }
    }
  }
  const was = c.globalAlpha;
  for (let i = 0; i < 4; i++) { const r = 5 + 11 * k * (0.6 + hash(seed + i)); c.globalAlpha = was * 0.5 * (1 - k); c.drawImage(CLOUDLET(), 6 + (10 + 26 * k) * (0.4 + hash(seed + i * 3)) - r, -14 * k * hash(seed + i * 7) + (hash(seed + i) - 0.5) * 9 - r, r * 2, r * 2); }
  c.globalAlpha = was;
}

/** A bullet: a hot needle, and the air it opened. Along +x. */
export function tracer(c: Ctx, len: number) {
  const g = c.createLinearGradient(-len, 0, 6, 0);
  g.addColorStop(0, 'rgba(255,170,60,0)'); g.addColorStop(0.75, 'rgba(255,190,80,0.55)'); g.addColorStop(1, 'rgba(255,240,200,0.9)');
  c.fillStyle = g; poly(c, [-len, 0], [-6, -3.4], [6, 0], [-6, 3.4]);
  c.drawImage(GOLDEN(), -13, -13, 26, 26);
  c.fillStyle = '#ffffff'; c.beginPath(); c.ellipse(0, 0, 8, 2, 0, 0, TAU); c.fill();
}

// ---------- the crates ----------

const BOX = 44, box = (kind: number) => once(() => {
  const [cv, c] = canvas(BOX * RES, BOX * RES), [deep, mid] = HUE[kind], h = 17;
  c.scale(RES, RES); c.translate(BOX / 2, BOX / 2);
  outline(c, () => c.roundRect(-h, -h, h * 2, h * 2, 2), down(c, -h, h, '#7c5130', '#5b3519', '#3a1f0e'), 3);
  for (let i = 0; i < 4; i++) { const y = -h + i * 8.5; c.fillStyle = `rgba(255,205,150,${0.1 + 0.08 * hash(i + kind)})`; c.fillRect(-h, y + 0.8, h * 2, 3); c.fillStyle = 'rgba(20,8,2,0.75)'; c.fillRect(-h, y + 7.7, h * 2, 0.9); c.strokeStyle = 'rgba(30,12,4,0.5)'; c.lineWidth = 0.5; c.beginPath(); c.moveTo(-h + 4 + 7 * hash(i), y + 4.6); c.quadraticCurveTo(0, y + 3 + 3 * hash(i + 3), h - 4, y + 5); c.stroke(); }
  // light through the cracks
  c.save(); c.shadowColor = mid; c.shadowBlur = 4 * RES; c.fillStyle = mid; for (const y of [-8.8, -0.3, 8.2]) c.fillRect(-h + 5 + 6 * hash(y + kind), y, 10 + 6 * hash(y), 0.8); c.restore();
  const iron = down(c, -h, h, '#aab3cf', '#5d6685', '#2f3550');
  for (const s of [-1, 1]) { outline(c, () => c.rect(s * (h - 2.5) - 2.8, -h - 0.6, 5.6, h * 2 + 1.2), iron, 1.6); outline(c, () => c.rect(-h - 0.6, s * (h - 2.5) - 2.6, h * 2 + 1.2, 5.2), iron, 1.6); }
  c.fillStyle = '#e8edfb'; for (const x of [-1, 1]) for (const y of [-1, 1]) { c.beginPath(); c.arc(x * (h - 2.4), y * (h - 2.4), 1.3, 0, TAU); c.fill(); }
  // what is in it, burned into the lid
  outline(c, () => c.arc(0, 0, 10.6, 0, TAU), '#1a0d08', 1.6);
  c.strokeStyle = deep; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 9.4, 0, TAU); c.stroke();
  c.save(); c.rotate(-Math.PI / 4); weaponIcon(c, kind, 17.5); c.restore();
  return cv;
});
const BOXES: Record<number, () => HTMLCanvasElement> = { 1: box(1), 2: box(2), 3: box(3) };
const SILK = once(() => {
  const [cv, c] = canvas(80 * RES, 64 * RES);
  c.scale(RES, RES); c.translate(40, 30);
  c.strokeStyle = 'rgba(235,240,255,0.75)'; c.lineWidth = 0.9; c.beginPath(); for (const x of [-31, -11, 11, 31]) { c.moveTo(x, -2); c.lineTo(x * 0.25, 32); } c.stroke();
  const dome = () => { c.moveTo(-33, 0); c.quadraticCurveTo(-30, -27, 0, -27); c.quadraticCurveTo(30, -27, 33, 0); c.quadraticCurveTo(22, -7, 11, 0); c.quadraticCurveTo(0, -7, -11, 0); c.quadraticCurveTo(-22, -7, -33, 0); };
  outline(c, dome, '#e9e4f4', 3);
  c.save(); c.beginPath(); dome(); c.clip();
  c.fillStyle = '#d3122a'; for (const s of [-1, 1]) { c.beginPath(); c.moveTo(0, -28); c.quadraticCurveTo(s * 13, -20, s * 11, 2); c.lineTo(s * 34, 2); c.quadraticCurveTo(s * 32, -28, 0, -28); c.fill(); }
  c.fillStyle = 'rgba(10,6,30,0.3)'; c.beginPath(); c.ellipse(0, 4, 40, 13, 0, 0, TAU); c.fill(); c.fillStyle = 'rgba(255,255,255,0.28)'; c.beginPath(); c.ellipse(-12, -20, 12, 4, -0.4, 0, TAU); c.fill();
  c.restore();
  return cv;
});

/** A crate with its middle at 0,0: on silk while it falls, and with a light over it while it waits for somebody. `landed` counts frames, or is -1 in the air. */
export function drawCrate(c: Ctx, kind: number, size: number, time: number, landed: number) {
  const k = size / 34, was = c.globalAlpha, glow = GLOWS[kind]();
  c.save(); c.scale(k, k);
  if (landed < 0) { c.save(); c.rotate(Math.sin(time * 0.06) * 0.07); c.drawImage(SILK(), -40, -80, 80, 64); c.restore(); }
  else {
    const up = 0.5 + 0.5 * Math.sin(time * 0.07);
    c.globalAlpha = was * 0.5; c.drawImage(glow, -11, -120, 22, 190); c.globalAlpha = was * (0.5 + 0.25 * up); c.drawImage(glow, -34, -34, 68, 68);
    c.globalAlpha = was;
    for (let i = 0; i < 3; i++) { const q = ((time * 0.012 + i / 3) % 1), s = 4.4 * Math.sin(q * Math.PI); twinkle(c, (hash(i + Math.floor(time * 0.012 + i / 3) * 7) - 0.5) * 34, -14 - 44 * q, s, 0, HUE[kind][1]); }
  }
  c.drawImage(BOXES[kind](), -BOX / 2, -BOX / 2, BOX, BOX);
  c.restore();
}

/** A splinter of the lid. */
export function plank(c: Ctx, x: number, y: number, size: number, rot: number, seed: number) {
  c.save(); c.translate(x, y); c.rotate(rot); c.fillStyle = OUT; c.fillRect(-size - 1, -size * 0.3 - 1, size * 2 + 2, size * 0.6 + 2); c.fillStyle = ['#7c5130', '#5b3519', '#aab3cf'][seed % 3]; c.fillRect(-size, -size * 0.3, size * 2, size * 0.6); c.restore();
}
