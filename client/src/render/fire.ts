// Fire that burns by itself. A small simulation of hot air (it rises, swirls, cools and turns to soot) is run once,
// its pictures are kept, and from then on they are only stamped. Everything that burns, bursts or blazes is made of these.
import { canvas, hash, rgbOf, TAU, type Ctx } from './paint';

const clamp = (v: number, a = 0, b = 1) => (v < a ? a : v > b ? b : v);

// ---------- hot air ----------

/** Air in a box of w x h cells: `u`, `v` its speed in cells per step (down is +v), `T` its heat, `S` the soot in it. */
class Air {
  u: Float32Array; v: Float32Array; T: Float32Array; S: Float32Array;
  private p: Float32Array; private d: Float32Array; private a: Float32Array; private b: Float32Array; private c: Float32Array;
  constructor(readonly w: number, readonly h: number, /** It goes on at the other side. */ readonly loop = false) {
    const make = () => new Float32Array(w * h);
    [this.u, this.v, this.T, this.S, this.p, this.d, this.a, this.b, this.c] = Array.from({ length: 9 }, make);
  }
  /** Where the air here came from, one step ago: carries `from` along into `to`. `way` -1 looks the other way in time. */
  private carry(from: Float32Array, to: Float32Array, way = 1) {
    const { w, h, u, v, loop } = this;
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) {
      let px = x - u[i] * way, py = y - v[i] * way;
      if (loop) { px %= w; if (px < 0) px += w; } else px = px < 0 ? 0 : px > w - 1.001 ? w - 1.001 : px;
      py = py < 0 ? 0 : py > h - 1.001 ? h - 1.001 : py;
      const x0 = px | 0, y0 = py | 0, fx = px - x0, fy = py - y0, x1 = x0 + 1 === w ? 0 : x0 + 1, r = y0 * w, q = r + w;
      to[i] = (from[r + x0] * (1 - fx) + from[r + x1] * fx) * (1 - fy) + (from[q + x0] * (1 - fx) + from[q + x1] * fx) * fy;
    }
  }
  /** The same without smearing the edges: there, back, and corrected by what went missing on the way. */
  private sharp(f: Float32Array): Float32Array {
    const { a, b } = this;
    this.carry(f, a); this.carry(a, b, -1);
    for (let i = 0; i < f.length; i++) { const e = a[i] + (f[i] - b[i]) * 0.5; f[i] = clamp(e, Math.max(0, a[i] - 0.22), a[i] + 0.22); }
    return f;
  }
  step({ lift = 0, swirl = 0, cool = 0, drag = 0, soot = 0, wind = 0, rim = 0, push }: { /** How much faster it dies where it is not that hot: this is what makes a flame pointed. */ rim?: number; lift?: number; swirl?: number; cool?: number; drag?: number; soot?: number; /** How fast all the air around it rises. */ wind?: number; /** Air that is added in each cell. */ push?: Float32Array }) {
    const { w, h, u, v, T, S, p, d, a, b, c, loop } = this, L = (x: number) => (x > 0 ? x - 1 : loop ? w - 1 : 0), R = (x: number) => (x < w - 1 ? x + 1 : loop ? 0 : w - 1);
    // Swirls keep turning, although the grid would smooth them away.
    for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w; c[i + x] = (v[i + R(x)] - v[i + L(x)] - u[i + w + x] + u[i - w + x]) * 0.5; }
    for (let y = 2; y < h - 2; y++) for (let x = 0; x < w; x++) {
      const i = y * w + x, r = y * w, gx = Math.abs(c[r + R(x)]) - Math.abs(c[r + L(x)]), gy = Math.abs(c[i + w]) - Math.abs(c[i - w]), l = Math.sqrt(gx * gx + gy * gy) + 1e-4;
      u[i] += (gy / l) * c[i] * swirl; v[i] += (-gx / l) * c[i] * swirl - T[i] * lift;
    }
    // Air cannot be squeezed: whatever flows in has to flow out again.
    for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w; d[i + x] = -0.5 * (u[i + R(x)] - u[i + L(x)] + v[i + w + x] - v[i - w + x]) + (push ? push[i + x] : 0); }
    for (let n = 0; n < 16; n++) for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) {
      const i = y * w; p[i + x] = (d[i + x] + (x || loop ? p[i + L(x)] : 0) + (x < w - 1 || loop ? p[i + R(x)] : 0) + p[i - w + x] + p[i + w + x]) * 0.25;
    }
    for (let y = 1; y < h - 1; y++) for (let x = 0; x < w; x++) { const i = y * w; u[i + x] -= 0.5 * (p[i + R(x)] - p[i + L(x)]); v[i + x] -= 0.5 * (p[i + w + x] - p[i - w + x]); }
    this.sharp(T); this.sharp(S);
    this.carry(u, a); this.carry(v, b);
    for (let i = 0; i < u.length; i++) {
      u[i] = a[i] * (1 - drag); v[i] = b[i] * (1 - drag) - wind * drag;
      const t = T[i], lost = cool * (rim ? 1 + rim * (1 - t) : 0.35 + t * t);
      T[i] = t > lost ? t - lost : 0;
      if (soot) S[i] = Math.min(1.6, S[i] * 0.985 + (t - T[i]) * soot);
    }
  }
}

