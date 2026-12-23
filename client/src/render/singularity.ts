// Singularity: the last piece of a space station, hanging just outside a black hole that is eating a planet.
// Built like downpour.ts: noise textures, scenery painted once, and sprites for everything that turns.
import { STAGES, platformX } from '../sim/stages';
import { AMBER, canvas, clamp, field, glow, halo, once, rolls, steel, texture, weather } from './downpour';
import { CHEER_FRAMES, dot, gradient, hash, inked, poly, rimmed, TAU, type Ctx, type Theme, type View } from './paint';
import { blend, mass, stone, type Rgb } from './undertow';

const ORANGE = halo('255,120,40'), VIOLET = halo('150,90,255'), ICE = halo('140,220,255'), WHITE = halo('255,244,220'), ROSE = halo('255,80,130');
const mix = (a: number, b: number, t: number) => a + (b - a) * t;

// ---------- the hole ----------

/** From black through red and orange to white. */
const heat = (k: number): Rgb => (k < 0.35 ? blend([40, 6, 10], [214, 58, 18], k / 0.35) : k < 0.7 ? blend([214, 58, 18], [255, 170, 62], (k - 0.35) / 0.35) : blend([255, 170, 62], [255, 250, 226], (k - 0.7) / 0.3));
/** Burning gas seen from straight above, streaked along its orbits: it only ever has to be turned. */
const swirl = (inner: number, thin: number) => once(() => {
  const w = 640, lanes = field(512, 128, 3, 9), knots = field(512, 128, 8, 3, true);
  return texture(w, w, (x, y) => {
    const [dx, dy] = [(x - w / 2) / (w / 2), (y - w / 2) / (w / 2)], r = Math.hypot(dx, dy);
    if (r > 1 || r < inner) return [0, 0, 0, 0];
    const k = (r - inner) / (1 - inner);
    const a = Math.atan2(dy, dx) / TAU + 0.5 + Math.log(r + 0.2) * 0.55; // wound into a spiral
    const u = Math.floor((((a % 1) + 1) % 1) * 512) % 512, v = Math.min(127, Math.floor(k * 127));
    const n = lanes[v * 512 + u] * 1.1 + knots[v * 512 + u] * 0.5 - 0.32;
    const hot = clamp((1 - k) ** thin * 1.15 + (n - 0.4) * 0.9);
    return [...heat(hot), clamp(k * 14) * clamp((1 - k) * 2.4) * clamp(0.25 + n * 1.5) * 255];
  });
});
const DISC = swirl(0.3, 1.1), RING = swirl(0.7, 0.55);
const HOLE = { x: 178, y: 232, r: 74, tilt: -0.24 };
/** Gas on its way around: the far side is bent up over the top and under the bottom, the near side crosses in front. */
function hole(c: Ctx, v: View) {
  const { x, y, r, tilt } = HOLE;
  const flare = v.cheer ? Math.sin(Math.min(1, (CHEER_FRAMES - v.cheer) / 60) * (Math.PI / 2)) * Math.min(1, v.cheer / 90) : 0;
  const turn = v.t * 0.006;
  c.save();
  c.translate(x, y);
  c.rotate(tilt);
  glow(c, ORANGE, 0, 0, r * (6.4 + flare * 2), 0.6 + flare * 0.3);
  if (flare) jets(c, v.t, flare, r);
  const spin = (img: HTMLCanvasElement, R: number, squash: number, a: number, speed: number) => {
    c.save();
    c.scale(1, squash);
    c.rotate(turn * speed);
    c.globalAlpha = a;
    c.drawImage(img, -R, -R, R * 2, R * 2);
    c.restore();
  };
  spin(DISC(), r * 4.7, 0.2, 1, 1); // the far half still shows beside the hole
  c.save(); // light bent around it
  c.beginPath();
  c.rect(-r * 3, -r * 3, r * 6, r * 3.02);
  c.clip();
  spin(RING(), r * 1.92, 0.98, 1, 1.6);
  c.restore();
  c.save();
  c.beginPath();
  c.rect(-r * 3, 0, r * 6, r * 3);
  c.clip();
  spin(RING(), r * 1.5, 0.94, 0.75, 1.6);
  c.restore();
  c.fillStyle = '#020104';
  dot(c, 0, 0, r * 1.08);
  c.strokeStyle = '#ffe9b8';
  c.lineWidth = 2.2;
  c.globalAlpha = 0.9;
  c.beginPath();
  c.arc(0, 0, r * 1.1, 0, TAU);
  c.stroke();
  c.globalAlpha = 1;
  c.save(); // the near half
  c.beginPath();
  c.rect(-r * 5, 0, r * 10, r * 2);
  c.clip();
  spin(DISC(), r * 4.7, 0.2, 1, 1);
  c.restore();
  // The side that comes toward us burns brighter.
  glow(c, WHITE, -r * 1.9, r * 0.06, r * 2.1, 0.62 + flare * 0.3);
  glow(c, AMBER, -r * 1.3, 0, r * 3.4, 0.5);
  c.restore();
  if (flare) { // the shock runs out over the sky
    const k = 1 - v.cheer / CHEER_FRAMES;
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    for (const d of [0, 0.12, 0.24]) {
      const q = k * 1.7 - d;
      if (q <= 0 || q >= 1) continue;
      c.globalAlpha = 1 - q;
      c.drawImage(SHOCK(), -q * 1300, -q * 460, q * 2600, q * 920);
    }
    c.restore();
  }
}
const SHOCK = once(() => texture(512, 512, (x, y) => {
  const r = Math.hypot(x - 255.5, y - 255.5) / 255;
  return [255, 220, 160, r > 1 ? 0 : (clamp((r - 0.72) / 0.26) ** 3 * clamp((1 - r) * 40)) * 200];
}, 0));
const JET = once(() => texture(96, 384, (x, y) => {
  const k = 1 - Math.abs(x / 47.5 - 1), f = y / 384; // bright at the foot
  const edge = clamp((k - (1 - f) * 0.35) * 2.2);
  return [...blend([110, 120, 255], [236, 246, 255], edge ** 2), edge ** 1.5 * f ** 1.4 * 255];
}, 0));
function jets(c: Ctx, t: number, k: number, r: number) {
  c.globalCompositeOperation = 'lighter';
  for (const way of [1, -1]) {
    c.save();
    c.scale(1, way);
    const w = r * (0.9 + 0.1 * Math.sin(t * 0.7)), h = r * 9 * k;
    c.drawImage(JET(), -w, -h, w * 2, h);
    for (let i = 0; i < 6; i++) { const q = (t * 0.03 + i / 6) % 1; c.globalAlpha = (1 - q) * k; c.drawImage(ICE(), -w * 0.6, -q * h - w * 0.4, w * 1.2, w * 0.8); }
    c.restore();
  }
  c.globalAlpha = 1;
  c.globalCompositeOperation = 'source-over';
}

