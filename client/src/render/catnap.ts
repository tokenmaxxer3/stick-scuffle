// Catnap: the top of a painted dresser by a sunny window, where a cat sleeps through the whole fight. Everybody is as tall as a pencil.
// As in Blossom, everything is about equally bright, and black lines are only where somebody can stand.
import { STAGES } from '../sim/stages';
import { clamp, rolls } from './downpour';
import { cumulus, jungle } from './lagoon';
import { word } from './neon';
import { canvas, CHEER_FRAMES, darken, dot, gradient, hash, INK, inked, level, once, poly, TAU, type Ctx, type Theme, type View } from './paint';
import { lighten } from './tropics';

const GREENS = ['#76a880', '#90ba85', '#b0ca92'];
const HONEY = '#d0a05f', SAGE = '#90b6a0', CREAM = '#dfd3bd', APRICOT = '#dca17e', DENIM = '#91adc2';
type P = [number, number];

// ---------- outside the window ----------

const CLOUD = ['#81b2c8', '#b2cbd4', '#a5c4d1', '#c0d1d6', '#d4dbd6', '#e1decf', '132,182,203'];
const CLOUDS: [img: () => HTMLCanvasElement, w: number, h: number][] = [[cumulus(6, 300, 100, CLOUD), 300, 100], [cumulus(15, 220, 66, CLOUD), 220, 66], [cumulus(31, 380, 150, CLOUD), 380, 150]];
const heap = (c: Ctx, n: number, x: number, foot: number) => { const [img, w, h] = CLOUDS[n]; c.drawImage(img(), x - w / 2, foot - h * 0.86, w, h); };

/** A house of the little town, `w` wide, its eaves at `y`. */
function house(on: Ctx, x: number, y: number, w: number, up: number, tone: string, roof: string, seed: number) {
  const line = '#a78a7e';
  inked(on, 1.4, (c) => { c.fillStyle = tone; c.fillRect(x, y, w, 200); if (hash(seed) < 0.6) { c.fillStyle = '#ca9d89'; c.fillRect(x + w * 0.68, y - up * 0.95, 11, up * 0.8); } }, line);
  inked(on, 1.5, (c) => { c.fillStyle = roof; poly(c, [x - 6, y + 2], [x + w * 0.24, y - up], [x + w * 0.76, y - up], [x + w + 6, y + 2]); }, darken(roof, 0.72));
  on.strokeStyle = lighten(roof, 0.28); on.lineWidth = 1.6; on.beginPath(); for (let i = 1; i < 4; i++) { const k = i / 4; on.moveTo(x - 6 + (w * 0.24 + 6) * k + 4, y + 2 - (up + 2) * k); on.lineTo(x + w + 6 - (w * 0.24 + 6) * k - 4, y + 2 - (up + 2) * k); } on.stroke();
  for (let row = 0; row < 3; row++) for (let i = 0; i < Math.floor(w / 24); i++) { const q = x + 9 + i * ((w - 8) / Math.floor(w / 24)); on.fillStyle = '#e2d8c4'; on.fillRect(q - 1.6, y + 12 + row * 31, 12.2, 18); on.fillStyle = hash(seed * 9 + row * 5 + i) < 0.3 ? '#ddc17e' : '#91b2be'; on.fillRect(q, y + 13.6 + row * 31, 9, 14.6); }
}
/** The branch the sparrows sit on: where it is at `k` from the window's edge to its tip. */
const bough = (k: number): P => [372 - 214 * k, 118 + 44 * k - 62 * k * (1 - k)];
function sparrow(on: Ctx, x: number, y: number, way: number, up: number, t: number) {
  on.save(); on.translate(x, y - up); on.scale(way * 1.15, 1.15);
  inked(on, 1.1, (c) => {
    c.fillStyle = '#af8461'; poly(c, [-9, -7], [-22, -5 - up * 0.1], [-20, -1], [-6, -2]);
    c.fillStyle = '#d49240'; poly(c, [10, -15], [16, -13], [10, -11]);
    c.fillStyle = '#d7c5a9'; c.beginPath(); c.moveTo(-11, -6); c.quadraticCurveTo(-6, -16, 1, -17); c.quadraticCurveTo(5, -22, 10, -17); c.quadraticCurveTo(13, -11, 9, -5); c.quadraticCurveTo(2, 3, -7, -1); c.fill();
    c.fillStyle = '#af8461'; c.beginPath(); c.moveTo(-2, -16); c.quadraticCurveTo(5, -23, 11, -16); c.quadraticCurveTo(4, -15, -2, -16); c.fill();
    c.save(); c.translate(-1, -11); c.rotate(up > 0.5 ? -0.9 + Math.sin(t * 0.7) : 0); c.beginPath(); c.moveTo(3, 0); c.quadraticCurveTo(-3, -3, -13, 6); c.quadraticCurveTo(-2, 8, 3, 0); c.fill(); c.restore();
  }, '#8b654d');
  on.fillStyle = '#56414a'; dot(on, 8, -14, 1.2); on.restore();
}

// ---------- the room ----------