/** One moment of it: heat and soot, 0..255 each. */
interface Still { w: number; h: number; loop: boolean; heat: Uint8Array; soot?: Uint8Array }
const still = (a: Air, soot = false): Still => {
  const { w, h } = a;
  const pack = (f: Float32Array) => { // a little softer than it was worked out, or every cell would show
    const o = new Uint8Array(w * h), at = (x: number, y: number) => f[Math.min(h - 1, y) * w + ((x + w) % w)];
    for (let y = 0, i = 0; y < h; y++) for (let x = 0; x < w; x++, i++) { const u = Math.max(0, y - 1); o[i] = clamp((at(x, y) * 4 + (at(x - 1, y) + at(x + 1, y) + at(x, u) + at(x, y + 1)) * 2 + at(x - 1, u) + at(x + 1, u) + at(x - 1, y + 1) + at(x + 1, y + 1)) / 16) * 255; }
    return o;
  };
  return { w: a.w, h: a.h, loop: a.loop, heat: pack(a.T), soot: soot ? pack(a.S) : undefined };
};
/** The end runs into the beginning, so that it can go round and round. */
const round = (s: Still[], n: number): Still[] => s.slice(0, n).map((a, i) => {
  const b = s[n + i];
  if (!b) return a;
  const k = i / (s.length - n);
  return { ...a, heat: a.heat.map((v, j) => v * k + b.heat[j] * (1 - k)) };
});

/** Worked out bit by bit while there is time, or all at once when somebody cannot wait. */
interface Film { part: () => boolean; all: () => Still[] }
const FILMS: Film[] = [];
function film(run: () => Generator<void, Still[]>): Film {
  let g: Generator<void, Still[]> | undefined, out: Still[] | undefined;
  const one = () => { if (out) return true; const r = (g ??= run()).next(); if (r.done) out = r.value; return !!out; };
  const f = { part: one, all: () => { while (!one()); return out!; } };
  FILMS.push(f);
  return f;
}
/** Does some of what is still to be worked out, for about `ms`. True when there is nothing left. */
export function kindling(ms = 5): boolean {
  const t = performance.now();
  for (const f of FILMS) while (!f.part()) if (performance.now() - t > ms) return false;
  return true;
}