// ---------- the sky ----------

const cloud = (dark: Rgb, lit: Rgb, cells: number, seed: number) => once(() => {
  const [w, h] = [640, 360], big = field(w, h, cells, 1), puff = field(w, h, cells * 2, 1, true);
  const at = (x: number, y: number) => { const i = y * w + ((x + seed * 3) % w); return big[i] * 0.75 + puff[i] * 0.5; }; // the noise only repeats sideways
  return texture(w, h, (x, y) => {
    const n = at(x, y), k = clamp((n - 0.42) * 2.4 + (n - at((x + 6) % w, y + 8 < h ? y + 8 : y)) * 2.2);
    const edge = Math.min(1, Math.sin((x / w) * Math.PI) * 2.2) * Math.min(1, Math.sin((y / h) * Math.PI) * 2);
    return [...blend(dark, lit, k), clamp((n - 0.4) * 3) * edge * 255];
  });
});
const DUSK = cloud([44, 10, 64], [255, 104, 92], 3, 40), TEALS = cloud([8, 22, 66], [64, 190, 200], 3, 130), WINE = cloud([30, 8, 40], [190, 70, 190], 4, 210);
function stars(c: Ctx, v: View, n: number) {
  for (let i = 0; i < n; i++) {
    const [x, y, r] = [(hash(i) * 2 - 1) * v.hw, hash(i + 400) * v.floor, 0.5 + hash(i + 800) ** 5 * 1.9];
    c.fillStyle = ['#ffffff', '#ffe2b8', '#bcd8ff', '#ffc4d8'][i % 4];
    c.globalAlpha = 0.25 + hash(i + 90) * 0.75;
    c.fillRect(x, y, r, r);
    if (i % 41 === 0) { c.globalAlpha = 0.8; c.fillRect(x - 6, y + r / 2 - 0.35, 12 + r, 0.7); c.fillRect(x + r / 2 - 0.35, y - 6, 0.7, 12 + r); glow(c, WHITE, x, y, 15, 0.7); }
  }
  c.globalAlpha = 1;
}

// ---------- the planet ----------

