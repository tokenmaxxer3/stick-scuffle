// Downpour: a harbor city on a stormy night, fought over on a rooftop. All drawn in code, purely visual.
// Clouds and grime come from noise, so nothing here is a flat shape with a flat color.

import { STAGES, platformX, type Platform } from '../sim/stages';
import { CHEER_FRAMES, canvas, dot, gradient, hash, INK, inked, once, poly, rimmed, TAU, type Ctx, type Theme, type View } from './paint';
import { sign, tube, word } from './neon';

export { canvas, once };
export const rolls = (seed: number) => { let i = 0; return () => hash(seed * 31.7 + ++i * 1.37); };
export const clamp = (x: number) => Math.max(0, Math.min(1, x));

// ---------- noise ----------

const lattice = (x: number, y: number) => {
  let n = Math.imul(x, 374761393) + Math.imul(y, 668265263);
  n = Math.imul(n ^ (n >>> 13), 1274126177);
  return ((n ^ (n >>> 16)) >>> 0) / 4294967296;
};
const SLOPES = Array.from({ length: 32 }, (_, i) => [Math.cos((i / 32) * TAU), Math.sin((i / 32) * TAU)]);
const slope = (x: number, y: number, dx: number, dy: number) => { const g = SLOPES[Math.floor(lattice(x, y) * 32)]; return g[0] * dx + g[1] * dy; };
/** Layered noise from 0 to 1 that repeats sideways; `puffy` folds it into round bulges. */
export function field(w: number, h: number, cells: number, squash: number, puffy = false): Float32Array {
  const out = new Float32Array(w * h);
  for (let o = 0, amp = 0.576, n = cells; o < 3; o++, amp *= 0.5, n *= 2) { // big shapes only, like a cartoon's
    const f = n / w;
    for (let y = 0; y < h; y++) {
      const gy = y * f * squash + o * 19.3, yi = Math.floor(gy), ty = gy - yi, sy = ty * ty * (3 - 2 * ty);
      for (let x = 0; x < w; x++) {
        const gx = x * f, xi = Math.floor(gx), tx = gx - xi, sx = tx * tx * (3 - 2 * tx);
        const xj = (xi + 1) % n;
        const a = slope(xi, yi, tx, ty), b = slope(xj, yi, tx - 1, ty), c = slope(xi, yi + 1, tx, ty - 1), d = slope(xj, yi + 1, tx - 1, ty - 1);
        const v = clamp(0.5 + 0.85 * (a + (b - a) * sx + (c - a + (a - b - c + d) * sx) * sy));
        out[y * w + x] += amp * (puffy ? Math.abs(v * 2 - 1) : v);
      }
    }
  }
  return out;
}
/** `v` from 0 to 1 in `n` flat steps, with a narrow soft edge between them. */
export const step = (v: number, n: number) => { const x = v * n + 0.5, i = Math.floor(x); return Math.min(1, (i - 1 + clamp((x - i) * 7)) / n + 0); };
/** Painted dot by dot in `tones` flat tones, the way a cartoon is colored; 0 leaves light and haze as smooth as they are. */
export function texture(w: number, h: number, pixel: (x: number, y: number) => [number, number, number, number], tones = 5) {
  const [cv, c] = canvas(w, h);
  const img = c.createImageData(w, h);
  for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i += 4) {
    const p = pixel(x, y);
    if (tones) { const top = Math.max(p[0], p[1], p[2], 1), k = (step(top / 255, tones) * 255) / top; p[0] *= k; p[1] *= k; p[2] *= k; p[3] = step(p[3] / 255, 3) * 255; }
    img.data.set(p, i);
  }
  c.putImageData(img, 0, 0);
  return cv;
}

/** Storm clouds, heap over heap: cold light from the upper right, the city's amber on their bellies. Repeats sideways. */
const storm = once(() => {
  const [w, h] = [1280, 420], [cv, c] = canvas(w, h), roll = rolls(5), n = 30;
  for (let i = 0; i < n; i++) {
    const near = i / n, x = ((i * 0.382) % 1) * w, y = h * (0.12 + 0.6 * near + 0.1 * roll()), s = 46 + 34 * near + 20 * roll();
    const balls = Array.from({ length: 9 }, (_, j) => { const k = j / 4 - 1, up = Math.sqrt(1 - k * k * 0.92); return [k * s * 2.3, -up * s * (0.35 + 0.35 * roll()), s * (0.3 + 0.42 * up * (0.75 + 0.4 * roll()))]; });
    const shade = (k: number, dark: number[], lit: number[]) => `rgb(${dark.map((v, q) => Math.round(v + (lit[q] - v) * k)).join(',')})`, k = 1 - near;
    for (const at of [x - w, x, x + w]) {
      if (at < -s * 4 || at > w + s * 4) continue;
      const heap = (dx: number, dy: number, thin: number) => { const p = new Path2D(); for (const [bx, by, r] of balls) { const q = Math.max(1, r - thin); p.moveTo(at + bx + dx + q, y + by + dy); p.arc(at + bx + dx, y + by + dy, q, 0, TAU); } return p; };
      const whole = heap(0, 0, 0);
      c.strokeStyle = '#0a1c24'; c.lineWidth = 3.4; c.stroke(whole);
      c.fillStyle = shade(k, [10, 27, 35], [19, 46, 54]); c.fill(whole);
      c.save();
      c.clip(whole);
      c.fillStyle = shade(k, [17, 43, 52], [28, 64, 71]); c.fill(heap(s * 0.07, -s * 0.13, s * 0.05));
      c.fillStyle = shade(k, [29, 65, 74], [44, 90, 96]); c.fill(heap(s * 0.17, -s * 0.3, s * 0.14));
      c.fillStyle = gradient(c, y - s * 0.1, y + s * 0.65, 'rgba(196,112,44,0)', `rgba(196,112,44,${0.16 + 0.3 * near})`); c.fillRect(at - s * 4, y - s * 0.1, s * 8, s * 2);
      c.restore();
    }
  }
  return cv;
});
const mist = once(() => {
  const [w, h] = [512, 128];
  const d = field(w, h, 5, 2.4);
  return texture(w, h, (x, y) => [168, 178, 150, clamp((d[y * w + x] - 0.3) * 2.2) * Math.sin((y / h) * Math.PI) * 255]);
});
/** Stains and speckle laid over painted walls. */
const grime = once(() => {
  const w = 256;
  const d = field(w, w, 8, 1);
  return texture(w, w, (x, y) => {
    const speck = lattice(x + 7, y + 91);
    const v = (d[y * w + x] - 0.5) * 2.6 + (speck - 0.5) * 0.55;
    return v > 0 ? [150, 185, 170, v * 46] : [0, 4, 8, -v * 150];
  });
});
export function weather(c: Ctx, x: number, y: number, w: number, h: number, scale: number) {
  c.save();
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = c.createPattern(grime(), 'repeat')!;
  c.scale(scale, scale);
  c.fillRect(x / scale, y / scale, w / scale, h / scale);
  c.restore();
}
export const halo = (rgb: string) => once(() => {
  const [cv, c] = canvas(128, 128);
  const g = c.createRadialGradient(64, 64, 0, 64, 64, 64);
  for (const [k, a] of [[0, 1], [0.18, 0.55], [0.45, 0.16], [1, 0]]) g.addColorStop(k, `rgba(${rgb},${a})`);
  c.fillStyle = g;
  c.fillRect(0, 0, 128, 128);
  return cv;
});
export const AMBER = halo('255,170,70'), RED = halo('255,70,45'), TEAL = halo('90,235,205'), PALE = halo('215,240,225');
export function glow(c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, r: number, a: number) {
  const was = c.globalAlpha;
  c.globalAlpha = was * a;
  c.globalCompositeOperation = 'lighter';
  c.drawImage(img(), x - r, y - r, r * 2, r * 2);
  c.globalCompositeOperation = 'source-over';
  c.globalAlpha = was;
}
/** A strip of clouds or mist sliding by. */
export function drift(c: Ctx, v: View, img: HTMLCanvasElement, y: number, w: number, h: number, speed: number, a: number) {
  c.globalAlpha = a;
  for (let x = -v.hw - ((v.t * speed) % w); x < v.hw; x += w) c.drawImage(img, x, y, w + 0.6, h);
  c.globalAlpha = 1;
}
const TILE = { w: 700, h: 500, res: 1.5 };
/** Falling streaks as one repeating tile. Stroking them every frame cost more than the rest of the city together. */
const streaks = (n: number, len: number, width: number, color: string) => once(() => {
  const [cv, c] = canvas(TILE.w * TILE.res, TILE.h * TILE.res);
  c.scale(TILE.res, TILE.res);
  c.strokeStyle = color;
  c.beginPath();
  c.lineWidth = width;
  for (let i = 0; i < n; i++) {
    const [x, y, l] = [hash(i) * TILE.w, hash(i + 41) * TILE.h, len * (0.7 + hash(i + 9) * 0.5)];
    for (const dx of [0, TILE.w]) for (const dy of [0, -TILE.h]) { c.moveTo(x + dx, y + dy); c.lineTo(x + dx - l * 0.22, y + dy + l); }
  }
  c.stroke();
  return c.createPattern(cv, 'repeat')!;
});
export const FAR_RAIN = streaks(58, 20, 1, 'rgba(178,212,200,0.2)'), NEAR_RAIN = streaks(34, 40, 1.4, 'rgba(196,226,214,0.28)');
const FRONT_RAIN = [streaks(5, 74, 2, 'rgba(214,238,228,0.2)'), streaks(4, 60, 1.7, 'rgba(214,238,228,0.17)')];
export function rain(c: Ctx, hw: number, h: number, t: number, speed: number, tile: () => CanvasPattern) {
  const x = -((t * speed * 0.22) % TILE.w), y = (t * speed) % TILE.h, k = TILE.res;
  c.save();
  c.translate(x, y);
  c.scale(1 / k, 1 / k);
  c.fillStyle = tile();
  c.fillRect((-hw - x) * k, -y * k, hw * 2 * k, h * k);
  c.restore();
}