const LOOP = 28;
/** Its foot is round, not cut off: it can hang on anything, at any angle. */
const footed = (s: Still): Still => {
  for (let y = 84; y < s.h; y++) for (let x = 0; x < s.w; x++) { const i = y * s.w + x, d = Math.hypot((x - 31.5) / 21, (y - 84) / 25); s.heat[i] *= clamp((1 - d) * 4.5); }
  return s;
};
/** A flame standing on the ground, 64 x 116 cells. */
const TUFT = film(function* () {
  const w = 64, h = 116, a = new Air(w, h), out: Still[] = [];
  a.v.fill(-1.5);
  for (let n = 0; n < 50 + (LOOP + 8) * 2; n++) {
    for (let x = 10; x < 54; x++) {
      const q = 1 - ((x - 31.5 - 2 * Math.sin(n * 0.13)) / 19) ** 2;
      if (q <= 0) continue;
      const f = 0.66 + 0.3 * Math.sin(x * 0.42 + n * 0.21) * Math.sin(n * 0.11 + 1) + 0.2 * Math.sin(x * 0.9 - n * 0.33);
      const top = 111 - Math.round(9 * q);
      for (let y = top; y < 112; y++) { const i = y * w + x; a.T[i] = Math.max(a.T[i], Math.min(1, q * 1.6 * f + 0.1)); a.u[i] += (31.5 - x) * 0.012 + (hash(n * 7 + x) - 0.5) * 0.7; }
    }
    a.step({ lift: 0.2, swirl: 0.4, cool: 0.0195, drag: 0.03, wind: 1.5, rim: 1.1 });
    if (n >= 50 && n % 2 === 0) out.push(footed(still(a)));
    yield;
  }
  return round(out, LOOP);
});
/** A row of fire, 200 x 100, that goes on sideways. */
const WALL = film(function* () {
  const w = 200, h = 100, a = new Air(w, h, true), out: Still[] = [];
  a.v.fill(-1.3);
  for (let n = 0; n < 50 + (LOOP + 8) * 2; n++) {
    for (let x = 0; x < w; x++) {
      const g = (x / w) * TAU, f = 0.84 + 0.2 * Math.sin(g * 3 + n * 0.05) * Math.sin(g * 4 - n * 0.09 + 1) + 0.18 * Math.sin(g * 9 + n * 0.16) + 0.1 * Math.sin(g * 17 - n * 0.3);
      for (let y = 86; y < 98; y++) { const i = y * w + x; a.T[i] = Math.max(a.T[i], Math.min(1, f)); a.u[i] += Math.sin(g * 6 + n * 0.21) * 0.24 + (hash(n * 3 + x) - 0.5) * 0.6; }
    }
    a.step({ lift: 0.19, swirl: 0.42, cool: 0.0215, drag: 0.03, wind: 1.2, rim: 1.2 });
    if (n >= 50 && n % 2 === 0) out.push(still(a));
    yield;
  }
  return round(out, LOOP);
});
/** A stream of it going along, 200 x 60, that goes on lengthwise. */
const STREAM = film(function* () {
  const w = 200, h = 60, a = new Air(w, h, true), out: Still[] = [];
  for (let n = 0; n < 34 + LOOP + 8; n++) {
    for (let y = 14; y < 46; y++) for (let x = 0; x < w; x++) {
      const g = (x / w) * TAU, i = y * w + x, q = 1 - ((y - 29.5 - 4 * Math.sin(g * 3 + n * 0.12) - 2.5 * Math.sin(g * 7 - n * 0.2)) / 10) ** 2;
      if (q > 0) { a.T[i] = Math.max(a.T[i], Math.min(1, q * 1.3) * (0.72 + 0.3 * Math.sin(g * 5 - n * 0.16) * Math.sin(g * 9 + n * 0.1))); a.u[i] += (3.4 * q - a.u[i]) * 0.3; a.v[i] += (hash((x >> 2) * 3 + n * 1.7 + (y >> 2) * 41) - 0.5) * 1.1; }
    }
    a.step({ swirl: 0.46, cool: 0.024, drag: 0.02, rim: 0.9 });
    if (n >= 34) out.push(still(a));
    yield;
  }
  return round(out, LOOP);
});
const BURSTS = 14;
/** Something going off, 120 x 120: a ball of fire that tears itself apart and leaves its smoke. */
const BURST = film(function* () {
  const w = 120, a = new Air(w, w), push = new Float32Array(w * w), out: Still[] = [];
  const lump = (x: number, y: number, k: number) => { const X = x / k, Y = y / k, i = Math.floor(X), j = Math.floor(Y), fx = X - i, fy = Y - j, H = (p: number, q: number) => hash(p * 7.3 + q * 131.7), sx = fx * fx * (3 - 2 * fx), sy = fy * fy * (3 - 2 * fy); return (H(i, j) * (1 - sx) + H(i + 1, j) * sx) * (1 - sy) + (H(i, j + 1) * (1 - sx) + H(i + 1, j + 1) * sx) * sy; };
  for (let n = 0; n < BURSTS * 2; n++) {
    push.fill(0);
    if (n < 5) for (let y = 30; y < 92; y++) for (let x = 30; x < 90; x++) {
      const i = y * w + x, dx = x - 59.5, dy = y - 62, r = Math.hypot(dx, dy), an = Math.atan2(dy, dx) * 2.1 + 9, tongue = lump(an * 4 + 40, 3 + n * 0.4, 2.2), edge = 11 + 12 * tongue;
      if (r > edge) continue;
      const rough = lump(x + n, y, 5), kick = (0.9 + 2.3 * tongue) * (1 - n * 0.16);
      a.T[i] = Math.max(a.T[i], 0.35 + 0.85 * rough);
      push[i] = 0.5 * (1 - n * 0.2) * (0.25 + 1.1 * rough);
      a.u[i] += (dx / (r + 2)) * kick + (lump(x + 200, y + n * 3, 4) - 0.5) * 4.4; a.v[i] += (dy / (r + 2)) * kick + (lump(x, y + 300 + n * 3, 4) - 0.5) * 4.4;
    }
    a.step({ lift: 0.05, swirl: 0.62, cool: 0.03 + n * 0.0022, drag: 0.07, soot: 1.2, push });
    if (n % 2) out.push(still(a, true));
    yield;
  }
  return out;
});

