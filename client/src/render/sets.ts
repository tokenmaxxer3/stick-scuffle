// Scenery and giants for the ultimates: burning suns, a moon, the world from orbit, a theatre, a dragon, a puppeteer's hands.
// All of it is painted once and then stamped.
import { AMBER, canvas, field, glow, halo, once, texture } from './downpour';
import type { Pt } from './kj';
import { hash, poly, TAU, type Ctx } from './paint';
import { ELEMENT, flame, twinkle } from './powers';

const clamp = (v: number) => Math.max(0, Math.min(1, v));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const VIOLET = halo('176,107,255'), CYAN = halo('110,220,255'), WHITE = halo('255,255,255'), MOONLIT = halo('150,190,255'), FIRE = halo('255,90,20'), PINK = halo('255,80,170'), GOLD = halo('255,215,110'), GREEN = halo('80,255,160'), ROSE = halo('255,80,115');

// ---------- skies ----------

type Rgb = [number, number, number];
/** A bank of clouds lit from below by `lit`, over shadows of `dark`. */
export const clouds = (dark: Rgb, lit: Rgb) => once(() => {
  const [w, h] = [512, 200];
  const mass = field(w, h, 4, 1.6), puffs = field(w, h, 8, 1.3, true);
  const at = (x: number, y: number) => { const i = Math.max(0, Math.min(h - 1, y)) * w + ((x + w) % w); return mass[i] * 0.6 + puffs[i] * 0.62; };
  return texture(w, h, (x, y) => {
    const here = at(x, y);
    const k = clamp(0.12 + (here - at(x - 3, y + 7)) * 4.2 + (here - at(x + 8, y + 12)) * 1.2);
    return [mix(dark[0], lit[0], k), mix(dark[1], lit[1], k), mix(dark[2], lit[2], k), clamp((here - 0.36) / 0.16) * clamp(Math.sin((y / h) * Math.PI) * 1.8) * 255];
  });
});
export const SMOKE = clouds([26, 6, 10], [255, 128, 34]), DUST = clouds([34, 18, 44], [226, 138, 96]), NIGHT = clouds([5, 8, 24], [92, 122, 190]), STORM = clouds([6, 9, 30], [96, 150, 255]), ASH = clouds([9, 10, 14], [132, 118, 104]);

export const SW = 1280, SH = 720;
/** A still 1280x720 picture: sky, then whatever `paint` adds. */
export const picture = (sky: string[], paint: (c: Ctx) => void) => once(() => {
  const [cv, c] = canvas(SW, SH);
  const g = c.createLinearGradient(0, 0, 0, SH);
  sky.forEach((s, i) => g.addColorStop(i / (sky.length - 1), s));
  c.fillStyle = g;
  c.fillRect(0, 0, SW, SH);
  paint(c);
  return cv;
});
export const bank = (c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, w: number, h: number, a: number) => {
  c.globalAlpha = a;
  for (let k = x; k < SW; k += w) c.drawImage(img(), k, y, w + 1, h);
  c.globalAlpha = 1;
};
/** A ragged ridge from left to right, filled down to the bottom, with light along its edge. */
export function ridge(c: Ctx, seed: number, y: number, rough: number, fill: string[], edge: string, step = 14, tooth = (k: number) => k) {
  const top = (x: number) => y - rough * (tooth(hash(Math.floor(x / 90) + seed)) * 1.1 + 0.35 * hash(Math.floor(x / 30) + seed * 3) + 0.16 * hash(x + seed));
  const g = c.createLinearGradient(0, y - rough * 1.5, 0, y + 160);
  fill.forEach((s, i) => g.addColorStop(i / (fill.length - 1), s));
  c.fillStyle = g;
  c.beginPath();
  c.moveTo(0, SH);
  for (let x = 0; x <= SW + step; x += step) c.lineTo(x, top(x));
  c.lineTo(SW, SH);
  c.fill();
  c.strokeStyle = edge;
  c.lineWidth = 2;
  c.beginPath();
  for (let x = 0; x <= SW + step; x += step) c.lineTo(x, top(x));
  c.stroke();
}
/** Noise over everything, so no surface is one flat color. */
export function grain(c: Ctx, a: number) {
  const g = once(() => { const d = field(256, 256, 16, 1); return texture(256, 256, (x, y) => { const v = (d[y * 256 + x] - 0.5) * 3; return v > 0 ? [255, 255, 255, v * 90] : [0, 0, 0, -v * 150]; }); })();
  c.save();
  c.globalAlpha = a;
  c.scale(2, 2);
  c.fillStyle = c.createPattern(g, 'repeat')!;
  c.fillRect(0, 0, SW / 2, SH / 2);
  c.restore();
}

export const INFERNO = picture(['#1c0308', '#5a0d08', '#c43a0c', '#ff8a1e', '#ffd25a'], (c) => {
  for (const [r, a] of [[620, 0.5], [380, 0.75], [250, 1]]) glow(c, AMBER, 640, 452, r, a);
  c.drawImage(SUN(), 640 - 190, 440 - 190, 380, 380);
  bank(c, SMOKE, -120, -60, 760, 330, 0.95);
  bank(c, SMOKE, -420, 110, 620, 210, 0.75);
  ridge(c, 5, 560, 90, ['#7a1c08', '#3a0a06'], 'rgba(255,190,80,0.8)');
  ridge(c, 11, 640, 110, ['#3a0a06', '#120204'], 'rgba(255,120,30,0.7)', 10);
  grain(c, 0.35);
});
export const CANYON = picture(['#0b0718', '#2b1540', '#6d3350', '#c9744c', '#f0b070'], (c) => {
  for (const [r, a] of [[640, 0.5], [330, 0.6]]) glow(c, VIOLET, 640, 250, r, a);
  bank(c, DUST, -200, -40, 820, 300, 0.45);
  bank(c, DUST, -60, 230, 560, 170, 0.35);
  const mesa = (k: number) => (k > 0.5 ? 1 : 0.25);
  ridge(c, 3, 500, 150, ['#8a4652', '#5a2c44'], 'rgba(255,190,130,0.55)', 14, mesa);
  ridge(c, 9, 590, 130, ['#5d2f3c', '#2a1428'], 'rgba(255,170,110,0.5)', 12, mesa);
  c.globalAlpha = 0.16; // layers of rock
  c.fillStyle = '#ffd9a8';
  for (let i = 0; i < 26; i++) c.fillRect(0, 440 + i * 11 + hash(i) * 6, SW, 1 + hash(i + 7) * 2);
  c.globalAlpha = 1;
  ridge(c, 21, 690, 80, ['#2a1428', '#0c0612'], 'rgba(190,120,255,0.55)', 8);
  grain(c, 0.45);
});
export const MIDNIGHT = picture(['#02030a', '#060a20', '#101a40', '#24346e'], (c) => {
  for (let i = 0; i < 260; i++) {
    c.fillStyle = `rgba(220,232,255,${0.15 + hash(i) * 0.7})`;
    const r = 0.6 + hash(i + 50) ** 6 * 2.4;
    c.fillRect(hash(i + 100) * SW, hash(i + 200) * 520, r, r);
  }
  glow(c, MOONLIT, 640, 290, 620, 0.55);
  bank(c, NIGHT, -300, 330, 700, 190, 0.6);
  ridge(c, 4, 590, 90, ['#131d42', '#0a1028'], 'rgba(140,170,240,0.35)');
  // Pines along the nearest hill.
  c.fillStyle = '#04060f';
  c.fillRect(0, 668, SW, 60);
  for (let i = 0; i < 74; i++) {
    const [x, h] = [i * 17.6 + hash(i) * 12, 50 + hash(i + 9) * 92];
    for (let k = 0; k < 5; k++) { const [y, w] = [682 - h + (h * k) / 5.6, 5 + k * 4.4]; poly(c, [x, y], [x + w, y + h * 0.3], [x - w, y + h * 0.3]); }
  }
  grain(c, 0.25);
});
export const TEMPEST = picture(['#03040f', '#0a1236', '#1d2f74', '#4a6fc4'], (c) => {
  for (const [x, y, r, a] of [[640, 210, 560, 0.55], [260, 380, 300, 0.3], [1050, 330, 340, 0.35]]) glow(c, CYAN, x, y, r, a);
  bank(c, STORM, -100, 200, 700, 260, 0.8);
  ridge(c, 8, 610, 120, ['#111c48', '#080d24'], 'rgba(120,190,255,0.5)', 9);
  ridge(c, 15, 690, 90, ['#080d24', '#02040c'], 'rgba(80,140,255,0.4)', 9);
  grain(c, 0.3);
});

