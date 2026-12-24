// Where Arsen gets them from: a field of snow at night in which every weapon there ever was stands in the ground.
import { drawArm, flatArm, SIZE, TIP, type Arm } from './armory';
import { glow, halo } from './downpour';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';
import { grain, picture, ridge, SH, SW } from './sets';

export const FROST = halo('150,170,255'), DAWN = halo('255,120,150');
const RAD = Math.PI / 180;
/** Those that stand on their other end, and how far that reaches from the hand. */
const BUTT: Partial<Record<Arm, number>> = { trident: 50, scythe: 52, staff: 78 };
const KINDS: Arm[] = ['katana', 'trident', 'longsword', 'scythe', 'greatsword', 'staff', 'katana', 'dagger', 'longsword', 'gun', 'trident', 'greatsword'];

/** One of them, stuck in the ground at (x, y); `haze` 0..1 is how much of the night lies between, in `tone`. */
export function planted(c: Ctx, arm: Arm, x: number, y: number, s: number, lean = 0, haze = 0, tone = '#2a2c5c', snow = true) {
  const butt = BUTT[arm], [tip] = TIP[arm], k = s * SIZE[arm];
  c.save();
  c.beginPath(); c.rect(x - 300 * s, y - 400 * s, 600 * s, 400 * s + 1); c.clip();
  c.translate(x, y); c.rotate(((butt ? -90 : 90) + lean) * RAD); c.scale(k, hash(x) > 0.5 ? k : -k); c.translate(butt ? butt * 0.88 : -tip * (arm === 'greatsword' ? 0.62 : 0.76), 0);
  if (haze < 1) drawArm(c, arm);
  if (haze > 0) { c.globalAlpha *= haze; flatArm(c, arm, tone); }
  c.restore();
  if (snow) { c.fillStyle = haze > 0.5 ? '#5a62a8' : '#c8d2ff'; c.beginPath(); c.ellipse(x, y + s, 13 * s, 3.4 * s, 0, 0, TAU); c.fill(); }
}
/** A bank of snow from one side to the other: lit along the top, blue below. */
function drift(c: Ctx, y: number, seed: number, amp: number, top: string, low: string, rim: string) {
  const at = (x: number) => y + amp * (Math.sin(x * 0.0052 + seed) + 0.5 * Math.sin(x * 0.0127 + seed * 2.3)), g = c.createLinearGradient(0, y - amp, 0, y + 210);
  g.addColorStop(0, top); g.addColorStop(1, low);
  c.fillStyle = g; c.beginPath(); c.moveTo(0, SH); for (let x = 0; x <= SW; x += 16) c.lineTo(x, at(x)); c.lineTo(SW, SH); c.fill();
  c.strokeStyle = rim; c.lineWidth = 2.4; c.beginPath(); for (let x = 0; x <= SW; x += 16) c.lineTo(x, at(x)); c.stroke();
  return at;
}
const row = (c: Ctx, at: (x: number) => number, n: number, seed: number, s: number, haze: number, tone: string, gap = 0) => {
  for (let i = 0; i < n; i++) {
    const x = ((i + 0.2 + 0.6 * hash(seed + i)) / n) * SW, deep = 40 * hash(seed + i * 5) * s;
    if (gap && Math.abs(x - SW / 2) < gap) continue;
    planted(c, KINDS[Math.floor(hash(seed + i * 3) * KINDS.length)], x, at(x) + 6 + deep, s * (0.8 + 0.5 * hash(seed + i * 7)), (hash(seed + i * 11) - 0.5) * 38, haze, tone);
  }
};
export const FIELD = picture(['#070720', '#15163f', '#34306f', '#7a5a9c', '#d88fa6'], (c) => {
  for (let i = 0; i < 190; i++) { c.globalAlpha = 0.25 + 0.7 * hash(i + 4) ** 2; c.fillStyle = i % 5 ? '#dfe6ff' : '#ffd6e4'; const r = 0.6 + 1.7 * hash(i + 9) ** 4; c.beginPath(); c.arc(hash(i) * SW, 400 * hash(i + 60) ** 1.3, r, 0, TAU); c.fill(); }
  c.globalAlpha = 1;
  glow(c, FROST, 905, 176, 360, 0.75); // the moon, and the light it throws on everything
  c.fillStyle = '#f2f4ff'; c.beginPath(); c.arc(905, 176, 66, 0, TAU); c.fill();
  c.fillStyle = 'rgba(150,164,230,0.5)'; for (const [x, y, r] of [[-24, -14, 15], [18, 20, 21], [30, -24, 9], [-10, 30, 8]]) { c.beginPath(); c.arc(905 + x, 176 + y, r, 0, TAU); c.fill(); }
  glow(c, DAWN, 420, 470, 520, 0.5);
  ridge(c, 5, 424, 168, ['#5a5494', '#403c7c', '#33336c'], 'rgba(214,206,255,0.55)', 12, (k) => k ** 1.5);
  ridge(c, 17, 468, 96, ['#37376f', '#2b2c5e'], 'rgba(190,190,255,0.35)', 12);
  row(c, drift(c, 470, 1, 10, '#6d72bd', '#4a4c92', '#aab2f0'), 46, 100, 0.34, 0.82, '#3c3d80');
  for (const [x, w, h, l] of [[214, 74, 330, 0.05], [1086, 60, 256, -0.07], [742, 38, 150, 0.04]]) { // stones somebody has put up, long before
    const y = 520, face: [number, number][] = [[x - w / 2, y], [x - w * 0.42 + h * l, y - h * 0.9], [x - w * 0.1 + h * l, y - h], [x + w * 0.36 + h * l, y - h * 0.93], [x + w / 2, y]];
    c.fillStyle = '#0d0b18'; poly(c, ...face.map(([a, b]) => [x + (a - x) * 1.1, y + (b - y) * 1.012] as [number, number])); c.fillStyle = '#25244e'; poly(c, ...face);
    c.fillStyle = '#3e3d78'; poly(c, face[2], face[3], face[4], [x + w * 0.18, y]); c.strokeStyle = 'rgba(200,206,255,0.7)'; c.lineWidth = 2; c.beginPath(); c.moveTo(...face[1]); c.lineTo(...face[2]); c.lineTo(...face[3]); c.stroke();
    c.strokeStyle = 'rgba(8,6,24,0.7)'; c.lineWidth = 1.6; for (let i = 0; i < 4; i++) { const v = y - h * (0.2 + 0.18 * i); c.beginPath(); c.moveTo(x - w * 0.2 + hash(i) * 20, v); c.lineTo(x + w * 0.12, v + 12 * (hash(i + 5) - 0.3)); c.lineTo(x + w * 0.24, v + 26); c.stroke(); }
    c.fillStyle = '#c8d2ff'; c.beginPath(); c.ellipse(x + h * l, y - h * 0.955, w * 0.36, h * 0.025, 0, 0, TAU); c.fill();
  }
  row(c, drift(c, 512, 2.4, 14, '#9ea8e6', '#5b61ac', '#e0e6ff'), 30, 200, 0.62, 0.5, '#2f3070');
  row(c, drift(c, 572, 4.1, 16, '#c3ccfa', '#6a72bc', '#f4f6ff'), 17, 300, 1.05, 0.2, '#22225a');
  row(c, drift(c, 652, 0.6, 14, '#dfe5ff', '#7d86cc', '#ffffff'), 10, 400, 1.7, 0.04, '#14143c', 150);
  grain(c, 0.05);
});
/** The ones right in front of the camera, for something to move past: 1280 x 460, clear above them. */
export const FOREGROUND = once(() => {
  const [cv, c] = canvas(SW, 460);
  for (let i = 0; i < 6; i++) planted(c, KINDS[(i * 5 + 1) % KINDS.length], 90 + i * 220 + 60 * hash(i), 458, 2.2 + 0.7 * hash(i + 4), (hash(i + 8) - 0.5) * 44, 0.78, '#0c0a26', false);
  return cv;
});
/** Snow coming down between `x0` and `x1`. */
export function snowfall(c: Ctx, x0: number, x1: number, h: number, time: number, n: number, wind = 1) {
  c.fillStyle = '#eef2ff';
  const was = c.globalAlpha;
  for (let i = 0; i < n; i++) {
    const near = hash(i + 3) ** 2, w = x1 - x0, x = x0 + ((((hash(i) * w + time * (0.6 + 2.2 * near) * wind + 16 * Math.sin(time * 0.02 + i)) % w) + w) % w), y = (hash(i + 7) * h + time * (0.9 + 2.6 * near)) % h;
    c.globalAlpha = was * (0.35 + 0.6 * near); const r = 1 + 3 * near; c.fillRect(x, y, r, r);
  }
  c.globalAlpha = was;
}