// ---------- colors ----------

type Rgba = [number, number, number, number];
/** What burning looks like from nothing (0) to its hottest (1): [heat, red, green, blue, how solid]. */
type Glow = readonly (readonly [number, number, number, number, number])[];
/** Fire: deep red and thin where it ends, orange nearly everywhere, and only its heart is bright. */
export const REAL: Glow = [[0, 80, 8, 2, 0], [0.1, 128, 18, 4, 0.16], [0.26, 196, 44, 8, 0.62], [0.48, 238, 94, 18, 0.92], [0.7, 252, 148, 40, 0.98], [0.88, 255, 200, 96, 1], [1, 255, 238, 188, 1]];
/** The same in three colors, from the edge to the middle. */
export const burning = (edge: string, mid: string, hot: string): Glow => {
  const [e, m, t] = [edge, mid, hot].map(rgbOf);
  return [[0, e[0] * 0.4, e[1] * 0.3, e[2] * 0.4, 0], [0.1, e[0] * 0.6, e[1] * 0.5, e[2] * 0.6, 0.16], [0.28, e[0], e[1], e[2], 0.64], [0.6, m[0], m[1], m[2], 0.95], [0.88, t[0], t[1], t[2], 1], [1, 255, 255, 255, 1]];
};
/** Flat bands of it, like somebody drew it: ink at the edge, then three colors and a white heart. The fire itself still moves the way fire does. */
const BANDS = [[0.12, 0.06], [0.2, 0.3], [0.38, 0.5], [0.6, 0.76], [0.84, 0.94]] as const;
const table = (g: Glow): Rgba[] => {
  const pick = (q: number) => { const n = Math.max(1, g.findIndex((s) => s[0] >= q)), [a, b] = [g[n - 1], g[n]], k = (q - a[0]) / (b[0] - a[0]); return [1, 2, 3].map((j) => a[j] + (b[j] - a[j]) * k); };
  const flat = BANDS.map(([, at], i) => pick(i ? at : 0.26).map((v) => (i ? v : v * 0.42)));
  return Array.from({ length: 256 }, (_, i) => {
    const q = i / 255;
    let col = flat[0], a = clamp((q - BANDS[0][0]) / 0.035);
    for (let n = 1; n < BANDS.length; n++) { const k = clamp((q - BANDS[n][0]) / 0.022); col = col.map((v, j) => v + (flat[n][j] - v) * k); }
    return [...col, a] as Rgba;
  });
};