const SLAG = stone([34, 20, 34], [168, 112, 104], 7), IRON = stone([22, 22, 36], [122, 120, 146], 7);
const WORLD = { x: -420, y: 214, r: 128 };
/** Half of it is already gone; the rest is cracked through to the fire inside. */
const planet = once(() => {
  const w = 420, land = field(w, w, 4, 1), rough = field(w, w, 10, 1, true), crack = field(w, w, 5, 1);
  return rimmed(texture(w, w, (x, y) => {
    const [dx, dy] = [(x - 210) / 200, (y - 210) / 200], r = Math.hypot(dx, dy);
    const i = y * w + x;
    // Bitten away on the side that faces the hole.
    const bite = dx * 0.93 + dy * 0.36 + (rough[i] - 0.3) * 0.55 + (land[i] - 0.5) * 0.5;
    if (r > 1 || bite > 0.52) return [0, 0, 0, 0];
    const sea = land[i] < 0.5, ball = Math.sqrt(1 - r * r);
    const sun = clamp(0.2 + dx * 0.75 - dy * 0.25 + ball * 0.42);
    const ground: Rgb = sea ? [34, 74, 132] : blend([84, 96, 66], [196, 170, 120], clamp(rough[i] * 1.8));
    const line = clamp(1 - Math.abs(crack[i] - 0.5) * 26) * clamp((bite + 0.75) * 1.3), wound = clamp((bite - 0.3) * 5);
    const lava = clamp(line + wound);
    const base = blend([6, 6, 18], ground, sun * 1.15);
    const rim = clamp((r - 0.9) * 9) * 0.5;
    return [...blend(blend(base, [120, 190, 255], rim * (1 - wound)), heat(0.3 + lava * 0.36 + wound * rough[i] * 0.4), lava), clamp((1 - r) * 90) * 255];
  }), 4);
});
/** How the pieces fall: from the planet, once around the back, and in. */
const FALL = (k: number): [number, number, number] => {
  const a = Math.PI * 1.03 + k * 4.4, R = mix(WORLD.x - HOLE.x + 90, -96, k ** 0.8), q = Math.sin(k * Math.PI);
  return [HOLE.x - Math.cos(a) * R * 1.02, HOLE.y + Math.sin(a) * R * 0.3 * -1 - 40 * q + (1 - k) * -10, 1 - k];
};
const CHUNKS = [SLAG, SLAG, IRON].map((img, n) => once(() => {
  const [cv, c] = canvas(128, 128);
  const pts = Array.from({ length: 11 }, (_, i): [number, number] => { const a = (i / 11) * TAU, d = 44 + hash(n * 20 + i) * 18; return [64 + Math.cos(a) * d, 64 + Math.sin(a) * d]; });
  c.save();
  c.beginPath();
  pts.forEach(([x, y]) => c.lineTo(x, y));
  c.closePath();
  c.clip();
  c.fillStyle = c.createPattern(img(), 'repeat')!;
  c.fillRect(0, 0, 128, 128);
  const g = c.createLinearGradient(110, 20, 20, 116); // lit by the disc
  g.addColorStop(0, 'rgba(255,170,90,0.55)'); g.addColorStop(0.4, 'rgba(40,16,30,0.1)'); g.addColorStop(1, 'rgba(6,4,16,0.88)');
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  c.fillStyle = 'rgba(8,4,14,0.5)'; // craters
  for (let i = 0; i < 5; i++) { const [x, y, r] = [30 + hash(n + i) * 68, 30 + hash(n + i + 9) * 68, 4 + hash(n + i + 5) * 9]; c.beginPath(); c.ellipse(x, y, r, r * 0.75, 0.5, 0, TAU); c.fill(); }
  c.restore();
  c.strokeStyle = 'rgba(255,196,130,0.8)';
  c.lineWidth = 2.4;
  c.beginPath();
  pts.slice(8).concat(pts.slice(0, 3)).forEach(([x, y]) => c.lineTo(x, y));
  c.stroke();
  return rimmed(cv, 3);
}));
function chunk(c: Ctx, kind: number, x: number, y: number, r: number, rot: number) {
  c.save();
  c.translate(x, y);
  c.rotate(rot);
  c.drawImage(CHUNKS[kind % 3](), -r, -r, r * 2, r * 2);
  c.restore();
}

// ---------- other people's bad luck ----------

/** What is left of the station's great wheel. */
function wheel(on: Ctx, x: number, y: number, R: number, squash: number, tilt: number) {
  inked(on, 2.2, (c) => {
    c.save();
    c.translate(x, y);
    c.rotate(tilt);
    c.scale(1, squash);
    const [a0, a1] = [0.5, 4.9];
    for (const [r, w, s] of [[R, 40, '#0c0d18'], [R, 34, '#4c526b'], [R - 7, 16, '#2a2e44'], [R + 9, 5, '#a6adc6']] as const) {
      c.strokeStyle = s; c.lineWidth = w;
      c.beginPath(); c.arc(0, 0, r, a0, a1); c.stroke();
    }
    for (let i = 0; i < 74; i++) {
      const a = mix(a0, a1, (i + 0.5) / 74);
      c.save();
      c.rotate(a);
      c.fillStyle = '#12131f';
      c.fillRect(R - 17, -0.8, 34, 1.6);
      if (hash(i) < 0.55) { c.fillStyle = hash(i + 4) < 0.7 ? '#ffd38a' : '#8fe6ff'; c.fillRect(R - 3, 2, 6, 3.6); }
      c.restore();
    }
    c.strokeStyle = '#30344b';
    c.lineWidth = 9;
    c.beginPath();
    for (const a of [1, 2.2, 3.5, 4.6]) { c.moveTo(Math.cos(a) * 34, Math.sin(a) * 34); c.lineTo(Math.cos(a) * (R - 16), Math.sin(a) * (R - 16)); }
    c.stroke();
    c.fillStyle = '#3a3f58';
    dot(c, 0, 0, 40);
    c.fillStyle = '#767d99';
    dot(c, -4, -5, 27);
    c.fillStyle = '#1b1d2d';
    dot(c, -4, -5, 13);
    c.restore();
  });
}
const SHIP = once(() => {
  const [cv, c] = canvas(150, 60);
  c.fillStyle = gradient(c, 6, 50, '#c5cbe0', '#5c6383', '#23263a');
  poly(c, [146, 28], [96, 12], [34, 10], [10, 20], [10, 38], [40, 48], [100, 42]);
  c.fillStyle = '#343a55';
  poly(c, [70, 12], [36, 0], [22, 1], [36, 14]);
  poly(c, [70, 44], [34, 59], [18, 58], [38, 44]);
  c.fillStyle = '#ffb35c';
  for (let i = 0; i < 7; i++) c.fillRect(48 + i * 9, 24, 5, 2.6);
  c.fillStyle = '#e0563c';
  c.fillRect(30, 30, 74, 3);
  c.fillStyle = '#10121e';
  c.fillRect(4, 16, 9, 26);
  return rimmed(cv, 2.5);
});
/** Running for it, and not all of them gaining. */
function ships(c: Ctx, v: View) {
  for (let i = 0; i < 4; i++) {
    const span = v.hw * 2 + 700, k = ((v.t * (0.9 + i * 0.22) + hash(i + 2) * span) % span) / span;
    const x = v.hw + 260 - k * span, y = 90 + hash(i + 6) * 210 + k * 60, s = 0.24 + hash(i + 9) * 0.26;
    c.save();
    c.translate(x, y + Math.sin(v.t * 0.02 + i) * 4);
    c.scale(-s, s);
    c.rotate(0.12);
    const burn = 40 + 14 * Math.sin(v.t * 0.9 + i * 3) + (v.cheer ? 46 : 0);
    glow(c, ICE, 0, 29, 40, 0.95);
    c.fillStyle = 'rgba(150,226,255,0.85)';
    poly(c, [6, 19], [-burn * 1.6, 29], [6, 39]);
    c.fillStyle = '#ffffff';
    poly(c, [6, 24], [-burn * 0.7, 29], [6, 34]);
    c.drawImage(SHIP(), 0, 0);
    c.restore();
  }
}

