// Blossom: a garden by a pond on a mild spring morning. Everything is about equally bright, so nothing glares and little flickers when the
// camera moves. Black lines only where somebody can stand.
import { STAGES } from '../sim/stages';
import { clamp, field, rolls, texture } from './downpour';
import { cumulus, jungle } from './lagoon';
import { canvas, CHEER_FRAMES, darken, dot, hash, INK, inked, level, once, poly, TAU, type Ctx, type Theme, type View } from './paint';
import { lighten } from './tropics';

const BANK = 404; // where the far bank meets the water
const PINKS = ['#d98ba0', '#e0a5b2', '#e4bec2'], CREAMS = ['#d5aaa6', '#dec1ba', '#e4d6ce'], GREENS = ['#6fa677', '#8bba7e', '#aecb8a'];
const BARK = '#7b585c';

// ---------- the sky and the hills ----------

const CLOUD = ['#79adc6', '#acc8d3', '#a0c2d1', '#bbd0d5', '#d3dad6', '#e1ddcd', '122,177,201'];
const CLOUDS: [img: () => HTMLCanvasElement, w: number, h: number][] = [[cumulus(4, 460, 190, CLOUD), 460, 190], [cumulus(9, 340, 120, CLOUD), 340, 120], [cumulus(23, 240, 70, CLOUD), 240, 70]];
const heap = (c: Ctx, n: number, x: number, foot: number, s = 1) => { const [img, w, h] = CLOUDS[n]; c.drawImage(img(), x - (w * s) / 2, foot - h * 0.86 * s, w * s, h * s); };

/** A row of hills, each with its lit side to the right and a little old snow on the high ones. */
function range(on: Ctx, v: View, gap: number, high: number, seed: number, [base, lit, low, snow]: string[], line: string) {
  const n = Math.ceil(v.hw / gap) + 1;
  for (let i = -n; i <= n; i++) {
    const x = i * gap + gap * 0.5 * (hash(i + seed) - 0.5), h = high * (0.55 + 0.45 * hash(i * 3 + seed)), w = gap * (0.95 + 0.3 * hash(i + seed + 9)), top = BANK - h;
    const slope = (way: number, k: number): [number, number] => [x + way * w * k ** 1.15, top + h * k + 5 * (hash(i * 7 + k * 19 + way + seed) - 0.5) * Math.min(1, k * 5)];
    const side = [0, 1, 2, 3, 4, 5, 6, 7].map((j) => j / 7);
    inked(on, 1.6, (c) => { c.fillStyle = base; poly(c, ...side.map((k) => slope(-1, k)), ...side.slice().reverse().map((k) => slope(1, k))); }, line);
    on.save();
    on.beginPath(); for (const p of [...side.map((k) => slope(-1, k)), ...side.slice().reverse().map((k) => slope(1, k))]) on.lineTo(...p); on.clip();
    on.fillStyle = lit; poly(on, [x, top], [x + w * 0.1, top + h * 0.3], [x - w * 0.02, top + h * 0.52], [x + w * 0.16, top + h * 0.8], [x + w * 0.1, BANK], [x + w * 1.2, BANK], [x + w * 0.5, top]);
    on.fillStyle = low; poly(on, [x - w * 0.16, top + h * 0.2], [x - w * 0.1, top + h * 0.46], [x - w * 0.24, top + h * 0.66], [x - w * 0.2, BANK], [x - w * 1.1, BANK], [x - w * 0.6, top]);
    if (snow && h > high * 0.7) { on.fillStyle = snow; poly(on, [x - w * 0.5, top - 6], [x + w * 0.5, top - 6], [x + w * 0.34, top + h * 0.3], [x + w * 0.16, top + h * 0.2], [x + w * 0.05, top + h * 0.32], [x - w * 0.07, top + h * 0.21], [x - w * 0.2, top + h * 0.3]); }
    on.restore();
  }
}
/** Mist the way it is painted on a screen: a few long flat strips. */
function mist(c: Ctx, v: View, y: number, n: number, seed: number, color: string) {
  c.fillStyle = color;
  for (let i = 0; i < n; i++) { const w = 220 + 300 * hash(seed + i), x = (hash(seed + i * 2.7) * 2 - 1) * v.hw, h = 7 + 9 * hash(seed + i * 5); c.beginPath(); c.roundRect(x - w / 2, y + (hash(seed + i * 3.3) - 0.5) * 34, w, h, h / 2); c.fill(); }
}

// ---------- the far bank ----------