/** A still as a picture, `s` times as large, sharp at every edge. */
function develop(st: Still, colors: Rgba[], s: number, smoke?: readonly number[]): HTMLCanvasElement {
  const { w, h, loop, heat, soot } = st, W = w * s, H = h * s, [cv, c] = canvas(W, H), img = c.createImageData(W, H), o = img.data;
  for (let y = 0, i = 0; y < H; y++) {
    const gy = Math.min(h - 1.001, Math.max(0, (y + 0.5) / s - 0.5)), y0 = gy | 0, fy = gy - y0, r = y0 * w;
    for (let x = 0; x < W; x++, i += 4) {
      const g0 = (x + 0.5) / s - 0.5, gx = loop ? (g0 + w) % w : Math.min(w - 1.001, Math.max(0, g0)), x0 = gx | 0, fx = gx - x0, j = r + x0, e = x0 + 1 === w ? 1 - w : 1;
      const at = (f: Uint8Array) => (f[j] * (1 - fx) + f[j + e] * fx) * (1 - fy) + (f[j + w] * (1 - fx) + f[j + w + e] * fx) * fy;
      const q = colors[at(heat) | 0], a = q[3];
      if (!soot || !smoke) { o[i] = q[0]; o[i + 1] = q[1]; o[i + 2] = q[2]; o[i + 3] = a * 255; continue; }
      // Smoke behind the light, lit from above by the bulges it makes.
      const k = at(soot) / 255, sun = 0.62 + (k - soot[Math.min(soot.length - 1, j + w * 2)] / 255) * 2.4, b = clamp((k - 0.16) * 16), lit = k < 0.24 ? 0.34 : 0.6 + 0.28 * clamp((sun - 0.56) * 14) + 0.34 * clamp((sun - 0.76) * 14), all = a + b * (1 - a);
      if (all < 0.004) continue;
      for (let n = 0; n < 3; n++) o[i + n] = (q[n] * a + smoke[n] * lit * b * (1 - a)) / all;
      o[i + 3] = all * 255;
    }
  }
  c.putImageData(img, 0, 0);
  return cv;
}
/** A stream bent into a ring, 240 x 240: the way of a burning fist. */
function bend(st: Still, colors: Rgba[]): HTMLCanvasElement {
  const N = 240, [cv, c] = canvas(N, N), img = c.createImageData(N, N), o = img.data, { w, h, heat } = st;
  for (let y = 0, i = 0; y < N; y++) for (let x = 0; x < N; x++, i += 4) {
    const dx = x - 119.5, dy = y - 119.5, d = (Math.hypot(dx, dy) / 118 - 0.5) / 0.5;
    if (d <= 0.01 || d >= 0.99) continue;
    const gy = d * (h - 1.01), gx = ((((Math.atan2(dy, dx) / TAU) * 1 + 1) % 1) * w) % w, x0 = gx | 0, y0 = gy | 0, fx = gx - x0, fy = gy - y0, e = x0 + 1 === w ? 1 - w : 1, j = y0 * w + x0;
    const q = colors[((heat[j] * (1 - fx) + heat[j + e] * fx) * (1 - fy) + (heat[j + w] * (1 - fx) + heat[j + w + e] * fx) * fy) | 0];
    o[i] = q[0]; o[i + 1] = q[1]; o[i + 2] = q[2]; o[i + 3] = q[3] * 255;
  }
  c.putImageData(img, 0, 0);
  return cv;
}
/** The pictures of a film in some colors, each made when it is first wanted. */
const prints = (f: Film, g: Glow, s: number, n: number, smoke?: readonly number[]) => {
  let t: Rgba[] | undefined;
  const made: HTMLCanvasElement[] = [];
  return Array.from({ length: n }, (_, i) => () => (made[i] ??= develop(f.all()[i], (t ??= table(g)), s, smoke)));
};
type Prints = (() => HTMLCanvasElement)[];
const kept = new Map<string, Prints>();
const inColors = (what: string, colors: readonly string[], make: (g: Glow) => Prints): Prints => {
  const key = what + colors.join();
  let p = kept.get(key);
  if (!p) kept.set(key, (p = make(colors.length ? burning(colors[0], colors[1], colors[2]) : REAL)));
  return p;
};
export const tufts = (colors: readonly string[] = []) => inColors('tuft', colors, (g) => prints(TUFT, g, 2, LOOP));
export const walls = (colors: readonly string[] = []) => inColors('wall', colors, (g) => prints(WALL, g, 3, LOOP));
export const streams = (colors: readonly string[] = []) => inColors('stream', colors, (g) => prints(STREAM, g, 2, LOOP));
const HOOPS: HTMLCanvasElement[] = [];
export const hoops = (): Prints => Array.from({ length: LOOP / 2 }, (_, i) => () => (HOOPS[i] ??= bend(STREAM.all()[i * 2], table(REAL))));
export const bursts = (g: Glow, smoke: readonly number[]) => prints(BURST, g, 2.5, BURSTS, smoke);

