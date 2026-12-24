// What a blow looks like from the inside: a skull, the arm that is in it, and a film that has seen better days.
import { mass } from '../bust';
import { clamp, fill, H, lerp, still, streaks, W } from '../cinema';
import { halo } from '../downpour';
import { blob, ink, tube, type Pt } from '../kj';
import { canvas, hash, once, TAU, type Ctx } from '../paint';
import { shadowOf, type Paint } from '../portrait';

const BONE: Paint = { color: '#d9d2ae', shade: '#4d4128', light: '#fffef0', rim: '#a8ffc0' }, TOOTH: Paint = { color: '#efe8cc', shade: '#8a7a52', light: '#ffffff', rim: '#ffffff' };
/** A layer of the x-ray, twice as fine as it is shown. */
const layer = (paint: (c: Ctx) => void) => once(() => { const [cv, c] = canvas(1000, 780); c.scale(2, 2); paint(c); return cv; });
/** A skull and what holds it up, looking left. Its face is at (110, 176) in a 500x390 picture. */
export const SKULL = layer((c) => {
  c.translate(286, 170); c.scale(-146, 146); c.rotate(-0.1);
  const S = (...pts: Pt[]) => blob(pts, 6), hard = (p: Path2D, k: Paint, box: number[], line = 0.014) => mass(c, p, k, box, line, 0.02), dark = 'rgba(28,10,6,0.94)', seam = (w: number, ...pts: Pt[]) => { c.fillStyle = dark; ink(c, pts, w, 0.4); };
  for (let i = 0; i < 5; i++) { // the neck, bent back
    c.save(); c.translate(-0.42 - i * 0.045 + i * i * 0.012, 0.58 + i * 0.235); c.rotate(0.2 - i * 0.07);
    hard(S([-0.22, -0.09], [0.16, -0.1], [0.2, 0], [0.16, 0.1], [-0.2, 0.1], [-0.24, 0]), BONE, [-0.2, 0.1, 0.16, -0.1]); hard(S([-0.2, -0.05], [-0.48, 0.02], [-0.52, 0.1], [-0.2, 0.07]), BONE, [-0.4, 0.1, -0.2, -0.05]); c.restore();
  }
  hard(S([-0.95, 1.5], [-0.4, 1.36], [0.1, 1.5], [0.75, 1.42], [1.1, 1.52], [0.8, 1.6], [0.1, 1.64], [-0.4, 1.52], [-0.9, 1.64]), BONE, [0, 1.7, 0.1, 1.36]); // collar bone
  for (let i = 0; i < 3; i++) hard(S([-0.6 - i * 0.1, 1.74 + i * 0.2], [0.1, 1.68 + i * 0.2], [0.8 + i * 0.05, 1.8 + i * 0.2], [0.78, 1.88 + i * 0.2], [0.1, 1.78 + i * 0.2], [-0.6, 1.84 + i * 0.2]), BONE, [0, 1.95, 0, 1.6]);
  hard(S([0.62, -0.26], [0.7, -0.5], [0.54, -0.86], [0.12, -1.07], [-0.42, -1.02], [-0.86, -0.68], [-1.02, -0.2], [-0.9, 0.18], [-0.56, 0.38], [-0.14, 0.32], [0.2, 0.22], [0.64, 0.12], [0.76, -0.06]), BONE, [-0.7, 0.4, 0.3, -0.95]);
  // The jaw has come loose.
  c.save(); c.translate(-0.24, 0.3); c.rotate(0.2); c.translate(0.24 - 0.08, -0.3 + 0.1);
  hard(S([-0.36, 0.22], [-0.24, 0.3], [-0.14, 0.2], [-0.04, 0.42], [0.06, 0.68], [0.3, 0.78], [0.62, 0.78], [0.88, 0.72], [0.95, 0.92], [0.84, 1.12], [0.46, 1.16], [0.04, 1.04], [-0.22, 0.72]), BONE, [0, 1.2, 0.3, 0.5]);
  for (let i = 0; i < 7; i++) { if (i === 5) continue; const x = 0.24 + i * 0.093; hard(S([x, 0.8], [x + 0.005, 0.66 - (i === 4 ? 0.05 : 0)], [x + 0.075, 0.66], [x + 0.08, 0.8]), TOOTH, [x, 0.8, x + 0.05, 0.64], 0.01); }
  seam(0.03, [0.4, 0.82], [0.46, 0.94], [0.4, 1.02], [0.48, 1.16]); c.restore();
  hard(S([0.26, -0.12], [0.66, -0.18], [0.8, -0.02], [0.82, 0.12], [0.93, 0.36], [0.94, 0.52], [0.6, 0.6], [0.26, 0.52], [0.08, 0.34], [0.1, 0.06]), BONE, [0.1, 0.6, 0.7, -0.1]);
  hard(S([0.44, 0.18], [0.24, 0.16], [-0.12, 0.13], [-0.36, 0.16], [-0.34, 0.24], [-0.1, 0.24], [0.2, 0.32], [0.42, 0.34]), BONE, [0, 0.34, 0.1, 0.12]); // cheek
  c.fillStyle = dark; c.fill(S([0.34, 0.0], [0.42, -0.14], [0.62, -0.15], [0.72, 0], [0.66, 0.15], [0.46, 0.18])); c.fill(S([0.84, 0.1], [0.74, 0.32], [0.82, 0.37], [0.93, 0.34])); c.fill(S([-0.52, 0.22], [-0.44, 0.16], [-0.38, 0.24], [-0.46, 0.3]));
  for (let i = 0; i < 7; i++) { if (i === 6) continue; const x = 0.3 + i * 0.09; hard(S([x, 0.5], [x + 0.003, 0.68 + (i === 5 ? 0.05 : 0)], [x + 0.072, 0.68], [x + 0.078, 0.5]), TOOTH, [x, 0.7, x + 0.05, 0.5], 0.01); }
  hard(S([0.3, -0.18], [0.5, -0.27], [0.74, -0.24], [0.8, -0.14], [0.62, -0.13], [0.4, -0.12]), BONE, [0.4, -0.1, 0.5, -0.28]); // brow
  c.strokeStyle = 'rgba(70,48,24,0.75)'; c.lineWidth = 0.012; c.lineJoin = 'round'; // where it grew together
  for (const line of [[[-0.1, -1.05], [-0.16, -0.7], [-0.08, -0.4], [-0.2, -0.1], [-0.12, 0.2]], [[-0.95, -0.4], [-0.72, -0.3], [-0.6, 0], [-0.62, 0.3]]] as Pt[][]) { c.beginPath(); for (let i = 0; i < line.length - 1; i++) for (let j = 0; j < 9; j++) { const q = j / 9; c.lineTo(lerp(line[i][0], line[i + 1][0], q) + (hash(i * 9 + j) - 0.5) * 0.045, lerp(line[i][1], line[i + 1][1], q)); } c.stroke(); }
  c.fillStyle = 'rgba(110,12,14,0.5)'; for (let i = 0; i < 26; i++) { const x = 0.05 + 0.8 * hash(i), y = 0.2 + 0.5 * hash(i + 30), q = 0.02 + 0.06 * hash(i + 60) ** 2; c.beginPath(); c.ellipse(x, y, q, q * 1.8, 0.2, 0, TAU); c.fill(); }
});
/** Where the bone gives: from the face backward. */
const CRACKS: Pt[][] = Array.from({ length: 11 }, (_, i) => { const a = -0.95 + i * 0.2, pts: Pt[] = [[128, 168]]; let d = 0; for (let j = 0; j < 7; j++) { d += 14 + 24 * hash(i * 7 + j); const b = a + (hash(i * 11 + j) - 0.5) * 0.5; pts.push([128 + Math.cos(b) * d, 168 + Math.sin(b) * d]); } return pts; });
/** His arm, and everything in it. The knuckles are at (470, 160) in a 500x390 picture. */
export const ARM = layer((c) => {
  const flesh = blob([[-20, 96], [90, 92], [210, 112], [318, 120], [350, 104], [420, 96], [468, 112], [484, 150], [476, 204], [430, 226], [352, 216], [310, 206], [200, 236], [90, 262], [-20, 274]], 5);
  c.save(); c.shadowColor = '#5dff9a'; c.shadowBlur = 26; c.fillStyle = 'rgba(96,230,140,0.34)'; c.fill(flesh); c.restore();
  c.save(); c.clip(flesh); const g = c.createLinearGradient(0, 90, 0, 270); g.addColorStop(0, 'rgba(190,255,205,0.6)'); g.addColorStop(0.3, 'rgba(110,235,150,0.18)'); g.addColorStop(0.8, 'rgba(40,150,90,0.25)'); g.addColorStop(1, 'rgba(180,255,200,0.5)'); c.fillStyle = g; c.fillRect(-20, 60, 540, 240);
  c.strokeStyle = 'rgba(200,255,215,0.35)'; c.lineWidth = 1.6; for (let i = 0; i < 16; i++) { const y = 104 + i * 10; c.beginPath(); c.moveTo(-10, y + 6); c.bezierCurveTo(100, y - 14 + hash(i) * 26, 210, y + 10 * hash(i + 4), 320, 130 + i * 4.6); c.stroke(); } c.restore();
  c.strokeStyle = '#c9ffd8'; c.lineWidth = 2.4; c.stroke(flesh);
  const pale: Paint = { color: '#c8f5cf', shade: '#3f8f5c', light: '#ffffff', rim: '#ffffff' }, bone = (a: Pt, b: Pt, w: number) => { const l = Math.hypot(b[0] - a[0], b[1] - a[1]); c.save(); c.translate(...a); c.rotate(Math.atan2(b[1] - a[1], b[0] - a[0])); mass(c, blob([[0, -w], [w, -w * 0.7], [l * 0.5, -w * 0.42], [l - w, -w * 0.72], [l, -w * 1.02], [l + w * 0.45, -w * 0.3], [l + w * 0.3, w * 0.4], [l, w], [l - w, w * 0.7], [l * 0.5, w * 0.44], [w, w * 0.7], [0, w], [-w * 0.4, 0]], 5), pale, [l * 0.4, w, l * 0.5, -w], 1.4, 1.5); c.restore(); };
  bone([-60, 150], [306, 140], 15); bone([-60, 214], [304, 184], 12);
  for (const [i, [x, y, r]] of [[326, 134, 11], [330, 156, 12], [326, 178, 11], [344, 188, 9], [350, 142, 11], [352, 164, 11]].entries()) mass(c, blob(Array.from({ length: 9 }, (_, j) => { const a = (j / 9) * TAU, d = r * (0.85 + 0.35 * hash(i * 9 + j)); return [x + Math.cos(a) * d, y + Math.sin(a) * d] as Pt; }), 5), pale, [x, y + r, x, y - r], 1.4, 1.5);
  for (const [i, y] of [120, 142, 164, 186].entries()) { const k = [466, 474, 470, 456][i]; bone([366, 138 + i * 15], [k - 26, y], 7); bone([k - 14, y + 2], [k - 6, y + 22], 6.5); bone([k - 14, y + 27], [k - 44, y + 24], 5); }
  bone([352, 192], [396, 208], 7); bone([404, 208], [440, 200], 6);
});
const inkOfLayer = (img: () => HTMLCanvasElement, color: string) => once(() => shadowOf(img(), color));
export const SKULL_K = inkOfLayer(SKULL, '#050308'), SKULL_W = inkOfLayer(SKULL, '#ffffff'), SKULL_R = inkOfLayer(SKULL, '#ff2430'), SKULL_C = inkOfLayer(SKULL, '#2affd0'), SKULL_A = inkOfLayer(SKULL, '#ff9a2a'), ARM_K = inkOfLayer(ARM, '#050308'), ARM_W = inkOfLayer(ARM, '#ffffff');
export const FILM = still((c) => { fill(c, '#020a06'); const g = c.createRadialGradient(430, 190, 40, 420, 200, 520); g.addColorStop(0, '#1f6a3e'); g.addColorStop(0.5, '#0d3420'); g.addColorStop(1, '#020805'); fill(c, g); for (let i = 0; i < 900; i++) { c.fillStyle = i % 2 ? 'rgba(160,255,190,0.09)' : 'rgba(0,0,0,0.28)'; const r = 0.6 + 3 * hash(i + 5) ** 5; c.fillRect(hash(i) * W, hash(i + 1000) * H, r, r * (1 + 6 * hash(i + 9) ** 6)); } streaks(c, 40, 4, [0, 0, W, H], 260, 3, 'rgba(0,0,0,0.35)'); streaks(c, 26, 60, [0, 0, W, H], 300, 1.4, 'rgba(150,255,190,0.12)'); });
/** Everything in its place: `push` is how far the arm is in, 0..1. */
export const place = (c: Ctx, img: () => HTMLCanvasElement, skull: boolean, push: number, dx = 0) => (skull ? c.drawImage(img(), 330 + push * 6 + dx, -8, 500, 390) : c.drawImage(img(), -36 + push * 20 + dx, 12, 500, 390));
export const cracked = (c: Ctx, k: number, w: number, color: string, push: number) => { c.save(); c.translate(330 + push * 6, -8); c.strokeStyle = color; c.lineCap = c.lineJoin = 'round'; for (const [i, line] of CRACKS.entries()) { const n = Math.floor(clamp(k * 1.3 - i * 0.03) * line.length); if (n < 2) continue; c.lineWidth = w * (1 - (i % 3) * 0.24); c.beginPath(); line.slice(0, n).forEach(([x, y]) => c.lineTo(x, y)); c.stroke(); } c.restore(); };
export const GREEN = halo('80,255,150');