// ---------- buildings ----------

const WARM = ['#ffc46b', '#f29b38', '#ffdb98', '#dd7f31', '#ffd07a', '#c9682c'];
interface Tone { wall: string; side: string; glass: string; rim: string; lit: number }

function pane(c: Ctx, x: number, y: number, w: number, h: number, roll: () => number, lit: number, glass: string) {
  const p = roll(), q = roll(), k = roll();
  if (p < lit) {
    c.fillStyle = p < lit * 0.14 ? '#a5d6c8' : WARM[Math.floor(q * WARM.length)];
    c.fillRect(x, y, w, h);
    glow(c, AMBER, x + w / 2, y + h / 2, h * 1.7, 0.2);
    c.fillStyle = 'rgba(52,20,4,0.5)';
    if (k < 0.3) c.fillRect(x, y, w, h * (0.15 + q * 0.5)); // blind half down
    else if (k < 0.52) { c.fillRect(x, y, w * 0.24, h); c.fillRect(x + w * 0.76, y, w * 0.24, h); } // curtains
    else if (k < 0.62) { dot(c, x + w * 0.5, y + h * 0.48, w * 0.17); c.fillRect(x + w * 0.27, y + h * 0.64, w * 0.46, h * 0.36); } // someone home
  } else {
    c.fillStyle = glass;
    c.fillRect(x, y, w, h);
    c.fillStyle = `rgba(150,200,190,${0.05 + k * 0.12})`; // the sky in the glass
    poly(c, [x, y], [x + w * (0.4 + q * 0.6), y], [x, y + h * (0.5 + q * 0.5)]);
  }
  c.fillStyle = 'rgba(4,11,13,0.6)';
  c.fillRect(x + w / 2 - w * 0.05, y, w * 0.1, h);
  c.fillRect(x, y + h * 0.4, w, h * 0.05);
}
function waterTank(c: Ctx, x: number, y: number, s: number, tone: Tone) {
  c.strokeStyle = tone.side;
  c.lineWidth = 2 * s;
  c.beginPath();
  for (const dx of [-11, -4, 4, 11]) { c.moveTo(x + dx * s, y); c.lineTo(x + dx * 0.9 * s, y - 16 * s); }
  c.moveTo(x - 11 * s, y - 2 * s); c.lineTo(x + 4 * s, y - 15 * s);
  c.moveTo(x + 11 * s, y - 2 * s); c.lineTo(x - 4 * s, y - 15 * s);
  c.stroke();
  c.fillStyle = tone.wall;
  c.fillRect(x - 13 * s, y - 40 * s, 26 * s, 25 * s);
  c.fillStyle = tone.side;
  c.fillRect(x + 3 * s, y - 40 * s, 10 * s, 25 * s);
  for (const dy of [-36, -28, -20]) c.fillRect(x - 13 * s, y + dy * s, 26 * s, 1.3 * s);
  poly(c, [x - 15 * s, y - 39 * s], [x, y - 51 * s], [x + 15 * s, y - 39 * s]);
  c.strokeStyle = tone.rim;
  c.lineWidth = 0.9 * s;
  c.beginPath();
  c.moveTo(x, y - 51 * s); c.lineTo(x + 15 * s, y - 39 * s);
  c.stroke();
}
function antenna(c: Ctx, x: number, y: number, h: number, color: string) {
  c.strokeStyle = color;
  c.lineWidth = 1.4;
  c.beginPath();
  c.moveTo(x, y); c.lineTo(x, y - h);
  for (let i = 0; i < 3; i++) { c.moveTo(x - 7 + i * 1.6, y - h + 3 + i * 6); c.lineTo(x + 7 - i * 1.6, y - h + 3 + i * 6); }
  c.stroke();
}
function building(on: Ctx, x: number, top: number, w: number, base: number, seed: number, tone: Tone, s: number) {
  inked(on, 1.5 * s ** 0.5, (c) => {
    const r = rolls(seed);
    const side = w * (0.15 + r() * 0.12);
    const kind = Math.floor(r() * 4);
    const bodyTop = kind === 1 ? top + 30 * s : top;
    if (kind === 1) { // sloped roof with dormers and chimneys
      c.fillStyle = tone.side;
      for (let i = 0; i < 2; i++) c.fillRect(x + w * (0.2 + i * 0.45), top - 13 * s, 8 * s, 24 * s);
      poly(c, [x - 2 * s, bodyTop], [x + 9 * s, top], [x + w - 9 * s, top], [x + w + 2 * s, bodyTop]);
      c.strokeStyle = tone.wall;
      c.lineWidth = 0.7 * s;
      c.beginPath();
      for (let y = top + 5 * s; y < bodyTop; y += 5 * s) { c.moveTo(x + 6 * s, y); c.lineTo(x + w - 6 * s, y); }
      c.stroke();
      const n = Math.max(1, Math.floor(w / (34 * s)));
      for (let i = 0; i < n; i++) {
        const dx = x + ((i + 0.5) * w) / n;
        c.fillStyle = tone.wall;
        poly(c, [dx - 9 * s, bodyTop - 14 * s], [dx, bodyTop - 24 * s], [dx + 9 * s, bodyTop - 14 * s]);
        c.fillRect(dx - 7 * s, bodyTop - 15 * s, 14 * s, 14 * s);
        pane(c, dx - 4 * s, bodyTop - 13 * s, 8 * s, 10 * s, r, tone.lit * 1.4, tone.glass);
      }
    } else if (kind === 2) { // a narrower floor on top
      c.fillStyle = tone.wall;
      c.fillRect(x + w * 0.2, top - 26 * s, w * 0.5, 27 * s);
      c.fillStyle = tone.side;
      c.fillRect(x + w * 0.58, top - 26 * s, w * 0.12, 27 * s);
      c.fillStyle = tone.rim;
      c.fillRect(x + w * 0.19, top - 27 * s, w * 0.52, 1.2 * s);
      antenna(c, x + w * 0.3, top - 26 * s, 34 * s, tone.side);
    } else {
      waterTank(c, x + w * (0.25 + r() * 0.2), top, s * (0.8 + r() * 0.3), tone);
      c.fillStyle = tone.side; // stair shed and vents
      c.fillRect(x + w * 0.62, top - 13 * s, 20 * s, 14 * s);
      c.fillRect(x + w * 0.88, top - 8 * s, 4 * s, 9 * s);
      if (kind === 3) antenna(c, x + w * 0.8, top, 42 * s, tone.side);
    }
    c.fillStyle = tone.wall;
    c.fillRect(x, bodyTop, w, base - bodyTop);
    c.fillStyle = tone.side;
    c.fillRect(x + w - side, bodyTop, side, base - bodyTop);

    const cw = (13 + r() * 6) * s, fh = (21 + r() * 7) * s;
    const cols = Math.max(1, Math.floor((w - side - 5 * s) / cw)), inset = (w - side - cols * cw) / 2;
    for (let y = bodyTop + 13 * s, row = 0; y < base - fh; y += fh, row++) {
      const lit = r() < 0.14 ? 0 : tone.lit * (0.6 + r() * 0.8);
      for (let k = 0; k < cols; k++) {
        const wx = x + inset + k * cw + cw * 0.2;
        pane(c, wx, y, cw * 0.6, fh * 0.6, r, lit, tone.glass);
        c.fillStyle = tone.side;
        c.fillRect(wx - cw * 0.07, y + fh * 0.61, cw * 0.74, fh * 0.06); // sill
        if (r() < 0.07) { // air conditioner with a rust streak under it
          c.fillRect(wx + cw * 0.05, y + fh * 0.44, cw * 0.5, fh * 0.26);
          c.fillStyle = 'rgba(120,58,24,0.28)';
          c.fillRect(wx + cw * 0.2, y + fh * 0.7, cw * 0.16, fh * (0.8 + r()));
        }
      }
      if (row % 4 === 3) {
        c.fillStyle = tone.side;
        c.fillRect(x - s, y + fh * 0.76, w + 2 * s, 2 * s);
      }
    }
    for (let i = 0; i < w / (9 * s); i++) { // rain running down from the roof edge
      c.fillStyle = `rgba(2,8,10,${0.08 + r() * 0.16})`;
      c.fillRect(x + r() * w, bodyTop, (0.8 + r() * 2.2) * s, (20 + r() * 110) * s);
    }
    c.fillStyle = tone.side;
    c.fillRect(x - 3 * s, bodyTop - 2 * s, w + 6 * s, 7 * s);
    c.fillStyle = tone.rim;
    c.fillRect(x - 3 * s, bodyTop - 2.8 * s, w + 6 * s, 1.1 * s);
    c.fillRect(x + w - 0.8 * s, bodyTop, 0.8 * s, base - bodyTop);
  });
}
/** The haze that swallows the foot of whatever has been painted so far. */
export function sink(c: Ctx, v: View, from: number, to: number, rgb: string, a: number) {
  c.globalCompositeOperation = 'source-atop';
  c.fillStyle = gradient(c, from, to, `rgba(${rgb},0)`, `rgba(${rgb},${a})`);
  c.fillRect(-v.hw, 0, v.hw * 2, v.floor);
  c.globalCompositeOperation = 'source-over';
}