/** Broken towers, row behind row: [how many, where they stand, stone, the light on it, how tall, seed]. */
export function skyline(c: Ctx, rows: [number, number, string, string, number, number][]) {
  for (const [n, y, dark, lit, tall, seed] of rows) for (let i = 0; i < n; i++) {
    const w = (SW / n) * (0.45 + 0.6 * hash(seed + i)), x = (SW * (i + 0.3 * hash(seed + i + 9))) / n, h = 34 + hash(seed + i + 20) ** 2 * tall, at = (k: number) => y - h * (0.72 + 0.32 * hash(seed + i * 7 + k));
    c.fillStyle = dark;
    poly(c, [x, y + 30], [x, at(0)], [x + w * 0.22, at(1)], [x + w * 0.3, at(2) + h * 0.14], [x + w * 0.56, at(3)], [x + w * 0.7, at(4) + h * 0.2], [x + w * 0.86, at(5)], [x + w, at(6) + h * 0.24], [x + w, y + 30]);
    c.fillStyle = lit; c.fillRect(x + w - 2.5, y - h * 0.6, 2.5, h * 0.6);
    c.fillStyle = 'rgba(4,2,8,0.55)'; for (let k = 0; k < h / 24; k++) if (hash(seed + i * 3 + k) > 0.4) c.fillRect(x + w * (0.2 + 0.5 * hash(i + k)), y - h * 0.62 + k * 17, w * 0.13, 8);
  }
}
/** What is left of a city, on the far side of a desert. */
export const RUINS = picture(['#05030b', '#120a20', '#2c1628', '#6a3626'], (c) => {
  for (let i = 0; i < 190; i++) { c.fillStyle = `rgba(255,232,214,${0.12 + hash(i) * 0.6})`; const r = 0.6 + hash(i + 50) ** 6 * 2.2; c.fillRect(hash(i + 100) * SW, hash(i + 200) * 440, r, r); }
  for (const [x, r, a] of [[640, 620, 0.34], [300, 330, 0.16]]) glow(c, AMBER, x, 600, r, a);
  bank(c, DUST, -240, 130, 800, 230, 0.3);
  bank(c, DUST, -60, 330, 620, 150, 0.34);
  skyline(c, [[40, 590, '#241426', 'rgba(255,176,120,0.2)', 150, 1], [21, 612, '#140b17', 'rgba(255,160,96,0.34)', 290, 70]]);
  ridge(c, 6, 622, 34, ['#6d4430', '#37201b'], 'rgba(255,200,140,0.55)', 14);
  ridge(c, 17, 684, 40, ['#432820', '#150b0c'], 'rgba(230,150,100,0.4)', 12);
  c.strokeStyle = 'rgba(255,206,150,0.1)'; c.lineWidth = 2; // the wind's own writing
  for (let i = 0; i < 26; i++) { const y = 636 + i * 3.4; c.beginPath(); for (let x = 0; x <= SW; x += 40) c.lineTo(x, y + Math.sin(x * 0.02 + i * 1.3) * 3); c.stroke(); }
  grain(c, 0.45);
});

/** Another day in the same place: a low sky with no color left in it, and one strip of light along the ground. */
export const WASTES = picture(['#08090d', '#17181d', '#332e2b', '#7d5c39'], (c) => {
  glow(c, AMBER, 820, 590, 560, 0.42);
  bank(c, ASH, -260, -70, 980, 380, 0.95); bank(c, ASH, -520, 120, 760, 260, 0.8); bank(c, ASH, -90, 300, 600, 170, 0.6);
  skyline(c, [[34, 596, '#2b2623', 'rgba(240,190,130,0.16)', 210, 31], [15, 618, '#16130f', 'rgba(255,196,120,0.3)', 420, 140]]);
  bank(c, ASH, -300, 480, 700, 170, 0.5); // dust between the houses
  ridge(c, 23, 626, 26, ['#7a5836', '#3d2a1a'], 'rgba(255,214,150,0.5)', 14);
  ridge(c, 41, 690, 36, ['#4b3420', '#150e09'], 'rgba(230,170,110,0.35)', 12);
  c.strokeStyle = 'rgba(255,214,160,0.09)'; c.lineWidth = 2;
  for (let i = 0; i < 24; i++) { const y = 640 + i * 3.4; c.beginPath(); for (let x = 0; x <= SW; x += 40) c.lineTo(x, y + Math.sin(x * 0.017 + i * 1.7) * 3); c.stroke(); }
  grain(c, 0.55);
});

