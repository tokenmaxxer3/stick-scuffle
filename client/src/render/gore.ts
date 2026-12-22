// Blood, smoke and torn meat. Everything is painted once and stamped, so a room full of it costs next to nothing.
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';

export const BLOOD = ['#8e0b19', '#5f0610', '#b3141f'];
const FRESH = '#a80e1c', DARK = '#4e050d', WET = '#d8303a';

/** Blood leaving a body toward +x: strands that tear into drops, and the mist around them. From (40, 192) in a 512x384 picture. */
export const GUSH = [0, 1, 2, 3].map((n) => once(() => {
  const [cv, c] = canvas(512, 384), seed = n * 97 + 5;
  for (let i = 0; i < 420; i++) { // mist
    const a = (hash(seed + i) + hash(seed + i + 500) - 1) * 0.95, d = 460 * hash(seed + i + 1000) ** 0.7, r = 0.6 + 2.6 * hash(seed + i + 1500) ** 3;
    c.fillStyle = i % 3 ? FRESH : DARK; c.globalAlpha = 0.35 + 0.6 * hash(seed + i + 2000);
    c.beginPath(); c.arc(40 + Math.cos(a) * d, 192 + Math.sin(a) * d * 0.8 + d * d * 0.00022, r, 0, TAU); c.fill();
  }
  c.globalAlpha = 1;
  // Ropes of it, each thrown a little later than the last, falling and coming apart into beads.
  for (let i = 0; i < 24; i++) {
    const a = (hash(seed + i * 3) + hash(seed + i * 3 + 1) - 1) * 0.85, l = 90 + 340 * hash(seed + i * 3 + 2) ** 1.3, w = 4 + 17 * hash(seed + i * 5) ** 2.4, bend = (hash(seed + i * 7) - 0.5) * 1.5, y0 = 192 + (hash(seed + i * 23) - 0.5) * 46;
    c.fillStyle = i % 3 ? FRESH : DARK;
    let last: [number, number] = [40, y0];
    for (let j = 1; j <= 26; j++) {
      const q = j / 26, d = l * q, an = a + bend * q * q, x = 40 + Math.cos(an) * d, y = y0 + Math.sin(an) * d * 0.8 + d * d * 0.0005, thick = w * (0.25 + 0.75 * Math.sin(Math.PI * Math.min(1, q * 1.25)) ** 0.6) * (0.55 + 0.75 * hash(seed + i * 31 + (j >> 1)));
      if (q < 0.62 || hash(seed + i * 41 + j) > 0.42) { const dx = x - last[0], dy = y - last[1], dl = Math.hypot(dx, dy) || 1, nx = (-dy / dl) * thick * 0.5, ny = (dx / dl) * thick * 0.5; poly(c, [last[0] + nx, last[1] + ny], [x + nx * 0.9, y + ny * 0.9], [x - nx * 0.9, y - ny * 0.9], [last[0] - nx, last[1] - ny]); c.beginPath(); c.ellipse(x, y, thick * 0.62, thick * 0.46, an, 0, TAU); c.fill(); }
      last = [x, y];
    }
  }
  c.fillStyle = FRESH; c.beginPath(); for (let i = 0; i < 26; i++) { const a = (i / 26) * TAU, d = i % 2 ? 16 : 24 + 26 * hash(seed + i * 61); c.lineTo(48 + Math.cos(a) * d * (Math.cos(a) > 0 ? 1.5 : 0.7), 192 + Math.sin(a) * d); } c.fill();
  c.fillStyle = WET; // where it catches the light
  for (let i = 0; i < 16; i++) { const a = (hash(seed + i * 11) - 0.5) * 0.8, d = 40 + 230 * hash(seed + i * 13), l = 14 + 34 * hash(seed + i * 17); c.globalAlpha = 0.8; poly(c, [40 + Math.cos(a) * d, 190 + Math.sin(a) * d * 0.8], [40 + Math.cos(a) * (d + l * 0.5), 187 + Math.sin(a) * (d + l * 0.5) * 0.8], [40 + Math.cos(a) * (d + l), 190 + Math.sin(a) * (d + l) * 0.8]); }
  return cv;
}));
/** One of them at (x, y) along `ang`, `size` long; `k` 0..1 from the blow to the last drop. */
export function gush(c: Ctx, x: number, y: number, ang: number, size: number, k: number, seed: number) {
  const open = 1 - (1 - Math.min(1, k * 2.6)) ** 3, was = c.globalAlpha, s = (size / 440) * (0.35 + 0.75 * open);
  c.save();
  c.globalAlpha = was * Math.min(1, (1 - k) * 2.2);
  c.translate(x + Math.cos(ang) * size * 0.12 * k, y + Math.sin(ang) * size * 0.12 * k + size * 0.3 * k * k);
  c.rotate(ang);
  c.scale(s, s * (seed % 2 ? 1 : -1) * (1 - 0.25 * k));
  c.drawImage(GUSH[seed % 4](), -40, -192);
  c.restore();
}