const FAR: Tone[] = [
  { wall: '#2c5253', side: '#264849', glass: '#2a4d4e', rim: '#4d7a74', lit: 0.2 },
  { wall: '#203f42', side: '#1a3539', glass: '#1d393c', rim: '#47736e', lit: 0.24 },
];
const MID: Tone[] = [
  { wall: '#22393a', side: '#152729', glass: '#122224', rim: '#5d8c82', lit: 0.3 },
  { wall: '#3a2b26', side: '#231b1a', glass: '#15191b', rim: '#7d8a72', lit: 0.32 },
  { wall: '#1c3036', side: '#111f25', glass: '#0e1b20', rim: '#4f8080', lit: 0.28 },
  { wall: '#33362c', side: '#1f231e', glass: '#141a19', rim: '#76917a', lit: 0.34 },
];
const NEAR: Tone[] = [
  { wall: '#2b1d1a', side: '#170f10', glass: '#0d1416', rim: '#6d8477', lit: 0.3 },
  { wall: '#142428', side: '#0a1518', glass: '#0a1114', rim: '#4b7873', lit: 0.26 },
  { wall: '#241f1a', side: '#131210', glass: '#0c1213', rim: '#6c8071', lit: 0.32 },
];

// ---------- landmarks ----------

const CLOCK = { x: -232, face: 212, r: 33 };
function clockTower(on: Ctx, base: number) {
  inked(on, 2, (c) => {
    const { x, face, r } = CLOCK;
    const w = 88, top = face - 52;
    const wall = gradient(c, top, base, '#2f4543', '#1b2c2d');
    c.fillStyle = '#152426';
    c.fillRect(x - 3, top - 122, 6, 40);
    poly(c, [x - 34, top - 26], [x - 5, top - 104], [x + 5, top - 104], [x + 34, top - 26]);
    poly(c, [x - w / 2 - 6, top], [x - 34, top - 26], [x + 34, top - 26], [x + w / 2 + 6, top]);
    c.fillStyle = '#ffb14f'; // the belfry, lit from inside
    c.fillRect(x - 25, top - 24, 50, 20);
    c.fillStyle = '#152426';
    for (let i = -3; i <= 3; i++) c.fillRect(x + i * 8 - 1.6, top - 26, 3.2, 24);
    poly(c, [x - 7, top - 5], [x - 5, top - 15], [x + 5, top - 15], [x + 7, top - 5]); // the bell
    c.fillStyle = wall;
    c.fillRect(x - w / 2, top, w, base - top);
    c.fillStyle = 'rgba(6,16,18,0.5)';
    c.fillRect(x + w * 0.24, top, w * 0.26, base - top);
    const r0 = rolls(5);
    for (let y = top + 6; y < base; y += 7) for (let bx = x - w / 2 + ((y / 7) % 2 | 0) * 6; bx < x + w / 2 - 8; bx += 12) {
      c.fillStyle = r0() < 0.5 ? `rgba(170,200,180,${r0() * 0.09})` : `rgba(0,6,8,${r0() * 0.3})`;
      c.fillRect(bx, y, 11, 6);
    }
    c.fillStyle = '#101d1f';
    for (const dy of [-2, 96]) c.fillRect(x - w / 2 - 6, top + dy, w + 12, 9);
    c.fillStyle = '#6f9a8e';
    for (const dy of [-3, 95]) c.fillRect(x - w / 2 - 6, top + dy, w + 12, 1.4);
    for (let y = top + 122; y < base - 40; y += 58) for (const dx of [-22, 6]) {
      c.fillStyle = '#0c1719';
      c.beginPath();
      c.arc(x + dx + 8, y + 8, 8, Math.PI, 0);
      c.rect(x + dx, y + 8, 16, 24);
      c.fill();
    }
    c.fillStyle = '#0d1a1c';
    dot(c, x, face, r + 7);
    c.fillStyle = '#7ea394';
    dot(c, x, face, r + 3.5);
    const g = c.createRadialGradient(x, face, 3, x, face, r);
    for (const [k, color] of [[0, '#fff3cf'], [0.6, '#ffd287'], [1, '#d98a35']] as const) g.addColorStop(k, color);
    c.fillStyle = g;
    dot(c, x, face, r);
    c.strokeStyle = '#3a2010';
    for (let i = 0; i < 12; i++) {
      const [dx, dy] = [Math.cos((i / 12) * TAU), Math.sin((i / 12) * TAU)];
      c.lineWidth = i % 3 ? 1.6 : 3.4;
      c.beginPath();
      c.moveTo(x + dx * r * 0.78, face + dy * r * 0.78);
      c.lineTo(x + dx * r * 0.93, face + dy * r * 0.93);
      c.stroke();
    }
  });
}
const RAIL = 0.575; // the elevated line's deck, as a share of the screen's height
function viaduct(on: Ctx, v: View) {
  inked(on, 1.6, (c) => {
    const y = v.h * RAIL;
    for (let x = Math.floor(-v.hw / 130) * 130; x < v.hw; x += 130) {
      c.fillStyle = '#13211f';
      c.fillRect(x - 9, y, 18, v.floor - y);
      c.fillStyle = '#4c6a60';
      c.fillRect(x + 7, y + 12, 1.4, v.floor - y);
      c.strokeStyle = '#13211f';
      c.lineWidth = 6;
      c.beginPath();
      c.arc(x + 65, y + 66, 57, Math.PI, 0);
      c.stroke();
      c.lineWidth = 2;
      c.beginPath();
      for (let k = -4; k <= 4; k++) { const dx = k * 13; c.moveTo(x + 65 + dx, y + 8); c.lineTo(x + 65 + dx, y + 66 - Math.sqrt(57 * 57 - dx * dx)); }
      c.stroke();
      c.fillRect(x - 1.5, y - 36, 3, 38); // power line mast
      c.fillRect(x - 1.5, y - 36, 24, 2);
    }
    c.fillStyle = '#1a2b28';
    c.fillRect(-v.hw, y, v.hw * 2, 12);
    c.fillStyle = '#0d1817';
    for (let x = -v.hw; x < v.hw; x += 9) dot(c, x, y + 8.5, 1.2);
    c.fillStyle = '#6d8f80';
    c.fillRect(-v.hw, y - 1, v.hw * 2, 1.6);
  });
}
function train(c: Ctx, v: View) {
  const every = 1100, cars = 6, len = 118;
  const y = v.h * RAIL - 30;
  const run = v.hw * 2 + cars * len;
  const lap = Math.floor(v.t / every);
  const gone = (v.t % every) * 5.2;
  if (gone > run) return;
  const way = lap % 2 ? -1 : 1;
  for (let i = 0; i < cars; i++) {
    const x = way > 0 ? -v.hw + gone - (i + 1) * len : v.hw - gone + i * len;
    if (x > v.hw || x < -v.hw - len) continue;
    c.fillStyle = '#7d2f22';
    c.beginPath();
    c.roundRect(x + 1, y, len - 3, 27, [7, 7, 2, 2]);
    c.fill();
    c.fillStyle = '#4a1b16';
    c.fillRect(x + 1, y + 20, len - 3, 7);
    c.fillStyle = '#d8b26a';
    c.fillRect(x + 1, y + 18, len - 3, 1.6);
    for (let k = 0; k < 7; k++) {
      const wx = x + 8 + k * 15;
      c.fillStyle = k === 3 ? '#e39b45' : '#ffd58a';
      c.fillRect(wx, y + 5, 11, k === 3 ? 18 : 10);
      if (hash(i * 9 + k + lap) < 0.4) { // passengers
        c.fillStyle = '#3a1d10';
        dot(c, wx + 5, y + 10, 2.3);
        c.fillRect(wx + 2, y + 12, 6, 3);
      }
    }
    glow(c, AMBER, x + len / 2, y + 14, 74, 0.32);
  }
  const front = way > 0 ? -v.hw + gone : v.hw - gone;
  glow(c, PALE, front, y + 18, 60, 0.7);
  if (hash(Math.floor(v.t / 3)) < 0.25) glow(c, TEAL, front - way * 190, y - 6, 34, 1); // a spark off the power line
}