// ---------- Jun's ----------

/** Cracks that run out from (x, y) toward `ang`, `cone` wide to each side: `k` 0..1 how far they have come. */
export function fissures(c: Ctx, x: number, y: number, ang: number, cone: number, n: number, far: number, seed: number, k: number, w: number, color: string) {
  c.strokeStyle = color; c.lineCap = c.lineJoin = 'round';
  for (let i = 0; i < n; i++) {
    const a = ang + cone * (((i + 0.5) / n) * 2 - 1), m = 7, reach = clamp(k * 1.4 - hash(seed + i) * 0.4) * m;
    let [px, py] = [x, y]; c.lineWidth = w * (0.5 + 0.6 * hash(seed + i + 9)); c.beginPath(); c.moveTo(px, py);
    for (let j = 0; j < reach; j++) { const q = Math.min(1, reach - j), b = a + (hash(seed + i * 11 + j) - 0.5) * 1.1, l = (far / m) * (0.6 + 0.8 * hash(seed + i * 7 + j)) * q; px += Math.cos(b) * l; py += Math.sin(b) * l; c.lineTo(px, py); if (j === 2 && i % 2 && q === 1) { const e = b + 0.8; c.lineTo(px + Math.cos(e) * l, py + Math.sin(e) * l); c.moveTo(px, py); } }
    c.stroke();
  }
}
/** His arm bent double, and the point of the elbow at (446, 214): seen through, in one kind of light. */
const elbowIn = (line: string, flesh: string, lit: string) => still((c) => {
  const skin = blob([[418, 214], [432, 166], [486, 122], [620, 66], [860, -10], [860, 176], [700, 196], [610, 214], [700, 268], [860, 366], [860, 470], [760, 470], [640, 372], [520, 296], [440, 262]], 6);
  c.fillStyle = flesh; c.fill(skin);
  c.save(); c.clip(skin); c.strokeStyle = lit; c.globalAlpha = 0.16; c.lineWidth = 2; for (let i = 0; i < 26; i++) { const y = -10 + i * 17; c.beginPath(); c.moveTo(430, 214); c.quadraticCurveTo(600, lerp(214, y, 0.7) + 10 * hash(i), 860, y); c.stroke(); } c.restore();
  c.strokeStyle = line; c.lineWidth = 2; c.globalAlpha = 0.75; c.stroke(skin); c.globalAlpha = 1;
  const bone = (p: Path2D) => { c.fillStyle = lit; c.globalAlpha = 0.34; c.fill(p); c.globalAlpha = 0.24; for (const w of [12, 7]) { c.strokeStyle = lit; c.lineWidth = w; c.stroke(p); } c.globalAlpha = 1; c.strokeStyle = line; c.lineWidth = 2.6; c.stroke(p); };
  bone(blob([[470, 176], [448, 192], [452, 216], [478, 224], [506, 214], [520, 194], [560, 168], [690, 116], [860, 62], [860, 28], [690, 84], [560, 134], [510, 146], [486, 154]], 6)); // above
  bone(blob([[456, 206], [430, 196], [420, 220], [430, 250], [462, 262], [560, 318], [760, 440], [790, 420], [580, 300], [494, 238], [488, 214], [474, 220]], 6)); // the hook of it
  bone(blob([[492, 226], [476, 244], [492, 262], [518, 264], [620, 318], [800, 422], [820, 402], [630, 300], [530, 244], [516, 226]], 6));
});
export const ELBOW_A = elbowIn('#ffe89a', 'rgba(196,96,28,0.62)', '#ffc24a'), ELBOW_R = elbowIn('#ff9a86', 'rgba(176,6,14,0.86)', '#ff3a30'), ELBOW_G = elbowIn('#dcffe2', 'rgba(104,186,122,0.55)', '#9affb4');
/** The side of a chest, looking right: a spine, and every rib on it. With `gone` the ones in the middle have given way. */
const cage = (gone: boolean) => still((c) => {
  const pale: Paint = { color: '#efe3b8', shade: '#7a3a1c', light: '#ffffff', rim: '#ffb03a' }, dark: Paint = { color: '#b04a1a', shade: '#4a0d08', light: '#ff8a2a', rim: '#ff5a1a' }, part = (p: Path2D, k: Paint, box: number[]) => mass(c, p, k, box, 1.5, 2), sx = (y: number) => 72 - 40 * Math.sin((y + 60) * 0.0072);
  const rib = (i: number, k: Paint, low: number, w: number) => {
    const y = -78 + i * 45 + low, x = sx(y) + 20, end = 344 - Math.max(0, i - 6) * 74 - low * 0.3, pts = [[x, y, w * 0.8], [x + (end - x) * 0.24, y + 46, w * 1.1], [x + (end - x) * 0.58, y + 66, w * 1.05], [x + (end - x) * 0.86, y + 50, w * 0.9], [end, y + 26, w * 0.7]], box = [x, y + 90, x + 20, y + 20];
    if (!gone || i < 3 || i > 7) { part(tube(pts, 7), k, box); return; }
    const at = 0.5 + 0.22 * hash(i + 3), px = lerp(x, end, at), py = y + 62, half = (a: number[][], dx: number, dy: number, turn: number) => { c.save(); c.translate(px + dx, py + dy); c.rotate(turn); c.translate(-px, -py); part(tube(a, 6), k, box); c.restore(); };
    half([pts[0], pts[1], [px - 14, py + 2, w], [px - 4, py - 5, w * 0.3]], -8, 8 * hash(i), 0.12); half([[px + 4, py + 6, w * 0.3], [px + 16, py, w], pts[3], pts[4]], -34 - 20 * hash(i + 5), (hash(i + 9) - 0.5) * 34, (hash(i + 7) - 0.5) * 0.9);
    for (let j = 0; j < 4; j++) { const q = 5 + 9 * hash(i * 4 + j), a = px - 60 + 110 * hash(i * 9 + j), b = py - 34 + 70 * hash(i * 5 + j); part(blob([[a - q, b], [a, b - q * 0.6], [a + q * 1.4, b + q * 0.2], [a + q * 0.2, b + q * 0.7]], 3), k, [a, b + q, a, b - q]); }
  };
  for (let i = 9; i >= 0; i--) rib(i, dark, 22, 13); // the other side
  for (let i = 0; i < 11; i++) { const y = -66 + i * 43, x = sx(y); c.save(); c.translate(x, y); c.rotate(0.26 * Math.cos((y + 60) * 0.0072)); part(blob([[-6, -14], [-42, -4], [-54, 12], [-40, 16], [-8, 10]], 5), pale, [-20, 14, -20, -10]); part(blob([[-14, -17], [18, -19], [22, 0], [18, 17], [-14, 17], [-18, 0]], 5), pale, [0, 18, 0, -18]); c.restore(); }
  for (let i = 0; i < 10; i++) rib(i, pale, 0, 17);
  if (!gone) part(tube([[348, -40, 20], [356, 80, 24], [346, 190, 20], [330, 236, 9]], 7), pale, [330, 100, 366, 90]);
});
export const RIBS = cage(false), RIBS_OUT = cage(true), RIBS_K = once(() => shadowOf(RIBS(), '#050308'));
