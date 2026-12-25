// What stands behind the portraits: each fighter's own place, with whatever is on their side in it. Painted once, 1000 x 640, then stamped.
import { glow, halo } from './downpour';
import { DAWN, FIELD } from './field';
import { DAWN as LAKE, view } from './lake';
import { EVENING } from './noon';
import { canvas, hash, once, TAU, type Ctx } from './paint';
import { thread } from './powers';
import { birdOfPrey, boulder, CANYON, fork, glove, INFERNO, MIDNIGHT, MOON, NEBULA, ORBIT, RUINS, STAR, TEMPEST, THEATRE } from './sets';

const W = 1000, H = 640;
const place = (img: () => HTMLCanvasElement, tint: string, k: number, paint: (c: Ctx) => void, zoom = 1.08, lift = 0) => once(() => {
  const [cv, c] = canvas(W, H), s = Math.max(W / 1280, H / 720) * zoom;
  c.drawImage(img(), W / 2 - 640 * s, H / 2 - 360 * s + lift, 1280 * s, 720 * s);
  c.globalCompositeOperation = 'soft-light'; c.globalAlpha = k; c.fillStyle = tint; c.fillRect(0, 0, W, H);
  c.globalCompositeOperation = 'source-over'; c.globalAlpha = 1;
  paint(c);
  const g = c.createRadialGradient(W / 2, H * 0.44, 180, W / 2, H * 0.5, 620); // eyes to the middle
  g.addColorStop(0, 'rgba(6,3,14,0)'); g.addColorStop(1, 'rgba(6,3,14,0.72)');
  c.fillStyle = g; c.fillRect(0, 0, W, H);
  return cv;
});
const HOT = halo('255,150,50'), DUSK = halo('168,96,255'), COLD = halo('120,255,226'), BLUE = halo('80,190,255'), ROSE = halo('255,96,190'), LEAF = halo('94,255,160'), COOL = halo('79,227,255');

/** Sen's lake, as large as the other places. */
const SHORE = once(() => { const [cv, c] = canvas(1280, 720); c.scale(2, 2); view(c, LAKE, 640); return cv; });

/** Where Vesper rings the bell. */
const BELL = once(() => { const [cv, c] = canvas(1280, 720); c.scale(1.85, 1.85); view(c, EVENING, 764, 1); return cv; });

