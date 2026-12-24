// The plain the two long cutscenes are fought out on: a sky with nothing in it, what is left of a city, and ground that goes on forever.
import { H, lerp, ramp, W } from '../cinema';
import { POOL } from '../gore';
import { ink } from '../kj';
import { canvas, hash, once, poly, TAU, type Ctx } from '../paint';

export const WIDE = 1600;
/** A plain that goes on forever, 1600 wide, with the horizon at y = `edge`. `city` is how tall what is left of the towers is, `soft` puts the horizon out of focus for shots from close by, `blood` how much there is on the ground. */
export const land = (edge: number, sky: string[], ruins: string, ground: string[], light: number, seed: number, o: { city?: number; soft?: boolean; blood?: number } = {}) => once(() => {
  const [cv, sharp] = canvas(WIDE * 1.25, H * 1.25), [small, faint] = o.soft ? canvas(WIDE / 5, H / 5) : [cv, sharp], h = (n: number) => hash(seed + n);
  let c = faint;
  sharp.scale(1.25, 1.25); if (o.soft) c.scale(1 / 5, 1 / 5);
  c.fillStyle = ramp(c, 0, 0, 0, edge, ...sky); c.fillRect(0, 0, WIDE, H);
  // Everything here is laid down with a wide dry brush, from one side to the other.
  const brush = (n: number, y0: number, y1: number, color: string, a: number, thick: number, s: number) => { for (let i = 0; i < n; i++) { const y = lerp(y0, y1, h(i + s)), x = h(i + s + 99) * WIDE, l = 120 + 460 * h(i + s + 199), w = thick * (0.3 + h(i + s + 299) ** 2); c.globalAlpha = a * (0.4 + 0.6 * h(i + s + 399)); c.fillStyle = color; for (const dx of [-WIDE, 0, WIDE]) if (x + dx + l > 0 && x + dx - l < WIDE) ink(c, [[x + dx - l, y], [x + dx - l * 0.2, y + (h(i + s + 5) - 0.5) * 7], [x + dx + l * 0.4, y + (h(i + s + 7) - 0.5) * 7], [x + dx + l, y]], w, 0.4); } c.globalAlpha = 1; };
  brush(70, 0, edge - 20, '#000000', 0.2, 16, 0); brush(50, 10, edge, '#b9a9a6', 0.05 + 0.05 * light, 12, 1000);
  // Whatever stood here before: teeth on the horizon, three rows of them, each paler and further away.
  for (const [row, tall, a] of [[0, 34, 0.4], [1, 24, 0.7], [2, 13, 1]]) {
    c.globalAlpha = a; c.fillStyle = ruins; c.beginPath(); c.moveTo(0, edge + 2);
    for (let i = 0; i <= 200; i++) { const x = (i / 200) * WIDE, j = i % 200, big = h(Math.floor(j / 9) + row * 50) ** 1.4, up = tall * (0.16 + 0.55 * big + 0.42 * h(j + row * 300) ** 2) + (h(j + row * 90) > 0.93 ? tall * 0.7 : 0); c.lineTo(x, edge - up); c.lineTo(x + 3 + 4 * h(j + 700), edge - up * (0.7 + 0.3 * h(j + 40))); }
    c.lineTo(WIDE, edge + 2); c.fill();
  }
  if (o.city) for (const [row, a, wide] of [[0, 0.45, 26], [1, 1, 34]]) { // and people lived in it once: towers in groups, with their tops gone
    c.globalAlpha = a; c.fillStyle = ruins;
    for (let x = 0, i = row * 200; x < WIDE; i++) {
      const crowd = 0.5 + 0.5 * Math.sin(x * 0.011 + row * 2 + seed) * Math.sin(x * 0.0047 + seed), w = wide * (0.3 + 0.7 * h(i + 7000)), up = o.city * (0.18 + 0.82 * h(i + 7100) ** 1.6 * crowd) * (row ? 0.8 : 1), y = edge - up, bite = up * 0.3 * h(i + 7200);
      if (h(i + 7300) < 0.35 + 0.6 * crowd) { poly(c, [x, edge + 3], [x, y + bite], [x + w * 0.25, y + bite * 0.3], [x + w * 0.42, y + bite * 0.7], [x + w * 0.6, y], [x + w * 0.8, y + bite * 0.2], [x + w, y + bite * 1.3], [x + w * 1.04, edge + 3]); if (h(i + 7400) > 0.8) c.fillRect(x + w * 0.6, y - up * 0.34, 1.6, up * 0.36); }
      x += w * (0.75 + 0.7 * h(i + 7500));
    }
  }
  c.globalAlpha = 1;
  if (o.soft) { c.fillStyle = ramp(c, 0, edge - 16, 0, edge + 12, 'rgba(190,176,172,0)', 'rgba(190,176,172,0.34)', 'rgba(190,176,172,0)'); c.fillRect(0, edge - 16, WIDE, 28); }
  c.fillStyle = ramp(c, 0, edge, 0, H, ...ground); c.fillRect(0, edge, WIDE, H - edge);
  if (o.soft) { brush(40, edge + 8, H, '#1a0d08', 0.2, 12, 2000); brush(26, edge + 8, H, '#e6b78e', 0.1, 9, 3000); sharp.imageSmoothingQuality = 'high'; sharp.drawImage(small, 0, 0, WIDE, H); return cv; }
  c = sharp;
  brush(90, edge + 2, H, '#1a0d08', 0.22, 9, 2000); brush(80, edge + 2, H, '#e6b78e', 0.12 + 0.06 * light, 6, 3000);
  c.fillStyle = 'rgba(255,220,190,0.22)'; c.fillRect(0, edge, WIDE, 1.3);
  for (let i = 0; i < 90; i++) { const k = h(i + 4000) ** 1.5, x = h(i + 4100) * WIDE, y = edge + 6 + k * (H - edge - 6), r = 0.8 + 4.5 * k * h(i + 4200); c.fillStyle = '#24140d'; poly(c, [x - r, y], [x - r * 0.4, y - r * 0.9], [x + r * 0.6, y - r * 0.5], [x + r, y]); }
  for (let i = 0; i < (o.blood ?? 7); i++) { const k = 0.2 + 0.8 * h(i + 5000), y = edge + 14 + k * (H - edge - 30), w = 60 + 150 * k; c.globalAlpha = 0.75; c.drawImage(POOL[i % 5](), 0, 0, 160, 34, h(i + 5100) * (WIDE - w), y, w, w * 0.12); c.globalAlpha = 1; } // this has been going on for a while
  return cv;
});
/** The plain sliding by, `x` how far. `top` is the color above it, for when the camera shakes. */
export const slide = (c: Ctx, img: () => HTMLCanvasElement, x = 0, top = '#131118', below = '#18100c') => { const at = ((x % WIDE) + WIDE) % WIDE; for (const dx of [-WIDE, 0, WIDE]) if (dx - at < W + 260 && dx - at + WIDE > -260) c.drawImage(img(), 0, 0, WIDE * 1.25, H * 1.25, dx - at, 0, WIDE + 1, H); c.fillStyle = below; c.fillRect(-300, H - 1, W + 600, 200); c.fillStyle = top; c.fillRect(-300, -200, W + 600, 201); };
export const GROUND = 306;
/** The shadow under somebody, `up` pixels below them. */
export const under = (c: Ctx, x: number, w: number, y = GROUND + 2, a = 0.36) => { c.fillStyle = `rgba(20,8,4,${a})`; c.beginPath(); c.ellipse(x, y, w, w * 0.13, 0, 0, TAU); c.fill(); };