const turn = (time: number) => ((Math.floor(time) % LOOP) + LOOP) % LOOP;
/** One flame with its foot at (x, y), burning toward `ang`: `r` half as wide as its foot, `long` how many of those it reaches. `time` in frames. */
export function burn(c: Ctx, x: number, y: number, r: number, ang: number, time: number, long = 3.2, colors: readonly string[] = []) {
  if (r < 0.7) return;
  const img = tufts(colors)[turn(time * 0.5)](), k = r / 17, tall = (long * r) / 84;
  c.save();
  c.translate(x, y); c.rotate(ang + Math.PI / 2);
  if (Math.floor(x * 0.37 + y * 0.21) & 1) c.scale(-1, 1);
  c.drawImage(img, -32 * k, -108 * tall, 64 * k, 116 * tall);
  c.restore();
}
/** A row of fire standing on `y` between two places, `h` high. */
export function blaze(c: Ctx, y: number, h: number, time: number, from: number, to: number, shift = 0, colors: readonly string[] = []) {
  const img = walls(colors)[turn(time * 0.5 + shift * 5)](), H = h * 1.25, w = H * 2;
  c.save();
  c.beginPath(); c.rect(from, y - H * 2, to - from, H * 3); c.clip();
  for (let x = from - ((shift * 61) % w); x < to; x += w) c.drawImage(img, x, y - H * 0.95, w + 1, H);
  c.restore();
}
/** A stream of fire from (x, y) toward +x: thin where it comes out, full further on, torn at its end. `h` is half its height. */
export function stream(c: Ctx, x: number, y: number, len: number, h: number, time: number, colors: readonly string[] = []) {
  if (len <= 1 || h <= 0.5) return;
  const p = streams(colors), H = h * 2.3, w = H * (200 / 60);
  c.save();
  c.beginPath();
  c.moveTo(x, y - h * 0.2); c.quadraticCurveTo(x + h * 0.5, y - h * 0.9, x + h * 1.6, y - h * 1.15);
  const end = x + Math.max(h, len - h * 1.4); c.lineTo(end, y - h * 1.15);
  for (let i = 0; i <= 6; i++) { const q = i / 6, far = (i & 1 ? 0.35 : 1) * h * (1.1 + 0.5 * Math.sin(time * 0.33 + i * 2.1)); c.lineTo(end + far, y + (q * 2 - 1) * h * 0.9); }
  c.lineTo(end, y + h * 1.15); c.lineTo(x + h * 1.6, y + h * 1.15); c.quadraticCurveTo(x + h * 0.5, y + h * 0.9, x, y + h * 0.2); c.clip();
  const img = p[turn(time * 0.5)]();
  for (let at = x - w + ((time * h * 0.34) % w); at < x + len + h * 2; at += w) c.drawImage(img, at, y - H / 2, w + 1, H);
  c.restore();
}