/** Gas lit from inside, folded over itself. */
export const NEBULA = once(() => {
  const [w, h] = [640, 320];
  const warp = field(w, h, 3, 1), gas = field(w, h, 5, 1), dust = field(w, h, 9, 1, true);
  const at = (f: Float32Array | number[], x: number, y: number) => f[Math.max(0, Math.min(h - 1, Math.round(y))) * w + ((Math.round(x) % w) + w) % w];
  return texture(w, h, (x, y) => {
    const v = (at(warp, x, y) - 0.5) * 150, k = at(gas, x + v, y - v * 0.6), hot = clamp((k - 0.42) * 2.6 + (at(dust, x + v * 1.6, y) - 0.4) * 0.7);
    const belt = Math.exp(-(((y - 120 - (x - 320) * 0.16) / 92) ** 2)); // along one slanting belt
    return [70 + hot * 185, 26 + hot ** 2 * 120, 120 + hot * 86, clamp(hot * 1.15 + 0.12) * belt * 235];
  });
});
export const EARTH = { x: 640, y: 1640, r: 1090 };
export const ORBIT = picture(['#04030f', '#0b0826', '#221046', '#4a1c5e'], (c) => {
  for (let i = 0; i < 420; i++) {
    c.fillStyle = ['#ffffff', '#ffd9ec', '#cfe0ff'][i % 3];
    c.globalAlpha = 0.2 + hash(i) * 0.75;
    const r = 0.6 + hash(i + 50) ** 6 * 2.6;
    c.fillRect(hash(i + 100) * SW, hash(i + 200) * 600, r, r);
  }
  c.globalAlpha = 1;
  c.drawImage(NEBULA(), 0, 0, SW, 640);
  glow(c, PINK, 640, 150, 520, 0.35);
  // Curtains of light over the pole.
  c.globalCompositeOperation = 'lighter';
  for (let x = 0; x < SW; x += 3) {
    const w = Math.sin(x * 0.011) * 0.5 + Math.sin(x * 0.027 + 1) * 0.3 + Math.sin(x * 0.12) * 0.16, h = 90 + 120 * Math.max(0, w + 0.4), y = EARTH.y - Math.sqrt(EARTH.r ** 2 - (x - EARTH.x) ** 2) - 8 + w * 12;
    const g = c.createLinearGradient(0, y - h, 0, y);
    g.addColorStop(0, 'rgba(255,70,190,0)'); g.addColorStop(0.55, 'rgba(180,80,255,0.16)'); g.addColorStop(1, 'rgba(80,255,190,0.34)');
    c.fillStyle = g;
    c.globalAlpha = clamp(0.35 + w * 0.8);
    c.fillRect(x, y - h, 3, h);
  }
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = 1;
  // The world, seen from orbit just before morning.
  c.save();
  c.beginPath();
  c.arc(EARTH.x, EARTH.y, EARTH.r, 0, TAU);
  const g = c.createRadialGradient(EARTH.x, EARTH.y, EARTH.r - 170, EARTH.x, EARTH.y, EARTH.r);
  g.addColorStop(0, '#050a22'); g.addColorStop(0.7, '#0d2148'); g.addColorStop(1, '#3a6fb0');
  c.fillStyle = g;
  c.fill();
  c.clip();
  bank(c, NIGHT, -200, 540, 620, 130, 0.55);
  bank(c, NIGHT, -80, 610, 480, 120, 0.45);
  for (let i = 0; i < 900; i++) { // cities, strung along their coasts
    const n = Math.floor(i / 45), a = hash(n + 3) * 6, k = (i % 45) / 45;
    const [x, y] = [hash(n) * SW + Math.cos(a) * k * 170 + (hash(i) - 0.5) * 24, 590 + hash(n + 9) * 130 + Math.sin(a * 3 + k * 5) * 16 + (hash(i + 7) - 0.5) * 11];
    c.fillStyle = hash(i + 5) > 0.3 ? '#ffc56e' : '#fff3d0';
    c.globalAlpha = 0.35 + hash(i + 2) * 0.65;
    c.fillRect(x, y, 1.7, 1.3);
    if (i % 45 === 20) glow(c, AMBER, x, y, 42, 0.45);
  }
  c.restore();
  c.globalAlpha = 1;
  for (const [w, s] of [[26, 'rgba(90,170,255,0.12)'], [13, 'rgba(120,200,255,0.24)'], [5, 'rgba(255,190,220,0.6)'], [1.8, '#ffffff']] as const) { c.strokeStyle = s; c.lineWidth = w; c.beginPath(); c.arc(EARTH.x, EARTH.y, EARTH.r + 1, 0, TAU); c.stroke(); }
  grain(c, 0.2);
});
/** One half of the theatre's curtain, gathered in folds. */
export const DRAPE = once(() => {
  const [cv, c] = canvas(700, 720);
  for (let x = 0; x < 700; x++) {
    const f = Math.sin(x * 0.115 + Math.sin(x * 0.021) * 2.4), l = clamp(0.42 + f * 0.36 + 0.16 * Math.sin(x * 0.43));
    c.fillStyle = `rgb(${36 + l * 172},${4 + l * 22},${14 + l * 30})`;
    c.fillRect(x, 0, 1, 690 + f * 7);
    c.fillStyle = `rgb(${110 + l * 145},${70 + l * 130},${20 + l * 70})`; // gold hem
    c.fillRect(x, 640 + f * 6, 1, 13);
    c.fillRect(x, 664 + f * 7, 1, x % 5 < 3 ? 27 : 12);
  }
  const g = c.createLinearGradient(0, 0, 0, 720);
  g.addColorStop(0, 'rgba(6,0,8,0.8)'); g.addColorStop(0.4, 'rgba(6,0,8,0.12)'); g.addColorStop(1, 'rgba(6,0,8,0.45)');
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = g;
  c.fillRect(0, 0, 700, 720);
  return cv;
});
export const THEATRE = picture(['#0a0616', '#1b1038', '#33205a', '#4a2f66'], (c) => {
  // The painted scenery: a paper night over paper hills.
  glow(c, GOLD, 640, 250, 420, 0.5);
  c.fillStyle = '#f3dc9a';
  c.beginPath();
  c.arc(640, 236, 104, 0, TAU);
  c.fill();
  c.fillStyle = '#2a1a4c';
  c.beginPath();
  c.arc(690, 206, 92, 0, TAU);
  c.fill();
  for (let i = 0; i < 26; i++) { const [x, y] = [190 + hash(i) * 900, 80 + hash(i + 40) * 290]; c.strokeStyle = 'rgba(243,220,154,0.4)'; c.lineWidth = 1; c.beginPath(); c.moveTo(x, 0); c.lineTo(x, y); c.stroke(); twinkle(c, x, y, 8 + hash(i + 9) * 13, 0, '#f3dc9a'); }
  for (const [y, h, s, e] of [[440, 60, '#2b3a6b', '#7f8fd0'], [500, 74, '#1f4a55', '#63b0a4'], [566, 60, '#163a35', '#4e9a7c']] as const) {
    c.fillStyle = s; c.strokeStyle = e; c.lineWidth = 3;
    c.beginPath();
    c.moveTo(-10, 720);
    for (let x = -10; x <= 1300; x += 10) c.lineTo(x, y + Math.sin(x * 0.012 + y) * h * 0.5 - Math.abs(Math.sin(x * 0.031 + y)) * h * 0.4);
    c.lineTo(1300, 720);
    c.fill();
    c.stroke();
  }
  // Boards running away from the lights.
  const g = c.createLinearGradient(0, 590, 0, 720);
  g.addColorStop(0, '#5a3420'); g.addColorStop(1, '#2a150e');
  c.fillStyle = g;
  c.fillRect(0, 594, SW, 126);
  c.strokeStyle = 'rgba(12,4,6,0.7)';
  c.lineWidth = 2;
  c.beginPath();
  for (let i = -22; i <= 22; i++) { c.moveTo(640 + i * 34, 594); c.lineTo(640 + i * 78, 720); }
  c.stroke();
  grain(c, 0.35);
});
export const CHANDELIER = once(() => {
  const [cv, c] = canvas(260, 260);
  glow(c, GOLD, 130, 150, 128, 0.85);
  c.strokeStyle = '#c9923c';
  c.lineWidth = 4;
  c.beginPath();
  c.moveTo(130, 0); c.lineTo(130, 150);
  for (const w of [104, 62]) { c.moveTo(130 - w, 142 - w * 0.2); c.quadraticCurveTo(130, 224 - w * 0.5, 130 + w, 142 - w * 0.2); }
  c.stroke();
  for (const w of [-104, -62, -24, 24, 62, 104]) {
    const y = 142 - Math.abs(w) * 0.2;
    c.fillStyle = '#fff6dc';
    c.fillRect(126 + w, y - 16, 8, 16);
    flame(c, 130 + w, y - 22, 5, -Math.PI / 2, w, ELEMENT.ace, 2.4);
    for (let k = 0; k < 4; k++) twinkle(c, 130 + w, y + 10 + k * 11, 6 - k, 0, k % 2 ? '#ffffff' : '#ffe6a0');
  }
  return cv;
});

