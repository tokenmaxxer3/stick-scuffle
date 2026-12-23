// The head of the storm dragon, painted once, three times as fine as it is drawn, with whiskers and light that move.
import { canvas, glow, halo, once } from './downpour';
import type { Pt } from './kj';
import { hash, TAU, type Ctx } from './paint';

const LINE = '#050a28', ICE = halo('120,235,255'), EYE = halo('255,232,140');
const [X, Y, BW, BH, RES] = [-270, -210, 540, 400, 2.4];

/** A smooth line through all of its points. */
function through(c: Ctx, pts: Pt[], closed = false) {
  const n = pts.length, p = (i: number): Pt => (closed ? pts[(i + n) % n] : pts[Math.max(0, Math.min(n - 1, i))]);
  c.moveTo(...p(0));
  for (let i = 0; i < (closed ? n : n - 1); i++) { const [a, b, d, e] = [p(i - 1), p(i), p(i + 1), p(i + 2)]; c.bezierCurveTo(b[0] + (d[0] - a[0]) / 6, b[1] + (d[1] - a[1]) / 6, d[0] - (e[0] - b[0]) / 6, d[1] - (e[1] - b[1]) / 6, d[0], d[1]); }
}
/** Something that grows out of `root`, bends, and ends in a point. */
function blade(c: Ctx, root: Pt, ang: number, len: number, w: number, bend: number, fill: string | CanvasGradient, line = 4) {
  const [ca, sa] = [Math.cos(ang), Math.sin(ang)], at = (q: number, o: number): Pt => { const s = bend * q * q * len; return [root[0] + ca * q * len - sa * (s + o), root[1] + sa * q * len + ca * (s + o)]; };
  c.beginPath();
  for (let i = 0; i <= 12; i++) { const q = i / 12; c.lineTo(...at(q, w * (1 - q) ** 0.8 * (1 + 0.3 * Math.sin(q * 3)))); }
  for (let i = 12; i >= 0; i--) { const q = i / 12; c.lineTo(...at(q, -w * (1 - q) ** 0.8 * (1 + 0.3 * Math.sin(q * 3)))); }
  c.closePath();
  if (line) { c.strokeStyle = LINE; c.lineWidth = line * 2; c.stroke(); }
  c.fillStyle = fill; c.fill();
}
const SKULL: Pt[] = [[-74, 6], [-66, -38], [-34, -66], [8, -72], [42, -66], [72, -50], [100, -38], [138, -42], [168, -58], [198, -62], [222, -46], [230, -22], [220, 2], [198, 12], [168, 4], [134, 12], [98, 24], [62, 30], [30, 44], [6, 62], [-30, 66], [-62, 44]];
const JAW: Pt[] = [[-46, 40], [-10, 56], [18, 72], [50, 96], [92, 116], [136, 122], [170, 114], [190, 98], [196, 116], [182, 140], [146, 154], [98, 152], [46, 138], [0, 112], [-36, 82]];
const paint = (c: Ctx) => {
  c.lineJoin = c.lineCap = 'round';
  const grad = (x0: number, y0: number, x1: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(x0, y0, x1, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
  // The mane: three coats of it, the longest at the back.
  for (const [n, r, l, w, cols, k] of [[13, 34, 178, 21, ['#0a1450', '#1a3fb0', '#5fb8ff'], 1], [12, 30, 138, 18, ['#102070', '#2c6ae0', '#a8ecff'], 2], [10, 26, 96, 14, ['#1a3ba0', '#58a8ff', '#ffffff'], 3]] as const) for (let i = 0; i < n; i++) {
    const a = Math.PI + 0.98 - (i / (n - 1)) * 2.1 + (hash(i + k * 20) - 0.5) * 0.16, root: Pt = [-34 + Math.cos(a) * r * 0.7, -4 + Math.sin(a) * r * 1.6], len = l * (0.72 + 0.5 * hash(i * 3 + k)), tip: Pt = [root[0] + Math.cos(a) * len, root[1] + Math.sin(a) * len];
    blade(c, root, a, len, w, (i / n - 0.45) * -0.55 + 0.14 * Math.sin(i * 2 + k), grad(...root, ...tip, ...cols), 3.2);
  }
  // Horns, ringed, with a second point halfway.
  for (const [dx, dy, dark] of [[26, 4, true], [0, 0, false]] as const) {
    const cols = dark ? ['#4a3f5c', '#8b7a6a'] : ['#7a6a6a', '#ffe9b0', '#ffffff'], root: Pt = [-10 + dx, -56 + dy];
    blade(c, [root[0] - 52, root[1] - 40], -1.75, 62, 8, -0.3, grad(root[0] - 52, root[1] - 40, root[0] - 66, root[1] - 100, ...cols), 3.4);
    blade(c, root, -2.45, 196, 15, 0.42, grad(root[0], root[1], root[0] - 170, root[1] - 70, ...cols), 3.6);
    if (!dark) { c.strokeStyle = 'rgba(60,44,60,0.65)'; c.lineWidth = 2.6; for (let i = 0; i < 7; i++) { const q = 0.06 + i * 0.075, [ca, sa] = [Math.cos(-2.45), Math.sin(-2.45)], s = 0.42 * q * q * 196, m: Pt = [root[0] + ca * q * 196 - sa * s, root[1] + sa * q * 196 + ca * s], w = 13 * (1 - q); c.beginPath(); c.moveTo(m[0] + sa * w, m[1] - ca * w); c.quadraticCurveTo(m[0] + ca * 7, m[1] + sa * 7, m[0] - sa * w, m[1] + ca * w); c.stroke(); } }
  }
  // Inside the mouth: dark, and something burning at the back of the throat.
  c.fillStyle = '#1d0220'; c.beginPath(); through(c, [[-10, 40], [60, 28], [130, 10], [214, 4], [204, 60], [188, 108], [140, 126], [92, 120], [44, 96], [0, 72]], true); c.strokeStyle = LINE; c.lineWidth = 9; c.stroke(); c.fill();
  c.save(); c.clip();
  c.fillStyle = grad(20, 60, 200, 60, '#7a0b3c', '#4a0630', '#1d0220'); c.fillRect(-20, 0, 260, 140);
  glow(c, ICE, 26, 62, 120, 1); glow(c, ICE, 20, 62, 62, 1);
  c.strokeStyle = 'rgba(255,120,150,0.5)'; c.lineWidth = 4; for (let i = 0; i < 6; i++) { c.beginPath(); c.arc(74 + i * 22, -6 - i * 3, 34, 0.7, 2.2); c.stroke(); }
  c.restore();
  const tongue: Pt[] = [[24, 78], [60, 88], [104, 92], [146, 78], [186, 46], [200, 52], [176, 92], [138, 116], [92, 116], [48, 100]];
  c.fillStyle = grad(40, 60, 180, 110, '#ff5a7c', '#c01848', '#7a0b34'); c.beginPath(); through(c, tongue, true); c.strokeStyle = LINE; c.lineWidth = 6; c.stroke(); c.fill();
  c.strokeStyle = 'rgba(255,190,200,0.7)'; c.lineWidth = 3; c.beginPath(); through(c, [[50, 92], [100, 98], [146, 84], [184, 56]]); c.stroke();
  const ivory = (p: Pt, a: number, l: number, w: number, bend: number) => blade(c, p, a, l, w, bend, grad(p[0], p[1], p[0] + Math.cos(a) * l, p[1] + Math.sin(a) * l, '#d9c8a8', '#ffffff', '#ffffff'), 2.6);
  // The far row of teeth is darker.
  for (let i = 0; i < 6; i++) blade(c, [96 + i * 19, 20 - i * 3], 1.5, 17 + 4 * hash(i), 6, 0.1, '#8d9ac0', 2);
  // Lower jaw, with its beard.
  for (let i = 0; i < 8; i++) { const q = i / 7, p: Pt = [30 + q * 130, 128 + 20 * Math.sin(q * 2.4)]; blade(c, p, 2.3 - q * 0.55, 52 + 40 * hash(i + 5), 10, -0.4, grad(p[0], p[1], p[0] - 40, p[1] + 60, '#1a3ba0', '#7fd0ff', '#ffffff'), 3); }
  c.beginPath(); through(c, JAW, true); c.strokeStyle = LINE; c.lineWidth = 9; c.stroke(); c.fillStyle = grad(0, 50, 0, 156, '#3f86ea', '#1b3fb8', '#0a1656'); c.fill();
  c.save(); c.clip();
  c.fillStyle = 'rgba(200,240,255,0.75)'; c.beginPath(); through(c, [[-30, 96], [10, 124], [60, 146], [110, 158], [190, 146], [190, 170], [40, 170], [-40, 130]], true); c.fill();
  c.strokeStyle = 'rgba(10,22,86,0.6)'; c.lineWidth = 2.4; for (let i = 0; i < 9; i++) { c.beginPath(); c.moveTo(4 + i * 21, 118 + 15 * Math.sin(i * 0.4)); c.lineTo(-2 + i * 21, 170); c.stroke(); }
  scales(c, 0.8, 60);
  c.strokeStyle = 'rgba(220,248,255,0.9)'; c.lineWidth = 5; c.beginPath(); through(c, JAW.slice(1, 8).map(([x, y]): Pt => [x, y + 5])); c.stroke();
  c.restore();
  ivory([182, 108], -1.75, 50, 9, 0.24); ivory([160, 118], -1.62, 27, 7, 0.2);
  for (let i = 0; i < 5; i++) ivory([138 - i * 20, 121 - i * i * 1.9], -1.5 + i * 0.05, 21 + 8 * hash(i + 3), 6.5, 0.16);
  // The skull.
  c.beginPath(); through(c, SKULL, true); c.strokeStyle = LINE; c.lineWidth = 9; c.stroke(); c.fillStyle = grad(0, -74, 0, 66, '#d8f8ff', '#5fb0ff', '#2a62d8', '#122a86', '#0a1656'); c.fill();
  c.save(); c.clip();
  scales(c, 1, 0);
  c.fillStyle = 'rgba(6,14,66,0.5)'; c.beginPath(); through(c, [[-80, 30], [-30, 34], [10, 34], [60, 14], [110, 6], [170, -8], [232, -6], [232, 40], [60, 70], [-80, 80]], true); c.fill();
  c.strokeStyle = 'rgba(236,252,255,0.95)'; c.lineWidth = 7; c.beginPath(); through(c, [[-60, -40], [-30, -62], [8, -68], [42, -62], [72, -46], [100, -34], [138, -38], [168, -54], [198, -57]]); c.stroke();
  c.strokeStyle = 'rgba(120,235,255,0.7)'; c.lineWidth = 3; c.beginPath(); through(c, [[232, -20], [218, 2], [198, 9], [168, 1], [134, 9], [98, 21], [62, 27], [30, 41]]); c.stroke();
  c.fillStyle = LINE; c.beginPath(); through(c, [[196, -40], [212, -44], [220, -34], [208, -28], [194, -30]], true); c.fill(); // nostril
  c.strokeStyle = LINE; c.lineWidth = 3.4; for (const [a, b, d] of [[[174, -44], [166, -26], [180, -10]], [[156, -38], [146, -22], [158, -6]], [[134, -34], [126, -18], [136, -2]]] as Pt[][]) { c.beginPath(); through(c, [a, b, d]); c.stroke(); } // it is snarling
  c.restore();
  // Upper teeth, the two big ones in front.
  ivory([206, 6], 1.72, 56, 10, 0.22); ivory([180, 5], 1.66, 34, 8, 0.2);
  for (let i = 0; i < 6; i++) ivory([158 - i * 21, 8 + i * 4.4], 1.6, 20 + 9 * hash(i + 11), 7, 0.14);
  // Spines down its nose and over the brow.
  for (const [x, y, l, w] of [[172, -56, 26, 8], [146, -44, 22, 7], [118, -38, 20, 7]] as const) blade(c, [x, y], -2.1, l, w, 0.2, '#dff8ff', 3);
  // The eye sits deep under the brow, and it is lit from the inside.
  c.fillStyle = '#040720'; c.beginPath(); through(c, [[12, -24], [34, -42], [66, -44], [92, -30], [74, -14], [40, -10]], true); c.fill();
  glow(c, EYE, 56, -27, 60, 0.9);
  c.fillStyle = grad(26, -40, 80, -14, '#ffffff', '#ffe27a', '#ff9a2e'); c.beginPath(); through(c, [[24, -24], [42, -36], [66, -37], [84, -27], [64, -18], [40, -18]], true); c.fill();
  c.fillStyle = LINE; c.beginPath(); c.ellipse(60, -27, 3.4, 10, 0.12, 0, TAU); c.fill(); c.fillStyle = '#ffffff'; c.beginPath(); c.arc(52, -31, 2.6, 0, TAU); c.fill();
  c.beginPath(); through(c, [[-10, -44], [20, -68], [56, -70], [92, -48], [112, -26], [88, -34], [60, -41], [30, -40], [8, -26]], true); c.strokeStyle = LINE; c.lineWidth = 6; c.stroke(); c.fillStyle = grad(0, -72, 0, -28, '#eafcff', '#58a8ff', '#1b3fb8'); c.fill();
  for (const [x, y, l] of [[4, -58, 46], [30, -68, 40], [58, -66, 30]] as const) blade(c, [x, y], -2.5, l, 9, 0.24, grad(x, y, x - 30, y - 30, '#58a8ff', '#ffffff'), 3.2);
  // Fins behind the cheek.
  for (let i = 0; i < 5; i++) blade(c, [-26 + i * 3, -14 + i * 18], 2.75 - i * 0.24, 76 - i * 5, 12, -0.14, grad(-26, 0, -100, 40, '#1b3fb8', '#6df0ff', '#ffffff'), 3.2);
};
/** Row over row of shingles, brighter where the light falls. */
function scales(c: Ctx, k: number, y0: number) {
  c.lineWidth = 1.8;
  for (let r = 0; r < 14; r++) for (let i = 0; i < 24; i++) { const x = -78 + i * 13.5 + (r % 2) * 6.7, y = -70 + y0 + r * 11, near = 1 - Math.min(1, Math.max(0, (x - 40) / 170)); if (near < 0.08) continue; c.strokeStyle = `rgba(${r < 5 ? '225,248,255' : '110,190,255'},${0.55 * near * k})`; c.fillStyle = `rgba(8,20,90,${0.2 * near * k})`; c.beginPath(); c.arc(x, y, 7.6, -0.2, Math.PI * 0.86); c.fill(); c.stroke(); }
}
export const DRAGON = once(() => { const [cv, c] = canvas(BW * RES, BH * RES); c.scale(RES, RES); c.translate(-X, -Y); paint(c); return cv; });
/** The head around its cheek, looking along +x. `t` in seconds moves the whiskers. */
export function dragonHead(c: Ctx, t: number, lit = 1) {
  c.drawImage(DRAGON(), X, Y, BW, BH);
  glow(c, EYE, 56, -27, 46 + 8 * Math.sin(t * 9), 0.55 * lit);
  glow(c, ICE, 60, 66, 120, 0.28 + 0.2 * Math.sin(t * 13) * lit);
  c.lineCap = 'round';
  for (const [x, y, len, up, ph] of [[214, -30, 260, -58, 0], [204, -20, 210, 40, 2]]) { // it has whiskers, and they are never still
    const p: Pt[] = Array.from({ length: 9 }, (_, i) => { const q = i / 8; return [x + 40 * Math.sin(q * 3) - q * len, y + up * q + 26 * q * Math.sin(q * 7 - t * 6 + ph)]; });
    for (const [col, w] of [[LINE, 9], ['#7fd0ff', 5], ['#ffffff', 1.8]] as const) { c.strokeStyle = col; for (let i = 0; i < 8; i++) { c.lineWidth = w * (1 - i / 9.5); c.beginPath(); c.moveTo(...p[i]); c.lineTo(...p[i + 1]); c.stroke(); } }
  }
}