/** A tree as a ball of flowers or leaves on a short trunk; `s` is about 1 for 60 units of height. */
function tree(c: Ctx, x: number, y: number, s: number, tones: string[], line: string, seed: number) {
  c.strokeStyle = BARK; c.lineCap = 'round'; c.lineWidth = 4.4 * s; c.beginPath(); c.moveTo(x, y + 2); c.lineTo(x, y - 24 * s); c.lineWidth = 3 * s; c.moveTo(x, y - 14 * s); c.lineTo(x - 9 * s, y - 27 * s); c.moveTo(x, y - 16 * s); c.lineTo(x + 9 * s, y - 28 * s); c.stroke();
  jungle(c, Array.from({ length: 9 }, (_, i) => { const a = (i / 9) * TAU + seed; return i ? [x + Math.cos(a) * 17 * s, y - 40 * s + Math.sin(a) * 11 * s, (10 + 4 * hash(seed + i)) * s] : [x, y - 42 * s, 17 * s]; }), tones, line, 1.4, tones === PINKS || tones === CREAMS);
}
function willow(on: Ctx, x: number, y: number, s: number) {
  inked(on, 1.4, (c) => { c.fillStyle = BARK; poly(c, [x - 5 * s, y], [x - 3 * s, y - 60 * s], [x + 4 * s, y - 60 * s], [x + 6 * s, y]); }, '#5e4450');
  jungle(on, [[x, y - 92 * s, 24 * s], [x - 26 * s, y - 84 * s, 18 * s], [x + 27 * s, y - 85 * s, 19 * s], [x - 11 * s, y - 102 * s, 16 * s]], GREENS, '#57906d', 1.4);
  for (let i = 0; i < 26; i++) { // what hangs down
    const k = i / 25, dx = (k * 2 - 1) * 45 * s, l = (52 + 26 * hash(i + 3)) * s * (0.75 + 0.5 * Math.abs(k * 2 - 1)), y0 = y - (96 - 26 * Math.abs(k * 2 - 1) ** 2) * s;
    for (const [color, w] of [['#57906d', 5.2], [GREENS[i % 3], 3]] as const) { on.strokeStyle = color; on.lineWidth = w * s; on.lineCap = 'round'; on.beginPath(); on.moveTo(x + dx * 0.8, y0); on.quadraticCurveTo(x + dx * 1.16, y0 + l * 0.4, x + dx * 1.12, y0 + l); on.stroke(); }
  }
}
/** A round pavilion to sit in when it is too warm. */
function pavilion(on: Ctx, x: number, y: number, s: number) {
  const line = '#71848f';
  on.save(); on.translate(x, y); on.scale(s, s);
  inked(on, 1.5, (c) => { c.fillStyle = '#c2bbac'; c.fillRect(-52, -7, 104, 9); c.fillStyle = '#d3cbb9'; c.fillRect(-46, -13, 92, 7); }, line);
  on.fillStyle = 'rgba(103,139,139,0.32)'; on.fillRect(-38, -62, 76, 49);
  inked(on, 1.4, (c) => { c.fillStyle = '#dad2c2'; for (const px of [-40, -21, 0, 21, 40]) c.fillRect(px - 2.6, -62, 5.2, 50); c.fillRect(-42, -29, 28, 3); c.fillRect(14, -29, 28, 3); for (let i = -38; i < 40; i += 5) if (Math.abs(i) > 14) c.fillRect(i, -27, 1.6, 14); }, line);
  inked(on, 1.6, (c) => { c.fillStyle = '#d3cbb9'; c.fillRect(-48, -68, 96, 7); c.fillStyle = '#75aca3'; c.beginPath(); c.moveTo(-54, -67); c.quadraticCurveTo(-30, -76, -20, -98); c.quadraticCurveTo(0, -108, 20, -98); c.quadraticCurveTo(30, -76, 54, -67); c.fill(); c.fillRect(-1.6, -118, 3.2, 14); dot(c, 0, -119, 3.6); }, '#4d8280');
  on.fillStyle = '#8fbdb0'; on.beginPath(); on.moveTo(2, -103); on.quadraticCurveTo(14, -101, 18, -96); on.quadraticCurveTo(28, -76, 46, -68); on.lineTo(18, -68); on.quadraticCurveTo(10, -84, 2, -103); on.fill();
  on.strokeStyle = '#59948f'; on.lineWidth = 1.4; on.beginPath(); for (const q of [-34, -13, 13, 34]) { on.moveTo(q * 0.2, -104); on.quadraticCurveTo(q * 0.55, -88, q, -68); } on.stroke();
  on.restore();
}
/** A footbridge from (x, y), `w` long. */
function bridge(on: Ctx, x: number, y: number, w: number) {
  const at = (k: number, up = 0): [number, number] => [x + w * k, y - 34 * 4 * k * (1 - k) * 0.72 - up], n = 24;
  const strip = (c: Ctx, up: number, thick: number) => { c.beginPath(); for (let i = 0; i <= n; i++) c.lineTo(...at(i / n, up)); for (let i = n; i >= 0; i--) c.lineTo(...at(i / n, up - thick)); c.fill(); };
  inked(on, 1.5, (c) => { c.fillStyle = '#c98674'; for (let i = 0; i <= 10; i++) { const [a, b] = at(i / 10); c.fillRect(a - 1.7, b - 22, 3.4, 22); } c.fillStyle = '#d79c88'; strip(c, 23, 4); strip(c, 13, 2.6); }, '#9f5d59');
  inked(on, 1.6, (c) => { c.fillStyle = '#cf8f7c'; strip(c, 0, 8); }, '#9f5d59');
  on.fillStyle = '#ddac97'; strip(on, 0, 2.4);
}
/** Everything that stands on the far bank and is mirrored in the pond. */
function shore(c: Ctx, hw: number) {
  for (let x = -hw, i = 0; x < hw; i++) { tree(c, x, BANK - 11, 0.62 + 0.3 * hash(i + 5), GREENS.map((g) => lighten(g, 0.12)), '#6b997f', i); x += 24 + 16 * hash(i + 2); }
  for (const [x, s, n] of [[-600, 1.25, 1], [-512, 1.05, 0], [-430, 1.4, 0], [-342, 1.1, 1], [-128, 1.2, 0], [-54, 0.98, 1], [218, 1.12, 0], [560, 1.3, 0], [640, 1.1, 1], [742, 1.4, 0], [-720, 1.3, 0], [-830, 1.15, 1], [860, 1.2, 1], [980, 1.3, 0], [-960, 1.4, 0]]) if (Math.abs(x) < hw) tree(c, x, BANK - 7, s, n ? CREAMS : PINKS, n ? '#b8888a' : '#b36782', x);
  willow(c, 108, BANK - 5, 0.98);
  pavilion(c, -238, BANK - 5, 0.92);
  inked(c, 1.5, (c) => { c.fillStyle = '#90ba77'; c.beginPath(); c.moveTo(-hw - 5, BANK + 1); for (let x = -hw; x <= 300; x += 10) c.lineTo(x, BANK - 9 - 3 * Math.sin(x * 0.03) - 2 * hash(x)); c.quadraticCurveTo(318, BANK - 6, 326, BANK + 1); c.fill(); c.beginPath(); c.moveTo(468, BANK + 1); c.quadraticCurveTo(478, BANK - 8, 500, BANK - 10); for (let x = 510; x <= hw + 10; x += 10) c.lineTo(x, BANK - 9 - 3 * Math.sin(x * 0.03) - 2 * hash(x)); c.lineTo(hw + 5, BANK + 1); c.fill(); }, '#679772');
  bridge(c, 300, BANK - 6, 196);
  c.fillStyle = '#b3ce92'; for (let x = -hw; x < hw; x += 9) if (x < 312 || x > 486) c.fillRect(x, BANK - 7 - 3 * Math.sin(x * 0.03), 5, 1.6);
  for (let i = 0; i < hw / 4; i++) { const x = (hash(i + 40) * 2 - 1) * hw; if (x > 308 && x < 490) continue; c.fillStyle = ['#e4d9c9', '#e09cad', '#ddc171'][i % 3]; dot(c, x, BANK - 3 - 5 * hash(i + 70), 1.5); }
}

// ---------- the pond ----------