/** The opening of the window, with a shallow arch. */
const opening = (c: Ctx) => { c.moveTo(-352, 440); c.lineTo(-352, 88); c.quadraticCurveTo(0, -12, 352, 88); c.lineTo(352, 440); c.closePath(); };
/** A picture on the wall: what is in it is drawn from its corner. */
function hang(on: Ctx, x: number, y: number, w: number, h: number, wood: string, draw: (c: Ctx) => void) {
  on.fillStyle = 'rgba(147,100,63,0.18)'; on.fillRect(x + 5, y + 8, w, h);
  on.strokeStyle = '#b29271'; on.lineWidth = 1.6; on.beginPath(); on.moveTo(x + w * 0.2, y); on.lineTo(x + w / 2, y - 26); on.lineTo(x + w * 0.8, y); on.stroke(); on.fillStyle = '#a87e56'; dot(on, x + w / 2, y - 26, 3);
  inked(on, 1.6, (c) => { c.fillStyle = wood; c.fillRect(x, y, w, h); }, darken(wood, 0.66));
  on.fillStyle = lighten(wood, 0.35); on.fillRect(x + 2, y + 2, w - 4, 3); on.fillRect(x + 2, y + 2, 3, h - 4);
  on.save(); on.beginPath(); on.rect(x + 10, y + 10, w - 20, h - 20); on.clip(); on.fillStyle = '#e2d9c7'; on.fillRect(x, y, w, h); on.translate(x + 10, y + 10); draw(on); on.restore();
}
/** Two stick figures, their house and their cat, by somebody with six crayons. */
function crayons(c: Ctx) {
  c.lineCap = c.lineJoin = 'round'; c.lineWidth = 3;
  const line = (color: string, ...pts: number[][]) => { c.strokeStyle = color; c.beginPath(); for (const p of pts) for (let i = 0; i < p.length; i += 2) c[i ? 'lineTo' : 'moveTo'](p[i], p[i + 1]); c.stroke(); };
  line('#90b877', [0, 116, 20, 112, 46, 117, 78, 112, 110, 116, 140, 112]); line('#90b877', [0, 122, 40, 120, 90, 123, 140, 119]);
  line('#ddac52', [118, 8, 118, 2], [118, 34, 118, 40], [104, 21, 98, 21], [108, 11, 104, 7], [109, 30, 105, 35]); c.beginPath(); c.arc(118, 21, 8, 0, TAU); c.stroke();
  line('#ce8a7b', [10, 110, 10, 68, 28, 48, 48, 67, 47, 111], [8, 69, 50, 68], [24, 111, 24, 90, 35, 90, 35, 111]);
  for (const [x, color, up] of [[70, '#78a0c1', 0], [96, '#ce8a7b', 1]] as const) { line(color, [x, 72, x, 94, x - 7, 111], [x, 94, x + 8, 111], [x - 12, up ? 70 : 88, x, 79, x + 12, 70]); c.beginPath(); c.arc(x, 63, 8, 0, TAU); c.stroke(); c.fillStyle = color; dot(c, x - 2.6, 62, 1.2); dot(c, x + 3, 62, 1.2); }
  line('#d59963', [114, 111, 116, 102, 130, 102, 131, 111], [130, 102, 137, 94], [112, 102, 111, 94, 115, 97, 119, 94, 119, 102, 112, 102]);
}
/** A fish in a glass, very serious. */
function portrait(c: Ctx) {
  c.fillStyle = '#adc7ca'; c.fillRect(0, 0, 200, 200); c.fillStyle = '#bdd0cc'; c.fillRect(0, 0, 200, 34);
  inked(c, 1.5, (c) => { c.fillStyle = '#d99778'; c.beginPath(); c.moveTo(18, 56); c.quadraticCurveTo(48, 24, 78, 54); c.lineTo(102, 36); c.quadraticCurveTo(94, 56, 102, 78); c.lineTo(78, 62); c.quadraticCurveTo(48, 90, 18, 56); c.fill(); c.fillStyle = '#cf8266'; c.beginPath(); c.moveTo(44, 38); c.quadraticCurveTo(54, 18, 68, 26); c.lineTo(66, 44); c.fill(); }, '#ac6a51');
  c.fillStyle = '#dfb89e'; c.beginPath(); c.moveTo(24, 60); c.quadraticCurveTo(46, 76, 68, 62); c.quadraticCurveTo(46, 64, 24, 60); c.fill();
  c.fillStyle = CREAM; dot(c, 34, 52, 5); c.fillStyle = '#5b464f'; dot(c, 33, 52, 2.4); c.strokeStyle = '#ac6a51'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(20, 62); c.lineTo(28, 63); c.stroke();
  c.strokeStyle = '#e1dbcd'; for (const [x, y, r] of [[14, 38, 3], [20, 26, 4], [12, 14, 5]]) { c.beginPath(); c.arc(x, y, r, 0, TAU); c.stroke(); }
}
/** Books on a shelf that ends at (x, y), from the left, until `w` is full. */
function books(on: Ctx, x: number, y: number, w: number, high: number, seed: number) {
  const tones = ['#ce937c', '#d4b67d', '#92adb8', '#a0b78b', '#bba0b7', '#d7c6a7', '#bc9274'];
  for (let i = 0, q = x; ; i++) {
    const b = 15 + 17 * hash(seed + i), h = high * (0.68 + 0.32 * hash(seed + i * 3)), tone = tones[Math.floor(hash(seed + i * 7) * tones.length)];
    if (q + b > x + w) return;
    if (hash(seed + i * 11) < 0.12) { q += b; continue; } // somebody is reading it
    inked(on, 1.2, (c) => { c.fillStyle = tone; c.fillRect(q, y - h, b, h); }, darken(tone, 0.72));
    on.fillStyle = lighten(tone, 0.4); on.fillRect(q + 2, y - h + 8, b - 4, 3); on.fillRect(q + 2, y - 16, b - 4, 3); if (b > 22) dot(on, q + b / 2, y - h * 0.55, 4);
    q += b + 1.4;
  }
}
function pot(on: Ctx, x: number, y: number, s: number, tone: string) {
  inked(on, 1.5, (c) => { c.fillStyle = tone; poly(c, [x - 17 * s, y - 30 * s], [x + 17 * s, y - 30 * s], [x + 12 * s, y], [x - 12 * s, y]); c.fillRect(x - 20 * s, y - 38 * s, 40 * s, 10 * s); }, darken(tone, 0.68));
  on.fillStyle = lighten(tone, 0.35); on.fillRect(x + 4 * s, y - 36 * s, 11 * s, 4 * s); poly(on, [x + 6 * s, y - 27 * s], [x + 12 * s, y - 27 * s], [x + 8.6 * s, y - 3 * s], [x + 4.6 * s, y - 3 * s]);
}
/** A shoot of small round leaves that hangs down from (x, y). */
function trail(on: Ctx, x: number, y: number, l: number, seed: number) {
  const at = (k: number): P => [x + 9 * Math.sin(k * 5 + seed) * k, y + l * k];
  on.strokeStyle = '#739c6a'; on.lineWidth = 2; on.beginPath(); for (let k = 0; k <= 1.01; k += 0.1) on.lineTo(...at(k)); on.stroke();
  inked(on, 1.1, (c) => { for (let i = 0; i * 10 < l; i++) { const [a, b] = at((i * 10) / l), w = i % 2 ? 1 : -1; c.fillStyle = GREENS[1 + (i % 2)]; c.beginPath(); c.ellipse(a + w * 6, b + 2, 6.4, 4.6, w * 0.5, 0, TAU); c.fill(); } }, '#6a9971');
}
function curtain(on: Ctx, way: number) {
  const top = 12, tie = 318, foot = 660, line = '#bd7d62';
  // [y, inner edge, outer edge]
  const cloth = (c: Ctx) => { c.beginPath(); c.moveTo(way * 318, top); c.bezierCurveTo(way * 334, 150, way * 392, 236, way * 424, tie); c.bezierCurveTo(way * 400, 420, way * 396, 540, way * 392, foot); c.lineTo(way * 486, foot); c.bezierCurveTo(way * 486, 520, way * 474, 400, way * 460, tie); c.bezierCurveTo(way * 478, 210, way * 480, 110, way * 478, top); c.closePath(); };
  on.save(); on.translate(7, 9); on.fillStyle = 'rgba(147,100,63,0.16)'; cloth(on); on.fill(); on.restore();
  inked(on, 1.8, (c) => { c.fillStyle = '#ddae92'; cloth(c); c.fill(); }, line);
  on.save(); cloth(on); on.clip();
  const fold = (k: number, k2: number) => { const at = (j: number, y: number) => { const [a, b] = y < tie ? [318 + 106 * clamp((y - top) / (tie - top)) ** 1.25, 479 - 19 * clamp((y - top) / (tie - top))] : [424 - 32 * clamp((y - tie) / 200), 460 + 26 * clamp((y - tie) / 200)]; return way * (a + (b - a) * j); }; on.beginPath(); for (let y = top; y <= foot; y += 14) on.lineTo(at(k, y), y); for (let y = foot; y >= top; y -= 14) on.lineTo(at(k2, y), y); on.fill(); };
  on.fillStyle = '#d59c7e'; for (const k of [0.16, 0.42, 0.7]) fold(k, k + 0.09); on.fillStyle = '#e2c1a9'; for (const k of [0.04, 0.3, 0.57, 0.86]) fold(k, k + 0.07);
  on.fillStyle = CREAM; for (let y = 34; y < foot; y += 34) for (let i = 0; i < 6; i++) dot(on, way * (322 + i * 32 + (Math.round(y / 34) % 2) * 16), y, 3.4);
  on.restore();
  inked(on, 1.6, (c) => { c.fillStyle = '#d79070'; c.beginPath(); c.ellipse(way * 442, tie, 25, 7.5, way * -0.12, 0, TAU); c.fill(); c.beginPath(); c.moveTo(way * 460, tie); c.quadraticCurveTo(way * 478, tie + 16, way * 470, tie + 42); c.lineTo(way * 460, tie + 40); c.quadraticCurveTo(way * 464, tie + 16, way * 452, tie + 4); c.fill(); }, line);
}
/** One big leaf of the plant that stands next to the dresser. */
function leaf(on: Ctx, x: number, y: number, l: number, a: number, tone: string) {
  const half = (c: Ctx, k: number) => { c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(l * 0.2, -l * 0.34 * k, l * 0.72, -l * 0.3 * k, l, 0); c.bezierCurveTo(l * 0.72, l * 0.3, l * 0.2, l * 0.34, 0, 0); c.fill(); };
  on.save(); on.translate(x, y); on.rotate(a);
  inked(on, 1.8, (c) => { c.fillStyle = tone; half(c, 1); }, '#5c906c');
  on.fillStyle = lighten(tone, 0.26); on.beginPath(); on.moveTo(0, 0); on.bezierCurveTo(l * 0.2, -l * 0.31, l * 0.72, -l * 0.27, l * 0.97, 0); on.fill();
  on.strokeStyle = '#bdd2a6'; on.lineWidth = 2.4; on.beginPath(); on.moveTo(0, 0); on.lineTo(l * 0.94, 0); on.stroke(); on.lineWidth = 1.2; on.beginPath(); for (let i = 1; i < 6; i++) { const q = (l * i) / 6.6; on.moveTo(q, 0); on.lineTo(q + l * 0.13, -l * 0.15); on.moveTo(q, 0); on.lineTo(q + l * 0.13, l * 0.15); } on.stroke();
  on.restore();
}
/** Dust in the sun, hardly there. */
function motes(c: Ctx, v: View) {
  c.fillStyle = 'rgba(229,224,198,0.75)';
  for (let i = 0; i < 12; i++) { const a = v.t * 0.004 * (0.6 + hash(i)) + i * 2; dot(c, -300 + 600 * hash(i + 3) + 46 * Math.sin(a), 130 + 280 * hash(i + 9) + 26 * Math.cos(a * 1.3), 1.5 + hash(i + 5)); }
}

