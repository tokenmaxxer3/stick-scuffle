// Where Sen breathes: a lake without wind, before the sun is up. Whatever moves makes rings in it. He makes none.
import { clamp, H, lerp, out, ramp, W, wave } from './cinema';
import { halo } from './downpour';
import { ink, tube } from './kj';
import { canvas, hash, once, poly, TAU, type Ctx } from './paint';

/** Where the water begins, and how wide the whole picture is. */
export const SHORE = 206, WIDE = 1200;
const RES = 1.5;

/** The same place in another light. */
interface Light { sky: string[]; sun: [color: string, glow: string, a: number]; hills: [top: string, shade: string][]; mist: string; much: number; deep: string; glint: string; dark: string }
const soft = (c: Ctx, img: () => HTMLCanvasElement, x: number, y: number, rx: number, ry: number, a: number) => { c.globalAlpha = a; c.drawImage(img(), x - rx, y - ry, rx * 2, ry * 2); c.globalAlpha = 1; };

/** A mountain range: teeth of different sizes, each with a side in the light and one in the shade, standing in mist up to the knees. */
function range(c: Ctx, seed: number, tall: number, each: number, [top, shade]: [string, string]) {
  const n = Math.ceil(WIDE / each) + 1, tips = Array.from({ length: n * 2 + 1 }, (_, i): [number, number] => [(i / 2) * each + (hash(seed + i) - 0.5) * each * 0.5, SHORE - tall * (i % 2 ? 0.42 + 0.58 * hash(seed + i * 3) ** 1.3 : 0.1 + 0.26 * hash(seed + i * 5))]);
  const rough = ([ax, ay]: [number, number], [bx, by]: [number, number], s: number) => Array.from({ length: 7 }, (_, j): [number, number] => { const k = j / 7; return [lerp(ax, bx, k) + (j ? (hash(s + j) - 0.5) * each * 0.07 : 0), lerp(ay, by, k) + (j ? (hash(s + j + 9) - 0.5) * tall * 0.1 : 0)]; });
  const line = tips.slice(0, -1).flatMap((p, i) => rough(p, tips[i + 1], seed + i * 20));
  c.fillStyle = top; c.beginPath(); c.moveTo(-10, SHORE + 2); for (const p of line) c.lineTo(...p); c.lineTo(WIDE + 60, SHORE + 2); c.fill();
  c.fillStyle = shade;
  for (let i = 1; i < tips.length - 1; i += 2) { // the side the light doesn't reach, with ribs running down it
    const [x, y] = tips[i], [bx, by] = tips[i + 1], down = SHORE - y;
    c.beginPath(); c.moveTo(x, y); for (const p of rough(tips[i], tips[i + 1], seed + i * 20)) c.lineTo(...p); c.lineTo(bx, by); c.lineTo(bx + 4, SHORE + 2);
    for (let j = 6; j > 0; j--) { const k = j / 6; c.lineTo(x + (hash(seed + i * 9 + j) - 0.3 + (j % 2) * 0.55) * each * 0.2 * k + k * each * 0.05, y + down * k * 0.96); }
    c.fill();
    for (let j = 0; j < 3; j++) { const k = 0.2 + 0.2 * j, lx = x - each * (0.1 + 0.1 * j) * (0.6 + hash(seed + i + j)); ink(c, [[lx + each * 0.05, y + down * k], [lx - each * 0.03, y + down * (k + 0.14)], [lx - each * 0.1, y + down * (k + 0.3)]], tall * 0.035, 0.4); }
  }
}
/** An old pine on the shore, bent by a wind that isn't there today. */
function pine(c: Ctx, x: number, y: number, h: number, lean: number, seed: number, color: string) {
  c.fillStyle = color;
  const at = (k: number): [number, number] => [x + lean * h * k ** 1.6 + Math.sin(k * 5 + seed) * h * 0.04, y - h * k];
  c.fill(tube([0, 0.3, 0.6, 1].map((k) => [...at(k), h * 0.035 * (1.2 - k)]), 5));
  for (let i = 0; i < 6; i++) { // each branch carries a flat cloud of needles
    const k = 0.42 + 0.58 * (i / 5), side = i % 2 ? 1 : -1, [bx, by] = at(k), w = h * (0.34 - 0.2 * (i / 5)) * (0.8 + 0.5 * hash(seed + i)), cx = bx + side * w * (i > 4 ? 0 : 0.62);
    ink(c, [[bx, by + 2], [(bx + cx) / 2, by - 1], [cx, by - 3]], h * 0.016);
    c.beginPath(); for (let j = 0; j <= 14; j++) { const a = Math.PI + (j / 14) * Math.PI; c.lineTo(cx + Math.cos(a) * w * (0.92 + 0.16 * hash(seed + i * 20 + j)), by - 2 + Math.sin(a) * h * 0.085 * (0.6 + 0.8 * hash(seed + i * 30 + j))); } c.lineTo(cx + w * 0.7, by + h * 0.016); c.lineTo(cx - w * 0.72, by + h * 0.012); c.fill();
  }
}