export const LIGHTNING_EVERY = 840;
/** Lightning: now and then, and at once when somebody is knocked out. */
function strike(v: View) {
  const age = v.cheer ? CHEER_FRAMES - v.cheer : v.t % LIGHTNING_EVERY;
  const n = v.cheer ? 3 : Math.floor(v.t / LIGHTNING_EVERY);
  return { age, x: (hash(n + 0.5) - 0.5) * 900, n, light: age < 46 ? (1 - age / 46) ** 2 : 0 };
}
function bolt(c: Ctx, v: View) {
  const { age, x, n, light } = strike(v);
  if (!light) return;
  c.fillStyle = `rgba(176,222,212,${light * 0.3})`;
  c.fillRect(-v.hw, -99, v.hw * 2, v.floor + 99);
  glow(c, PALE, x, v.h * 0.16, 420, light * 0.8);
  if (age > 15) return;
  const path = (px: number, py: number, end: number, seed: number) => {
    c.moveTo(px, py);
    for (let i = 0; py < end; i++) {
      px += (hash(seed + i) - 0.5) * 46;
      py += 14 + hash(seed + i + 50) * 20;
      c.lineTo(px, py);
      if (seed < 1000 && hash(seed + i + 90) < 0.22) { path(px, py, py + 90, 1000 + seed + i); c.moveTo(px, py); }
    }
  };
  c.lineJoin = 'round';
  for (const [w, color] of [[13, 'rgba(150,235,220,0.14)'], [5, 'rgba(190,245,232,0.4)'], [1.8, '#f6fff9']] as const) {
    c.strokeStyle = color;
    c.lineWidth = w * (1 - age / 22);
    c.beginPath();
    path(x, v.h * 0.1, v.h * 0.54, n * 7 + 3);
    c.stroke();
  }
}