export const CATNAP: Theme = {
  sky: ['#dbcaa2'], // the wallpaper: when the camera looks up, a little of it shows above the wall
  layers: [
    { depth: 0.014,
      paint: level((c) => {
        c.fillStyle = gradient(c, 20, 540, '#88bdd9', '#a1c8d6', '#bfd5d0', '#ddd4ba'); c.fillRect(-430, 20, 860, 460);
        heap(c, 2, -210, 306); heap(c, 0, 226, 300);
        for (const [x, y, r, tone, line] of [[-330, 520, 230, '#a6c2ac', '#8bae9c'], [40, 560, 250, '#b2c8a7', '#95b594'], [340, 510, 210, '#a4c1af', '#8bae9c']] as const) inked(c, 1.5, (c) => { c.fillStyle = tone; dot(c, x, y, r); }, line);
        inked(c, 1.5, (c) => { c.fillStyle = '#d8c8ae'; c.fillRect(-44, 268, 40, 200); c.fillStyle = '#93a9b3'; poly(c, [-52, 270], [-24, 206], [4, 270]); c.fillStyle = '#d2ac6b'; dot(c, -24, 202, 4); }, '#a78a7e'); // the clock tower
        c.fillStyle = '#e1dbcd'; dot(c, -24, 294, 12); c.strokeStyle = '#9c7e75'; c.lineWidth = 1.8; c.lineCap = 'round'; c.beginPath(); c.arc(-24, 294, 12, 0, TAU); c.moveTo(-24, 285); c.lineTo(-24, 294); c.lineTo(-17, 297); c.stroke();
        for (const [x, y, w, up, tone, roof] of [[-392, 372, 88, 44, '#d9c8ac', '#cc947d'], [-296, 352, 76, 40, '#bec9bf', '#98acb4'], [-212, 380, 100, 46, '#d9beaa', '#cc947d'], [-104, 358, 72, 38, '#dcc997', '#c38b7c'], [-6, 376, 92, 44, '#c4cac1', '#cc947d'], [96, 350, 78, 42, '#dac1ad', '#98acb4'], [182, 374, 104, 46, '#dbccad', '#c38b7c'], [296, 356, 90, 42, '#c0c9c4', '#cc947d']] as const) house(c, x, y, w, up, tone, roof, x);
        for (let i = 0; i < 12; i++) { const x = -390 + i * 70 + 20 * hash(i); jungle(c, [[x, 446, 27], [x + 24, 438, 21], [x - 20, 448, 19]], GREENS, '#78a47a', 1.3); }
      }),
      live: level((c, v) => { for (let i = 0; i < 3; i++) heap(c, [1, 0, 1][i], ((i * 360 + v.t * (0.05 + 0.02 * i)) % 1080) - 540, [140, 190, 236][i]); }) },
    { depth: 0.022,
      paint: level((c) => {
        // A branch of the tree outside.
        for (const [color, w] of [['#866457', 11], ['#a7826c', 7.6]] as const) { c.strokeStyle = color; c.lineCap = 'round'; c.lineWidth = w; c.beginPath(); for (let k = -0.2; k <= 1; k += 0.1) c.lineTo(...bough(k)); c.stroke(); c.lineWidth = w * 0.5; c.beginPath(); c.moveTo(...bough(0.35)); c.quadraticCurveTo(262, 92, 236, 84); c.moveTo(...bough(0.7)); c.quadraticCurveTo(200, 160, 176, 190); c.stroke(); }
        for (const [x, y, r] of [[350, 96, 34], [306, 84, 26], [262, 78, 19], [232, 84, 21], [176, 190, 16], [152, 162, 15], [372, 140, 26]]) jungle(c, [[x, y, r], [x - r * 0.7, y + r * 0.3, r * 0.7], [x + r * 0.7, y + r * 0.2, r * 0.7]], GREENS, '#6b9d72', 1.4);
      }),
      live: level((c, v) => {
        // Two sparrows. A knockout makes them jump.
        for (let i = 0; i < 2; i++) {
          const [x, y] = bough(i ? 0.42 : 0.62), hop = Math.max(0, Math.sin(v.t * 0.011 + i * 2.4) - 0.965) * 90, q = clamp(v.cheer / CHEER_FRAMES), up = q > 0 ? 30 * Math.sin(q * Math.PI) + 3 * Math.sin(v.t * 0.3 + i) * Math.sin(q * Math.PI) : hop;
          sparrow(c, x, y - 4, Math.sin(v.t * 0.003 + i * 2) > (i ? 0.2 : -0.2) ? 1 : -1, up, v.t + i * 3);
        }
      }) },
    { depth: 0.045,
      paint: level((c, v) => {
        const l = -v.hw - 10, w = v.hw * 2 + 20, up = -1600;
        c.save(); c.beginPath(); c.rect(l, up, w, v.floor - up); opening(c); c.clip('evenodd');
        // Wallpaper: wide stripes, and a sprig on every other one.
        c.fillStyle = '#dbcaa2'; c.fillRect(l, up, w, v.floor - up);
        c.fillStyle = '#d8c294'; for (let x = Math.floor(l / 84) * 84; x < v.hw + 10; x += 84) c.fillRect(x, up, 42, v.floor - up);
        for (let x = Math.floor(l / 84) * 84 + 63, i = 0; x < v.hw + 40; x += 84, i++) for (let y = 486 - 74 * 28 + (i % 2) * 37; y < 490; y += 74) { if (y < v.floor - v.h * 1.3) continue; c.strokeStyle = '#b9ba88'; c.lineWidth = 2.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(x, y + 15); c.quadraticCurveTo(x + 2, y, x, y - 7); c.stroke(); c.fillStyle = '#b9ba88'; for (const s of [-1, 1]) { c.beginPath(); c.ellipse(x + s * 6, y + 4, 6, 2.8, s * -0.7, 0, TAU); c.fill(); } c.fillStyle = '#dbaa88'; for (let k = 0; k < 5; k++) dot(c, x + 4.4 * Math.cos(k * 1.257), y - 10 + 4.4 * Math.sin(k * 1.257), 3); c.fillStyle = '#e0d3af'; dot(c, x, y - 10, 2.2); }
        // Panels below.
        c.fillStyle = '#c4cdba'; c.fillRect(l, 500, w, v.floor - 500);
        for (let x = Math.floor(l / 150) * 150 + 12; x < v.hw + 10; x += 150) { c.fillStyle = '#afbda9'; c.fillRect(x, 530, 126, v.floor); c.fillStyle = '#cdd3c4'; c.fillRect(x + 4, 535, 122, v.floor); c.fillStyle = '#bcc6b1'; c.fillRect(x + 12, 543, 102, v.floor); }
        inked(c, 1.6, (c) => { c.fillStyle = '#d4d6c8'; c.fillRect(l, 492, w, 16); }, '#9eaf9a'); c.fillStyle = '#b5c2ae'; c.fillRect(l, 503, w, 4);
        c.restore();

        // The window.
        const cream = '#e2d9c7', line = '#b29775';
        inked(c, 1.6, (c) => { c.strokeStyle = cream; c.lineWidth = 5; c.beginPath(); for (const x of [-234, 0, 234]) { c.moveTo(x, 70); c.lineTo(x, 440); } c.moveTo(-352, 300); c.lineTo(352, 300); c.stroke(); c.lineWidth = 11; c.beginPath(); for (const x of [-117, 117]) { c.moveTo(x, 50); c.lineTo(x, 440); } c.moveTo(-352, 158); c.lineTo(352, 158); c.stroke(); }, line);
        inked(c, 1.8, (c) => { c.strokeStyle = cream; c.lineWidth = 19; c.lineJoin = 'miter'; c.beginPath(); opening(c); c.stroke(); }, line);
        c.strokeStyle = '#d0bd9c'; c.lineWidth = 3; c.save(); c.translate(0, 3); c.beginPath(); opening(c); c.stroke(); c.restore();
        inked(c, 1.8, (c) => { c.fillStyle = '#d1c2a4'; c.fillRect(-372, 452, 744, 12); c.fillStyle = cream; c.fillRect(-392, 438, 784, 15); }, line);
        for (const [x, s, tone] of [[-300, 1, APRICOT], [-236, 0.8, DENIM], [296, 1.05, '#adbc99']] as const) { jungle(c, x === -300 ? [[x - 14, 384, 15], [x + 12, 380, 17], [x, 364, 16]] : [[x - 8, 402, 11], [x + 10, 398, 12]], GREENS, '#71a078', 1.4); if (x > 0) for (let i = 0; i < 5; i++) { c.fillStyle = '#db9b8e'; dot(c, x - 16 + i * 8, 394 - 10 * Math.sin(i * 0.9), 4.6); c.fillStyle = '#e0c790'; dot(c, x - 16 + i * 8, 394 - 10 * Math.sin(i * 0.9), 1.7); } pot(c, x, 438, s, tone); }
        c.fillStyle = 'rgba(230,224,195,0.3)'; for (const [x, b] of [[-262, 92], [-34, 70], [170, 96]]) poly(c, [x, 72], [x + b, 66], [x + b - 128, 438], [x - 128, 438]); // the sun
        inked(c, 1.6, (c) => { c.fillStyle = '#c3925f'; c.fillRect(-508, 0, 1016, 9); for (const x of [-512, 512]) dot(c, x, 4.5, 10); for (const way of [-1, 1]) for (let i = 0; i < 6; i++) { c.strokeStyle = '#c3925f'; c.lineWidth = 3; c.beginPath(); c.arc(way * (328 + i * 28), 6, 8, 0, TAU); c.stroke(); } }, '#966f4d');
        for (const way of [-1, 1]) curtain(c, way);

        // What hangs on the walls.
        hang(c, -668, 74, 160, 146, '#ca9e6e', crayons);
        hang(c, -648, 282, 124, 122, '#92aea2', portrait);
        const shelf = (x: number, y: number, b: number) => { inked(c, 1.6, (c) => { c.fillStyle = '#c3925f'; for (const q of [x + 16, x + b - 24]) poly(c, [q, y + 8], [q + 8, y + 8], [q + 8, y + 32]); c.fillStyle = HONEY; c.fillRect(x, y, b, 10); }, '#966f4d'); c.fillStyle = '#dcb983'; c.fillRect(x, y, b, 3); };
        shelf(526, 166, 190); shelf(526, 352, 190);
        books(c, 534, 352, 110, 96, 4); pot(c, 680, 352, 0.95, '#d4b67d'); jungle(c, [[668, 306, 13], [690, 302, 15], [680, 292, 12]], GREENS, '#71a078', 1.4);
        for (const [x, q, n] of [[552, 84, 1], [566, 128, 2], [580, 104, 3], [594, 58, 4]]) trail(c, x, 132, q, n);
        jungle(c, [[558, 124, 14], [576, 118, 17], [592, 126, 13]], GREENS, '#71a078', 1.4); pot(c, 574, 166, 1, APRICOT);
        inked(c, 1.5, (c) => { c.fillStyle = '#92adb8'; c.beginPath(); c.roundRect(622, 122, 78, 44, 9); c.fill(); c.strokeStyle = '#b9a081'; c.lineWidth = 2; c.beginPath(); c.moveTo(688, 122); c.lineTo(706, 84); c.stroke(); }, '#688694'); // a radio
        c.fillStyle = '#dbccad'; dot(c, 644, 144, 14); c.strokeStyle = '#b8a483'; c.lineWidth = 1.6; c.beginPath(); for (const q of [4, 8, 12]) { c.moveTo(644 + q, 144); c.arc(644, 144, q, 0, TAU); } c.stroke(); c.fillStyle = '#dfd3bd'; c.fillRect(666, 132, 26, 10); c.fillStyle = '#cf8266'; c.fillRect(680, 132, 2, 10); dot(c, 673, 153, 4); dot(c, 687, 153, 4);

        // In a wide window: a bookcase at the left, a clock and a coat rack at the right.
        if (v.hw > 730) {
          for (let x = -790 - 330; x > l - 330; x -= 344) {
            inked(c, 1.8, (c) => { c.fillStyle = '#c9975d'; c.fillRect(x, 60, 330, v.floor); }, '#966f4d'); c.fillStyle = '#bd8a54'; c.fillRect(x + 12, 74, 306, v.floor); c.fillStyle = '#dbb57d'; c.fillRect(x + 2, 62, 326, 5);
            for (let i = 0; i < 6; i++) { books(c, x + 18, 188 + i * 128, 292, 100, i * 5 + x); c.fillStyle = '#d1a267'; c.fillRect(x + 12, 188 + i * 128, 306, 10); c.fillStyle = '#b17e4d'; c.fillRect(x + 12, 198 + i * 128, 306, 4); }
          }
          inked(c, 1.8, (c) => { c.fillStyle = '#c9975d'; dot(c, 856, 170, 54); }, '#966f4d'); c.fillStyle = '#e2d9c7'; dot(c, 856, 170, 43); c.fillStyle = '#ab8c6f'; for (let i = 0; i < 12; i++) dot(c, 856 + 35 * Math.cos((i * TAU) / 12), 170 + 35 * Math.sin((i * TAU) / 12), i % 3 ? 1.8 : 3.2);
          c.strokeStyle = '#8a6b59'; c.lineWidth = 4; c.beginPath(); c.moveTo(856, 170); c.lineTo(838, 154); c.moveTo(856, 170); c.lineTo(862, 140); c.stroke();
          hang(c, 780, 290, 164, 132, '#ca9e6e', (c) => { c.fillStyle = '#b9cdc8'; c.fillRect(0, 0, 200, 200); c.fillStyle = '#a7c29c'; dot(c, 40, 130, 62); c.fillStyle = '#b8ca9e'; dot(c, 118, 136, 58); c.fillStyle = '#dfc88b'; dot(c, 92, 30, 13); });
        }
      }),
      live: level(motes) },
    { depth: 0.085,
      paint: level((c, v) => {
        // Right next to the dresser: a big plant, and the armchair with grandmother's blanket.
        const x = -v.hw * 0.4 - 330;
        c.strokeStyle = '#779b6b'; c.lineCap = 'round'; for (const [q, y] of [[-60, 400], [26, 344], [70, 470], [-6, 520]]) { c.lineWidth = 6; c.beginPath(); c.moveTo(x, v.floor + 20); c.quadraticCurveTo(x + q * 0.2, y + 120, x + q, y); c.stroke(); }
        for (const [q, y, s, a, tone] of [[-60, 400, 130, -2.5, 0], [-60, 402, 116, -1.7, 1], [26, 344, 128, -1.2, 0], [26, 346, 108, -2.1, 1], [-6, 520, 138, -2.9, 1], [70, 470, 104, -0.7, 1], [70, 474, 96, 0.35, 0], [-6, 524, 122, 0.5, 1], [-20, 600, 132, -3.3, 0], [0, 604, 118, 0.2, 0]]) leaf(c, x + q, y, s, a, tone ? '#8ab782' : '#76ae7c');
        const s = v.hw * 0.4 + 300, line = '#6a88a0';
        inked(c, 2, (c) => { c.fillStyle = DENIM; c.beginPath(); c.moveTo(s, v.floor + 9); c.lineTo(s - 6, 520); c.bezierCurveTo(s - 14, 420, s + 40, 392, s + 190, 392); c.bezierCurveTo(s + 340, 392, s + 394, 420, s + 386, 520); c.lineTo(s + 380, v.floor + 9); c.fill(); }, line);
        c.strokeStyle = '#a8becc'; c.lineWidth = 6; c.beginPath(); c.moveTo(s + 12, v.floor); c.lineTo(s + 8, 524); c.bezierCurveTo(s + 2, 432, s + 50, 406, s + 190, 406); c.bezierCurveTo(s + 330, 406, s + 378, 432, s + 372, 524); c.stroke();
        for (let i = 0; i < 12; i++) { const q = s + 60 + (i % 4) * 88 + (Math.floor(i / 4) % 2) * 44, y = 470 + Math.floor(i / 4) * 84; if (q > s + 350) continue; c.strokeStyle = '#7f9db5'; c.lineWidth = 2.4; c.beginPath(); for (const [a, b] of [[-26, -24], [26, -24], [0, 30]]) { c.moveTo(q, y); c.lineTo(q + a, y + b); } c.stroke(); c.fillStyle = '#7f9db5'; dot(c, q, y, 5); c.fillStyle = '#a8becc'; dot(c, q + 1, y - 1.4, 2.6); }
        c.save(); c.beginPath(); c.moveTo(s + 20, 404); c.quadraticCurveTo(s + 90, 376, s + 158, 384); c.lineTo(s + 150, 640); for (let i = 0; i <= 8; i++) c.lineTo(s + 150 - i * 16.5, i % 2 ? 654 : 640); c.closePath(); c.strokeStyle = '#b17a65'; c.lineWidth = 3.6; c.stroke(); c.clip();
        for (let i = 0; i < 12; i++) { c.fillStyle = [CREAM, '#d8a188', '#ddc18a', '#a0ba9d'][i % 4]; c.fillRect(s, 372 + i * 25, 180, 26); c.strokeStyle = 'rgba(147,100,76,0.25)'; c.lineWidth = 1.6; c.beginPath(); for (let q = 0; q < 180; q += 11) { c.moveTo(s + q, 376 + i * 25); c.lineTo(s + q + 5.5, 394 + i * 25); c.lineTo(s + q + 11, 376 + i * 25); } c.stroke(); }
        c.restore();
      }) },
  ],
};

