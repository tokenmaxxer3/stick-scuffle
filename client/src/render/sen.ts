// What is Sen's: the sword, what it sleeps in, the ribbon on it, his face, and breath one can see.
// The stage (outfits.ts), the portraits and his cutscene (scenes/sheath.ts) all take it from here.
import { glow, halo } from './downpour';
import { ink, tube, type Pt } from './kj';
import { hash, poly, TAU, type Ctx } from './paint';

export const NIGHT = '#171a4a', DEEP = '#090a26', INKY = '#04051a', RIM = '#8fe0cf', CLOTH = ['#7fa9a6', '#d3ece0', '#fbfff6'] as const;
/** The only light he has: along the edge, and in his eyes. */
export const EDGE = ['#1c7d2b', '#8dff45', '#f6ffe0'] as const, LIME = halo('141,255,69');
const RAD = Math.PI / 180, lerp = (a: number, b: number, k: number) => a + (b - a) * k, clamp = (v: number) => Math.max(0, Math.min(1, v));

// ---------- the sword ----------

export const LONG = 64, HILT = 21; // of the blade and the grip, in his own units
/** The way the blade runs: it bends a little, away from its edge. */
const bow = (x: number) => -5.4 * (Math.max(0, x) / LONG) ** 2;
/** The sword at (0, 0), where the guard is, pointing right with its edge down. `lit` is how much light runs along it, `from`..1 the part that is lit. */
export function sword(c: Ctx, lit = 1, o: { flat?: string; from?: number; rim?: string } = {}) {
  const { flat, from = 0 } = o, side = (off: number, a: number, b: number, n = 9): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const x = lerp(a, b, i / n); return [x, bow(x) + off * (1 - 0.16 * (x / LONG))]; });
  const shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); c.fill(); };
  c.fillStyle = flat ?? '#0c0e2c'; shape([...side(-1.9, 1, LONG - 5), [LONG, bow(LONG) - 0.6], ...side(1.9, 1, LONG - 5).reverse()]);
  if (!flat) {
    c.fillStyle = '#3c4a7c'; shape([...side(-1.9, 1, LONG - 6), ...side(-1.1, 1, LONG - 6).reverse()]); // the back of it
    if (lit > 0) {
      const was = c.globalAlpha, a = LONG * from; c.globalAlpha = was * Math.min(1, lit);
      for (const [color, h, q] of [[EDGE[0], 0.1, 1], [EDGE[1], 0.75, 1], [EDGE[2], 1.4, 0.985]] as const) { c.fillStyle = color; shape([...side(h, Math.max(1.5, a), (LONG - 5) * q), [LONG * q, bow(LONG) - 0.5], ...side(1.95, Math.max(1.5, a), (LONG - 5) * q).reverse()]); }
      c.globalAlpha = was;
    }
    c.fillStyle = '#c9b77a'; c.fillRect(0.6, -2.3, 3.4, 4.5); // the collar
  }
  c.fillStyle = flat ?? '#23275f'; c.beginPath(); c.roundRect(-HILT, -2.6, HILT, 5.2, 2); c.fill();
  if (!flat) {
    c.fillStyle = '#d9efe3'; for (let i = 0; i < 5; i++) { const x = -2.6 - i * 3.7; poly(c, [x - 1.4, 0], [x, -1.5], [x + 1.4, 0], [x, 1.5]); }
    c.fillStyle = INKY; for (let i = 0; i < 6; i++) { const x = -0.8 - i * 3.7; poly(c, [x - 0.35, -2.6], [x + 0.35, -2.6], [x - 1.5, 0], [x + 0.35, 2.6], [x - 0.35, 2.6], [x - 2.2, 0]); }
    c.fillStyle = '#c9b77a'; c.beginPath(); c.roundRect(-HILT - 0.8, -2.7, 2.6, 5.4, 1.2); c.fill();
  }
  c.fillStyle = flat ?? INKY; c.beginPath(); c.ellipse(0, 0, 1.7, 6, 0, 0, TAU); c.fill();
  if (!flat) { c.fillStyle = '#c9b77a'; c.beginPath(); c.ellipse(-0.35, 0, 0.8, 5.2, 0, 0, TAU); c.fill(); }
}
/** What it sleeps in: the mouth is at (0, 0), the rest lies behind it. */
export function scabbard(c: Ctx, flat?: string) {
  const at = (k: number, off: number): Pt => { const x = k * (LONG + 2); return [-x, 5 * k * k + off]; }, line = (off: number) => Array.from({ length: 9 }, (_, i) => at(i / 8, off * (1 - 0.14 * (i / 8))));
  c.fillStyle = flat ?? INKY; c.beginPath(); for (const p of [...line(-3.4), ...line(3.4).reverse()]) c.lineTo(...p); c.fill();
  if (flat) return;
  c.fillStyle = '#10133a'; c.beginPath(); for (const p of [...line(-2.6), ...line(2.4).reverse()]) c.lineTo(...p); c.fill();
  c.fillStyle = '#5f7aa8'; ink(c, line(-1.7) as Pt[], 0.75, 0.3);
  c.fillStyle = '#c9b77a'; c.fillRect(-3, -3.3, 3, 6.6); const [ex, ey] = at(1, 0); c.beginPath(); c.arc(ex + 1.2, ey, 2.7, 0, TAU); c.fill();
  c.fillStyle = CLOTH[1]; for (const x of [-13, -16.5]) poly(c, [x - 0.9, -3.5], [x + 0.9, -3.5], [x + 0.9, 3.9], [x - 0.9, 3.9]); // the cord
}