// ---------- neon ----------

const HOTEL = sign(66, 226, (c) => {
  c.fillStyle = '#0d1314';
  c.fillRect(13, 14, 40, 198);
  c.strokeStyle = '#4e6660';
  c.lineWidth = 1.5;
  c.strokeRect(13, 14, 40, 198);
  tube(c, '#ff4a33', () => word(c, 'HOTEL', 24, 27, 1.8, 0, 36));
  tube(c, '#ffab3d', () => c.roundRect(17.5, 18.5, 31, 189, 5), 1.8);
});
const NOODLES = sign(196, 134, (c) => {
  c.fillStyle = '#0d1314';
  c.beginPath();
  c.roundRect(14, 14, 168, 106, 10);
  c.fill();
  tube(c, '#46e8c6', () => word(c, 'NOODLES', 30, 95, 1.05, 20.5, 0), 2.6);
  tube(c, '#ffb046', () => { c.arc(98, 50, 30, 0.1, Math.PI - 0.1); c.closePath(); c.moveTo(82, 82); c.lineTo(114, 82); });
  tube(c, '#ff5a3c', () => { c.moveTo(112, 50); c.lineTo(150, 22); c.moveTo(120, 50); c.lineTo(156, 28); }, 2.4);
  tube(c, '#fff0c8', () => { for (const x of [80, 92, 104]) { c.moveTo(x, 45); c.bezierCurveTo(x - 7, 38, x + 7, 32, x, 24); } }, 1.8);
});
/** Two neon boxers trading punches over the gym's name. */
const boxers = (left: boolean) => sign(236, 128, (c) => {
  c.fillStyle = '#0b1112';
  c.beginPath();
  c.roundRect(12, 12, 212, 104, 6);
  c.fill();
  c.strokeStyle = '#53706a';
  c.lineWidth = 2;
  c.stroke();
  const boxer = (x: number, way: number, punch: boolean) => () => {
    const lean = punch ? 7 : -5;
    const at = (dx: number, dy: number) => [x + dx * way, dy] as const;
    const [hx, hy] = at(lean * 1.5, 34);
    c.moveTo(hx + 8, hy);
    c.arc(hx, hy, 8, 0, TAU);
    c.moveTo(...at(lean, 43)); c.lineTo(...at(0, 70));
    c.lineTo(...at(-11, 84)); c.lineTo(...at(-15, 101));
    c.moveTo(...at(0, 70)); c.lineTo(...at(12, 82)); c.lineTo(...at(10, 101));
    c.moveTo(...at(lean, 48));
    if (punch) { c.lineTo(...at(24, 45)); c.lineTo(...at(41, 41)); } else { c.lineTo(...at(8, 58)); c.lineTo(...at(17, 44)); }
    c.moveTo(...at(lean, 48)); c.lineTo(...at(lean + 6, 60)); c.lineTo(...at(lean + 15, 50));
  };
  tube(c, '#ff4a33', boxer(46, 1, left));
  tube(c, '#46e8c6', boxer(122, -1, !left));
  tube(c, '#ffb046', () => word(c, 'GYM', 154, 48, 1.5, 21, 0), 3);
});
const BOXERS = [boxers(true), boxers(false)];
/** Mostly steady, with a stretch of bad contact now and then. */
const buzz = (t: number, seed: number) => (Math.floor(t / 300 + seed * 7.3) % 4 === 0 && hash(Math.floor(t / 4) + seed) < 0.3 ? 0.28 : 0.94 + 0.06 * Math.sin(t * 0.7 + seed));

const CROWS = [-172, -148, -131, -40, 74, 92, 170];
const wire = (x: number, k: number) => 232 + k * 17 - (x / 460) ** 2 * (44 - k * 6);
function crow(c: Ctx, v: View, x: number, i: number) {
  // Thunder scares them off; they come back once it is quiet.
  const away = v.cheer ? Math.min(CHEER_FRAMES - v.cheer, v.cheer) * (1 + hash(i) * 0.6) : 0;
  const bob = Math.sin(v.t * 0.05 + i * 2) > 0.93 ? 1.6 : 0;
  const px = x + away * (x < 0 ? -4 : 4), py = wire(x, i % 2) - away * 2.4;
  c.fillStyle = '#060b0d';
  c.beginPath();
  c.ellipse(px, py - 5, 6.4, 4, x < 0 ? -0.5 : 0.5, 0, TAU);
  c.fill();
  const face = hash(i + 3 + Math.floor(v.t / 170)) < 0.5 ? -1 : 1;
  dot(c, px + face * 4, py - 10 + bob, 3);
  poly(c, [px + face * 6, py - 11.5 + bob], [px + face * 11, py - 9.6 + bob], [px + face * 6, py - 8.5 + bob]);
  if (away) {
    const f = Math.sin(v.t * 0.7 + i) * 11;
    poly(c, [px - 3, py - 6], [px - 15, py - 8 - f], [px + 3, py - 3]);
    poly(c, [px + 3, py - 6], [px + 15, py - 8 - f], [px - 3, py - 3]);
  }
}

// ---------- the city, back to front ----------

const SIGNS = { hotel: [-566, 226], noodles: [440, 250] } as const;