/** A burning star: a boiling surface, white hot in the middle. */
export const SUN = once(() => {
  const w = 256, d = field(w, w, 8, 1, true);
  return texture(w, w, (x, y) => {
    const r = Math.hypot(x - 128, y - 128) / 126;
    const heat = clamp(1.25 - r * 0.95 + (d[y * w + x] - 0.35) * 0.9);
    return [255, 70 + heat * 185, 10 + heat ** 3 * 215, clamp((1 - r) * 14) * 255];
  });
});
/** The same, made of other people's light. */
export const STAR = once(() => {
  const w = 256, d = field(w, w, 7, 1, true);
  return texture(w, w, (x, y) => {
    const r = Math.hypot(x - 128, y - 128) / 126;
    const heat = clamp(1.45 - r * 1.15 + (d[y * w + x] - 0.35) * 0.9);
    return [255, 60 + heat * 195, 170 - Math.sin(heat * Math.PI) * 60 + heat ** 3 * 85, clamp((1 - r) * 14) * 255];
  });
});
export const MOON = once(() => {
  const w = 320, seas = field(w, w, 4, 1), rough = field(w, w, 16, 1, true);
  return texture(w, w, (x, y) => {
    const [dx, dy] = [(x - 160) / 156, (y - 160) / 156], r = Math.hypot(dx, dy);
    const round = Math.sqrt(Math.max(0, 1 - r * r));
    const l = clamp(0.5 + round * 0.5 + (seas[y * w + x] - 0.5) * 1.5 - rough[y * w + x] * 0.32 + 0.1);
    return [118 + l * 132, 134 + l * 118, 170 + l * 84, clamp((1 - r) * 60) * 255];
  });
});

/** What burning looks like in each color, from nothing (0) to white hot (1). */
type Ramp = (heat: number) => Rgb;
const ramp = (r: Rgb, g: Rgb, b: Rgb): Ramp => (h) => [r, g, b].map(([m, o, top]) => clamp(h * m + o) * top) as Rgb;
const HEAT = ramp([2.7, -0.02, 255], [2, -0.5, 238], [2.3, -1.4, 205]), STARLIGHT = ramp([2.4, 0.1, 255], [2, -0.75, 245], [1.5, 0.05, 235]), CHARGE = ramp([2.2, -0.9, 235], [2, -0.35, 250], [2.2, 0.15, 255]), WEIGHT = ramp([1.9, -0.05, 245], [2, -0.7, 232], [2, 0.05, 255]);