/** Everything above the water, and then all of it again below, a little darker. */
const lake = (L: Light, o: { near?: boolean } = {}) => once(() => {
  const [cv, c] = canvas(WIDE * RES, H * RES), fog = halo(L.mist), sun = halo(L.sun[1]);
  c.scale(RES, RES);
  c.fillStyle = ramp(c, 0, 0, 0, SHORE, ...L.sky); c.fillRect(0, 0, WIDE, SHORE + 2);
  const [sx, sy] = [700, SHORE - 74];
  soft(c, sun, sx, sy + 30, 420, 260, L.sun[2]); soft(c, sun, sx, sy, 130, 130, L.sun[2]);
  if (L.sun[2] > 0.3) { c.fillStyle = L.sun[0]; c.beginPath(); c.arc(sx, sy, 27, 0, TAU); c.fill(); }
  for (let i = 0; i < 16; i++) { const y = 14 + 130 * hash(i + 3), l = 90 + 260 * hash(i + 23); c.globalAlpha = 0.1 + 0.2 * hash(i + 43); c.fillStyle = L.glint; const x = hash(i + 63) * WIDE; ink(c, [[x - l, y + 3], [x - l * 0.2, y - 2], [x + l * 0.4, y + 1], [x + l, y - 3]], 2 + 7 * hash(i + 83) ** 2, 0.4); } c.globalAlpha = 1; // long thin clouds
  for (const [i, [seed, tall, each]] of [[5, 150, 210], [31, 104, 150], [58, 62, 96]].entries()) {
    range(c, seed, tall, each, L.hills[i]);
    for (let j = 0; j < 7; j++) soft(c, fog, (j + hash(seed + j)) * (WIDE / 6.4), SHORE - 4 - 10 * hash(seed + j * 3), 190, tall * (0.36 + 0.2 * hash(seed + j * 7)), L.much);
  }
  if (o.near !== false) { // two tongues of land, and what grows on them
    c.fillStyle = L.dark;
    for (const [x0, x1, up] of [[-20, 236, 9], [1010, WIDE + 20, 11], [860, 960, 3.4]]) { c.beginPath(); c.moveTo(x0, SHORE + 2); for (let i = 0; i <= 24; i++) { const k = i / 24, edge = x0 < 0 ? 1 - k : x1 > WIDE ? k : Math.sin(Math.PI * k); c.lineTo(lerp(x0, x1, k), SHORE + 1 - up * Math.sqrt(edge) * (0.8 + 0.4 * hash(i + x0))); } c.lineTo(x1, SHORE + 2); c.fill(); }
    pine(c, 92, SHORE - 6, 92, 0.24, 3, L.dark); pine(c, 40, SHORE - 7, 66, -0.1, 8, L.dark); pine(c, 178, SHORE - 3, 34, 0.3, 15, L.dark); pine(c, 1096, SHORE - 7, 84, -0.3, 22, L.dark); pine(c, 1160, SHORE - 9, 58, 0.16, 27, L.dark);
  }
  c.save(); c.beginPath(); c.rect(0, SHORE, WIDE, H - SHORE); c.clip();
  c.translate(0, SHORE * 2); c.scale(1, -1); c.drawImage(cv, 0, 0, WIDE * RES, (SHORE + 0.5) * RES, 0, 0, WIDE, SHORE + 0.5); c.restore();
  const g = c.createLinearGradient(0, SHORE, 0, H); g.addColorStop(0, `rgba(${L.deep},0.12)`); g.addColorStop(0.35, `rgba(${L.deep},0.46)`); g.addColorStop(1, `rgba(${L.deep},0.9)`); c.fillStyle = g; c.fillRect(0, SHORE, WIDE, H - SHORE);
  for (let i = 0; i < 150; i++) { // it is flat, but it is water: hairs of light and dark, close together far away and few of them up close
    const k = hash(i + 200) ** 2.2, y = SHORE + 1.5 + k * (H - SHORE), l = (12 + 120 * hash(i + 400)) * (0.3 + 1.3 * k), x = hash(i + 600) * WIDE;
    c.globalAlpha = (0.16 + 0.4 * hash(i + 800)) * (1 - 0.6 * k); c.fillStyle = i % 3 ? L.glint : `rgb(${L.deep})`; ink(c, [[x - l, y], [x, y + (hash(i) - 0.5) * 1.4], [x + l, y]], 0.5 + 1.5 * k, 0.4);
  }
  c.globalAlpha = 0.5; c.fillStyle = L.glint; c.fillRect(0, SHORE - 0.4, WIDE, 0.8); c.globalAlpha = 1;
  return cv;
});
export const DAWN = lake({ sky: ['#2a5b72', '#4f8f9b', '#93c9bd', '#e7f2d3'], sun: ['#fbffe9', '235,255,214', 0.75], hills: [['#83b9b9', '#6aa3a9'], ['#558f99', '#417783'], ['#2f616f', '#234d5c']], mist: '205,236,220', much: 0.5, deep: '22,66,82', glint: '#e3f7e6', dark: '#143341' });
/** While he holds his breath: no color left, and no time. */
export const HELD = lake({ sky: ['#04050f', '#0a0f24', '#13233c', '#29475a'], sun: ['#ffffff', '90,150,160', 0.24], hills: [['#16283f', '#101e33'], ['#0f1c31', '#0b1526'], ['#0a1222', '#070d1a']], mist: '52,92,110', much: 0.34, deep: '3,6,18', glint: '#5f8d98', dark: '#04060f' });
/** And when he lets it go. */
export const RED = lake({ sky: ['#2a0410', '#7c0a1c', '#d3331f', '#ffb765'], sun: ['#fff0b8', '255,150,70', 0.8], hills: [['#a52420', '#7d1420'], ['#650f1e', '#480a19'], ['#33081a', '#210513']], mist: '255,120,70', much: 0.34, deep: '46,4,16', glint: '#ffc98a', dark: '#16030f' });
/** The sun is up. */
export const MORNING = lake({ sky: ['#4f9fb4', '#8fcfc6', '#dcefc2', '#fff0b4'], sun: ['#ffffff', '255,246,190', 0.95], hills: [['#a6d3c4', '#8abfb8'], ['#6faeae', '#57979e'], ['#417c86', '#326874']], mist: '255,246,214', much: 0.55, deep: '38,98,108', glint: '#fffbe0', dark: '#1d4a52' });