export const DOWNPOUR: Theme = {
  sky: ['#060d12', '#0c1d24', '#1b3a3e', '#57604a', '#b07a3c'],
  layers: [
    { depth: 0.02, live: (c, v) => {
      glow(c, PALE, 330, 70, 330, 0.42); // the moon is up there somewhere
      drift(c, v, storm(), -80, 1420, 470, 0.16, 0.95);
      bolt(c, v);
      for (const [i, x, y] of [[0, 60, 0.6], [1, 470, 0.62]] as const) { // searchlights
        const a = Math.sin(v.t * 0.0052 + i * 2.4) * 0.52 - Math.PI / 2;
        c.save();
        c.translate(x, v.h * y);
        c.rotate(a);
        const g = c.createLinearGradient(0, 0, 640, 0);
        g.addColorStop(0, 'rgba(226,240,214,0.3)');
        g.addColorStop(1, 'rgba(226,240,214,0)');
        c.fillStyle = g;
        poly(c, [0, -4], [640, -48], [640, 48], [0, 4]);
        c.restore();
      }
      drift(c, v, storm(), 90, 1060, 350, 0.3, 0.7);
    } },
    { depth: 0.045,
      paint: (c, v) => {
        for (const row of [0, 1]) {
          const r = rolls(row + 1);
          for (let x = -v.hw - 10; x < v.hw;) {
            const w = 26 + r() * 44;
            const rise = 70 + r() * 90 + 95 * Math.exp(-(((x - 250) / 190) ** 2)) * r();
            building(c, x, v.h * (0.6 + row * 0.03) - rise, w, v.floor, x + row * 9, FAR[row], 0.36);
            x += w * (0.9 + r() * 0.2);
          }
          sink(c, v, v.h * 0.38, v.h * 0.64, '172,128,70', 0.62);
        }
        weather(c, -v.hw, 0, v.hw * 2, v.floor, 0.6);
      },
      live: (c, v) => {
        for (let i = 0; i < 7; i++) if ((v.t + i * 23) % 110 < 56) glow(c, RED, -520 + i * 178 + hash(i) * 70, v.h * (0.3 + hash(i + 4) * 0.1), 13, 0.95);
        drift(c, v, mist(), v.h * 0.42, 1300, v.h * 0.3, 0.22, 0.34);
      } },
    { depth: 0.075,
      paint: (c, v) => {
        const r = rolls(11);
        for (let x = -v.hw - 20, i = 0; x < v.hw; i++) {
          const w = 62 + r() * 58;
          const rise = 110 + r() * 120;
          if (Math.abs(x + w / 2 - CLOCK.x) > 74) building(c, x, v.h * 0.68 - rise, w, v.floor, i + 60, MID[i % 4], 0.72);
          x += w + (r() < 0.35 ? 12 : 1);
        }
        clockTower(c, v.floor);
        sink(c, v, v.h * 0.4, v.h * 0.72, '150,116,66', 0.6);
        weather(c, -v.hw, 0, v.hw * 2, v.floor, 0.9);
      },
      live: (c, v) => {
        const { x, face, r } = CLOCK;
        glow(c, AMBER, x, face, 150, 0.42 + 0.05 * Math.sin(v.t * 0.04));
        c.strokeStyle = '#2a160a';
        c.lineCap = 'round';
        for (const [speed, len, w, from] of [[0.0009, 0.5, 4, 2], [0.0108, 0.76, 2.4, 4]]) {
          const a = v.t * speed + from;
          c.lineWidth = w;
          c.beginPath();
          c.moveTo(x - Math.cos(a) * 5, face - Math.sin(a) * 5);
          c.lineTo(x + Math.cos(a) * r * len, face + Math.sin(a) * r * len);
          c.stroke();
        }
        rain(c, v.hw, v.h, v.t, 10, FAR_RAIN);
      } },
    { depth: 0.11,
      paint: (c, v) => {
        viaduct(c, v);
        sink(c, v, v.h * 0.6, v.h * 0.84, '120,98,62', 0.55);
        weather(c, -v.hw, 0, v.hw * 2, v.floor, 0.9);
      },
      live: (c, v) => {
        train(c, v);
        drift(c, v, mist(), v.h * 0.52, 1500, v.h * 0.34, 0.45, 0.42);
      } },
    { depth: 0.19,
      paint: (c, v) => {
        for (const way of [-1, 1]) {
          const r = rolls(way + 21);
          for (let d = 418, i = 0; d < v.hw + 60; i++) {
            const w = 150 + r() * 70;
            const top = v.h * (0.3 - i * 0.07 + r() * 0.05);
            building(c, way > 0 ? d : -d - w, top, w, v.floor, i * 3 + way + 90, NEAR[(i + (way > 0 ? 1 : 0)) % 3], 1.5);
            d += w + 4;
          }
        }
        sink(c, v, v.h * 0.62, v.h, '78,70,50', 0.5);
        weather(c, -v.hw, 0, v.hw * 2, v.floor, 1.4);
        c.strokeStyle = '#070e10';
        c.lineWidth = 1.6;
        for (const k of [0, 1, 2]) { // power lines across the gap
          c.beginPath();
          for (let x = -440; x <= 440; x += 20) c.lineTo(x, wire(x, k));
          c.stroke();
        }
      },
      live: (c, v) => {
        CROWS.forEach((x, i) => crow(c, v, x, i));
        const [hx, hy] = SIGNS.hotel, [nx, ny] = SIGNS.noodles;
        const [a, b] = [buzz(v.t, 1), buzz(v.t, 2.6)];
        glow(c, RED, hx + 33, hy + 112, 190, 0.42 * a);
        glow(c, TEAL, nx + 98, ny + 66, 190, 0.32 * b);
        c.globalAlpha = 0.35 + 0.65 * a;
        c.drawImage(HOTEL(), hx, hy, 66, 226);
        c.globalAlpha = 0.35 + 0.65 * b;
        c.drawImage(NOODLES(), nx, ny, 196, 134);
        c.globalAlpha = 1;
        for (let i = 0; i < 7; i++) { // steam from the kitchen
          const k = (v.t * 0.006 + i / 7) % 1;
          glow(c, PALE, nx + 150 + Math.sin(k * 5 + i) * 10 - k * 34, ny - k * 120, 16 + k * 44, 0.2 * Math.sin(k * Math.PI));
        }
        rain(c, v.hw, v.h, v.t, 17, NEAR_RAIN);
      } },
  ],
};

// ---------- the rooftop itself, in stage coordinates ----------