const FLICKER = 6;
/** Real flames, licking up from the bottom edge; six drawings that repeat sideways. */
const flames = (color: Ramp) => {
  const [w, h, deep] = [320, 240, 90];
  const tongues = once(() => [field(w, h + FLICKER * deep, 7, 0.42), field(w, h + FLICKER * deep, 9, 0.6, true)] as const);
  return Array.from({ length: FLICKER }, (_, f) => once(() => {
    const [big, fine] = tongues();
    return texture(w, h, (x, y) => {
      const i = (y + f * deep) * w + x, up = 1 - y / h, heat = clamp((big[i] - 0.5) * 3.1 + (fine[i] - 0.3) * 0.9 + 0.98 - up * 1.55);
      return [...color(heat), clamp((heat - 0.1) * 5) * 255];
    });
  }));
};
export const FIRES = flames(HEAT);
/** A jet of the same, 320 long, that repeats lengthwise: white hot down the middle, torn along its edges. */
const jet = (color: Ramp) => once(() => {
  const [w, h] = [320, 80], rush = field(w, h, 5, 2.6), fine = field(w, h, 14, 1.4, true);
  return texture(w, h, (x, y) => {
    const i = y * w + x, r = Math.abs(y - 39.5) / 40, heat = clamp(1.5 - r * 1.25 + (rush[i] - 0.5) * 1.5 - fine[i] * 0.45);
    return [...color(heat), clamp((heat - 0.22) * 6) * 255];
  });
});
export const JETS = { fire: jet(HEAT), light: jet(STARLIGHT), charge: jet(CHARGE) };
/** That jet from (x, y) toward +x, streaming; `time` in frames. */
export function beam(c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, len: number, h: number, time: number) {
  if (len <= 0 || h <= 0) return;
  c.save();
  c.beginPath(); c.moveTo(x, y - h * 0.18); c.quadraticCurveTo(x + h * 0.3, y - h, x + h, y - h); const end = x + Math.max(h, len - h * 1.7); c.lineTo(end, y - h); c.bezierCurveTo(x + len - h * 0.5, y - h * 0.9, x + len - h * 0.4, y - h * 0.25, x + len, y); c.bezierCurveTo(x + len - h * 0.7, y + h * 0.3, x + len - h * 0.4, y + h * 0.9, end, y + h); c.lineTo(x + h, y + h); c.quadraticCurveTo(x + h * 0.3, y + h, x, y + h * 0.18); c.clip();
  const w = h * 6;
  for (let at = x - w + ((time * h * 0.55) % w); at < x + len; at += w) c.drawImage(img(), at, y - h, w + 1, h * 2);
  c.restore();
}
/** Single tongues of fire, 64 x 112, burning upward from the bottom. */
export const TONGUES = [0, 1, 2, 3].map((n) => once(() => {
  const [w, h] = [64, 112], bend = field(w, h, 2, 1.2), fine = field(w, h, 5, 0.7, true);
  return texture(w, h, (x, y) => {
    const v = 1 - y / h, i = y * w + ((x + n * 16) % w), wide = v < 0.24 ? Math.sqrt(v / 0.24) : ((1 - v) / 0.76) ** 0.85;
    const u = (x - 32 + (bend[i] - 0.5) * 62 * v * v) / (25 * wide + 0.01), heat = clamp((1 - u * u) * (1.35 - v * 0.75) - fine[i] * 0.55 * (0.4 + v));
    return [...HEAT(0.3 + heat * 0.75), clamp(heat * 7) * 255];
  });
}));
/** One of them, burning toward `ang`; it flickers from one shape to the next. */
export function lick(c: Ctx, x: number, y: number, r: number, ang: number, time: number, stretch = 3) {
  if (r < 0.5) return;
  const n = Math.floor(time / 3), len = r * stretch * (0.9 + 0.2 * hash(n));
  c.save();
  c.translate(x, y); c.rotate(ang + Math.PI / 2); c.scale(n & 1 ? 1 : -1, 1);
  c.drawImage(TONGUES[(n + Math.floor(x)) & 3](), -r * 1.25, -len, r * 2.5, len + r);
  c.restore();
}
/** A storm cloud of its own, no bigger than it needs to be. */
export const CLOUDLET = once(() => {
  const [w, h] = [256, 128], mass = field(w, h, 5, 1.4), puffs = field(w, h, 9, 1.2, true);
  return texture(w, h, (x, y) => {
    const i = y * w + x, r = Math.hypot((x - 128) / 122, (y - 66) / 56), body = clamp((1.05 - r + (mass[i] - 0.5) * 0.9 - puffs[i] * 0.25) * 4), lit = clamp(0.75 - y / h * 0.85 + (0.4 - puffs[i]) * 1.1);
    return [24 + lit * 105, 30 + lit * 125, 70 + lit * 150, body * 255];
  });
});
/** A wall of fire standing on `y`, `h` high; `t` in seconds. */
export function pyre(c: Ctx, y: number, h: number, t: number, a = 1, shift = 0, from = -40, to = 840) {
  const n = Math.floor(t * 12), w = h * 1.333;
  c.save();
  c.globalAlpha *= a;
  c.beginPath(); c.rect(from, y - h * 2, to - from, h * 3); c.clip();
  for (let x = from - ((shift + n * 37) % w); x < to; x += w) c.drawImage(FIRES[(n + shift) % FLICKER](), x, y - h, w + 1, h);
  c.restore();
}

const PHASES = 5;
/** A blast, five drawings from white hot to smoke. */
const blasts = (color: Ramp, smoke: Rgb) => Array.from({ length: PHASES }, (_, p) => once(() => {
  const w = 300, puffs = field(w, w, 6, 1, true), big = field(w, w, 4, 1), cool = p / (PHASES - 1);
  return texture(w, w, (x, y) => {
    const r = Math.hypot(x - 150, y - 150) / 148, i = y * w + x, n = puffs[i], edge = r + (big[i] - 0.5) * 0.9 + (0.45 - n) * 0.55;
    const heat = clamp(1.5 - r * (0.7 + cool * 0.7) - cool * 0.75 + (0.34 - n) * 1.5), dark = clamp(0.5 - heat * 1.7), lit = 0.35 + clamp((n - 0.2) * 2.2) * 0.65;
    return [0, 1, 2].map((j) => mix(color(heat)[j], smoke[j] * lit, dark)).concat(clamp((0.86 - edge) * 9) * 255) as [number, number, number, number];
  });
}));
export const FIREBALL = blasts(HEAT, [74, 38, 34]), STARBURST = blasts(STARLIGHT, [96, 40, 110]), DISCHARGE = blasts(CHARGE, [30, 52, 120]), CRUSH = blasts(WEIGHT, [66, 46, 74]);
/** One of those going off: `k` 0..1 how far, `r` how big it gets. */
export function boom(c: Ctx, kind: (() => HTMLCanvasElement)[], x: number, y: number, r: number, k: number, turn = 0, a = 1) {
  if (k < 0 || k >= 1) return;
  const at = k * (PHASES - 1), i = Math.floor(at), R = r * (0.35 + 0.65 * (1 - (1 - k) ** 4));
  c.save();
  c.translate(x, y); c.rotate(turn);
  for (const [n, m] of [[i, 1], [i + 1, at - i]] as const) { c.globalAlpha = a * m * clamp((1 - k) * 4); if (m > 0.02) c.drawImage(kind[Math.min(PHASES - 1, n)](), -R, -R, R * 2, R * 2); }
  c.restore();
}

// ---------- stone ----------

export const BOULDERS = [0, 1, 2].map((seed) => once(() => {
  const w = 192, d = field(w, w, 8, 1), crack = field(w, w, 6, 1, true);
  const bump = (x: number, y: number) => d[(((y + seed * 40) % w) + w) % w * w + ((x + seed * 71) % w + w) % w];
  return texture(w, w, (x, y) => {
    const [dx, dy] = [(x - 96) / 90, (y - 96) / 90];
    const a = Math.atan2(dy, dx), n = 7;
    // A round thing with flat faces knocked off it.
    const face = Math.cos((((a + seed) % (TAU / n)) + TAU / n) % (TAU / n) - Math.PI / n);
    const r = (Math.hypot(dx, dy) * mix(1, face, 0.9)) / (0.88 + 0.12 * hash(Math.floor(((a + seed + TAU) % TAU) / (TAU / n)) + seed));
    if (r > 1) return [0, 0, 0, 0];
    const light = clamp(0.42 - dx * 0.34 - dy * 0.46 + (bump(x, y) - bump(x + 3, y + 4)) * 5 + (bump(x, y) - 0.5) * 0.7);
    const dark = (r > 0.93 ? 0.35 : 1) * (crack[y * w + x] < 0.13 ? 0.45 : 1);
    const rim = clamp((r - 0.72) * 3) * clamp(dx * 0.9 + dy * 0.6);
    return [(52 + light * 168) * dark + rim * 90, (34 + light * 118) * dark + rim * 40, (34 + light * 78) * dark + rim * 190, 255];
  });
}));
export function boulder(c: Ctx, seed: number, x: number, y: number, r: number, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.drawImage(BOULDERS[Math.abs(seed) % 3](), -r * 1.07, -r * 1.07, r * 2.14, r * 2.14);
  c.restore();
}

// ---------- fire and lightning ----------