// ---------- the view ----------

export const SINGULARITY: Theme = {
  sky: ['#0a0618', '#150a2a', '#2a1036', '#1a0a24', '#07040f'],
  layers: [
    { depth: 0.012,
      paint: (c, v) => {
        stars(c, v, 620);
        for (const [img, x, y, w, h, a] of [[TEALS, -v.hw - 120, 180, v.hw * 1.5, 620, 0.62], [WINE, -260, -160, 1100, 560, 0.7], [DUSK, -80, 120, v.hw + 260, 620, 0.85], [DUSK, -v.hw - 60, -190, v.hw * 1.2, 460, 0.42]] as const) { c.globalAlpha = a; c.drawImage(img(), x, y, w, h); }
        c.globalAlpha = 1;
        for (const [x, y, r, a] of [[-300, 520, 330, 0.4], [470, 560, 380, 0.35]]) glow(c, VIOLET, x, y, r, a);
        stars(c, { ...v, hw: v.hw * 0.98 }, 150);
        // Somebody else's galaxy.
        c.save();
        c.translate(-168, 96);
        c.rotate(0.5);
        c.scale(1, 0.34);
        c.globalCompositeOperation = 'lighter';
        c.globalAlpha = 0.75;
        c.drawImage(DISC(), -74, -74, 148, 148);
        c.restore();
      } },
    { depth: 0.022, live: (c, v) => {
      hole(c, v);
      // The planet, and the stream of it going in.
      const k = v.cheer ? Math.min(1, v.cheer / 60) : 0;
      glow(c, ORANGE, WORLD.x + 74, WORLD.y + 26, 190, 0.6 + k * 0.4);
      c.save();
      c.translate(WORLD.x, WORLD.y + Math.sin(v.t * 0.006) * 4);
      c.rotate(Math.sin(v.t * 0.0011) * 0.05);
      const R = WORLD.r * 1.05;
      c.drawImage(planet(), -R, -R, R * 2, R * 2);
      c.restore();
    } },
    { depth: 0.03, live: (c, v) => {
      for (let i = 0; i < 46; i++) {
        const k = (v.t * 0.00042 * (0.8 + hash(i) * 0.4) + hash(i + 11)) % 1;
        const [x, y, near] = FALL(k);
        const r = (3 + hash(i + 3) ** 3 * 21) * (0.25 + near * 0.85), off = (hash(i + 7) - 0.5) * 80 * near;
        if (i % 4 === 0) glow(c, ORANGE, x, y + off, r * 2.6, 0.8);
        chunk(c, i, x + off * 0.4, y + off, r, v.t * 0.01 * (hash(i + 5) - 0.5) * 3 + i);
      }
      c.fillStyle = '#ffb469'; // and the dust between them
      for (let i = 0; i < 130; i++) {
        const k = (v.t * 0.0007 * (0.7 + hash(i + 40) * 0.6) + hash(i + 60)) % 1, [x, y, near] = FALL(k), off = (hash(i + 80) - 0.5) * 66 * near;
        c.globalAlpha = 0.35 + hash(i) * 0.6;
        c.fillRect(x + off, y + off * 0.7, 1 + near * 1.4, 1 + near * 0.8);
      }
      c.globalAlpha = 1;
    } },
    { depth: 0.055,
      paint: (c, v) => {
        wheel(c, 520, 512, 250, 0.42, -0.32);
        steel(c, 3, '#5b6280', [414, 420, 380, 360], [380, 360, 392, 330]);
        weather(c, -v.hw, 0, v.hw * 2, v.floor, 0.6);
        c.globalCompositeOperation = 'source-atop'; // what faces the disc is lit by it
        c.fillStyle = gradient(c, 340, 680, 'rgba(255,150,80,0.34)', 'rgba(20,10,36,0.6)');
        c.fillRect(-v.hw, 0, v.hw * 2, v.floor);
        c.globalCompositeOperation = 'source-over';
      },
      live: (c, v) => {
        ships(c, v);
        for (let i = 0; i < 5; i++) { // its lights still blink, and wires still spark
          const on = Math.floor(v.t / 22 + i * 1.7) % 5 === 0;
          if (on) glow(c, i % 2 ? ROSE : ICE, 330 + i * 86, 560 - i * 34, 22, 1);
        }
        const n = Math.floor(v.t / 7);
        if (hash(n) > 0.7) { glow(c, ICE, 432, 466, 44, 0.9); c.fillStyle = '#e8fbff'; for (let i = 0; i < 7; i++) { const a = hash(n + i) * TAU, d = (v.t % 7) * (1 + hash(n + i + 3) * 3); c.fillRect(432 + Math.cos(a) * d, 466 + Math.sin(a) * d, 2.2, 2.2); } }
      } },
    { depth: 0.1, live: (c, v) => {
      // Rocks at every distance, all leaning the same way: in.
      for (let i = 0; i < 17; i++) {
        const span = v.hw * 2 + 300, r = 12 + hash(i + 3) ** 2 * 44;
        const x = ((hash(i) * span + v.t * (0.1 + r * 0.007)) % span) - v.hw - 150, y = 320 + hash(i + 6) * 430 - (x / v.hw) * 26 + Math.sin(v.t * 0.008 + i) * 6;
        chunk(c, i, x, y, r, v.t * 0.004 * (hash(i + 8) - 0.5) * 3 + i * 2);
      }
    } },
    { depth: 0.17,
      paint: (c, v) => {
        // The edge of the moon this happened over.
        const top = (x: number) => 735 + (x / v.hw) ** 2 * 120 - 26 * Math.abs(Math.sin(x * 0.013)) * hash(Math.floor(x / 60)) - 7 * hash(Math.floor(x / 9));
        glow(c, ORANGE, 160, 760, 560, 0.35);
        mass(c, IRON, -v.hw, v.hw, top, v.floor, ['rgba(120,60,50,0.35)', 'rgba(8,5,18,0.92)'], 'rgba(255,180,110,0.75)', 0.7);
      },
      live: (c, v) => {
        for (let i = 0; i < 5; i++) { const x = ((hash(i) * 2200 + v.t * 0.5) % (v.hw * 2 + 400)) - v.hw - 200; chunk(c, i, x, 668 + hash(i + 2) * 120, 46 + hash(i + 4) * 50, v.t * 0.003 * (i % 2 ? 1 : -1) + i); }
      } },
  ],
};