/** The lake behind a shot: `x` is what is in the middle of the picture, `z` how much closer than it was painted, `y` where the water begins. */
export const view = (c: Ctx, img: () => HTMLCanvasElement, x = 640, z = 1, y = SHORE) => { const s = Math.max(z, 0.7), w = WIDE * s; c.drawImage(img(), W / 2 - x * s, y - SHORE * s, w, H * s); };

/** The same, out of focus, for what stands close by. */
export const blurred = (img: () => HTMLCanvasElement, far = 3) => once(() => {
  const [w, h] = [WIDE / 4, H / 4], [cv, c] = canvas(w, h), [two, d] = canvas(w, h); c.imageSmoothingQuality = 'high'; c.drawImage(img(), 0, 0, w, h);
  for (const [dx, dy] of [[1, 0], [0, 1], [1, 0], [0, 1]]) { d.globalAlpha = 1; d.drawImage(cv, 0, 0); let n = 1; for (let i = -far; i <= far; i++) if (i) { d.globalAlpha = 1 / ++n; d.drawImage(cv, i * dx, i * dy); } c.drawImage(two, 0, 0); }
  return cv;
});
export const DAWN_SOFT = blurred(DAWN), HELD_SOFT = blurred(HELD), RED_SOFT = blurred(RED);