const WATER: [number, number, number][] = [[161, 199, 194], [147, 193, 190], [134, 187, 186], [123, 181, 183], [113, 174, 180]];
/** Five calm tones in long bays, lighter far out. Repeats sideways. */
const pond = once(() => {
  const [w, h] = [1024, 400], d = field(w, h, 3, 6), e = field(w, h, 7, 6);
  return texture(w, h, (x, y) => { const k = y / h; return [...WATER[Math.max(0, Math.min(4, Math.floor(k * 3.4 + (d[y * w + x] - 0.5) * 3.4 + (e[y * w + x] - 0.5) * 1.6 + 0.6)))], 255] as [number, number, number, number]; }, 0);
});
function pad(on: Ctx, x: number, y: number, r: number, a: number, bloom: boolean) {
  const leaf = (c: Ctx, k: number, dy: number) => { c.beginPath(); c.ellipse(x, y + dy, r * k, r * 0.36 * k, 0, a + 0.3, a + TAU - 0.3); c.lineTo(x, y + dy); c.fill(); };
  on.fillStyle = 'rgba(45,124,136,0.3)'; leaf(on, 1.04, r * 0.1);
  inked(on, 1.3, (c) => { c.fillStyle = '#7ab070'; leaf(c, 1, 0); }, '#55916c');
  on.fillStyle = '#97c17c'; leaf(on, 0.72, -r * 0.03);
  if (!bloom) return;
  inked(on, 1.2, (c) => { for (const [k, color] of [[1, '#df9fb1'], [0.6, '#e4c8c9']] as const) { c.fillStyle = color; for (let i = -2; i <= 2; i++) { c.beginPath(); c.ellipse(x + i * r * 0.15 * k, y - r * 0.2, r * 0.13, r * 0.3 * k, i * 0.42, 0, TAU); c.fill(); } } }, '#b36782');
  on.fillStyle = '#dfbb4b'; dot(on, x, y - r * 0.16, r * 0.09);
}
const PADS = Array.from({ length: 54 }, (_, i) => { const k = hash(i + 11), g = i % 9, x = [-520, -350, -160, 30, 210, 390, 560, 760, -740][g] + (hash(i + 21) - 0.5) * 150, y = 446 + 34 * (g % 3) + 44 * k; return [x, y, 7 + (y - 430) * 0.12 + 4 * hash(i + 31), hash(i + 41) * TAU, i % 7 === 3] as const; }).sort((a, b) => a[1] - b[1]);

const duck = (young: boolean) => once(() => {
  const [cv, c] = canvas(144, 112), [body, low, line] = young ? ['#dfc777', '#d5b359', '#a98a45'] : ['#e1dbcd', '#c9c2b3', '#888482'];
  c.scale(2, 2); c.translate(34, 40);
  inked(c, 1.5, (c) => {
    c.fillStyle = '#e19848'; c.beginPath(); c.moveTo(24, -20); c.quadraticCurveTo(33, -20, 32, -16); c.lineTo(23, -15); c.fill();
    c.fillStyle = body; c.beginPath(); c.moveTo(-26, -11); c.quadraticCurveTo(-20, -8, -12, -11); c.quadraticCurveTo(4, -15, 11, -10); c.quadraticCurveTo(8, -18, 11, -23); c.quadraticCurveTo(17, -31, 24, -24); c.quadraticCurveTo(27, -16, 20, -10); c.quadraticCurveTo(24, 4, 8, 6); c.lineTo(-12, 6); c.quadraticCurveTo(-25, 3, -26, -11); c.fill();
  }, line);
  c.fillStyle = low; c.beginPath(); c.moveTo(-18, -4); c.quadraticCurveTo(-4, -12, 8, -6); c.quadraticCurveTo(2, 3, -10, 2); c.quadraticCurveTo(-16, 1, -18, -4); c.fill();
  c.fillStyle = '#4c4352'; dot(c, 20, -21.5, 1.5);
  return cv;
});
const DUCKS = [duck(false), duck(true)];

// ---------- near the water ----------

/** Where the near banks begin, on either side. */
const near = (x: number) => 494 - 34 * clamp((Math.abs(x) - 470) / 190) - 4 * Math.sin(x * 0.02);
function tuft(on: Ctx, x: number, y: number, n: number, l: number, seed: number, tones = ['#75ac65', '#9ec374'], line = '#55916c') {
  inked(on, 1.2, (c) => { for (let i = 0; i < n; i++) { const a = -Math.PI / 2 + (i / Math.max(1, n - 1) - 0.5) * 1.5, q = l * (0.7 + 0.5 * hash(seed + i)), b = x + i * 1.6 - n * 0.8; c.fillStyle = tones[i % 3 ? 0 : 1]; c.beginPath(); c.moveTo(b - 1.7, y); c.quadraticCurveTo(b + Math.cos(a) * q * 0.2, y - q * 0.6, x + Math.cos(a) * q, y + Math.sin(a) * q); c.quadraticCurveTo(b + Math.cos(a) * q * 0.4 + 2, y - q * 0.4, b + 1.7, y); c.fill(); } }, line);
}
function iris(on: Ctx, x: number, y: number, h: number, color: string) {
  on.strokeStyle = '#679f67'; on.lineWidth = 2.4; on.lineCap = 'round'; on.beginPath(); on.moveTo(x, y); on.quadraticCurveTo(x + 3, y - h * 0.5, x, y - h); on.stroke();
  inked(on, 1.2, (c) => { c.fillStyle = color; for (const [dx, dy, a] of [[-4.5, 2, 0.9], [4.5, 2, -0.9], [0, -4, 0]]) { c.beginPath(); c.ellipse(x + dx, y - h + dy, 3.6, 7, a, 0, TAU); c.fill(); } }, darken(color, 0.68));
  on.fillStyle = '#ddc171'; dot(on, x, y - h + 1, 1.8);
}
/** One flower of the cherry trees, 20 across. */
const flower = (tone: string, line: string) => once(() => {
  const [cv, c] = canvas(48, 48);
  c.scale(2, 2); c.translate(12, 12);
  inked(c, 0.9, (c) => { c.fillStyle = tone; for (let i = 0; i < 5; i++) { c.save(); c.rotate((i / 5) * TAU); c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(-6, -4, -5, -10, -1.4, -9.6); c.lineTo(0, -8.2); c.lineTo(1.4, -9.6); c.bezierCurveTo(5, -10, 6, -4, 0, 0); c.fill(); c.restore(); } }, line);
  c.fillStyle = '#d77491'; dot(c, 0, 0, 2); c.fillStyle = '#e0c881'; for (let i = 0; i < 5; i++) dot(c, 3.4 * Math.cos(i * 1.26 + 0.6), 3.4 * Math.sin(i * 1.26 + 0.6), 0.8);
  return cv;
});
const FLOWERS = [flower('#e4c3c7', '#cc7f97'), flower('#e2abb7', '#c46d8b'), flower('#e6d9d2', '#cb8f95')];
const bloom = (c: Ctx, x: number, y: number, r: number, n: number) => { c.save(); c.translate(x, y); c.rotate(x * 1.7 + y); c.drawImage(FLOWERS[((n % 3) + 3) % 3](), -r / 2, -r / 2, r, r); c.restore(); };
/** A limb of a tree from (x, y) to (x2, y2), getting thinner. */
function limb(on: Ctx, x: number, y: number, x2: number, y2: number, w: number, w2: number, bow: number, ink = '#5d3f49') {
  const l = Math.hypot(x2 - x, y2 - y), nx = -(y2 - y) / l, ny = (x2 - x) / l, mx = (x + x2) / 2 + nx * bow, my = (y + y2) / 2 + ny * bow, m = (w + w2) / 2;
  const strip = (c: Ctx, a: number, b: number) => { c.beginPath(); c.moveTo(x + nx * w * a, y + ny * w * a); c.quadraticCurveTo(mx + nx * m * a, my + ny * m * a, x2 + nx * w2 * a, y2 + ny * w2 * a); c.lineTo(x2 + nx * w2 * b, y2 + ny * w2 * b); c.quadraticCurveTo(mx + nx * m * b, my + ny * m * b, x + nx * w * b, y + ny * w * b); c.fill(); };
  inked(on, 2, (c) => { c.fillStyle = '#96736f'; strip(c, -0.5, 0.5); }, ink);
  on.fillStyle = '#ad8b82'; strip(on, 0.06, 0.4); on.fillStyle = '#815e60'; strip(on, -0.46, -0.22);
}