/** A burning wing lying along +x, its feathers trailing toward +y. */
export function wing(c: Ctx, len: number, time: number, colors: readonly string[] = ELEMENT.ace) {
  colors.forEach((col, i) => {
    const k = [1, 0.8, 0.52][i], L = len * k;
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-8, 4);
    c.quadraticCurveTo(L * 0.42, -L * 0.3, L, -L * 0.05);
    for (let j = 0; j < 9; j++) {
      const t = 1 - j / 9;
      const hang = L * (0.2 + 0.36 * Math.sin((1 - t) * 2.3 + 0.35)) * (1 + 0.14 * Math.sin(time * 0.7 + j * 1.9 + i));
      c.quadraticCurveTo(L * t * 0.97, hang * 0.55, L * (t - 0.09) - L * 0.05, hang);
      c.lineTo(L * (t - 0.1), hang * 0.42);
    }
    c.closePath();
    c.fill();
  });
}
/** The firebird from the side, flying along `dir`; about 400 long at size 1. */
export function firebird(c: Ctx, x: number, y: number, s: number, dir: number, time: number, colors: readonly string[] = ELEMENT.ace) {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.rotate(dir);
  if (Math.cos(dir) < 0) c.scale(1, -1); // belly down
  const flap = Math.sin(time * 0.42);
  colors.forEach((col, j) => { // tail feathers: long, and widest near the end like a peacock's
    c.fillStyle = col;
    c.beginPath();
    for (let i = -2; i <= 2; i++) {
      const w = [17, 11, 5][j], k = [1, 0.9, 0.78][j], sway = Math.sin(time * 0.3 + i);
      const [tx, ty] = [(-290 + Math.abs(i) * 34) * k, (i * 44 + 26 * sway) * k];
      c.moveTo(-40, i * 5 - 3);
      c.bezierCurveTo(-120, i * 20 + 14 * sway, tx * 0.72, ty * 0.8 - w * 1.8, tx, ty);
      c.bezierCurveTo(tx * 0.72, ty * 0.8 + w * 1.8, -120, i * 20 + 14 * sway + w * 0.6, -40, i * 5 + 3);
    }
    c.fill();
  });
  for (const [side, a] of [[1, -1.05], [-1, -1.75]]) { c.save(); c.translate(side * 6, -14); c.rotate(a + flap * 0.62 * side - 0.25); if (side < 0) c.scale(1, -1); wing(c, side > 0 ? 232 : 250, time + side * 7, colors); c.restore(); }
  colors.forEach((col, i) => { // body, neck and head in one stroke of fire
    const k = [1, 0.74, 0.44][i];
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(-74 * k, 6);
    c.bezierCurveTo(-30, -44 * k, 30, -40 * k, 66, -34 * k - 6);
    c.bezierCurveTo(84, -52 * k - 6, 112 * mix(1, k, 0.3), -40 * k - 4, 116 * mix(1, k, 0.35), -16);
    c.lineTo(146 * mix(1, k, 0.35), -6);
    c.lineTo(112 * mix(1, k, 0.3), 2);
    c.bezierCurveTo(84, 10 * k, 54, 40 * k, -10, 38 * k);
    c.closePath();
    c.fill();
  });
  for (let i = 0; i < 4; i++) flame(c, 78 - i * 13, -36 + i * 2, 11 - i, Math.PI + 0.5 - i * 0.12, time + i * 5, colors, 4.4); // crest
  c.fillStyle = '#5a0a04';
  poly(c, [92, -26], [108, -20], [94, -17]);
  c.fillStyle = '#ffffff';
  c.fillRect(97, -22.5, 5, 3.5);
  c.restore();
}
/** The same bird coming straight at you: wings from edge to edge, two eyes and a beak. About 460 wide at size 1. */
export function birdOfPrey(c: Ctx, x: number, y: number, s: number, time: number, colors: readonly string[] = ELEMENT.ace, eye = '#ffffff', dark = '#4a0703') {
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  const flap = Math.sin(time * 0.3) * 0.12;
  for (const side of [-1, 1]) for (const [a, l] of [[-0.62, 250], [-0.24, 224], [0.12, 170]]) { c.save(); c.scale(side, 1); c.translate(14, -4); c.rotate(a + flap); wing(c, l, time + l + side, colors); c.restore(); }
  for (let i = -3; i <= 3; i++) flame(c, i * 9, -40 + Math.abs(i) * 7, 13 - Math.abs(i), -Math.PI / 2 + i * 0.22, time + i * 5, colors, 5); // crest
  colors.forEach((col, i) => {
    const k = [1, 0.8, 0.56][i];
    c.fillStyle = col;
    c.beginPath();
    c.moveTo(0, -58 * k); c.bezierCurveTo(52 * k, -52 * k, 56 * k, 8 * k, 22 * k, 34 * k); c.lineTo(0, 74 * k); c.lineTo(-22 * k, 34 * k); c.bezierCurveTo(-56 * k, 8 * k, -52 * k, -52 * k, 0, -58 * k);
    c.fill();
  });
  c.fillStyle = dark;
  poly(c, [-13, 4], [13, 4], [4, 30], [0, 62], [-4, 30]); // beak
  for (const side of [-1, 1]) {
    c.fillStyle = dark; poly(c, [side * 7, -6], [side * 42, -30], [side * 38, -8], [side * 16, 4]);
    c.fillStyle = eye; poly(c, [side * 12, -5], [side * 36, -21], [side * 33, -9], [side * 18, 0]);
  }
  c.restore();
}
export const FORKS = [0, 1, 2, 3].map((n) => once(() => {
  const [cv, c] = canvas(256, 768);
  let seed = n * 97 + 3;
  const jag = (a: Pt, b: Pt, rough: number, deep: number): Pt[] => { // broken in the middle, and each half again
    if (!deep) return [b];
    const k = 0.35 + hash(++seed) * 0.3, off = (hash(++seed) - 0.5) * rough, l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, m: Pt = [mix(a[0], b[0], k) - ((b[1] - a[1]) / l) * off, mix(a[1], b[1], k) + ((b[0] - a[0]) / l) * off];
    return [...jag(a, m, rough * 0.56, deep - 1), ...jag(m, b, rough * 0.56, deep - 1)];
  };
  const trunk: Pt[] = [[128, 6], ...jag([128, 6], [128, 762], 150, 6)], twigs = [0.18, 0.34, 0.52, 0.7].map((q, i): Pt[] => { const p = trunk[Math.floor(q * 64)], side = (i + n) % 2 ? 1 : -1, l = 70 + hash(n * 9 + i) * 90; return [p, ...jag(p, [Math.max(8, Math.min(248, p[0] + side * l * 0.8)), p[1] + l * 1.2], 40, 4)]; });
  c.lineJoin = 'miter'; c.lineCap = 'round';
  for (const [col, w] of [['rgba(47,123,255,0.16)', 26], ['rgba(47,123,255,0.45)', 13], ['#2f7bff', 8], ['#6df0ff', 5.4], ['#ffffff', 3]] as const) {
    c.strokeStyle = col;
    for (const [line, m] of [[trunk, 1.25], ...twigs.map((q) => [q, 0.55] as const)] as const) { c.lineWidth = w * m; c.beginPath(); for (const p of line) c.lineTo(...p); c.stroke(); }
  }
  return cv;
}));
/** Like bolt(), for the long ones: stamped from a few drawn ahead of time. */
export function fork(c: Ctx, x0: number, y0: number, x1: number, y1: number, width: number, seed: number) {
  const len = Math.hypot(x1 - x0, y1 - y0), k = width / 15 + 0.35;
  c.save();
  c.translate(x0, y0);
  c.rotate(Math.atan2(y1 - y0, x1 - x0) - Math.PI / 2);
  if (seed % 2) c.scale(-1, 1);
  c.drawImage(FORKS[(seed >> 1) % 4](), -128 * k, 0, 256 * k, len);
  c.restore();
}