const BOX = { x: -490, y: -300, w: 980, h: 830 };
export const steel = (c: Ctx, w: number, color: string, ...lines: number[][]) => {
  c.lineCap = 'round';
  for (const [width, stroke] of [[w + 3.6, INK], [w, color]] as const) {
    c.strokeStyle = stroke;
    c.lineWidth = width;
    c.beginPath();
    for (const [x0, y0, x1, y1] of lines) { c.moveTo(x0, y0); c.lineTo(x1, y1); }
    c.stroke();
  }
};
const roof = once(() => {
  const stage = STAGES.find((s) => s.id === 'downpour')!;
  const [cv, c] = canvas(BOX.w * 2, BOX.h * 2);
  c.setTransform(2, 0, 0, 2, -BOX.x * 2, -BOX.y * 2);
  const [L, R] = [stage.platforms[0].x, stage.platforms[0].x + stage.platforms[0].w];
  const r = rolls(77);

  // Clutter at the back of the roof, kept dark so nobody mistakes it for a ledge.
  c.strokeStyle = '#20383a';
  c.lineWidth = 2.5;
  c.beginPath();
  for (let x = L + 14; x < R; x += 43) { c.moveTo(x, 0); c.lineTo(x, -30); }
  for (const y of [-30, -16]) { c.moveTo(L + 14, y); c.lineTo(R - 14, y); }
  c.stroke();
  c.fillStyle = gradient(c, -100, 0, '#2a4344', '#182a2c');
  c.fillRect(-92, -98, 118, 98);
  c.fillStyle = '#122123';
  c.fillRect(-2, -98, 28, 98);
  c.fillRect(-98, -104, 130, 8);
  c.fillStyle = '#5f8a80';
  c.fillRect(-98, -105, 130, 1.4);
  c.fillStyle = 'rgba(5,14,16,0.35)';
  for (let x = -88; x < -4; x += 7) c.fillRect(x, -94, 1.6, 94); // corrugated wall
  c.fillStyle = '#6b6248';
  c.fillRect(-28, -62, 20, 28); // a torn poster
  c.fillStyle = '#7c2f22';
  dot(c, -18, -51, 6);
  c.fillRect(-25, -41, 14, 2);
  c.fillStyle = '#0c1618';
  c.fillRect(-70, -66, 36, 66);
  c.fillStyle = '#3b231a';
  c.fillRect(-67, -63, 30, 63);
  c.fillStyle = '#e8a24a';
  c.fillRect(-61, -56, 18, 15);
  c.fillStyle = '#c9d6c4';
  dot(c, -42, -30, 2);
  for (const x of [82, 128]) { // cooling units
    c.fillStyle = '#26393a';
    c.fillRect(x, -40, 42, 40);
    c.fillStyle = '#142325';
    c.fillRect(x + 34, -40, 8, 40);
    c.fillStyle = '#5f8a80';
    c.fillRect(x, -41, 42, 1.3);
    c.fillStyle = '#0b1517';
    dot(c, x + 17, -21, 14);
  }
  antenna(c, 12, -104, 62, '#2b4546');
  weather(c, -100, -106, 280, 106, 0.8);

  // Scaffolds carrying the two side platforms.
  for (const p of stage.platforms.slice(1)) {
    if (p.move) continue;
    const [a, b, m] = [p.x + 9, p.x + p.w - 9, p.x + p.w / 2], y = p.y + p.h;
    steel(c, 2.2, '#43595a', [a, 0, m, y / 2], [m, y / 2, b, 0], [a, y / 2, m, y], [m, y, b, y / 2]);
    steel(c, 3.6, '#6d8580', [a, 0, a, y], [b, 0, b, y], [m, 0, m, y], [a, y / 2, b, y / 2]);
    c.fillStyle = '#b8c9bd';
    for (const x of [a, m, b]) dot(c, x, y / 2, 2.6);
    c.fillStyle = '#080e10';
    c.fillRect(p.x - 2, p.y - 1.5, p.w + 4, p.h + 3);
    for (let x = p.x, i = 0; x < p.x + p.w - 1; x += p.w / 4, i++) { // planks
      c.fillStyle = ['#8d5c33', '#7b4e2c', '#96643a', '#835430'][i];
      c.fillRect(x + 0.6, p.y, p.w / 4 - 1.2, p.h);
      c.strokeStyle = 'rgba(45,22,8,0.5)';
      c.lineWidth = 0.8;
      c.beginPath();
      for (const dy of [5, 8]) { c.moveTo(x + 3, p.y + dy + r()); c.lineTo(x + p.w / 4 - 4 - r() * 8, p.y + dy + r()); }
      c.stroke();
      c.fillStyle = '#2a1a10';
      for (const dx of [4, p.w / 4 - 4]) dot(c, x + dx, p.y + 6, 1);
    }
    c.fillStyle = '#ffce86';
    c.fillRect(p.x - 1, p.y - 1, p.w + 2, 2.4);
  }
  // Bulbs strung from one scaffold to the other over the shed.
  for (const [x0, y0, x1, y1] of [[-216, -122, -96, -106], [30, -106, 216, -122]]) {
    const at = (k: number): [number, number] => [x0 + (x1 - x0) * k, y0 + (y1 - y0) * k + 60 * k * (1 - k)];
    c.strokeStyle = '#0a1214';
    c.lineWidth = 1.4;
    c.beginPath();
    for (let k = 0; k <= 12; k++) c.lineTo(...at(k / 12));
    c.stroke();
    const n = Math.round((x1 - x0) / 24);
    for (let k = 1; k < n; k++) {
      const [x, y] = at(k / n);
      glow(c, AMBER, x, y + 5, 20, 0.75);
      c.fillStyle = '#ffe9ba';
      dot(c, x, y + 5, 2.5);
    }
  }

  // The brick front.
  const [l, w, bottom] = [L + 7, R - L - 14, BOX.y + BOX.h];
  c.fillStyle = '#1c1110';
  c.fillRect(l, 14, w, bottom - 14);
  for (let y = 21, row = 0; y < bottom; y += 8.6, row++) for (let x = l + (row % 2 ? 0 : -9); x < l + w; x += 18.6) {
    const k = r(), odd = r() < 0.07 ? 0.62 : 1;
    c.fillStyle = `rgb(${(62 + k * 28) * odd},${(34 + k * 15) * odd},${(29 + k * 12) * odd})`;
    const from = Math.max(l, x);
    c.fillRect(from, y, Math.min(l + w, x + 17.4) - from, 7.4);
  }
  c.save(); // an old painted advert, nearly worn off
  c.globalAlpha = 0.3;
  c.strokeStyle = '#e8d9b4';
  c.lineWidth = 7;
  c.lineCap = 'butt';
  c.beginPath();
  word(c, 'HONEY', -160, 194, 2.9, 68, 0);
  c.stroke();
  c.restore();
  weather(c, l, 14, w, bottom, 1.1);
  for (const y of [52, 168, 284, 400]) for (let i = 0; i < 8; i++) {
    const x = l + 30 + i * ((w - 104) / 7);
    if ((y === 52 || y === 168) && i > 1 && i < 6) continue; // room for the sign and the advert
    c.fillStyle = '#7f8a7d';
    c.fillRect(x - 6, y - 9, 56, 9);
    c.fillRect(x - 8, y + 66, 60, 6);
    c.fillStyle = 'rgba(0,0,0,0.45)';
    c.fillRect(x - 6, y - 1.5, 56, 1.5);
    c.fillRect(x - 8, y + 72, 60, 5);
    c.fillStyle = '#0a0f10';
    c.fillRect(x - 2, y, 48, 66);
    const lit = hash(i * 3.3 + y) < 0.5;
    if (lit) {
      c.fillStyle = gradient(c, y, y + 66, '#ffdf9c', '#f0983a', '#b9581f');
      c.fillRect(x + 1, y + 2, 42, 62);
      glow(c, AMBER, x + 22, y + 32, 84, 0.42);
      c.fillStyle = 'rgba(70,24,6,0.72)';
      const kind = Math.floor(r() * 4);
      if (kind === 0) for (let q = 0; q < 6; q++) c.fillRect(x + 1, y + 3 + q * 5, 42, 3.4); // blinds
      else if (kind === 1) { // somebody watching the fight
        dot(c, x + 22, y + 35, 7);
        c.beginPath();
        c.roundRect(x + 10, y + 44, 24, 22, 8);
        c.fill();
      } else if (kind === 2) { // a plant on the sill
        c.fillRect(x + 27, y + 54, 12, 10);
        for (const [dx, dy] of [[-8, -12], [-3, -19], [3, -20], [8, -11]]) poly(c, [x + 31, y + 55], [x + 33 + dx, y + 54 + dy], [x + 35, y + 55]);
      }
      if (kind !== 0) { c.fillStyle = 'rgba(120,34,20,0.75)'; c.fillRect(x + 1, y + 2, 8, 62); c.fillRect(x + 35, y + 2, 8, 62); } // curtains
    } else {
      c.fillStyle = gradient(c, y, y + 66, '#2a4a4b', '#0e1b1e');
      c.fillRect(x + 1, y + 2, 42, 62);
      c.fillStyle = 'rgba(170,215,200,0.13)';
      poly(c, [x + 4, y + 2], [x + 28, y + 2], [x + 6, y + 50], [x + 1, y + 50]);
    }
    c.fillStyle = '#141a19';
    c.fillRect(x + 20, y, 3.4, 66);
    c.fillRect(x, y + 28, 44, 3.4);
  }
  // Fire escape down the right side.
  const grid: number[][] = [];
  for (const y of [128, 244, 360]) {
    grid.push([232, y, 436, y]);
    for (let x = 232; x <= 436; x += 17) grid.push([x, y, x, y - 26]);
    grid.push([232, y - 26, 436, y - 26], [300, y, 356, y + 116], [314, y, 370, y + 116]);
  }
  steel(c, 1.8, '#4f625d', ...grid);
  steel(c, 6, '#3c4c49', [L + 22, 20, L + 22, bottom]); // drainpipe
  c.fillStyle = gradient(c, 60, bottom, 'rgba(3,9,11,0)', 'rgba(3,9,11,0.78)');
  c.fillRect(L, 14, R - L, bottom);

  // Cornice and the wet edge everyone stands on.
  c.fillStyle = '#080e10';
  c.fillRect(L - 1.5, -1.5, R - L + 3, 21);
  c.fillStyle = gradient(c, 0, 18, '#a3bdb0', '#5b716a', '#33443f');
  c.fillRect(L, 0, R - L, 11);
  for (let x = L + 3; x < R - 8; x += 14) {
    c.fillStyle = '#5a6e67';
    c.fillRect(x, 11, 9, 7);
    c.fillStyle = '#22302d';
    c.fillRect(x + 6.6, 11, 2.4, 7);
  }
  weather(c, L, 2, R - L, 18, 0.5);
  c.fillStyle = '#dcf3e6';
  c.fillRect(L, -1, R - L, 2.6);
  return rimmed(cv, 5);
});