/** What it leaves on the ground, seen from the side: a pool on top, and what runs down the front. 160x120, the edge at y = 22. */
export const POOL = [0, 1, 2, 3, 4].map((n) => once(() => {
  const [cv, c] = canvas(160, 120), seed = n * 53 + 2;
  c.fillStyle = DARK;
  const blob = (k: number) => { c.beginPath(); for (let i = 0; i <= 28; i++) { const a = (i / 28) * TAU, d = 0.72 + 0.28 * hash(seed + (i % 28)); c.lineTo(80 + Math.cos(a) * 74 * d * k, 20 + Math.sin(a) * 9 * d * k); } c.fill(); };
  blob(1);
  for (let i = 0; i < 6; i++) { const x = 24 + 112 * hash(seed + i * 3), w = 2 + 5 * hash(seed + i * 5), l = 16 + 76 * hash(seed + i * 7) ** 1.6; c.fillStyle = i % 2 ? DARK : '#6d0813'; c.beginPath(); c.moveTo(x - w * 2, 21); c.quadraticCurveTo(x - w * 0.7, 25, x - w * 0.6, 21 + l); c.arc(x, 21 + l, w * 0.6, Math.PI, 0, true); c.quadraticCurveTo(x + w * 0.7, 25, x + w * 2, 21); c.fill(); }
  c.fillStyle = '#7c0a16'; blob(0.78);
  c.fillStyle = 'rgba(255,150,150,0.35)'; c.beginPath(); c.ellipse(64, 17, 24, 1.8, -0.02, 0, TAU); c.fill();
  return cv;
}));
/** A splash on the glass between you and them. 256x256. */
export const SPLASH = [0, 1, 2].map((n) => once(() => {
  const [cv, c] = canvas(256, 256), seed = n * 71 + 9;
  for (const [color, k] of [[DARK, 1], [FRESH, 0.86]] as const) {
    c.fillStyle = color;
    // Many wet blots run together, flung mostly one way.
    const way = hash(seed) * TAU, dot = (x: number, y: number, rx: number, ry: number, a: number) => { c.beginPath(); c.ellipse(x, y, Math.max(0.3, rx * k), Math.max(0.3, ry * k), a, 0, TAU); c.fill(); };
    for (let i = 0; i < 22; i++) { const a = hash(seed + i) * TAU, d = 32 * hash(seed + i * 3); dot(128 + Math.cos(a) * d, 100 + Math.sin(a) * d * 0.8, 10 + 18 * hash(seed + i * 5), 9 + 14 * hash(seed + i * 7), a); }
    for (let i = 0; i < 60; i++) { const a = way + (hash(seed + i * 3) + hash(seed + i * 9) - 1) * 2.6, d = 30 + 84 * hash(seed + i * 5) ** 1.5, r = 1 + 7 * hash(seed + i * 7) ** 4; dot(128 + Math.cos(a) * d, 100 + Math.sin(a) * d, r * (1 + 1.6 * hash(seed + i * 13)), r, a); }
    for (let i = 0; i < 7; i++) { const x = 98 + 60 * hash(seed + i * 9), w = (1.6 + 4 * hash(seed + i * 11)) * k, l = 26 + 112 * hash(seed + i * 13) ** 1.5, wob = 5 * (hash(seed + i * 15) - 0.5); c.beginPath(); c.moveTo(x - w * 1.5, 100); c.quadraticCurveTo(x - w * 0.5, 112, x - w * 0.6 + wob, 100 + l); c.arc(x + wob, 100 + l, w * 1.05, Math.PI, 0, true); c.quadraticCurveTo(x + w * 0.5, 112, x + w * 1.5, 100); c.fill(); }
  }
  return cv;
}));