// ---------- the wreckage, in stage coordinates ----------

const BOX = { x: -400, y: -190, w: 800, h: 520 };
const PLATE = ['#4d5880', '#465073', '#57638e', '#3f4868', '#505c86'];
/** Hull plates, `size` or so across, with their seams, bolts and scorches. */
function plates(c: Ctx, x: number, y: number, w: number, h: number, seed: number) {
  const roll = rolls(seed);
  for (let py = y; py < y + h; ) {
    const ph = Math.min(24 + roll() * 26, y + h - py);
    for (let px = x; px < x + w; ) {
      const pw = Math.min(44 + roll() * 110, x + w - px);
      c.fillStyle = PLATE[Math.floor(roll() * PLATE.length)];
      c.fillRect(px, py, pw, ph);
      c.fillStyle = gradient(c, py, py + ph, 'rgba(190,206,255,0.2)', 'rgba(190,206,255,0)', 'rgba(6,8,26,0.34)'); // polished once
      c.fillRect(px, py, pw, ph);
      c.fillStyle = 'rgba(210,220,255,0.24)';
      c.fillRect(px, py, pw, 1.2); c.fillRect(px, py, 1.2, ph);
      c.fillStyle = '#141626';
      c.fillRect(px, py + ph - 1.4, pw, 1.6); c.fillRect(px + pw - 1.4, py, 1.6, ph);
      const k = roll();
      c.fillStyle = '#23263b';
      if (k < 0.24 && pw > 40 && ph > 16) for (let i = 0; i < 5; i++) c.fillRect(px + 8, py + 5 + i * (ph - 9) * 0.2, pw * 0.44, 1.7); // a vent
      else if (k < 0.36) { c.fillStyle = '#d9a13c'; c.fillRect(px + 6, py + ph / 2 - 2, 13, 4); }
      else if (k < 0.5) for (const [bx, by] of [[4, 4], [pw - 6, 4], [4, ph - 6], [pw - 6, ph - 6]]) c.fillRect(px + bx, py + by, 2, 2);
      px += pw;
    }
    py += ph;
  }
}
const hulk = once(() => {
  const [cv, c] = canvas(BOX.w * 2, BOX.h * 2);
  c.scale(2, 2);
  c.translate(-BOX.x, -BOX.y);
  const main = STAGES.find((s) => s.id === 'singularity')!.platforms[0];
  const [L, R, H] = [main.x, main.x + main.w, main.h];

  // Torn ribs, pipes and cables hanging out underneath.
  const roll = rolls(8);
  const ribs: number[][] = [];
  for (let x = L + 18; x < R - 10; x += 34) { const d = 30 + roll() * 96 * (1 - Math.abs(x) / 420); ribs.push([x, H - 6, x + (roll() - 0.5) * 22, H + d]); }
  steel(c, 5, '#3d4259', ...ribs);
  steel(c, 3, '#6a718f', ...ribs.slice(0, -1).map(([x, , x1, y1], i) => [mix(x, x1, 0.6), mix(H, y1, 0.6), mix(ribs[i + 1][0], ribs[i + 1][2], 0.35), mix(H, ribs[i + 1][3], 0.35)]));
  c.lineCap = 'round';
  for (let i = 0; i < 13; i++) {
    const x = L + 40 + hash(i) * (main.w - 80), d = 50 + hash(i + 4) * 110;
    c.strokeStyle = ['#a8413a', '#2f3550', '#c98d35', '#397f94'][i % 4];
    c.lineWidth = 2.6;
    c.beginPath();
    c.moveTo(x, H - 4); c.bezierCurveTo(x - 6, H + d * 0.5, x + 24 * (hash(i + 7) - 0.3), H + d * 0.6, x + 34 * (hash(i + 7) - 0.4), H + d);
    c.stroke();
  }
  // A reactor pod, still running.
  c.fillStyle = '#0c0d18';
  c.beginPath(); c.roundRect(-84, H - 10, 168, 86, 26); c.fill();
  c.save();
  c.beginPath(); c.roundRect(-81, H - 8, 162, 81, 24); c.clip();
  plates(c, -81, H - 8, 162, 82, 20);
  c.fillStyle = gradient(c, H - 8, H + 74, 'rgba(6,6,18,0.7)', 'rgba(10,8,26,0.1)', 'rgba(6,4,16,0.75)');
  c.fillRect(-81, H - 8, 162, 82);
  c.restore();
  for (const x of [-46, 0, 46]) { c.fillStyle = '#0a0c16'; dot(c, x, H + 34, 19); c.fillStyle = '#9fefff'; dot(c, x, H + 34, 13); c.fillStyle = '#ffffff'; dot(c, x, H + 34, 7); glow(c, ICE, x, H + 34, 58, 0.8); }

  // Behind the deck: a broken tower with its dish, a doorway, a railing.
  c.fillStyle = '#0c0d18';
  poly(c, [118, 2], [112, -104], [130, -124], [150, -112], [168, -134], [190, -98], [230, -92], [236, 2]);
  c.save();
  c.beginPath();
  for (const [x, y] of [[121, 2], [115, -102], [131, -120], [150, -108], [168, -129], [188, -95], [227, -89], [233, 2]]) c.lineTo(x, y);
  c.clip();
  plates(c, 110, -140, 130, 144, 44);
  c.fillStyle = 'rgba(8,8,22,0.42)';
  c.fillRect(110, -140, 130, 144);
  c.fillStyle = '#0a0c18';
  c.beginPath(); c.roundRect(136, -58, 38, 62, 7); c.fill();
  c.fillStyle = gradient(c, -54, 0, '#ffcf80', '#e0733a');
  c.beginPath(); c.roundRect(140, -54, 30, 58, 5); c.fill();
  c.fillStyle = '#2a1c22';
  c.fillRect(154, -54, 2, 58); c.fillRect(140, -34, 30, 3);
  for (let i = 0; i < 3; i++) { c.fillStyle = '#0a0c18'; c.fillRect(186, -76 + i * 20, 34, 12); c.fillStyle = ['#8fe6ff', '#ffd38a', '#27304a'][i]; c.fillRect(188, -74 + i * 20, 30, 8); }
  c.restore();
  steel(c, 4, '#7c84a4', [210, -90, 224, -130]);
  c.save();
  c.translate(226, -136);
  c.rotate(-0.55);
  c.fillStyle = '#0c0d18';
  c.beginPath(); c.arc(0, 0, 33, 0, Math.PI); c.fill();
  c.fillStyle = '#8f98ba';
  c.beginPath(); c.arc(0, -1, 30, 0, Math.PI); c.fill();
  c.fillStyle = '#4a5069';
  c.beginPath(); c.ellipse(0, -1, 30, 8, 0, 0, TAU); c.fill();
  steel(c, 1.8, '#c9cfe6', [0, 0, 0, -24], [-16, -3, 0, -24], [16, -3, 0, -24]);
  c.restore();
  steel(c, 2.6, '#7c84a4', [L + 14, 0, L + 14, -30], [L + 60, 0, L + 62, -30], [L + 106, 0, L + 104, -30], [L + 152, 0, L + 158, -26], [L + 14, -30, L + 104, -30], [L + 104, -30, L + 176, -20], [L + 14, -15, L + 104, -15]);
  // Cargo, strapped down.
  for (const [x, w, h, s] of [[-118, 54, 42, '#8c3f35'], [-62, 40, 30, '#3d6f7d'], [-106, 38, 34, '#b98336']] as const) {
    const y = s === '#b98336' ? -76 : -h;
    c.fillStyle = '#0c0d18';
    c.fillRect(x - 2, y - 2, w + 4, h + 3);
    c.fillStyle = s;
    c.fillRect(x, y, w, h);
    c.fillStyle = 'rgba(255,255,255,0.16)';
    c.fillRect(x, y, w, 2.4);
    c.fillStyle = 'rgba(8,8,20,0.45)';
    for (let i = 1; i < 6; i++) c.fillRect(x + (w * i) / 6, y + 4, 2, h - 8);
    c.fillRect(x, y + h - 5, w, 5);
    c.fillStyle = '#e8e2cf';
    c.fillRect(x + w * 0.3, y + h * 0.34, w * 0.4, h * 0.22);
  }

  // The deck section.
  c.fillStyle = '#0c0d18';
  c.beginPath(); c.roundRect(L - 2.5, -2, main.w + 5, H + 5, 9); c.fill();
  c.save();
  c.beginPath(); c.roundRect(L, 0, main.w, H, 7); c.clip();
  plates(c, L, 12, main.w, H, 3);
  for (let i = 0; i < 5; i++) { const x = L + 50 + hash(i + 31) * (main.w - 100), y = 34 + hash(i + 44) * 80, r = 9 + hash(i) * 13; const g = c.createRadialGradient(x, y, 1, x, y, r); g.addColorStop(0, '#05050c'); g.addColorStop(0.4, 'rgba(8,6,16,0.8)'); g.addColorStop(1, 'rgba(8,6,16,0)'); c.fillStyle = g; c.fillRect(x - r, y - r, r * 2, r * 2); }
  // Two decks cut open: somebody's corridor and somebody's engine.
  for (const [x, w, k] of [[-214, 128, 0], [64, 150, 1]] as const) {
    c.fillStyle = '#8a91b0';
    c.beginPath(); c.roundRect(x - 5, 41, w + 10, 60, 10); c.fill();
    c.fillStyle = gradient(c, 46, 96, k ? '#0f2434' : '#331a1c', k ? '#1d6076' : '#8f4c2a');
    c.beginPath(); c.roundRect(x, 46, w, 50, 6); c.fill();
    c.fillStyle = '#0c1020';
    c.fillRect(x, 88, w, 8);
    if (k) for (let i = 0; i < 3; i++) { const bx = x + 28 + i * 47; c.fillStyle = '#0c1020'; c.beginPath(); c.roundRect(bx - 15, 54, 30, 36, 7); c.fill(); c.fillStyle = '#54e0ff'; c.fillRect(bx - 9, 60, 18, 24); c.fillStyle = '#e2fcff'; c.fillRect(bx - 4, 60, 8, 24); glow(c, ICE, bx, 72, 44, 0.65); }
    else {
      glow(c, AMBER, x + 62, 50, 78, 0.9);
      c.fillStyle = '#1a1018'; // a chair, a table, and the one who stayed
      c.fillRect(x + 20, 74, 22, 3); c.fillRect(x + 23, 74, 3, 15); c.fillRect(x + 36, 74, 3, 15); c.fillRect(x + 72, 70, 38, 3); c.fillRect(x + 89, 72, 4, 17);
      c.strokeStyle = '#1a1018'; c.lineWidth = 3.4; c.lineCap = 'round';
      c.beginPath(); c.moveTo(x + 27, 73); c.lineTo(x + 31, 60); c.moveTo(x + 27, 73); c.lineTo(x + 39, 73); c.lineTo(x + 40, 87); c.moveTo(x + 30, 63); c.lineTo(x + 42, 68); c.stroke();
      dot(c, x + 32, 54, 5);
      c.fillStyle = '#ffe2a8'; c.fillRect(x + 78, 62, 9, 8);
    }
  }
  c.fillStyle = '#d9a13c'; // hazard band
  c.fillRect(L, 14, main.w, 11);
  c.fillStyle = '#15172a';
  for (let x = L - 10; x < R; x += 20) poly(c, [x, 25], [x + 10, 25], [x + 18, 14], [x + 8, 14]);
  c.fillStyle = '#e6eaff'; // her number
  c.font = '900 26px sans-serif';
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  c.globalAlpha = 0.75;
  c.fillText('07', -262, 72);
  c.globalAlpha = 1;
  c.fillStyle = gradient(c, 0, H, 'rgba(255,170,100,0.13)', 'rgba(10,8,26,0.12)', 'rgba(5,4,16,0.78)');
  c.fillRect(L, 0, main.w, H);
  c.globalAlpha = 0.35;
  weather(c, L, 0, main.w, H, 0.9);
  c.globalAlpha = 1;
  c.restore();
  // Both ends were ripped off, and are still hot.
  for (const side of [-1, 1]) {
    const x = side < 0 ? L : R, n = 16;
    const edge = (seed: number, deep: number): [number, number][] => [[x + side * 4, 13], ...Array.from({ length: n + 1 }, (_, i): [number, number] => [x - side * deep * (i % 2 ? 0.25 + hash(seed + i) * 0.35 : 0.5 + hash(seed + i) * 0.7), 13 + (i / n) * (H - 11) + (hash(seed + i + 50) - 0.5) * 5]), [x + side * 4, H + 4]];
    c.save();
    c.beginPath();
    c.rect(side < 0 ? x : x - 70, 12, 70, H - 9);
    c.clip();
    glow(c, ORANGE, x, 72, 62, 1);
    c.restore();
    c.fillStyle = '#ffcf7a';
    poly(c, ...edge(side * 9, 13));
    c.fillStyle = '#e0561f';
    poly(c, ...edge(side * 9, 9.5));
    c.globalCompositeOperation = 'destination-out'; // what is gone is gone
    poly(c, ...edge(side * 9, 7.5));
    c.globalCompositeOperation = 'source-over';
    steel(c, 3, '#3d4259', [x - side * 14, 40, x + side * 9, 44], [x - side * 14, 84, x + side * 14, 78], [x - side * 14, 112, x + side * 6, 118]);
  }
  c.fillStyle = '#0c0d18';
  c.fillRect(L - 5, -1.5, main.w + 10, 14);
  c.fillStyle = gradient(c, 0, 12, '#a4acca', '#4a5069');
  c.fillRect(L - 3.5, 0, main.w + 7, 11);
  c.fillStyle = '#1c1f33';
  for (let x = L + 20; x < R; x += 40) c.fillRect(x, 3, 1.6, 8);
  c.fillStyle = '#fff0d2';
  c.fillRect(L - 3.5, -1, main.w + 7, 2.5);
  return rimmed(cv, 5);
});
/** One of the rocks beside it: flat on top, with crystals in its belly. */
const slab = once(() => {
  const [cv, c] = canvas(400, 260);
  c.scale(2, 2);
  c.translate(20, 14);
  const under = Array.from({ length: 17 }, (_, i): [number, number] => { const k = i / 16; return [160 - k * 160, 6 + Math.sin(k * Math.PI) ** 0.7 * (62 + hash(i + 2) * 30)]; });
  c.fillStyle = '#0a0713';
  c.beginPath();
  c.moveTo(-3, -2); c.lineTo(163, -2);
  under.forEach(([x, y]) => c.lineTo(x + (x > 80 ? 3 : -3), y + 3));
  c.fill();
  c.save();
  c.beginPath();
  c.moveTo(0, 0); c.lineTo(160, 0);
  under.forEach(([x, y]) => c.lineTo(x, y));
  c.clip();
  c.save();
  c.scale(0.45, 0.45);
  c.fillStyle = c.createPattern(SLAG(), 'repeat')!;
  c.fillRect(-20, -20, 420, 260);
  c.restore();
  c.fillStyle = gradient(c, 0, 96, 'rgba(255,180,110,0.25)', 'rgba(20,8,28,0.3)', 'rgba(5,3,14,0.9)');
  c.fillRect(-4, -4, 168, 110);
  c.restore();
  for (const [x, y, h, a] of [[52, 66, 30, 2.8], [66, 74, 42, 3.1], [82, 74, 34, 3.4], [112, 58, 24, 3.6], [32, 48, 20, 2.6]]) {
    glow(c, VIOLET, x, y + h * 0.5, h * 1.3, 0.8);
    c.save();
    c.translate(x, y);
    c.rotate(a);
    for (const [col, k] of [['#3b1d8a', 1], ['#9b6bff', 0.68], ['#efe2ff', 0.26]] as const) { c.fillStyle = col; poly(c, [-h * 0.2 * k, 4], [-h * 0.2 * k, -h * 0.65], [0, -h], [h * 0.2 * k, -h * 0.65], [h * 0.2 * k, 4]); }
    c.restore();
  }
  c.fillStyle = '#d9a184';
  c.fillRect(0, 0, 160, 5);
  c.fillStyle = '#fff0d2';
  c.fillRect(-1, -1, 162, 2.6);
  return rimmed(cv, 5);
});