const petal = once(() => { const [cv, c] = canvas(24, 24); inked(c, 1, (c) => { c.fillStyle = '#e2b1bc'; c.beginPath(); c.moveTo(3, 13); c.quadraticCurveTo(7, 3, 21, 7); c.quadraticCurveTo(19, 20, 3, 13); c.fill(); }, '#cc7f97'); return cv; });
/** Petals on their way down, `n` of them, slowly. */
function petals(c: Ctx, n: number, t: number, x0: number, w: number, top: number, h: number, seed: number) {
  for (let i = 0; i < n; i++) {
    const k = t * 0.0011 * (0.8 + 0.5 * hash(i + seed)) + hash(i + seed + 4), q = k % 1, a = t * 0.014 * (0.6 + hash(i + 6)) + i, s = 8 + 5 * hash(i + seed + 8);
    c.save(); c.globalAlpha = Math.min(1, q * 8, (1 - q) * 8);
    c.translate(x0 + hash(i + seed + Math.floor(k) * 3) * w - 60 * q + 20 * Math.sin(k * 8 + i), top + h * q); c.rotate(a); c.scale(1, 0.4 + 0.6 * Math.abs(Math.sin(a * 0.8 + i)));
    c.drawImage(petal(), -s / 2, -s / 2, s, s); c.restore();
  }
}