// ---------- the dresser they fight on ----------

const [GROUND, PILE, TIN] = STAGES.find((s) => s.id === 'catnap')!.platforms;
const BOX = { x: -575, y: -190, w: 1150, h: 710 }, ROW = 158; // each row of drawers; below the picture the rows just go on
/** A drawer's front with two round knobs and painted flowers. */
function drawer(on: Ctx, x: number, y: number, w: number, h: number, flowers: boolean) {
  on.fillStyle = '#6d9380'; on.beginPath(); on.roundRect(x - 2, y - 1, w + 4, h + 6, 6); on.fill();
  inked(on, 1.5, (c) => { c.fillStyle = '#9cbea9'; c.beginPath(); c.roundRect(x, y, w, h, 5); c.fill(); }, '#6d9380');
  on.fillStyle = '#afcab7'; on.beginPath(); on.roundRect(x + 4, y + 3, w - 8, 4, 2); on.fill();
  on.strokeStyle = '#81a893'; on.lineWidth = 2.4; on.beginPath(); on.roundRect(x + 13, y + 14, w - 26, h - 28, 9); on.stroke();
  if (flowers) for (const way of [-1, 1]) {
    const m = x + w / 2, q = y + h / 2;
    on.strokeStyle = '#79a48d'; on.lineWidth = 3; on.lineCap = 'round'; on.beginPath(); on.moveTo(m, q + 8); on.bezierCurveTo(m + way * 30, q - 24, m + way * 54, q + 30, m + way * 88, q - 2); on.stroke();
    on.fillStyle = '#79a48d'; for (const [dx, dy, a] of [[26, -16, 0.6], [44, 18, -0.5], [68, -8, 0.7]]) { on.beginPath(); on.ellipse(m + way * dx, q + dy, 10, 4.4, way * a, 0, TAU); on.fill(); }
    for (const [dx, dy, s, tone] of [[0, 2, 1.25, '#deab8e'], [92, -4, 0.9, '#dfc995']] as const) { if (!dx && way > 0) continue; on.fillStyle = tone; for (let i = 0; i < 6; i++) { on.beginPath(); on.ellipse(m + way * dx + 11 * s * Math.cos(i * 1.047), q + dy + 11 * s * Math.sin(i * 1.047), 8.4 * s, 5.4 * s, i * 1.047, 0, TAU); on.fill(); } on.fillStyle = CREAM; dot(on, m + way * dx, q + dy, 5.4 * s); }
  }
  for (const k of w > 400 ? [0.17, 0.83] : [0.5]) { on.fillStyle = 'rgba(78,115,97,0.4)'; dot(on, x + w * k + 2, y + h / 2 + 5, 13); inked(on, 1.5, (c) => { c.fillStyle = CREAM; dot(c, x + w * k, y + h / 2, 12); }, '#99836a'); on.fillStyle = '#cfbea0'; on.beginPath(); on.arc(x + w * k, y + h / 2, 11, 0.4, 2.7); on.fill(); on.fillStyle = '#db947a'; dot(on, x + w * k, y + h / 2, 4); }
}
const flat = once(() => {
  const [cv, c] = canvas(BOX.w * 2, BOX.h * 2), L = GROUND.x, W = GROUND.w, R = L + W, r = rolls(7);
  c.scale(2, 2); c.translate(-BOX.x, -BOX.y);

  // ----- the body, with its drawers -----
  c.fillStyle = INK; c.fillRect(L + 9, 20, W - 18, 520);
  c.fillStyle = SAGE; c.fillRect(L + 12, 20, W - 24, 520);
  c.fillStyle = '#7fa791'; c.fillRect(L + 12, 20, 9, 520); c.fillStyle = '#a7c5b1'; c.fillRect(R - 20, 20, 5, 520);
  for (const x of [L + 24, R - 46]) { c.fillStyle = '#81a893'; c.fillRect(x, 20, 22, 520); c.fillStyle = '#a1c1ad'; for (const q of [3, 10, 16]) c.fillRect(x + q, 20, 3.4, 520); }
  drawer(c, L + 388, 56, 304, 92, false); drawer(c, L + 716, 56, 304, 92, false);
  for (let y = 56 + ROW - 46; y < 520; y += ROW) for (const x of [L + 60, L + 552]) drawer(c, x, y, 468, ROW - 24, true);
  // The top drawer at the left doesn't close any more: a sock is in the way.
  c.fillStyle = '#608473'; c.beginPath(); c.roundRect(L + 58, 54, 308, 24, 5); c.fill();
  inked(c, 1.5, (c) => { c.fillStyle = '#d8c1a0'; c.beginPath(); c.moveTo(L + 236, 72); c.quadraticCurveTo(L + 262, 56, L + 306, 72); c.lineTo(L + 306, 80); c.lineTo(L + 236, 80); c.fill(); }, '#99836a');
  drawer(c, L + 58, 72, 308, 92, false);
  inked(c, 1.5, (c) => { c.fillStyle = '#deab8e'; c.beginPath(); c.moveTo(L + 84, 66); c.lineTo(L + 118, 66); c.lineTo(L + 118, 112); c.quadraticCurveTo(L + 122, 124, L + 142, 130); c.quadraticCurveTo(L + 152, 146, L + 132, 148); c.quadraticCurveTo(L + 96, 146, L + 86, 122); c.fill(); }, '#a46b5a');
  c.save(); c.beginPath(); c.moveTo(L + 84, 66); c.lineTo(L + 118, 66); c.lineTo(L + 118, 112); c.quadraticCurveTo(L + 122, 124, L + 142, 130); c.quadraticCurveTo(L + 152, 146, L + 132, 148); c.quadraticCurveTo(L + 96, 146, L + 86, 122); c.clip(); c.fillStyle = CREAM; for (let y = 74; y < 118; y += 15) c.fillRect(L + 80, y, 44, 7); c.fillStyle = DENIM; dot(c, L + 144, 142, 15); dot(c, L + 88, 130, 9); c.restore();
  // Somebody's stickers.
  const star = (x: number, y: number, q: number, tone: string) => inked(c, 3, (c) => { c.fillStyle = tone; c.beginPath(); for (let i = 0; i < 10; i++) { const a = (i * TAU) / 10 - 1.4, k = i % 2 ? q * 0.52 : q; c.lineTo(x + k * Math.cos(a), y + k * Math.sin(a)); } c.fill(); }, '#e2d9c7');
  star(R - 122, 84, 15, '#debc6b'); star(R - 88, 112, 10, '#da9886');
  inked(c, 3, (c) => { c.fillStyle = '#da9886'; c.beginPath(); c.moveTo(L + 626, 118); c.bezierCurveTo(L + 604, 102, L + 612, 82, L + 626, 94); c.bezierCurveTo(L + 640, 82, L + 648, 102, L + 626, 118); c.fill(); }, '#e2d9c7');
  c.fillStyle = 'rgba(76,88,88,0.26)'; c.fillRect(L + 12, 30, W - 24, 15);

  // ----- the top, and the runner on it -----
  inked(c, 2.4, (c) => { c.fillStyle = '#bf884e'; c.beginPath(); c.roundRect(L + 5, 20, W - 10, 13, 4); c.fill(); c.fillStyle = HONEY; c.beginPath(); c.roundRect(L, 0, W, 23, [3, 3, 8, 8]); c.fill(); });
  c.save(); c.beginPath(); c.roundRect(L, 0, W, 23, [3, 3, 8, 8]); c.clip();
  c.strokeStyle = '#c08c50'; c.lineWidth = 1.5; for (let i = 0; i < 26; i++) { const x = L + r() * W, y = 7 + 13 * r(), l = 40 + 90 * r(); c.beginPath(); c.moveTo(x, y); c.quadraticCurveTo(x + l / 2, y + 3 * (r() - 0.5), x + l, y); c.stroke(); }
  for (const x of [-452, -318, 268, 424]) { c.beginPath(); c.ellipse(x, 13, 9, 3.4, 0, 0, TAU); c.stroke(); c.fillStyle = '#ba854e'; c.beginPath(); c.ellipse(x, 13, 4, 1.7, 0, 0, TAU); c.fill(); }
  c.fillStyle = '#dfbd84'; c.fillRect(L, 1, W, 4); c.restore();
  const lace = (c: Ctx) => { c.beginPath(); c.moveTo(-196, 0); c.lineTo(196, 0); c.lineTo(196, 46); for (let i = 0; i < 14; i++) c.arc(182 - i * 28, 46, 14, 0, Math.PI); c.closePath(); };
  c.save(); c.translate(2, 6); c.fillStyle = 'rgba(79,79,79,0.22)'; lace(c); c.fill(); c.restore();
  inked(c, 1.4, (c) => { c.fillStyle = CREAM; lace(c); c.fill(); }, '#ab9375');
  c.fillStyle = '#c5b290'; for (let i = 0; i < 14; i++) { dot(c, 182 - i * 28, 48, 4.6); for (const [dx, dy] of [[-8, 44], [8, 44], [0, 55]]) dot(c, 182 - i * 28 + dx, dy, 1.7); }
  c.fillStyle = '#d8a188'; c.fillRect(-196, 25, 392, 4); c.fillStyle = '#a0ba9d'; c.fillRect(-196, 32, 392, 2.4); c.fillStyle = '#c5b290'; for (let x = -190; x < 194; x += 8) dot(c, x, 16, 1.6);
  c.fillStyle = INK; c.fillRect(L - 1, -2.4, W + 2, 2.6); // the line everybody stands on

  // ----- left: a mug of pencils, and the pile of books -----
  const pencil = (x: number, y: number, l: number, a: number, tone: string) => { c.save(); c.translate(x, y); c.rotate(a); inked(c, 1.3, (c) => { c.fillStyle = '#dab886'; poly(c, [-4.6, -l + 12], [0, -l], [4.6, -l + 12]); c.fillStyle = tone; c.fillRect(-4.6, -l + 12, 9.2, l - 12); }, darken(tone, 0.68)); c.fillStyle = lighten(tone, 0.4); c.fillRect(-1, -l + 13, 3, l - 13); c.fillStyle = darken(tone, 0.8); poly(c, [-1.6, -l + 4], [0, -l], [1.6, -l + 4]); c.restore(); };
  c.save(); c.translate(-14, 0);
  pencil(-452, -10, 92, -0.2, '#91adc2'); pencil(-444, -10, 104, 0.02, '#db947a'); pencil(-436, -10, 84, 0.24, '#d4b668');
  inked(c, 1.6, (c) => { c.strokeStyle = '#dbccad'; c.lineWidth = 6; c.beginPath(); c.arc(-469, -27, 11, 0.5 * Math.PI, 1.5 * Math.PI); c.stroke(); c.fillStyle = '#dbccad'; c.beginPath(); c.roundRect(-469, -50, 50, 49, [2, 2, 8, 8]); c.fill(); }, '#99836a');
  c.fillStyle = '#d8a188'; c.fillRect(-468, -40, 48, 5); c.fillRect(-468, -15, 48, 5); c.fillStyle = '#e2d9c7'; c.fillRect(-428, -48, 4, 44); c.restore();
  const [pl, pr] = [PILE.x, PILE.x + PILE.w];
  // [left, right, top, height, colour]; the last one lies the other way round, with its pages to the front
  const pile: [number, number, number, number, string][] = [[pl - 6, pr + 5, -36, 36, '#a0b78b'], [pl + 9, pr - 2, -66, 30, DENIM], [pl, pr, PILE.y, 46, '#d6927b']];
  pile.forEach(([a, b, y, h, tone], i) => {
    const dark = darken(tone, 0.62), m = (a + b) / 2;
    if (i === 1) {
      inked(c, 1.6, (c) => { c.fillStyle = '#dbceb1'; c.fillRect(a + 5, y + 4, b - a - 10, h - 8); c.fillStyle = tone; c.fillRect(a, y, b - a, 5); c.fillRect(a, y + h - 5, b - a, 5); }, dark);
      c.strokeStyle = '#c5b290'; c.lineWidth = 1.2; c.beginPath(); for (let q = y + 8; q < y + h - 6; q += 3.4) { c.moveTo(a + 6, q); c.lineTo(b - 6, q); } c.stroke(); c.fillStyle = '#d8a188'; c.fillRect(m + 40, y + 5, 8, h + 8);
      return;
    }
    inked(c, 1.6, (c) => { c.fillStyle = tone; c.beginPath(); c.roundRect(a, y, b - a, h, [2, 2, 5, 5]); c.fill(); }, dark);
    c.fillStyle = darken(tone, 0.88); c.fillRect(a + 1, y + h * 0.72, b - a - 2, h * 0.26); c.fillStyle = lighten(tone, 0.35); c.fillRect(a + 2, y + 5, b - a - 4, 3);
    c.fillStyle = '#dfc995'; for (const q of [a + 14, a + 21, b - 24, b - 17]) c.fillRect(q, y + 1, 3, h - 2);
    c.strokeStyle = '#e2d6b9'; c.lineCap = c.lineJoin = 'round'; c.lineWidth = i ? 2.8 : 2.2; c.beginPath();
    if (i) word(c, 'CAT NAPS', m - 53, y + 15, 1.18, 13.6, 0); else word(c, 'OF MICE', m - 40, y + 11, 0.95, 11.6, 0);
    c.stroke();
  });
  c.fillStyle = INK; c.fillRect(pl - 1, PILE.y - 2.4, PILE.w + 2, 2.6);

  // ----- right: the biscuit tin, and a small pot -----
  const [tl, tr] = [TIN.x, TIN.x + TIN.w], tm = (tl + tr) / 2;
  inked(c, 1.7, (c) => { c.fillStyle = '#91adc2'; c.beginPath(); c.roundRect(tl + 5, TIN.y + 20, TIN.w - 10, -TIN.y - 20, [0, 0, 9, 9]); c.fill(); }, '#617e93');
  c.save(); c.beginPath(); c.roundRect(tl + 5, TIN.y + 20, TIN.w - 10, -TIN.y - 20, [0, 0, 9, 9]); c.clip();
  c.fillStyle = '#a8becc'; for (let x = tl - 40; x < tr; x += 26) poly(c, [x, 0], [x + 11, 0], [x + 51, -96], [x + 40, -96]);
  c.fillStyle = 'rgba(72,96,120,0.22)'; c.fillRect(tl, TIN.y + 20, TIN.w, 10); c.fillStyle = '#dbccad'; c.fillRect(tl, -11, TIN.w, 5); c.restore();
  inked(c, 1.6, (c) => { c.fillStyle = CREAM; c.beginPath(); c.ellipse(tm, -46, 67, 31, 0, 0, TAU); c.fill(); }, '#99836a'); c.strokeStyle = '#d8a188'; c.lineWidth = 2; c.beginPath(); c.ellipse(tm, -46, 61, 26, 0, 0, TAU); c.stroke();
  c.strokeStyle = '#c17a62'; c.lineWidth = 2.5; c.lineCap = 'round'; c.beginPath(); word(c, 'BISCUITS', tm - 45, -62, 0.86, 11.7, 0); c.stroke();
  for (const [x, y] of [[tm - 24, -35], [tm, -32], [tm + 24, -35]]) { c.fillStyle = '#cb9b5e'; dot(c, x, y, 8); c.fillStyle = '#d8b27a'; dot(c, x + 0.7, y - 0.8, 6.4); c.fillStyle = '#a37249'; for (const [dx, dy] of [[-2.6, -2], [2.6, 0.6], [-0.6, 3]]) dot(c, x + dx, y + dy, 1.3); }
  inked(c, 1.8, (c) => { c.fillStyle = '#d6927b'; c.beginPath(); c.roundRect(tl, TIN.y, TIN.w, 23, [3, 3, 4, 4]); c.fill(); }, '#a0644f'); c.fillStyle = '#deb19c'; c.fillRect(tl + 2, TIN.y + 4, TIN.w - 4, 4); c.fillStyle = '#c67e66'; c.fillRect(tl + 1, TIN.y + 17, TIN.w - 2, 5);
  c.fillStyle = INK; c.fillRect(tl - 1, TIN.y - 2.4, TIN.w + 2, 2.6);
  inked(c, 1.3, (c) => { for (const [a, l, tone] of [[-2.5, 25, 0], [-0.64, 25, 0], [-2.05, 32, 1], [-1.1, 32, 1], [-1.57, 36, 0]]) { c.fillStyle = tone ? '#9abf87' : '#7fb084'; const [dx, dy] = [Math.cos(a) * l, Math.sin(a) * l]; c.beginPath(); c.moveTo(457 - dy * 0.2, -31 + dx * 0.2); c.quadraticCurveTo(457 + dx * 0.7 - dy * 0.26, -31 + dy * 0.7 + dx * 0.26, 457 + dx, -31 + dy); c.quadraticCurveTo(457 + dx * 0.7 + dy * 0.26, -31 + dy * 0.7 - dx * 0.26, 457 + dy * 0.2, -31 - dx * 0.2); c.fill(); } }, '#5c906c');
  pot(c, 457, 0, 0.9, '#d4b67d');

  // ----- the cushion, and a ball of yarn that has rolled off -----
  inked(c, 1.8, (c) => { c.fillStyle = '#88a7be'; c.beginPath(); c.moveTo(-172, -4); c.quadraticCurveTo(-188, -13, -172, -23); c.quadraticCurveTo(0, -33, 172, -23); c.quadraticCurveTo(188, -13, 172, -4); c.quadraticCurveTo(0, 1, -172, -4); c.fill(); for (const x of [-176, 176]) dot(c, x, -13, 5.5); }, '#617e93');
  c.strokeStyle = '#a8becc'; c.lineWidth = 3; c.beginPath(); c.moveTo(-174, -14); c.quadraticCurveTo(0, -19, 174, -14); c.stroke(); c.fillStyle = '#a8becc'; for (let x = -150; x < 160; x += 25) dot(c, x, -8, 2);
  return cv;
});