/** Something that was part of somebody: meat around the end of a bone. `r` across, turned by `ang`. */
export function gib(c: Ctx, x: number, y: number, r: number, ang: number, seed: number, skin: string) {
  c.save();
  c.translate(x, y); c.rotate(ang);
  const long = 1.1 + hash(seed) * 1.2;
  c.fillStyle = '#c9bda3'; // bone, snapped off
  poly(c, [0, -r * 0.2], [-r * long * 1.25, -r * 0.24], [-r * long * 1.7, -r * 0.05], [-r * long * 1.32, r * 0.02], [-r * long * 1.5, r * 0.2], [0, r * 0.2]);
  const lump = (k: number, dx = 0) => { c.beginPath(); for (let i = 0; i < 19; i++) { const a = (i / 19) * TAU, d = r * (0.55 + 0.6 * hash(seed + i)) * k; c.lineTo(dx + Math.cos(a) * d * long, Math.sin(a) * d * 0.8); } c.fill(); };
  c.fillStyle = DARK; lump(1.12);
  c.fillStyle = skin; lump(0.8, r * 0.2);
  c.fillStyle = FRESH; lump(0.72, -r * 0.36 * long);
  c.fillStyle = DARK; for (let i = 0; i < 4; i++) c.fillRect((-0.9 + i * 0.4) * r, (hash(seed + i * 3) - 0.6) * r * 0.7, r * 0.5, r * 0.09); // fibres
  c.fillStyle = WET; c.fillRect(-r * 0.5, -r * 0.3, r * 0.5, r * 0.08);
  c.restore();
}

/** Smoke with weight: [soot, dust, ash, white]. 128x128 each, three shapes. */
const TONES = { soot: ['#0e0b0d', '#2b2526', '#4d4442'], dust: ['#2c211a', '#6b5747', '#a28d76'], ash: ['#2a282c', '#74707a', '#b8b3b8'], steam: ['#6f7a86', '#c3ccd4', '#ffffff'] } as const;
export type Smoke = keyof typeof TONES;
const clouds = new Map<string, HTMLCanvasElement>();
export function cloud(kind: Smoke, n: number): HTMLCanvasElement {
  const key = `${kind} ${n % 3}`;
  let cv = clouds.get(key);
  if (cv) return cv;
  const [made, c] = canvas(128, 128), seed = (n % 3) * 41 + 3;
  TONES[kind].forEach((tone, k) => {
    for (let i = 0; i < 26; i++) {
      const a = hash(seed + i * 3 + k) * TAU, d = 36 * hash(seed + i * 5 + k) ** 0.6, x = 64 + Math.cos(a) * d - k * 3, y = 66 + Math.sin(a) * d * 0.9 - k * 7, r = (24 - k * 5) * (0.5 + 0.6 * hash(seed + i * 7 + k)), g = c.createRadialGradient(x, y, 0, x, y, r);
      g.addColorStop(0, tone); g.addColorStop(0.55, tone); g.addColorStop(1, `${tone}00`);
      c.globalAlpha = [0.5, 0.34, 0.2][k];
      c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2);
    }
  });
  clouds.set(key, (cv = made));
  return cv;
}