export const BLOSSOM: Theme = {
  sky: ['#80bbd3', '#97c6d3', '#b5d0cc', '#d6d4c0', '#decbbb'],
  layers: [
    { depth: 0.012,
      paint: level((c) => {
        c.fillStyle = '#e2d9bb'; c.globalAlpha = 0.45; dot(c, 330, 150, 104); c.globalAlpha = 0.6; dot(c, 330, 150, 74); c.globalAlpha = 1; dot(c, 330, 150, 50); // a mild sun you can look into
        for (const [n, x, y, s] of [[0, -420, 300, 1.05], [1, 560, 306, 1.15], [2, 60, 290, 1], [1, -900, 306, 1.2], [0, 980, 312, 1]]) heap(c, n, x, y, s);
      }),
      live: level((c, v) => { for (let i = 0; i < 4; i++) { const span = v.hw * 2 + 600; heap(c, [1, 2, 0, 2][i], ((hash(i + 3) * span + v.t * (0.04 + 0.02 * i)) % span) - span / 2, [130, 84, 196, 168][i], [0.8, 0.9, 0.6, 0.7][i]); } }) },
    { depth: 0.026,
      paint: level((c, v) => {
        range(c, v, 250, 214, 5, ['#9ab4c8', '#abc0ca', '#8ca9c0', '#cbd4d2'], '#7d9fb9');
        mist(c, v, 306, 9, 3, 'rgba(205,214,205,0.7)');
        range(c, v, 170, 112, 31, ['#90b7ab', '#a4c3ab', '#82aca4', ''], '#709e95');
        mist(c, v, 362, 11, 8, 'rgba(211,216,200,0.75)');
      }) },
    { depth: 0.045,
      paint: level((c, v) => {
        for (let x = -v.hw; x < v.hw; x += 1000) c.drawImage(pond(), x, BANK, 1001, v.floor - BANK);
        const [k, up, w] = [1.5, 190, v.hw * 2], [cv, s] = canvas(w * k, (up + 4) * k);
        s.scale(k, k); s.translate(v.hw, up - BANK); shore(s, v.hw);
        // The bank stands on its head in the water, in strips that slide apart farther down.
        for (let i = 0; i < 46; i++) { c.globalAlpha = 0.62 * (1 - i / 46); c.drawImage(cv, 0, (up - 3 - i * 3.6) * k, w * k, 3.6 * k, -v.hw + Math.sin(i * 1.9) * (0.6 + i * 0.09), BANK + 1 + i * 2.9, w, 3); }
        c.globalAlpha = 1;
        c.fillStyle = 'rgba(72,142,147,0.55)'; c.fillRect(-v.hw, BANK, w, 2.4);
        c.drawImage(cv, -v.hw, BANK - up, w, up + 4);
        c.fillStyle = 'rgba(213,222,213,0.6)'; for (let i = 0; i < 60; i++) { const y = BANK + 14 + 210 * hash(i + 2) ** 1.4, l = 12 + 52 * hash(i + 5); c.beginPath(); c.roundRect((hash(i + 8) * 2 - 1) * v.hw, y, l, 1.6, 0.8); c.fill(); }
        for (const p of PADS) pad(c, ...p);
      }),
      live: level((c, v) => {
        // A duck and her three, there and back again. When somebody is knocked out they stretch and flap.
        const go = v.t * 0.0016, way = Math.cos(go) < 0 ? -1 : 1, up = v.cheer > 0 ? Math.abs(Math.sin(v.t * 0.12)) * 5 * Math.min(1, v.cheer / 40) : 0;
        for (let i = 3; i >= 0; i--) {
          const x = -40 + 300 * Math.sin(go - way * i * 0.1 * (i ? 1 : 0)) - (i ? way * 10 : 0), y = 436 + i * 1.5, s = i ? 0.42 : 0.68;
          c.strokeStyle = 'rgba(213,222,213,0.75)'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(x + way * 18 * s, y + 3); c.lineTo(x - way * 34 * s, y + 9 * s); c.stroke();
          c.save(); c.translate(x, y - up * (i % 2 ? 0.6 : 1) + 0.7 * Math.sin(v.t * 0.04 + i)); c.scale(way * s, s); c.drawImage(DUCKS[i ? 1 : 0](), -34, -40, 72, 56); c.restore();
        }
      }) },
    { depth: 0.085,
      paint: level((c, v) => {
        for (const way of [-1, 1]) {
          const from = 486;
          inked(c, 1.8, (c) => { c.fillStyle = '#b7a78b'; c.beginPath(); c.moveTo(way * (from - 14), v.floor + 9); for (let x = from; x <= v.hw + 20; x += 12) c.lineTo(way * x, near(way * x) + 9 + 120 * (1 - clamp((x - from) / 60)) ** 3); c.lineTo(way * (v.hw + 20), v.floor + 9); c.fill(); c.fillStyle = '#84b46d'; c.beginPath(); c.moveTo(way * (from + 2), v.floor); for (let x = from + 14; x <= v.hw + 20; x += 12) c.lineTo(way * x, near(way * x) + 104 * (1 - clamp((x - from - 14) / 60)) ** 3); c.lineTo(way * (v.hw + 20), v.floor); c.fill(); }, '#6b946a');
          for (let i = 0; i < 40; i++) { const x = from + 50 + hash(i + 3) * (v.hw - from), y = near(way * x) + 16 + 190 * hash(i + 13); c.fillStyle = i % 2 ? '#98c07b' : '#75a865'; c.beginPath(); c.roundRect(way * x - 24, y, 30 + 50 * hash(i + 23), 5 + 4 * hash(i + 33), 4); c.fill(); }
          for (let i = 0; i < 46; i++) { const x = from + 34 + hash(i + 53) * (v.hw - from), y = near(way * x) + 14 + 180 * hash(i + 63); c.fillStyle = ['#e4d9c9', '#e0a9b7', '#ddc171'][i % 3]; dot(c, way * x, y, 2.4); c.fillStyle = '#d8a032'; dot(c, way * x, y, 0.9); }
          for (let i = 0; i < 9; i++) { const x = way * (from + 24 + i * 13 + 6 * hash(i)); tuft(c, x, near(x) + 16 + 9 * hash(i + 4), 6, 34 + 16 * hash(i + 2), i); if (i % 2) iris(c, x + 5, near(x) + 14, 38 + 14 * hash(i + 7), i % 4 === 1 ? '#b19ad0' : '#ddbf7a'); }
        }
        rowboat(c, 520, 600);
        // A bough of the next tree reaches into the picture.
        limb(c, v.hw + 30, 40, 470, 118, 26, 6, -26, '#6c4a55'); limb(c, 640, 82, 520, 168, 9, 3, 12, '#6c4a55'); limb(c, 700, 74, 640, 190, 9, 3, 14, '#6c4a55');
        for (const [x, y, r] of [[476, 116, 26], [520, 104, 30], [566, 92, 26], [604, 106, 28], [650, 74, 34], [700, 88, 30], [760, 60, 38], [526, 166, 22], [560, 146, 18], [642, 190, 22], [656, 156, 20], [820, 72, 40], [890, 56, 44], [980, 60, 46]]) {
          jungle(c, [0, 1, 2, 3, 4].map((i) => [x + r * 0.6 * Math.cos(i * 1.26 + x), y + r * 0.5 * Math.sin(i * 1.26 + x), r * 0.62]), PINKS, '#b96d88', 1.6, true);
          for (let i = 0; i < 7; i++) bloom(c, x + r * 1.1 * (hash(x + i) * 2 - 1), y + r * 0.95 * (hash(y + i * 3) * 2 - 1), 13 + 6 * hash(i + x), i);
        }
      }),
      live: level((c, v) => { petals(c, 7, v.t, -v.hw, v.hw * 2, 90, 520, 3); if (v.cheer > 0) { c.globalAlpha = 1; const k = 1 - v.cheer / CHEER_FRAMES; for (let i = 0; i < 26; i++) { const q = k * 1.25 - 0.25 * hash(i + 2); if (q <= 0 || q >= 1) continue; c.save(); c.translate((hash(i + 6) * 2 - 1) * v.hw * 0.95 + 26 * Math.sin(q * 6 + i), -20 + 620 * q); c.rotate(q * 5 + i); c.drawImage(petal(), -6, -6, 12, 12); c.restore(); } } }) },
  ],
};
/** Somebody's rowing boat, pulled up between the reeds. */
function rowboat(on: Ctx, x: number, y: number) {
  on.save(); on.translate(x, y); on.rotate(-0.05);
  on.fillStyle = 'rgba(45,124,136,0.3)'; on.beginPath(); on.ellipse(0, 24, 84, 8, 0, 0, TAU); on.fill();
  inked(on, 1.8, (c) => { c.fillStyle = '#bd8d66'; c.beginPath(); c.moveTo(-72, -13); c.lineTo(76, -17); c.lineTo(70, -3); c.lineTo(-66, -2); c.fill(); c.fillStyle = '#85aabc'; c.beginPath(); c.moveTo(-84, -16); c.quadraticCurveTo(0, 6, 88, -22); c.quadraticCurveTo(76, 14, 46, 22); c.lineTo(-50, 22); c.quadraticCurveTo(-76, 12, -84, -16); c.fill(); }, '#597789');
  on.fillStyle = '#dad2c2'; on.beginPath(); on.moveTo(-81, -10); on.quadraticCurveTo(0, 12, 85, -16); on.lineTo(82, -8); on.quadraticCurveTo(0, 19, -78, -3); on.fill();
  on.strokeStyle = '#6c92a6'; on.lineWidth = 1.6; on.beginPath(); on.moveTo(-68, 10); on.quadraticCurveTo(0, 22, 72, 4); on.stroke();
  inked(on, 1.5, (c) => { c.strokeStyle = '#ca9e71'; c.lineWidth = 4; c.beginPath(); c.moveTo(-30, -6); c.lineTo(54, -44); c.stroke(); c.fillStyle = '#d4ad7e'; c.beginPath(); c.ellipse(64, -48, 15, 5.5, -0.42, 0, TAU); c.fill(); }, '#89654f');
  on.restore();
}

// ---------- the terrace they fight on ----------