// ---------- the dragon ----------

/** One ring of its body, lying along +x: shingled scales, a pale belly, a glowing seam. */
export const SCALES = once(() => {
  const [cv, c] = canvas(120, 160);
  const g = c.createLinearGradient(0, 16, 0, 144);
  for (const [k, col] of [[0, '#c8f6ff'], [0.16, '#4f9dff'], [0.5, '#1b3fb8'], [0.78, '#13246e'], [0.8, '#a8dcff'], [1, '#3f63b8']] as const) g.addColorStop(k, col);
  c.fillStyle = g;
  c.beginPath();
  c.ellipse(60, 80, 56, 64, 0, 0, TAU);
  c.fill();
  c.save();
  c.clip();
  for (let y = 0; y < 6; y++) for (let x = 0; x < 6; x++) {
    c.fillStyle = `rgba(${y % 2 ? '10,24,90' : '20,50,160'},0.55)`;
    c.strokeStyle = 'rgba(150,226,255,0.6)';
    c.lineWidth = 1.6;
    c.beginPath();
    c.arc(x * 24 + (y % 2) * 12 - 6, 24 + y * 18, 13, -Math.PI / 2, Math.PI / 2);
    c.fill();
    c.stroke();
  }
  c.fillStyle = 'rgba(210,240,255,0.9)';
  for (let x = 0; x < 6; x++) c.fillRect(x * 22, 122, 18, 30);
  c.restore();
  c.fillStyle = '#e8fbff'; // fin
  poly(c, [30, 26], [18, 0], [84, 22]);
  c.fillStyle = '#6df0ff';
  poly(c, [38, 25], [28, 6], [76, 22]);
  return cv;
});
/** The head, looking along +x, mouth wide open. */
export const HEAD = once(() => {
  const [cv, c] = canvas(420, 300);
  c.translate(150, 150);
  c.lineJoin = 'round';
  c.lineCap = 'round';
  const fill = (g: string[], y0: number, y1: number, ...pts: Pt[]) => {
    const l = c.createLinearGradient(0, y0, 0, y1);
    g.forEach((s, i) => l.addColorStop(i / (g.length - 1), s));
    c.fillStyle = l;
    c.strokeStyle = '#060d33';
    c.lineWidth = 5;
    poly(c, ...pts);
    c.stroke();
  };
  for (let i = 0; i < 9; i++) { // mane
    const a = Math.PI - 1.25 + i * 0.31, l = 92 + (i % 2) * 40;
    fill(['#e6fbff', '#58a8ff', '#1c3fae'], -90, 90, [-20 + Math.cos(a - 0.16) * 40, Math.sin(a - 0.16) * 46], [-20 + Math.cos(a) * l, Math.sin(a) * l], [-20 + Math.cos(a + 0.2) * 40, Math.sin(a + 0.2) * 46]);
  }
  for (const [dx, dy] of [[0, 0], [22, 8]]) { // antlers
    c.strokeStyle = '#060d33';
    for (const [w, col] of [[15, '#060d33'], [9, '#ffe9b0']] as const) {
      c.lineWidth = w;
      c.strokeStyle = col;
      c.beginPath();
      c.moveTo(-6 + dx, -44 + dy); c.quadraticCurveTo(-46 + dx, -84 + dy, -112 + dx, -98 + dy);
      c.moveTo(-50 + dx, -80 + dy); c.lineTo(-62 + dx, -122 + dy);
      c.stroke();
    }
  }
  fill(['#2a56c8', '#0f1f66'], 10, 90, [-30, 30], [24, 26], [96, 62], [168, 60], [150, 82], [84, 92], [10, 76]); // jaw
  fill(['#c01e4a', '#5a0a2c'], 0, 70, [10, 24], [120, 10], [156, 58], [90, 62], [30, 44]); // mouth
  fill(['#d8f8ff', '#4f9dff', '#1b3fb8'], -66, 26, [-60, -6], [-34, -50], [22, -64], [70, -48], [128, -40], [172, -48], [196, -26], [190, 4], [120, 14], [60, 22], [0, 34], [-44, 30]); // skull and snout
  c.fillStyle = '#ffffff';
  for (let i = 0; i < 7; i++) { poly(c, [74 + i * 17, 14 - i * 1.5], [90 + i * 17, 13 - i * 1.5], [80 + i * 17, 34 + (i % 3) * 7 - i]); if (i < 5) poly(c, [92 + i * 15, 64], [104 + i * 15, 63], [100 + i * 15, 44 + (i % 2) * 6]); }
  c.strokeStyle = 'rgba(214,246,255,0.75)';
  c.lineWidth = 3;
  for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(-26 + i * 24, -22 + (i % 2) * 12, 12, -1.4, 1.2); c.stroke(); }
  fill(['#7fc4ff', '#2450c0'], -60, -20, [30, -56], [86, -52], [76, -34], [48, -30]); // brow
  c.shadowColor = '#fff6a0';
  c.shadowBlur = 24;
  c.fillStyle = '#fffbe0';
  poly(c, [44, -34], [80, -36], [66, -22]);
  c.shadowBlur = 0;
  c.fillStyle = '#081040';
  c.fillRect(63, -35, 4, 12);
  c.beginPath();
  c.arc(176, -30, 5, 0, TAU);
  c.fill();
  return cv;
});

// ---------- the puppeteer ----------