// ---------- the cat ----------

const FUR = '#deccb0', SHADE = '#d0b58d', PATCH = '#dda973', FURLINE = '#90664b';
const NAP = { x: -170, y: -150, w: 340, h: 160 }, FACE = { x: -60, y: -70, w: 120, h: 110 };
const sprite = (b: { x: number; y: number; w: number; h: number }, draw: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(b.w * 2, b.h * 2); c.scale(2, 2); c.translate(-b.x, -b.y); draw(c); return cv; });
const curled = sprite(NAP, (on) => {
  const body = (c: Ctx) => { c.beginPath(); c.moveTo(-118, 0); c.bezierCurveTo(-156, -4, -152, -80, -86, -96); c.bezierCurveTo(-34, -110, 34, -106, 76, -88); c.bezierCurveTo(124, -70, 146, -4, 118, 0); c.closePath(); };
  inked(on, 2, (c) => { c.fillStyle = FUR; body(c); c.fill(); }, FURLINE);
  on.save(); body(on); on.clip();
  on.fillStyle = SHADE; on.beginPath(); on.moveTo(-170, 10); on.lineTo(-170, -60); on.bezierCurveTo(-128, -20, -40, -26, 0, -14); on.lineTo(140, -8); on.lineTo(140, 10); on.fill();
  on.fillStyle = PATCH; on.beginPath(); on.moveTo(-110, -110); on.bezierCurveTo(-96, -70, -58, -62, -44, -80); on.bezierCurveTo(-34, -92, -38, -110, -36, -120); on.fill(); on.beginPath(); on.moveTo(2, -120); on.bezierCurveTo(6, -84, 40, -74, 56, -92); on.lineTo(60, -120); on.fill();
  on.fillStyle = '#e4dac6'; on.beginPath(); on.moveTo(64, -84); on.bezierCurveTo(100, -70, 122, -44, 124, -16); on.bezierCurveTo(104, -46, 88, -62, 64, -84); on.fill();
  on.restore();
  // The haunch, and a few hairs.
  on.strokeStyle = '#ae8565'; on.lineWidth = 2.2; on.lineCap = 'round'; on.beginPath(); on.moveTo(-118, -22); on.bezierCurveTo(-124, -64, -58, -80, -34, -46); on.bezierCurveTo(-26, -32, -30, -20, -36, -12);
  for (const [x, y] of [[-6, -62], [6, -56], [20, -64], [-78, -44], [-66, -40]]) { on.moveTo(x, y); on.lineTo(x + 6, y + 5); } on.stroke();
});
const face = (awake: boolean) => sprite(FACE, (on) => {
  const head = (c: Ctx) => { c.beginPath(); c.moveTo(-45, 2); c.bezierCurveTo(-48, -20, -36, -36, -30, -40); c.lineTo(awake ? -38 : -42, awake ? -64 : -58); c.quadraticCurveTo(-22, -58, -13, -44); c.quadraticCurveTo(0, -47, 13, -44); c.quadraticCurveTo(22, -58, awake ? 38 : 42, awake ? -64 : -58); c.lineTo(30, -40); c.bezierCurveTo(36, -36, 48, -20, 45, 2); c.bezierCurveTo(42, 24, 18, 30, 0, 30); c.bezierCurveTo(-18, 30, -42, 24, -45, 2); c.closePath(); };
  inked(on, 2, (c) => { c.fillStyle = FUR; head(c); c.fill(); }, FURLINE);
  on.save(); head(on); on.clip();
  on.fillStyle = PATCH; on.beginPath(); on.moveTo(-60, -70); on.lineTo(-6, -60); on.bezierCurveTo(-2, -30, -14, -14, -28, -14); on.bezierCurveTo(-40, -14, -48, -22, -60, -20); on.fill();
  on.fillStyle = SHADE; on.beginPath(); on.moveTo(-50, 6); on.bezierCurveTo(-30, 26, 26, 28, 50, 6); on.lineTo(50, 40); on.lineTo(-50, 40); on.fill();
  on.restore();
  on.fillStyle = '#db9d87'; poly(on, [-34, -44], [awake ? -34 : -37, awake ? -57 : -53], [-21, -46]); poly(on, [34, -44], [awake ? 34 : 37, awake ? -57 : -53], [21, -46]);
  on.fillStyle = '#e4dac6'; on.beginPath(); on.ellipse(-8, 13, 11, 8.6, 0, 0, TAU); on.ellipse(8, 13, 11, 8.6, 0, 0, TAU); on.fill();
  on.fillStyle = 'rgba(221,137,113,0.45)'; for (const x of [-32, 32]) { on.beginPath(); on.ellipse(x, 9, 8, 5, 0, 0, TAU); on.fill(); }
  on.strokeStyle = '#7c5542'; on.lineWidth = 2.4; on.lineCap = 'round';
  if (awake) for (const x of [-20, 20]) { // only just: what was that?
    on.fillStyle = '#a2bb6e'; on.beginPath(); on.arc(x, -7, 9.5, -0.12, Math.PI + 0.12); on.fill(); on.fillStyle = '#4d3a40'; on.beginPath(); on.ellipse(x, -3.4, 3, 5.4, 0, 0, TAU); on.fill(); on.fillStyle = CREAM; dot(on, x + 1.6, -5.4, 1.4);
    on.beginPath(); on.arc(x, -7, 9.5, -0.12, Math.PI + 0.12); on.closePath(); on.stroke();
  } else { on.beginPath(); for (const x of [-20, 20]) { on.moveTo(x - 10, -4); on.quadraticCurveTo(x, 6, x + 10, -4); } on.stroke(); }
  on.fillStyle = '#d17a69'; poly(on, [-4.6, 3.4], [4.6, 3.4], [0, 8.6]);
  on.lineWidth = 1.8; on.beginPath(); on.moveTo(0, 8); on.quadraticCurveTo(-1, 14, -8, 13); on.moveTo(0, 8); on.quadraticCurveTo(1, 14, 8, 13); on.stroke();
  on.strokeStyle = 'rgba(144,102,75,0.7)'; on.lineWidth = 1.2; on.beginPath(); for (const s of [-1, 1]) for (const [a, b] of [[4, 0], [10, 10], [16, 20]]) { on.moveTo(s * 24, 8 + a * 0.4); on.quadraticCurveTo(s * 40, a - 1, s * 57, b); } on.stroke();
});
const FACES = [face(false), face(true)];