const PLACES: Record<string, () => HTMLCanvasElement> = {
  ace: place(INFERNO, '#ff3a10', 0.5, (c) => { // it is always right behind him
    c.fillStyle = 'rgba(30,2,6,0.62)'; c.fillRect(0, 0, W, H);
    glow(c, HOT, W / 2, 200, 430, 0.62);
    birdOfPrey(c, W / 2, 92, 1.5, 40);
  }),
  brick: place(CANYON, '#7a35ff', 0.8, (c) => {
    glow(c, DUSK, W / 2, 250, 520, 1);
    c.save(); c.globalAlpha = 0.96; c.drawImage(MOON(), W / 2 - 290, -36, 580, 580);
    c.globalCompositeOperation = 'source-atop'; c.globalAlpha = 0.34; c.fillStyle = '#7a35ff'; c.beginPath(); c.arc(W / 2, 254, 284, 0, TAU); c.fill(); c.restore();
    for (const [ink0, w] of [['rgba(30,4,64,0.85)', 11], ['#9a4bff', 5], ['#f3e6ff', 1.8]] as const) { // and it has started to give
      const crack = (x: number, y: number, a: number, l: number, n: number, seed: number) => { if (!n) return; const [tx, ty] = [x + Math.cos(a) * l, y + Math.sin(a) * l]; c.strokeStyle = ink0; c.lineCap = 'round'; c.lineWidth = w * (n / 7); c.beginPath(); c.moveTo(x, y); c.lineTo(tx, ty); c.stroke(); crack(tx, ty, a + (hash(seed) - 0.5) * 1.5, l * (0.7 + 0.5 * hash(seed + 4)), n - 1, seed + 1); if (hash(seed + 9) > 0.55) crack(tx, ty, a + (hash(seed + 2) > 0.5 ? 0.9 : -0.9), l * 0.7, n - 2 > 0 ? n - 2 : 0, seed + 20); };
      crack(300, 60, 0.9, 34, 7, 3); crack(740, 130, 2.5, 32, 7, 14); crack(640, -30, 1.4, 30, 6, 31);
    }
    for (let i = 0; i < 9; i++) boulder(c, i, 60 + i * 112 + 40 * hash(i), 90 + 380 * hash(i + 5), 20 + 44 * hash(i + 9) ** 2, i);
  }),
  zip: place(MIDNIGHT, '#0f8f7a', 0.7, (c) => {
    glow(c, COLD, W / 2 + 70, 210, 420, 0.8); c.drawImage(MOON(), W / 2 - 92, 40, 330, 330);
    c.lineCap = 'round';
    for (let i = 0; i < 26; i++) { const y = 40 + hash(i) * 540, x = -80 + hash(i + 30) * 900, l = 160 + 380 * hash(i + 60); c.strokeStyle = `rgba(190,255,240,${0.12 + 0.34 * hash(i + 9)})`; c.lineWidth = 1.5 + 5 * hash(i + 90) ** 2; c.beginPath(); c.moveTo(x, y); c.bezierCurveTo(x + l * 0.4, y - 40, x + l * 0.6, y + 44, x + l, y - 8); c.stroke(); }
  }),
  volt: place(TEMPEST, '#1550ff', 0.6, (c) => {
    glow(c, BLUE, W / 2, 180, 520, 0.9);
    fork(c, 250, -20, 330, 520, 26, 2); fork(c, 800, -20, 700, 540, 30, 5); fork(c, 560, -20, 640, 300, 16, 9);
  }),
  comet: place(ORBIT, '#ff2f9a', 0.4, (c) => {
    c.globalCompositeOperation = 'lighter'; c.drawImage(NEBULA(), -60, -60, 1120, 660); c.globalCompositeOperation = 'source-over';
    glow(c, ROSE, W / 2, 240, 460, 0.8);
    for (const [x, y, r, l] of [[830, 90, 34, 420], [160, 250, 20, 250], [905, 380, 15, 200]]) { // his kind of rain
      c.save(); c.translate(x, y); c.rotate(-0.62); const g = c.createLinearGradient(0, 0, l, 0); g.addColorStop(0, '#fff3c8'); g.addColorStop(0.25, 'rgba(255,120,190,0.85)'); g.addColorStop(1, 'rgba(150,60,255,0)');
      c.fillStyle = g; c.beginPath(); c.moveTo(0, -r); c.quadraticCurveTo(l * 0.4, -r * 0.7, l, 0); c.quadraticCurveTo(l * 0.4, r * 0.7, 0, r); c.fill(); c.restore();
      glow(c, ROSE, x, y, r * 3.4, 1); c.drawImage(STAR(), x - r * 1.2, y - r * 1.2, r * 2.4, r * 2.4);
    }
  }),
  arsen: place(FIELD, '#8a1f6a', 0.35, (c) => glow(c, DAWN, W / 2, 300, 460, 0.55), 1.12),
  sen: place(SHORE, '#1c8a7a', 0.35, (c) => { // whatever falls in, one can see it for a long time
    glow(c, COLD, W / 2, 300, 420, 0.3);
    for (let i = 0; i < 5; i++) { const q = (i + 0.5) / 5; c.strokeStyle = `rgba(243,255,249,${0.85 * (1 - q)})`; c.lineWidth = 6 * (1 - q) + 1; c.beginPath(); c.ellipse(W / 2, 500, 70 + 470 * q, 14 + 82 * q, 0, 0, TAU); c.stroke(); }
  }, 1.12),
  vesper: place(BELL, '#ff8a3a', 0.4, (c) => { // the sun is as low as it gets, and right behind him
    glow(c, HOT, W / 2 - 20, 250, 460, 0.8);
    c.fillStyle = '#ffe3a0'; c.beginPath(); c.arc(W / 2 - 20, 246, 206, 0, TAU); c.fill(); c.fillStyle = '#fff6d6'; c.beginPath(); c.arc(W / 2 - 20, 246, 188, 0, TAU); c.fill();
    c.fillStyle = '#5b2145'; for (let i = 0; i < 9; i++) { const x = 60 + 880 * hash(i + 3), y = 40 + 190 * hash(i + 30), s = 9 + 11 * hash(i + 9); c.beginPath(); c.moveTo(x - s * 2, y - s * 0.7); c.quadraticCurveTo(x - s * 0.7, y - s * 0.8, x, y); c.quadraticCurveTo(x + s * 0.8, y - s * 0.9, x + s * 2.1, y - s * 0.4); c.quadraticCurveTo(x + s * 0.7, y - s * 0.4, x, y + s * 0.35); c.quadraticCurveTo(x - s * 0.7, y - s * 0.35, x - s * 2, y - s * 0.7); c.fill(); }
  }, 1.02),
  shinji: place(RUINS, '#1a9cd8', 0.75, (c) => { // where he has already been
    glow(c, COOL, W / 2 + 40, 330, 520, 0.7);
    for (let i = 0; i < 40; i++) { const y = 10 + hash(i) * 620, x = -120 + hash(i + 30) * 700, l = 260 + 560 * hash(i + 60), w = 1 + 7 * hash(i + 90) ** 3; c.globalAlpha = 0.14 + 0.4 * hash(i + 9); c.fillStyle = i % 3 ? '#9cf0ff' : '#ffd36a'; c.beginPath(); c.moveTo(x, y); c.lineTo(x + l, y - w * 0.5); c.lineTo(x + l, y + w * 0.5); c.fill(); }
    c.globalAlpha = 1;
  }),
  twine: place(THEATRE, '#0d7a4a', 0.5, (c) => { // whoever holds him is still up there
    glow(c, LEAF, W / 2, 330, 460, 0.7);
    for (const side of [-1, 1]) { const tips = glove(c, W / 2 + side * 250, 76, side, 20, 0.5, 300); tips.forEach(([x, y], i) => thread(c, x, y, W / 2 + side * (120 - i * 22), 660, side * 16, 1.6)); }
  }),
};
/** Fills w x h with the place somebody comes from; false when they have none of their own. */
export function backdrop(c: Ctx, id: string, w: number, h: number, t: number): boolean {
  const img = PLACES[id]?.();
  if (!img) return false;
  const s = Math.max(w / W, h / H) * (1.05 + 0.03 * Math.sin(t * 0.011));
  c.drawImage(img, w / 2 - (W / 2) * s + Math.sin(t * 0.008) * w * 0.012, h / 2 - (H / 2) * s, W * s, H * s);
  return true;
}
/** Has it painted ahead of time. */
export const prepareBackdrop = (id: string) => PLACES[id]?.();