/** Reeds right in front of the camera, too close to be sharp. */
export const REEDS = once(() => {
  const [cv, c] = canvas(90, 90);
  c.scale(0.3, 0.3);
  for (let i = 0; i < 26; i++) { const x = 10 + 230 * hash(i) ** 1.4, h = 110 + 180 * hash(i + 30), lean = 20 + 60 * hash(i + 60); c.fillStyle = i % 4 ? '#0b2530' : '#15404a'; c.fill(tube([[x, 304, 5], [x + lean * 0.2, 304 - h * 0.5, 4], [x + lean * 0.7, 304 - h * 0.86, 2.4], [x + lean * 1.3, 304 - h, 0.4]], 5)); }
  const [big, d] = canvas(300, 300); d.imageSmoothingQuality = 'high'; d.drawImage(cv, 0, 0, 300, 300);
  return big;
});

// ---------- water ----------

/** One ring on it. */
export const ring = (c: Ctx, x: number, y: number, r: number, a: number, w = 1.6, light = '#f1fff6', dark = 'rgba(12,44,58,0.7)', squash = 0.17) => { if (r <= 0 || a <= 0) return; const was = c.globalAlpha; c.globalAlpha = was * Math.min(1, a); wave(c, x, y + w * 0.9, r, w, dark, squash); wave(c, x, y, r, w, light, squash); c.globalAlpha = was; };
/** Rings running outward, `age` seconds after whatever made them. */
export const rings = (c: Ctx, x: number, y: number, age: number, far = 120, n = 3, a = 0.9, slow = 1.7, light?: string, dark?: string) => { for (let i = 0; i < n; i++) { const q = (age - i * 0.17) / slow; if (q > 0 && q < 1) ring(c, x, y, far * out(q) * (1 - i * 0.12), a * (1 - q) ** 1.3 * (1 - i * 0.2), 0.6 + 2 * (1 - q), light, dark); } };
export const WET = ['#1d5566', '#8fcac6', '#f3fff9'] as const;
/** Water thrown up at (x, y), `w` wide: `k` 0..1 from the blow until the last drop is back. `lean` is where it goes, `high` how high. */
export function splash(c: Ctx, x: number, y: number, w: number, k: number, seed: number, lean = 0, colors: readonly string[] = WET, high = 1) {
  if (k <= 0 || k >= 1) return;
  const up = Math.sin(Math.PI * Math.min(1, 0.2 + k * 0.84)), thin = clamp((1 - k) * 1.5) ** 0.6, was = c.globalAlpha, N = 5;
  for (const [i, color] of colors.entries()) { // a crown: it rises in points, hollow between them, and falls outward
    const m = [1, 0.8, 0.42][i], tall = w * high * up * [1, 0.86, 0.62][i], half = w * 0.42 * m * (1 + 0.35 * k), ox = x + [0, 0.015, -0.05][i] * w;
    const foot = (j: number): [number, number] => { const q = (j / N) * 2 - 1; return [ox + q * half + lean * tall * 0.12, y - tall * 0.24 * (1 - q * q) * (1 - 0.6 * k)]; };
    c.fillStyle = color; c.beginPath(); c.moveTo(ox - half * 1.25, y + 2);
    for (let j = 0; j < N; j++) {
      const q = ((j + 0.5) / N) * 2 - 1, [ax, ay] = foot(j), [bx, by] = foot(j + 1), h = tall * (0.42 + 0.62 * hash(seed + j * 3)) * (1 - 0.35 * q * q), tx = ox + q * half * (1 + 0.75 * k) + lean * h * 0.9 + (hash(seed + j * 5) - 0.5) * w * 0.1, ty = y - h, mx = (ax + bx) / 2 + lean * h * 0.2;
      if (j === 0) c.quadraticCurveTo(lerp(ax, mx, 0.35), lerp(y, ty, 0.34), tx - w * 0.016, ty); else c.quadraticCurveTo(lerp(ax, mx, 0.42) + (tx - mx) * 0.3, lerp(ay, ty, 0.48), tx - w * 0.016, ty);
      c.arc(tx, ty, w * 0.018 * thin, Math.PI, 0); c.quadraticCurveTo(lerp(bx, mx, 0.42) + (tx - mx) * 0.3, lerp(by, ty, 0.48), bx, by);
    }
    c.lineTo(ox + half * 1.25, y + 2); c.quadraticCurveTo(ox, y + w * 0.075 * m, ox - half * 1.25, y + 2); c.fill();
  }
  for (let i = 0; i < 18; i++) { // and what comes off it
    const a = -Math.PI / 2 + (hash(seed + i * 7) - 0.5) * 2 + lean * 0.9, d = w * high * (0.7 + 0.9 * hash(seed + i * 11)) * out(k * 1.25), r = (0.012 + 0.03 * hash(seed + i * 13) ** 2) * w * thin, px = x + Math.cos(a) * d, py = Math.min(y + 2, y + Math.sin(a) * d + w * 1.4 * k * k);
    for (const [color, m] of [[colors[0], 1.5], [colors[i % 3 ? 2 : 1], 1]] as const) { c.fillStyle = color; c.beginPath(); c.ellipse(px, py, r * m, r * m * 1.3, 0, 0, TAU); c.fill(); }
  }
  c.globalAlpha = was * clamp((1 - k) * 2); ring(c, x, y + 2, w * (0.4 + 0.9 * out(k)), 0.9, 2.2 * thin + 0.4, colors[2], colors[0]); c.globalAlpha = was;
}
/** One drop, falling. */
export const bead = (c: Ctx, x: number, y: number, r: number, color: string = WET[2]) => { c.fillStyle = color; poly(c, [x - r * 0.62, y - r * 0.5], [x, y - r * 2.6], [x + r * 0.62, y - r * 0.5]); c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };

const pool = once(() => canvas(W * RES, H * RES));
/** Whatever `draw` paints above the water, upside down in it. `y` is the surface, `stir` how far it is from being still, `deep` how far down it goes. */
export function mirror(c: Ctx, y: number, t: number, stir: number, draw: (c: Ctx) => void, { a = 0.55, band = 3, deep = H + 40 - y, fade = 0.0034 } = {}) {
  const [cv, q] = pool(), was = c.globalAlpha;
  q.setTransform(1, 0, 0, 1, 0, 0); q.globalAlpha = 1; q.clearRect(0, 0, cv.width, cv.height); q.setTransform(RES, 0, 0, RES, 0, 0);
  q.save(); draw(q); q.restore();
  c.save(); c.translate(0, 2 * y); c.scale(1, -1);
  for (let j = 0; y - (j + 1) * band > 0 && j * band < deep; j++) { const far = 0.3 + j * band * 0.008; c.globalAlpha = was * a * clamp(1.15 - j * band * fade); c.drawImage(cv, 0, (y - (j + 1) * band) * RES, W * RES, band * RES, stir * far * (Math.sin(j * band * 0.075 - t * 7) + (stir > 4 ? 0.12 : 0.4) * Math.sin(j * band * 0.27 - t * 4)), y - (j + 1) * band - 0.2, W, band + 0.4); }
  c.restore();
}