const [GROUND, TOP] = STAGES.find((s) => s.id === 'blossom')!.platforms;
const BOX = { x: -640, y: -470, w: 1240, h: 990 }, FOOT = 326; // the water stands this high at the wall
const STONES = ['#b8aba1', '#aea29e', '#c0b3a4', '#a8a1a1', '#b5a893', '#baa9a4'];
function wall(c: Ctx, x0: number, x1: number, y0: number, y1: number, seed: number) {
  const r = rolls(seed);
  c.fillStyle = '#948880'; c.fillRect(x0, y0, x1 - x0, y1 - y0);
  for (let y = y0, row = 0; y < y1; row++) {
    const h = 25 + 9 * r();
    for (let x = x0 - 40 * r(); x < x1;) {
      const w = 36 + 48 * r(), tone = STONES[Math.floor(r() * STONES.length)], shape = (k: number) => { c.beginPath(); c.roundRect(x + 1.5 + k, y + 1.5 + k, w - 3 - k * 2, h - 3 - k * 2, [9 + 5 * r(), 7, 11, 8]); };
      c.save(); shape(0); c.fillStyle = tone; c.fill(); c.clip();
      c.fillStyle = darken(tone, 0.89); c.beginPath(); c.moveTo(x, y + h * (0.6 + 0.2 * r())); c.quadraticCurveTo(x + w * 0.5, y + h * (0.7 + 0.3 * r()), x + w, y + h * (0.5 + 0.2 * r())); c.lineTo(x + w, y + h); c.lineTo(x, y + h); c.fill();
      c.fillStyle = lighten(tone, 0.3); c.beginPath(); c.roundRect(x + 7, y + 4, w * (0.3 + 0.4 * r()), 3.6, 2); c.fill();
      if (r() < 0.3) { c.fillStyle = darken(tone, 0.8); for (let i = 0; i < 3; i++) dot(c, x + w * r(), y + h * r(), 1.3); }
      if (r() < 0.2) { c.fillStyle = '#8eae71'; const m = x + w * r(); for (let i = 0; i < 5; i++) dot(c, m + i * 5, y + h - 2 - 4 * r(), 4 + 3 * r()); } // moss
      c.restore();
      x += w;
    }
    y += h;
  }
}
/** Bunches of wisteria under the beam. */
function wisteria(on: Ctx, x: number, y: number, l: number, seed: number) {
  inked(on, 1.1, (c) => { for (let i = 0; i < l / 4.4; i++) { const k = (i * 4.4) / l, w = 7.4 * (1 - k) ** 0.7 + 1; c.fillStyle = ['#b29dd2', '#c1b2d9', '#a58fcc'][Math.floor(hash(seed + i) * 3)]; dot(c, x + w * (hash(seed + i * 3) * 2 - 1), y + i * 4.4, 4.2 - 2 * k); dot(c, x + w * (hash(seed + i * 5 + 2) * 2 - 1) * 0.6, y + i * 4.4 + 2, 3.8 - 1.8 * k); } }, '#8571b0');
}
const garden = once(() => {
  const [cv, c] = canvas(BOX.w * 2, BOX.h * 2), L = GROUND.x, R = L + GROUND.w, r = rolls(12);
  c.scale(2, 2); c.translate(-BOX.x, -BOX.y);

  // The wall, and what the water shows of it.
  c.save(); c.beginPath(); for (let y = FOOT; y < 520; y += 9) c.lineTo(L + 5 + 5 * Math.sin(y * 0.7), y); for (let y = 520; y >= FOOT; y -= 9) c.lineTo(R - 5 + 5 * Math.sin(y * 0.6), y); c.clip(); wall(c, L, R, FOOT, 520, 9); c.fillStyle = 'rgba(106,170,177,0.72)'; c.fillRect(L, FOOT, R - L, 200); c.fillStyle = 'rgba(185,211,204,0.5)'; for (let i = 0; i < 26; i++) c.fillRect(L + r() * (GROUND.w - 80), FOOT + 12 + 150 * r(), 30 + 80 * r(), 2); c.restore();
  c.fillStyle = INK; c.fillRect(L - 3, 8, GROUND.w + 6, FOOT - 8);
  c.save(); c.beginPath(); c.rect(L, 8, GROUND.w, FOOT - 8); c.clip(); wall(c, L, R, 8, FOOT, 4);
  c.fillStyle = 'rgba(108,84,119,0.16)'; c.fillRect(L, 0, 46, FOOT); c.fillStyle = 'rgba(66,116,87,0.24)'; c.fillRect(L, 0, GROUND.w, 40); c.fillStyle = 'rgba(74,141,129,0.3)'; c.fillRect(L, FOOT - 22, GROUND.w, 30); c.restore();
  c.fillStyle = 'rgba(217,224,217,0.85)'; for (let i = 0; i < 40; i++) { c.beginPath(); c.ellipse(L - 6 + (i * GROUND.w) / 39 + 6 * r(), FOOT + 1 + 2 * r(), 13 + 6 * r(), 2.6, 0, 0, TAU); c.fill(); }

  // Two round stones with a flower cut into them.
  for (const x of [-236, 236]) {
    inked(c, 2, (c) => { c.fillStyle = '#c3b7a8'; dot(c, x, 138, 47); }, '#847874');
    c.strokeStyle = '#afa296'; c.lineWidth = 3; c.beginPath(); c.arc(x, 138, 39, 0, TAU); c.stroke();
    for (const [color, d] of [['#d8cfbf', 1.8], ['#a6988f', 0]] as const) { c.strokeStyle = color; c.lineWidth = 3.2; c.lineJoin = 'round'; for (let i = 0; i < 5; i++) { c.save(); c.translate(x + d, 138 + d); c.rotate((i / 5) * TAU); c.beginPath(); c.moveTo(0, -6); c.bezierCurveTo(-17, -12, -14, -32, -4, -30); c.lineTo(0, -25); c.lineTo(4, -30); c.bezierCurveTo(14, -32, 17, -12, 0, -6); c.stroke(); c.restore(); } }
    c.fillStyle = '#ba9993'; dot(c, x, 138, 5);
  }

  // The old cherry tree at the left and a young one at the right.
  const crown = (balls: number[][], tones: string[], line: string, n: number) => {
    jungle(c, balls, tones, line, 2, true);
    const all = balls.reduce((a, b) => a + b[2] ** 2, 0);
    balls.forEach(([x, y, q], b) => { for (let i = 0; i < Math.round((n * q * q) / all); i++) { const a = r() * TAU, d = q * Math.sqrt(r()); bloom(c, x + Math.cos(a) * d, y + Math.sin(a) * d, 11 + 7 * r(), b + i); } });
  };
  limb(c, -372, -140, -474, -286, 26, 12, -14); limb(c, -374, -136, -266, -290, 25, 11, 18); limb(c, -300, -246, -206, -270, 11, 5, 8); limb(c, -386, 8, -372, -330, 52, 14, 14);
  for (const [x, y, a] of [[-398, -2, 0.5], [-362, -2, -0.5]]) { c.fillStyle = '#815e60'; c.beginPath(); c.ellipse(x, y, 17, 5, a * 0.3, 0, TAU); c.fill(); } // roots
  c.strokeStyle = '#815e60'; c.lineWidth = 2; c.lineCap = 'round'; c.beginPath(); for (const [x, y] of [[-386, -30], [-378, -62], [-384, -96], [-370, -128]]) { c.moveTo(x - 7, y); c.quadraticCurveTo(x, y + 4, x + 9, y - 1); } c.stroke();
  crown([[-470, -312, 62], [-412, -352, 70], [-340, -368, 74], [-268, -346, 66], [-206, -306, 52], [-520, -270, 46], [-300, -300, 56], [-392, -296, 50], [-168, -272, 32], [-460, -252, 34], [-240, -262, 34]], PINKS, '#b96d88', 170);
  limb(c, 402, -96, 454, -190, 11, 5, -8); limb(c, 404, -104, 356, -196, 11, 5, 8); limb(c, 398, 6, 406, -210, 23, 6, -6);
  crown([[404, -222, 48], [452, -200, 36], [358, -198, 34], [430, -254, 34], [376, -240, 34], [482, -176, 20]], CREAMS, '#be878a', 60);

  // The pergola with a bench under it.
  const tones = ['#d1c2a8', '#dfd6c3', '#baa585'], line = '#857064';
  inked(c, 1.5, (c) => { c.fillStyle = '#c7b79d'; for (const x of [-46, 46]) c.fillRect(x - 3.4, -118, 6.8, 118); c.lineWidth = 2.6; c.strokeStyle = '#c7b79d'; for (let x = -44; x < 44; x += 22) { c.beginPath(); c.moveTo(x, -92); c.lineTo(x + 22, -116); c.moveTo(x, -116); c.lineTo(x + 22, -92); c.stroke(); } c.fillRect(-46, -92, 92, 3.4); }, '#9e8772');
  inked(c, 1.5, (c) => { c.fillStyle = '#85aabc'; for (const x of [-52, 48]) { c.fillRect(x, -48, 4.6, 48); c.fillRect(x - 5, -20, 14, 3); } for (const y of [-47, -39, -31]) c.fillRect(-58, y, 116, 5); c.fillStyle = '#99b8c5'; c.fillRect(-62, -21, 124, 6); }, '#597789');
  for (const x of [-93, 93]) { inked(c, 2, (c) => { c.fillStyle = tones[0]; c.fillRect(x - 6.5, -118, 13, 119); c.fillRect(x - 10, -9, 20, 10); c.beginPath(); c.moveTo(x + (x < 0 ? 6 : -6), -84); c.lineTo(x + (x < 0 ? 34 : -34), -116); c.lineTo(x + (x < 0 ? 22 : -22), -116); c.lineTo(x + (x < 0 ? 6 : -6), -98); c.fill(); }, line); c.fillStyle = tones[1]; c.fillRect(x - 1, -117, 5, 108); c.fillStyle = tones[2]; c.fillRect(x - 6.5, -117, 3, 108); }
  for (const [x, l] of [[-106, 40], [-82, 30], [-64, 20], [-46, 12], [66, 18], [82, 32], [105, 25], [-8, 11], [24, 9], [46, 11]]) wisteria(c, x, TOP.y + 20, l, x);
  jungle(c, [-104, -78, -52, 54, 80, 105].map((x, i) => [x, TOP.y + 17, 9 + 3 * hash(i)]), GREENS, '#55916c', 1.4);
  inked(c, 2.6, (c) => { c.fillStyle = '#c3925f'; for (let x = TOP.x + 14; x < TOP.x + TOP.w - 8; x += 46) c.fillRect(x, TOP.y + 9, 9, 8); c.fillStyle = '#cda06c'; c.beginPath(); c.moveTo(TOP.x - 4, TOP.y); c.lineTo(TOP.x + TOP.w + 4, TOP.y); c.lineTo(TOP.x + TOP.w + 4, TOP.y + 6); c.lineTo(TOP.x + TOP.w - 5, TOP.y + 12); c.lineTo(TOP.x + 5, TOP.y + 12); c.lineTo(TOP.x - 4, TOP.y + 6); c.fill(); });
  c.fillStyle = '#ba8858'; for (let i = 0; i < 12; i++) c.fillRect(TOP.x + 6 + (TOP.w - 50) * r(), TOP.y + 5 + 4 * r(), 14 + 30 * r(), 1.2);
  c.fillStyle = '#e0c191'; c.fillRect(TOP.x - 3, TOP.y, TOP.w + 6, 3);

  // A basket for later, and a barrow of tulips.
  inked(c, 1.6, (c) => { c.strokeStyle = '#bc8a50'; c.lineWidth = 3.4; c.beginPath(); c.arc(-262, -24, 17, Math.PI, 0); c.stroke(); c.fillStyle = '#dab97e'; c.beginPath(); c.ellipse(-254, -28, 5, 17, 0.7, 0, TAU); c.fill(); c.fillStyle = '#cb9b5e'; c.beginPath(); c.moveTo(-286, -24); c.lineTo(-238, -24); c.lineTo(-242, 1); c.lineTo(-282, 1); c.fill(); c.fillStyle = '#dbcbc4'; c.beginPath(); c.moveTo(-288, -27); c.lineTo(-252, -27); c.lineTo(-256, -14); c.lineTo(-264, -19); c.lineTo(-272, -11); c.lineTo(-279, -18); c.lineTo(-286, -14); c.fill(); }, '#896144');
  c.fillStyle = '#d78392'; for (let i = 0; i < 4; i++) c.fillRect(-285 + i * 9, -27, 4, 8); c.strokeStyle = '#b17d45'; c.lineWidth = 1.2; c.beginPath(); for (const y of [-12, -6]) { c.moveTo(-283, y); c.lineTo(-241, y); } for (let x = -278; x < -242; x += 7) { c.moveTo(x, -14); c.lineTo(x, 0); } c.stroke();
  const tulip = (x: number, y: number, h: number, color: string) => { c.strokeStyle = '#679f67'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + 2, y - h / 2, x, y - h); c.stroke(); inked(c, 1.2, (c) => { c.fillStyle = color; c.beginPath(); c.moveTo(x - 4.6, y - h - 7); c.lineTo(x - 2, y - h - 4); c.lineTo(x, y - h - 9); c.lineTo(x + 2, y - h - 4); c.lineTo(x + 4.6, y - h - 7); c.quadraticCurveTo(x + 5, y - h + 2, x, y - h + 2); c.quadraticCurveTo(x - 5, y - h + 2, x - 4.6, y - h - 7); c.fill(); }, darken(color, 0.68)); };
  for (let i = 0; i < 9; i++) { tuft(c, 236 + i * 8, -26, 3, 15, i); tulip(234 + i * 9, -27, 12 + 9 * hash(i + 2), ['#e18a8f', '#e0b665', '#decbbf', '#b79dd2'][i % 4]); }
  inked(c, 1.7, (c) => { c.strokeStyle = '#bc8a50'; c.lineWidth = 4; c.beginPath(); c.moveTo(300, -14); c.lineTo(344, -26); c.moveTo(304, -8); c.lineTo(314, 0); c.stroke(); c.fillStyle = '#75aca3'; c.beginPath(); c.moveTo(220, -30); c.lineTo(322, -30); c.lineTo(302, -6); c.lineTo(240, -6); c.fill(); c.fillStyle = '#ab9588'; dot(c, 234, -8, 9); }, '#517876');
  c.fillStyle = '#8fbdb0'; c.fillRect(226, -28, 92, 5); c.fillStyle = '#d6ccbe'; dot(c, 234, -8, 4);

  // Grass on top, hanging over the edge.
  const lawn = (c: Ctx, d: number) => {
    c.beginPath(); c.moveTo(L - 4, 5); c.quadraticCurveTo(L - 3, 0, L + 4, 0); c.lineTo(R - 4, 0); c.quadraticCurveTo(R + 3, 0, R + 4, 5);
    for (let i = 0, x = R + 4; x > L - 3; i++) { const w = Math.min(16 + 20 * hash(i + 2), x - L + 4), h = d + 10 * hash(i * 3 + 1); c.quadraticCurveTo(x, h, x - w * 0.5, h); c.quadraticCurveTo(x - w, h, x - w, d - 5); x -= w; }
    c.lineTo(L - 4, 5); c.fill();
  };
  c.fillStyle = 'rgba(64,89,89,0.28)'; lawn(c, 21);
  inked(c, 2, (c) => { c.fillStyle = '#68a550'; lawn(c, 16); }, '#41764d');
  c.fillStyle = '#7eb55d'; lawn(c, 11);
  c.fillStyle = INK; c.fillRect(L - 2, -2.4, GROUND.w + 4, 2.6); // the line everybody stands on
  c.fillStyle = '#aacd7b'; c.fillRect(L, 0, GROUND.w, 3.4);
  for (let i = 0; i < 54; i++) { const x = L + 12 + r() * (GROUND.w - 24), y = 6 + 7 * r(); c.fillStyle = i % 4 ? '#e4dbcd' : '#e0a9b7'; dot(c, x, y, 2.1); c.fillStyle = '#d8a032'; dot(c, x, y, 0.8); }
  for (const [x, n, l] of [[L + 14, 7, 20], [-334, 6, 15], [-190, 5, 11], [186, 5, 12], [362, 6, 15], [R - 12, 7, 21]]) tuft(c, x, 3, n, l, x, ['#6eab57', '#9dc76d'], '#467a4e');
  // Hydrangeas over both corners, and a little ivy.
  const ivy = (x: number, l: number) => { const at = (k: number): [number, number] => [x + 6 * Math.sin(k * 6 + x), 18 + l * k]; c.strokeStyle = '#5b955d'; c.lineWidth = 2.4; c.beginPath(); for (let k = 0; k <= 1; k += 0.05) c.lineTo(...at(k)); c.stroke(); inked(c, 1.2, (c) => { for (let i = 1; i * 9 < l; i++) { const [a, b] = at((i * 9) / l), w = i % 2 ? 1 : -1; c.fillStyle = i % 3 ? '#75ae65' : '#99c474'; c.beginPath(); c.moveTo(a, b); c.quadraticCurveTo(a + w * 6, b - 7, a + w * 12, b + 1); c.quadraticCurveTo(a + w * 6, b + 8, a, b); c.fill(); } }, '#4f8358'); };
  for (const [x, l] of [[L + 12, 132], [L + 30, 76], [L + 48, 48], [-60, 44], [-44, 74], [150, 56], [R - 42, 58], [R - 26, 104], [R - 10, 156]]) ivy(x, l);
  for (const [x, y, q, color] of [[L + 8, 26, 17, '#a1b0d8'], [L + 34, 32, 14, '#c1abd4'], [L - 6, 52, 13, '#b1bdda'], [R - 8, 28, 17, '#c1abd4'], [R - 34, 34, 14, '#a1b0d8'], [R + 4, 54, 13, '#d0b5d0'], [-52, 26, 11, '#b1bdda']] as const) { jungle(c, [0, 1, 2, 3, 4, 5].map((i) => [x + q * 0.55 * Math.cos(i * 1.05), y + q * 0.5 * Math.sin(i * 1.05), q * 0.62]), [darken(color, 0.84), color, lighten(color, 0.45)], darken(color, 0.62), 1.4); }
  return cv;
});