export function drawRooftop(c: Ctx, frame: number, t: number, low: boolean) {
  c.drawImage(roof(), BOX.x, BOX.y, BOX.w, BOX.h);
  const plats = STAGES.find((s) => s.id === 'downpour')!.platforms;
  const [L, R] = [plats[0].x, plats[0].x + plats[0].w];

  if (low) c.drawImage(BOXERS[0](), -118, 26, 236, 128);
  else roofLife(c, frame, t, plats, L, R);

  // The girder a crane keeps swinging across.
  for (const p of plats) {
    if (!p.move) continue;
    const x = platformX(p, frame), y = p.y, mid = x + p.w / 2;
    steel(c, 1.8, '#8a9a92', [x + 16, y, mid, y - 62], [x + p.w - 16, y, mid, y - 62]);
    c.fillStyle = '#070d0f'; // the cable
    c.fillRect(mid - 2.4, y - 1100, 4.8, 1022);
    c.fillStyle = '#6f827b';
    c.fillRect(mid - 1.2, y - 1100, 2.4, 1022);
    c.fillStyle = '#080e10';
    c.fillRect(mid - 11, y - 84, 22, 24);
    c.fillStyle = '#e5a02e';
    c.fillRect(mid - 9, y - 82, 18, 20);
    c.fillStyle = '#14191a';
    for (const dy of [0, 9]) poly(c, [mid - 9, y - 74 + dy], [mid + 9, y - 82 + dy], [mid + 9, y - 77.5 + dy], [mid - 9, y - 69.5 + dy]);
    c.fillStyle = '#080e10';
    c.fillRect(x - 2, y - 1.5, p.w + 4, p.h + 3);
    c.fillStyle = '#8f3524';
    c.fillRect(x, y, p.w, p.h);
    c.fillStyle = '#54201a';
    c.fillRect(x, y + 4, p.w, p.h - 7);
    c.fillStyle = '#c98a5e';
    for (let bx = x + 8; bx < x + p.w - 4; bx += 16) dot(c, bx, y + 6.6, 1.3);
    c.fillStyle = '#ff9f6b';
    c.fillRect(x - 1, y - 1, p.w + 2, 2.4);
  }
}

/** What moves on the roof: the lamp, fans, the neon sign and running water. */
function roofLife(c: Ctx, frame: number, t: number, plats: Platform[], L: number, R: number) {
  glow(c, AMBER, -52, -78, 88, 0.6 * buzz(t, 4.1)); // lamp over the door
  c.strokeStyle = '#41605c';
  c.lineWidth = 3;
  for (const x of [99, 145]) { // fans
    c.beginPath();
    for (let i = 0; i < 4; i++) {
      const a = t * 0.16 + (i / 4) * TAU + x;
      c.moveTo(x, -21);
      c.lineTo(x + Math.cos(a) * 12, -21 + Math.sin(a) * 12);
    }
    c.stroke();
  }
  const on = buzz(t, 6.2);
  glow(c, RED, -62, 88, 150, 0.36 * on);
  glow(c, TEAL, 14, 88, 150, 0.26 * on);
  c.globalAlpha = 0.4 + 0.6 * on;
  c.drawImage(BOXERS[Math.floor(t / 26) % 2](), -118, 26, 236, 128);
  c.globalAlpha = 1;

  // Water: spilling off both corners, and splashing wherever it lands. Little rectangles, which cost next to nothing.
  c.fillStyle = 'rgba(205,235,224,0.5)';
  for (let i = 0; i < 14; i++) {
    const k = (t * 0.02 + hash(i)) % 1;
    c.fillRect(i % 2 ? L + 1 + hash(i + 5) * 5 : R - 3 - hash(i + 5) * 5, 12 + k * k * 420, 1.6, 8 + k * 30);
  }
  for (let i = 0; i < 40; i++) {
    const clock = t + i * 5.3, age = clock % 12;
    const p = plats[i % 5 ? 0 : 1 + (i % 3)];
    const x = platformX(p, frame) + 4 + hash(Math.floor(clock / 12) * 3.1 + i) * (p.w - 8);
    const y = p.y - 2.5 - age * (12 - age) * 0.13; // hop up and fall back
    for (const way of [-1, 1]) c.fillRect(x + way * (1.6 + age * 0.4) - 0.8, y, 1.7, 1.7);
  }
}

/** The nearest rain, falling in front of the fighters. */
export function drawFrontRain(c: Ctx, W: number, H: number, u: number, t: number) {
  c.setTransform(u, 0, 0, u, W / 2, 0);
  FRONT_RAIN.forEach((tile, i) => rain(c, W / u / 2, H / u, t, 29 - i * 6, tile));
  c.setTransform(1, 0, 0, 1, 0, 0);
}