export function drawHulk(c: Ctx, frame: number, t: number, low: boolean) {
  const [main, ...rocks] = STAGES.find((s) => s.id === 'singularity')!.platforms;
  c.drawImage(hulk(), BOX.x, BOX.y, BOX.w, BOX.h);
  rocks.forEach((p, i) => {
    const x = platformX(p, frame);
    if (!low) glow(c, VIOLET, x + p.w / 2, p.y + 78, 96, 0.4 + 0.14 * Math.sin(t * 0.05 + i * 2));
    if (!i) return void c.drawImage(slab(), x - 20, p.y - 14, 200, 130);
    c.save();
    c.translate(x + p.w, 0);
    c.scale(-1, 1);
    c.drawImage(slab(), -20, p.y - 14, 200, 130);
    c.restore();
  });
  if (low) return;
  const [L, R, H] = [main.x, main.x + main.w, main.h];
  const beat = 0.5 + 0.5 * Math.sin(t * 0.08);
  for (const x of [-46, 0, 46]) glow(c, ICE, x, H + 34, 46 + beat * 26, 0.55); // the reactor
  for (let i = 0; i < 3; i++) glow(c, ICE, 92 + i * 47, 72, 30 + 16 * Math.max(0, Math.sin(t * 0.09 - i * 1.3)), 0.8);
  glow(c, ROSE, 226, -160, 26, Math.floor(t / 34) % 2 ? 1 : 0.1);
  for (const [i, x] of [L + 14, L + 104, 116, 232].entries()) glow(c, i % 2 ? ICE : AMBER, x, i < 2 ? -30 : -92, 16, Math.floor(t / 26 + i) % 4 === 0 ? 1 : 0.2);
  // Sparks spat from both torn ends, dragged off toward the hole.
  for (let i = 0; i < 22; i++) {
    const age = (t * 0.02 * (0.7 + hash(i) * 0.6) + hash(i + 5)) % 1, side = i % 2 ? 1 : -1, x = side > 0 ? R : L;
    c.fillStyle = i % 3 ? '#ffb35c' : '#fff2cf';
    c.globalAlpha = 1 - age;
    c.fillRect(x + side * age * 24 + age * age * 70, 24 + hash(i + 9) * 90 - age * 46, 2.4 - age, 2.4 - age);
  }
  // Dust climbs off the deck: nothing here wants to stay down.
  c.fillStyle = '#ffdcae';
  for (let i = 0; i < 26; i++) {
    const k = (t * 0.004 * (0.6 + hash(i) * 0.8) + hash(i + 3)) % 1;
    c.globalAlpha = Math.sin(k * Math.PI) * 0.7;
    c.fillRect(L + hash(i + 6) * main.w + k * k * 60, -k * 170, 1.8, 1.8);
  }
  c.globalAlpha = 1;
}

/** Grit streaming past between the fighters and the screen, toward the hole. */
export function drawFrontDebris(c: Ctx, W: number, H: number, u: number, t: number) {
  c.setTransform(u, 0, 0, u, W / 2, 0);
  const [hw, h] = [W / u / 2, H / u], span = hw * 2 + 200;
  c.fillStyle = 'rgba(255,214,164,0.42)';
  for (let i = 0; i < 24; i++) {
    const sp = 1.6 + hash(i) * 3.4, x = ((hash(i + 3) * span + t * sp) % span) - hw - 100;
    c.fillRect(x, hash(i + 6) * h - (x / hw) * 40, 5 + sp * 5, 1.2);
  }
  c.setTransform(1, 0, 0, 1, 0, 0);
}