const BUTTERFLY = ['#e0b665', '#b79dd2'];
export function drawTerrace(c: Ctx, _frame: number, t: number, low: boolean) {
  c.drawImage(garden(), BOX.x, BOX.y, BOX.w, BOX.h);
  if (low) return;
  petals(c, 5, t, -540, 420, -330, 330, 60);
  // Two butterflies who don't mind the fight.
  for (let i = 0; i < 2; i++) {
    const a = t * 0.006 + i * 3, x = (i ? 268 : -196) + 60 * Math.sin(a) + 18 * Math.sin(a * 2.7), y = -78 + 24 * Math.sin(a * 1.6 + 1), w = 0.35 + 0.65 * Math.abs(Math.sin(t * 0.13 + i));
    c.save(); c.translate(x, y); c.rotate(0.3 * Math.cos(a));
    for (const [color, k] of [['#79626c', 1.2], [BUTTERFLY[i], 1]] as const) { c.fillStyle = color; for (const way of [-1, 1]) { c.beginPath(); c.ellipse(way * 4.4 * w, -2.4, 4.6 * w * k, 5 * k, way * 0.4, 0, TAU); c.ellipse(way * 3.4 * w, 3.6, 3.2 * w * k, 3.4 * k, 0, 0, TAU); c.fill(); } }
    c.fillStyle = '#5b4851'; c.fillRect(-0.8, -5, 1.6, 11); c.restore();
  }
}