/** A ribbon tied to the end of the grip. It hangs when he is still: nothing shows better that he isn't moving. `wind` is where it is blown, 1 as hard as it gets. */
export function ribbon(c: Ctx, [x, y]: Pt, s: number, time: number, [wx, wy]: Pt = [0, 0], flat?: string, size = 1) {
  const blow = Math.min(1, Math.hypot(wx, wy)), hang = 1 - blow;
  for (const [n, long, wide] of [[1, 25, 1.5], [0, 35, 1.8]] as const) {
    const pts = Array.from({ length: 10 }, (_, i): number[] => {
      const k = i / 9, sway = Math.sin(time * 8 + n * 1.9 - i * 0.85) * k * (2 + 7 * blow) * (blow > 0.02 ? 1 : 0), idle = (Math.sin(k * 3.6 + n * 1.3) * 1.5 + (n ? -4 : 3) * k + Math.sin(time * 1.1 + n - k * 2) * k * 0.8) * hang, far = long * (1 + 0.5 * blow);
      return [x + s * size * (wx * far * k - wy * sway + idle), y + s * size * (far * k * (wy + hang * 0.96) + Math.abs(wx) * sway + n * 2), s * size * wide * (0.35 + 0.65 * Math.abs(Math.cos(k * 3.4 + n * 1.3 + blow * Math.sin(time * 5 - i * 0.5) * 0.9))) * (k > 0.95 ? 0.7 : 1)];
    });
    const p = tube(pts, 5);
    if (flat) { c.fillStyle = flat; c.fill(p); continue; }
    c.lineJoin = 'round'; c.strokeStyle = INKY; c.lineWidth = 1.3 * s * size; c.stroke(p); c.fillStyle = n ? CLOTH[1] : CLOTH[2]; c.fill(p);
    c.save(); c.clip(p); c.fillStyle = n ? CLOTH[0] : CLOTH[1]; c.fill(tube(pts.map(([a, b, r]) => [a + r * 0.6, b + r * 0.6, r * 0.75]), 5)); c.restore();
  }
}

// ---------- his face ----------