/** It breathes, now and then the tip of its tail moves, and after a knockout it looks who is making that noise. */
function cat(c: Ctx, t: number, cheer: number) {
  const breath = Math.sin(t * 0.026), since = CHEER_FRAMES - cheer, up = cheer > 0 ? clamp(since / 26) * clamp(cheer / 60) : 0, lift = up * up * (3 - 2 * up);
  c.save(); c.translate(0, -23);
  c.save(); c.scale(1, 1 + 0.012 * breath); c.drawImage(curled(), NAP.x, NAP.y, NAP.w, NAP.h); c.restore();
  // Its paws, and the tail around them.
  inked(c, 1.8, (c) => { c.fillStyle = FUR; for (const x of [58, 104]) { c.beginPath(); c.ellipse(x, -5, 19, 8.5, 0, 0, TAU); c.fill(); } }, FURLINE);
  c.save(); c.translate(84, -34 - 22 * lift - 0.8 * breath); c.rotate(0.07 - 0.1 * lift + (lift > 0.9 ? 0.05 * Math.sin(t * 0.05) : 0)); c.drawImage(FACES[lift > 0.4 ? 1 : 0](), FACE.x, FACE.y, FACE.w, FACE.h); c.restore();
  const flick = (Math.max(0, Math.sin(t * 0.009)) ** 6 + lift) * Math.sin(t * 0.09), q: P[] = [[-127, -50], [-136, 8], [-34, 0], [34 + 4 * flick, -13 - 12 * flick]];
  const tail = (from: number, to: number, color: string, w: number) => { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); for (let i = 0; i <= 12; i++) { const k = from + ((to - from) * i) / 12, j = 1 - k; c.lineTo(...([0, 1].map((n) => j * j * j * q[0][n] + 3 * j * j * k * q[1][n] + 3 * j * k * k * q[2][n] + k * k * k * q[3][n]) as P)); } c.stroke(); };
  c.lineCap = c.lineJoin = 'round';
  tail(0.06, 1, FURLINE, 25); tail(0, 1, FUR, 21); tail(0.93, 1, PATCH, 21);
  c.lineCap = 'butt'; for (const k of [0.42, 0.57, 0.72]) tail(k, k + 0.045, PATCH, 21);
  c.restore();
}
const still = once(() => { const [cv, c] = canvas(BOX.w * 2, BOX.h * 2); c.drawImage(flat(), 0, 0); c.scale(2, 2); c.translate(-BOX.x, -BOX.y); cat(c, 200, 0); return cv; });

export function drawDresser(c: Ctx, _frame: number, t: number, low: boolean, cheer: number) {
  const img = (low ? still : flat)(), y = BOX.y + BOX.h;
  c.drawImage(img, BOX.x, BOX.y, BOX.w, BOX.h);
  // More rows of drawers, as far down as a tall window can see.
  for (let i = 0; i < 4; i++) c.drawImage(img, 0, (BOX.h - ROW) * 2, BOX.w * 2, ROW * 2, BOX.x, y + i * ROW - 0.5, BOX.w, ROW + 1);
  if (!low) cat(c, t, cheer);
}