/** A hand as big as a house, and dead for a long time: bones, tendons, black nails, sewn on at the wrist. Returns where its fingers end. */
export function glove(c: Ctx, x: number, y: number, side: number, time: number, tense: number, sleeve = 900): Pt[] {
  const tips: Pt[] = [], [INKY, DIM, PALE, LIT] = ['#0b0a0c', '#4d5147', '#8f9382', '#d3d3bd'];
  c.save();
  c.lineCap = c.lineJoin = 'round';
  const bone = (a: Pt, b: Pt, w0: number, w1: number) => {
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, nx = -(b[1] - a[1]) / l, ny = (b[0] - a[0]) / l, P = (p: Pt, k: number): Pt => [p[0] + nx * k, p[1] + ny * k];
    for (const [ink, o] of [[INKY, 3.4], [PALE, 0]] as const) { c.fillStyle = ink; poly(c, P(a, w0 + o), P(b, w1 + o), P(b, -w1 - o), P(a, -w0 - o)); for (const [p, w] of [[a, w0], [b, w1]] as const) { c.beginPath(); c.arc(p[0], p[1], w + o, 0, TAU); c.fill(); } }
    c.fillStyle = DIM; poly(c, P(a, -w0), P(b, -w1), P(b, -w1 * 0.1), P(a, -w0 * 0.1));
    c.fillStyle = LIT; poly(c, P(a, w0 * 0.62), P(b, w1 * 0.7), P(b, w1 * 0.36), P(a, w0 * 0.3));
  };
  // A sleeve that goes on forever, or fades out sooner.
  const g = sleeve < 900 ? c.createLinearGradient(0, y - 62, 0, y - sleeve) : c.createLinearGradient(x - 90, 0, x + 90, 0);
  if (sleeve < 900) { g.addColorStop(0, '#10261b'); g.addColorStop(1, 'rgba(8,24,16,0)'); }
  else { g.addColorStop(0, '#040806'); g.addColorStop(0.4, '#143222'); g.addColorStop(1, '#030604'); }
  bone([x + side * 4, y - 84], [x, y - 30], 24, 30);
  c.fillStyle = g;
  c.beginPath(); c.moveTo(x - 60 - (62 - side * 60) * sleeve / 900, y - sleeve); c.lineTo(x - 60, y - 84);
  for (let i = 0; i <= 8; i++) c.lineTo(x - 60 + i * 15, y - (i % 2 ? 62 : 82) + 12 * hash(i + side)); // rags
  c.lineTo(x + 60 + (62 + side * 60) * sleeve / 900, y - sleeve); c.fill();
  for (const i of [-2, 2, -1, 1, 0]) {
    const sway = Math.sin(time * 0.24 + i * 1.3 + side) * 15 * tense, thumb = i === 2 * side ? 1 : 0, root: Pt = [x + i * 17, y + 14 - Math.abs(i) * 5];
    const knee: Pt = [x + i * 35 + sway * 0.4, y + 58 - Math.abs(i) * 9 - thumb * 26], mid: Pt = [x + i * 39 + sway * 0.7, y + 90 - Math.abs(i) * 11 - thumb * 32], tip: Pt = [x + i * 38 + sway, y + 122 - Math.abs(i) * 13 + Math.cos(time * 0.24 + i) * 11 * tense - thumb * 38];
    tips[i + 2] = tip;
    bone(root, knee, 9, 8); bone(knee, mid, 8.6, 6.4); bone(mid, tip, 6.8, 4);
    c.fillStyle = INKY; const a = Math.atan2(tip[1] - mid[1], tip[0] - mid[0]), at = (d: number, o: number): Pt => [tip[0] + Math.cos(a) * d - Math.sin(a) * o, tip[1] + Math.sin(a) * d + Math.cos(a) * o];
    poly(c, at(-6, 4), at(15, 0), at(-6, -4));
    for (const p of [knee, mid]) { c.beginPath(); c.arc(p[0], p[1], 3, 0, TAU); c.fill(); }
  }
  for (const [ink, o] of [[INKY, 3.4], [PALE, 0]] as const) { c.fillStyle = ink; c.beginPath(); c.moveTo(x - 30 - o, y - 44 - o); c.quadraticCurveTo(x - 54 - o, y - 6, x - 42 - o, y + 18 + o); c.quadraticCurveTo(x, y + 34 + o, x + 42 + o, y + 18 + o); c.quadraticCurveTo(x + 54 + o, y - 6, x + 30 + o, y - 44 - o); c.fill(); }
  c.fillStyle = DIM; c.globalAlpha *= 0.8; c.beginPath(); c.moveTo(x - 30, y - 44); c.quadraticCurveTo(x - 54, y - 6, x - 42, y + 18); c.quadraticCurveTo(x - 14, y + 2, x - 4, y - 44); c.fill(); c.globalAlpha /= 0.8;
  for (const i of [-2, -1, 0, 1, 2]) { c.strokeStyle = INKY; c.lineWidth = 2.6; c.beginPath(); c.moveTo(x + i * 7, y - 40); c.quadraticCurveTo(x + i * 10, y - 12, x + i * 18, y + 14); c.stroke(); c.strokeStyle = LIT; c.lineWidth = 2; c.beginPath(); c.moveTo(x + i * 7 + 4, y - 36); c.quadraticCurveTo(x + i * 10 + 5, y - 12, x + i * 18 + 4, y + 8); c.stroke(); }
  c.strokeStyle = '#7a0d18'; c.lineWidth = 5; c.beginPath(); c.moveTo(x - 30, y - 44); c.quadraticCurveTo(x, y - 36, x + 30, y - 45); c.stroke(); // where it was sewn on
  c.strokeStyle = '#7ddc9f'; c.lineWidth = 2.6; c.beginPath(); for (let i = -3; i <= 3; i++) { c.moveTo(x + i * 9 - 2, y - 50); c.lineTo(x + i * 9 + 2, y - 32); } c.stroke();
  c.restore();
  return tips;
}
/** Golden shears, `open` radians wide. */
export function shears(c: Ctx, x: number, y: number, open: number) {
  c.save();
  c.translate(x, y);
  for (const way of [1, -1]) {
    c.save();
    c.rotate(way * open);
    const g = c.createLinearGradient(0, -20, 0, 20);
    g.addColorStop(0, '#ffffff'); g.addColorStop(0.5, '#b9c4dc'); g.addColorStop(1, '#5d6680');
    c.fillStyle = '#12101e';
    poly(c, [40, -way * 6 - 24], [40, -way * 6 + 24], [-480, 5], [-486, -5]);
    c.fillStyle = g;
    poly(c, [34, -way * 5 - 18], [34, -way * 5 + 18], [-466, 2], [-470, -3]);
    c.strokeStyle = '#12101e'; c.lineWidth = 34;
    const grip = () => { c.beginPath(); c.moveTo(30, 0); c.lineTo(130, way * 26); c.moveTo(262, way * 58); c.ellipse(196, way * 58, 66, 44, 0, 0, TAU); c.stroke(); };
    grip();
    c.strokeStyle = '#e2a93c'; c.lineWidth = 24;
    grip();
    c.restore();
  }
  c.fillStyle = '#ffe9a8';
  c.beginPath(); c.arc(0, 0, 13, 0, TAU); c.fill();
  c.restore();
}