/** Two eyes and nothing else. `open` 0 shut, 0.5 as much as he bothers, 1 wide; `lid` how flat the upper one lies on it; `look` where. */
export interface Gaze { yaw: number; pitch: number; roll: number; open: number; lid: number; look: Pt; lit: number; dark: number }
export const GAZE: Gaze = { yaw: 0, pitch: 0, roll: 0, open: 0.5, lid: 1, look: [0, 0], lit: 1, dark: 0 };
export function gaze(c: Ctx, x: number, y: number, r: number, o: Partial<Gaze> = {}, rim = RIM) {
  const M = { ...GAZE, ...o };
  c.save(); c.translate(x, y); c.rotate(M.roll * RAD);
  dusk(c, r, M.yaw < 0 ? -1 : 1, rim, M.dark);
  stare(c, r, M);
  c.restore();
}
/** The head without the eyes, around (0, 0): `from` is the way he looks. */
export function dusk(c: Ctx, r: number, from: number, rim: string = RIM, dark = 0) {
  c.fillStyle = INKY; c.beginPath(); c.arc(0, 0, r * 1.03, 0, TAU); c.fill();
  c.save(); c.beginPath(); c.arc(0, 0, r, 0, TAU); c.clip();
  c.fillStyle = rim; c.fillRect(-r, -r, r * 2, r * 2); // the light comes from above and behind him, so all there is of it is a line
  c.fillStyle = NIGHT; c.beginPath(); c.arc(from * r * 0.03, r * 0.075, r * 0.985, 0, TAU); c.fill();
  c.fillStyle = '#11133a'; c.beginPath(); c.arc(from * r * 0.1, r * 0.2, r * 0.97, 0, TAU); c.fill();
  c.fillStyle = DEEP; c.beginPath(); c.arc(from * r * 0.2, r * 0.4, r * 0.96, 0, TAU); c.fill();
  if (r > 40) { // brushed on, not poured
    c.strokeStyle = 'rgba(70,86,160,0.35)'; c.lineWidth = r * 0.01; for (let i = 0; i < 9; i++) { const a = -2.5 + i * 0.13 + 0.05 * hash(i), d = r * (0.8 + 0.1 * hash(i + 4)); c.beginPath(); c.arc(0, r * 0.05, d, a, a + 0.16 + 0.2 * hash(i + 9)); c.stroke(); }
  }
  if (dark > 0) { c.fillStyle = `rgba(2,3,14,${dark})`; c.fillRect(-r, -r, r * 2, r * 2); }
  c.restore();
}
/** Only the eyes, on a head around (0, 0). */
export function stare(c: Ctx, r: number, M: Gaze) {
  const cy = Math.cos(M.yaw * RAD), sy = Math.sin(M.yaw * RAD), cp = Math.cos(M.pitch * RAD), sp = Math.sin(M.pitch * RAD), big = r > 40;
  const at = (u: number, v: number): Pt => { const z = Math.sqrt(Math.max(0, 1 - u * u - v * v)), q = z * cy - u * sy; return [(u * cy + z * sy) * r * 0.96, (v * cp + q * sp) * r * 0.96]; }, W = 0.25, top = 0.29, low = 0.2;
  for (const s of [-1, 1]) {
    const mid = s * 0.37, P = (u: number, v: number) => at(mid + u, v + 0.02), curve = (h: number, n = 14): Pt[] => Array.from({ length: n + 1 }, (_, i) => { const u = -1 + (2 * i) / n; return P(u * W, h * Math.sqrt(1 - u * u)); });
    const shape = (p: Pt[]) => { c.beginPath(); for (const q of p) c.lineTo(...q); c.closePath(); };
    // The upper lid is a straight line that cuts off the top of the eye.
    const cutAt = (u: number) => lerp(low * 0.96, -top, M.open) + M.lid * 0.035 * u * s * (1 - 0.4 * M.open), eye = (k: number): Pt[] => { const up: Pt[] = [], down: Pt[] = []; for (let i = 0; i <= 40; i++) { const u = -Math.cos((Math.PI * i) / 40), e = Math.sqrt(1 - u * u); up.push([u, Math.max(-top * e, Math.min(low * e, cutAt(u)))]); down.push([u, low * e]); } return [...up, ...down.reverse()].map(([u, v]) => P(u * W * k + M.look[0] * 0.1, lerp(cutAt(u), v, k) + M.look[1] * 0.05)); };
    c.lineJoin = c.lineCap = 'round';
    if (M.open > 0.03) {
      const [gx, gy] = P(0, low * 0.4), a = Math.min(1, M.lit);
      if (M.lit > 0) glow(c, LIME, gx, gy, r * (0.42 + 0.34 * M.open) * (0.6 + 0.4 * M.lit), 0.62 * a);
      c.save(); shape(eye(1)); c.fillStyle = INKY; c.fill(); c.clip(); c.globalAlpha *= a;
      c.fillStyle = EDGE[0]; shape(eye(1)); c.fill(); c.fillStyle = EDGE[1]; shape(eye(0.9)); c.fill();
      const [px, py] = P(M.look[0] * 0.1, low * 0.42 + M.look[1] * 0.05); c.fillStyle = EDGE[2]; c.beginPath(); c.ellipse(px, py, r * 0.1 * Math.cos((M.yaw + s * 22) * RAD), r * 0.125, 0, 0, TAU); c.fill();
      c.restore();
      if (big) { c.strokeStyle = INKY; c.lineWidth = r * 0.03; c.beginPath(); for (let i = 0; i <= 30; i++) { const u = -Math.cos((Math.PI * i) / 30) * 1.06; c.lineTo(...P(u * W, Math.max(-top * Math.sqrt(Math.max(0, 1 - (u / 1.06) ** 2)), cutAt(u)) - 0.012)); } c.stroke(); c.strokeStyle = 'rgba(96,120,190,0.55)'; c.lineWidth = r * 0.012; c.beginPath(); for (let i = 0; i <= 8; i++) { const u = -1 + i / 4; c.lineTo(...P(u * W * 1.06, Math.max(-top * 1.2, cutAt(u)) - 0.075 - 0.03 * (1 - u * u))); } c.stroke(); }
    } else { c.strokeStyle = 'rgba(143,224,207,0.85)'; c.lineWidth = r * (big ? 0.026 : 0.07); c.beginPath(); for (const p of curve(low * 0.62).slice(1, -1)) c.lineTo(...p); c.stroke(); if (big) { c.strokeStyle = 'rgba(96,120,190,0.4)'; c.lineWidth = r * 0.012; c.beginPath(); for (const p of curve(-top * 0.55).slice(2, -2)) c.lineTo(...p); c.stroke(); } }
  }
}

// ---------- air ----------

export const MIST = halo('236,252,246');
/** Breath in the cold, leaving (x, y) along `ang`: `q` 0..1 from the lips until there is none left. */
export function breath(c: Ctx, x: number, y: number, ang: number, r: number, q: number, seed: number, a = 0.4) {
  if (q <= 0 || q >= 1) return;
  const was = c.globalAlpha;
  for (let i = 0; i < 16; i++) { // let go of bit by bit, so it is a stream and not a cloud
    const k = clamp((q - i * 0.032) / 0.52); if (k <= 0 || k >= 1) continue;
    const d = r * (0.1 + 2.5 * Math.sqrt(k)), w = (hash(seed + i) - 0.5) * 0.55; const s = r * (0.2 + 0.85 * k) * (0.7 + 0.6 * hash(seed + i * 3)); c.globalAlpha = was * a * (1 - k) * Math.min(1, k * 9); c.drawImage(MIST(), x + Math.cos(ang + w) * d - s, y + Math.sin(ang + w) * d - r * 0.55 * k * k - s, s * 2, s * 2);
  }
  c.globalAlpha = was;
}
