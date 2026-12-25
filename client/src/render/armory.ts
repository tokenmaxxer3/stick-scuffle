// Arsen's thirteen weapons: what each looks like, and the light it fights with. Painted once, then stamped; `paintArm` paints one
// afresh, for close-ups in the cutscene. Who holds what, when and how is in arsen.ts. Two are Sen's: his sword, and the same in its sheath (see iai.ts).
// The last three are Vesper's (vesper.ts, nightfall.ts).
import { canvas, once, poly, TAU, type Ctx } from './paint';
import { halo } from './downpour';
import { EDGE, scabbard, sword } from './sen';
import { daybreak, evenfall, EVEN } from './vesper';

export type Arm = 'katana' | 'dagger' | 'trident' | 'scythe' | 'claws' | 'moon' | 'bike' | 'pistol' | 'longsword' | 'staff' | 'stick' | 'gun' | 'greatsword' | 'hat' | 'tachi' | 'saya' | 'evenfall' | 'evenlit' | 'daybreak';

const RES = 5, OUT = '#0d0b18';
/**
 * Each lies along +x with the hand at 0,0 and its business side down (+y): [left, top, width, height] of its picture.
 * The bike stands on 0,0 instead, and the hat sits on it.
 */
const FRAME: Record<Arm, [number, number, number, number]> = {
  katana: [-24, -20, 104, 34], dagger: [-14, -12, 48, 24], trident: [-52, -20, 154, 40], scythe: [-54, -26, 142, 96], claws: [-20, -16, 62, 34],
  moon: [-30, -42, 58, 84], bike: [-60, -62, 126, 68], pistol: [-14, -14, 50, 36], longsword: [-34, -18, 144, 36], staff: [-80, -11, 160, 22],
  stick: [-11, -8, 46, 16], gun: [-40, -26, 150, 50], greatsword: [-40, -26, 160, 52], hat: [-22, -20, 44, 28], tachi: [-16, -12, 94, 22], saya: [-16, -12, 94, 22],
  evenfall: [-28, -24, 132, 42], evenlit: [-32, -34, 148, 60], daybreak: [-22, -11, 72, 22],
};
/** [deep, middle, hot]: the color of what each of them leaves in the air, and of his eyes while he holds it. */
export const HUE: Record<Arm, [string, string, string]> = {
  katana: ['#1f7fc4', '#7fe6ff', '#ffffff'], dagger: ['#6a22d8', '#b98aff', '#ffffff'], trident: ['#a8761c', '#ffd25e', '#fffbe6'], scythe: ['#a80d22', '#ff4a56', '#fff0f0'],
  claws: ['#5b7896', '#cfe4f6', '#ffffff'], moon: ['#1d4fe0', '#6fb4ff', '#f2faff'], bike: ['#d81a86', '#ff7ad0', '#fff2fb'], pistol: ['#e06a10', '#ffc23a', '#fffbe0'],
  longsword: ['#4f9a10', '#b6ff2e', '#fbffe8'], staff: ['#d8400a', '#ff9a2e', '#fff3c8'], stick: ['#b01ad0', '#ff6ae6', '#fff0ff'], gun: ['#0f58d8', '#54c2ff', '#f4fcff'],
  greatsword: ['#c22c06', '#ff8a24', '#fff0c0'], hat: ['#a80d22', '#ff4a56', '#ffffff'], tachi: ['#1c246e', EDGE[1], EDGE[2]], saya: ['#10133a', '#5f7aa8', '#d3ece0'],
  evenfall: [EVEN[2], EVEN[0], EVEN[1]], evenlit: [EVEN[2], EVEN[0], '#ffffff'], daybreak: ['#7d6a3a', '#ffe2a0', '#ffffff'],
};
/** The same as light. */
export const LIGHT = Object.fromEntries((Object.keys(HUE) as Arm[]).map((a) => { const n = parseInt(HUE[a][1].slice(1), 16); return [a, halo(`${n >> 16},${(n >> 8) & 255},${n & 255}`)]; })) as Record<Arm, () => HTMLCanvasElement>;
/** How far each sticks out of the hand, and how much of it from there to the tip cuts. */
export const TIP: Record<Arm, [number, number]> = { katana: [74, 0.55], dagger: [30, 0.6], trident: [98, 0.3], scythe: [78, 0.5], claws: [38, 0.6], moon: [26, 0.5], bike: [50, 0.4], pistol: [30, 0.3], longsword: [104, 0.6], staff: [74, 0.35], stick: [32, 0.4], gun: [104, 0.3], greatsword: [114, 0.72], hat: [16, 0.3], tachi: [71, 0.5], saya: [74, 0.3], evenfall: [96, 0.62], evenlit: [100, 0.8], daybreak: [45, 0.7] };

const outline = (c: Ctx, path: () => void, fill: string | CanvasGradient, w = 2.4) => { c.beginPath(); path(); c.closePath(); c.lineJoin = 'round'; c.strokeStyle = OUT; c.lineWidth = w; c.stroke(); c.fillStyle = fill; c.fill(); };
const down = (c: Ctx, y0: number, y1: number, ...stops: string[]) => { const g = c.createLinearGradient(0, y0, 0, y1); stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s)); return g; };
const line = (c: Ctx, color: string, w: number, ...pts: number[][]) => { c.strokeStyle = color; c.lineWidth = w; c.lineCap = c.lineJoin = 'round'; c.beginPath(); for (const [x, y] of pts) c.lineTo(x, y); c.stroke(); };
const inside = (c: Ctx, path: () => void, paint: () => void) => { c.save(); c.beginPath(); path(); c.clip(); paint(); c.restore(); };
const lit = (c: Ctx, color: string, blur: number, paint: () => void) => { c.save(); c.shadowColor = color; c.shadowBlur = blur * RES; paint(); c.restore(); };
const bolt = (c: Ctx, x: number, y: number, r: number, color = '#dfe5f5') => { c.fillStyle = OUT; c.beginPath(); c.arc(x, y, r + 0.7, 0, TAU); c.fill(); c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, TAU); c.fill(); };
/** A grip with something wound around it. */
function grip(c: Ctx, x0: number, x1: number, r: number, dark: string, light: string, step = 3.4) {
  const box = () => c.roundRect(x0, -r, x1 - x0, r * 2, r * 0.6);
  outline(c, box, dark, 2.2);
  inside(c, box, () => {
    c.strokeStyle = light; c.lineWidth = step * 0.3; c.beginPath();
    for (let x = x0 - 4; x < x1 + 4; x += step) { c.moveTo(x, r + 1); c.lineTo(x + step, -r - 1); c.moveTo(x, -r - 1); c.lineTo(x + step, r + 1); }
    c.stroke(); c.fillStyle = 'rgba(0,0,0,0.34)'; c.fillRect(x0, r * 0.3, x1 - x0, r);
  });
}

const PAINT: Record<Arm, (c: Ctx) => void> = {
  /** Long, narrow, one bend, and an edge you only see by its light. */
  katana(c) {
    line(c, OUT, 3, [-19, 1], [-22, 7], [-19, 12]); line(c, '#38d3ff', 1.4, [-19, 1], [-22, 7], [-19, 12]); // the cord
    grip(c, -20, 5, 2.5, '#12182c', '#dff6ff', 4);
    outline(c, () => c.roundRect(-21.6, -2.9, 3.4, 5.8, 1), down(c, -3, 3, '#ffe9a8', '#c98a2a', '#6b3f10'), 1.8);
    const blade = () => { c.moveTo(7, -2.8); c.quadraticCurveTo(44, -3, 74, -13); c.quadraticCurveTo(71, -6.4, 63, -3.2); c.quadraticCurveTo(38, 4.6, 7, 3.1); };
    outline(c, blade, down(c, -12, 4, '#2c3f68', '#5a7aa6', '#cfe9f8', '#ffffff'), 2.6);
    inside(c, blade, () => {
      c.fillStyle = '#26365a'; c.beginPath(); c.moveTo(7, -4); c.quadraticCurveTo(44, -4, 75, -14); c.quadraticCurveTo(48, -2.6, 7, -0.9); c.fill();
      c.strokeStyle = '#7fe6ff'; c.lineWidth = 1; c.beginPath(); c.moveTo(7, 0.9); for (let i = 0; i <= 16; i++) { const x = 8 + i * 3.7; c.lineTo(x, 1.3 - ((x - 7) / 66) ** 2 * 8.6 + (i % 2 ? 0.8 : -0.5)); } c.stroke(); // the wave in the steel
      c.strokeStyle = '#ffffff'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(7, 3); c.quadraticCurveTo(38, 4.4, 63, -3.4); c.quadraticCurveTo(71, -6.6, 74, -13); c.stroke();
    });
    outline(c, () => c.roundRect(4, -2.9, 5, 5.8, 1), '#d99a34', 1.6);
    outline(c, () => c.ellipse(4, 0, 2.1, 6.8, 0, 0, TAU), down(c, -7, 7, '#fff0b8', '#d99a34', '#6b3f10'), 2.2);
  },
  /** Broad at the root, and all of it violet. There are two. */
  dagger(c) {
    outline(c, () => c.arc(-10.4, 0, 2.6, 0, TAU), '#b98aff', 2);
    grip(c, -9, 4, 2.3, '#1c1030', '#8d5cf0', 3);
    const blade = () => { c.moveTo(5, -4); c.quadraticCurveTo(15, -7.6, 31, -1.4); c.quadraticCurveTo(17, 7.6, 9, 4.8); c.lineTo(10.4, 2.8); c.lineTo(5, 3.6); };
    outline(c, blade, down(c, -6, 6, '#3b1488', '#6a2bd9', '#b98aff', '#f1e6ff'), 2.4);
    inside(c, blade, () => { line(c, '#2a0c66', 1.3, [7, -1.4], [24, -1.8]); c.strokeStyle = '#ffffff'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(9, 5); c.quadraticCurveTo(17, 7.4, 31, -1.4); c.stroke(); });
    outline(c, () => { c.moveTo(3, -7.4); c.quadraticCurveTo(7.6, -5, 6.6, 0); c.quadraticCurveTo(7.6, 5, 3, 7.4); c.quadraticCurveTo(4.6, 0, 3, -7.4); }, '#d8c4ff', 1.8);
  },
  /** Three silver points on a long dark shaft. */
  trident(c) {
    outline(c, () => c.roundRect(-47, -2, 112, 4, 1.4), down(c, -2, 2, '#8a3a30', '#5a1f1c', '#2a0c0e'), 2.4);
    outline(c, () => { c.moveTo(-50, 0); c.lineTo(-44, -3.4); c.lineTo(-41, 0); c.lineTo(-44, 3.4); }, '#cfd8ea', 1.8);
    for (const x of [-30, 14, 50]) outline(c, () => c.roundRect(x, -2.7, 4, 5.4, 0.8), down(c, -3, 3, '#fff0b8', '#d99a34', '#6b3f10'), 1.4);
    grip(c, -9, 9, 2.3, '#1b1218', '#a3484a', 3);
    outline(c, () => { c.moveTo(56, 1); c.quadraticCurveTo(50, 9, 53, 17); c.lineTo(56.5, 11); c.lineTo(58, 18); c.lineTo(61, 10); c.lineTo(64, 15); c.quadraticCurveTo(64, 7, 61, 1); }, '#d3122a', 1.8); // the tassel
    const steel = down(c, -15, 15, '#ffffff', '#c4cfe4', '#7e8bab', '#e9effc');
    for (const s of [-1, 1]) outline(c, () => { c.moveTo(63, 0); c.quadraticCurveTo(62, s * 14.5, 77, s * 12.4); c.lineTo(75.6, s * 16.4); c.lineTo(93, s * 9.6); c.lineTo(78, s * 5.6); c.lineTo(78, s * 8.4); c.quadraticCurveTo(69.4, s * 9.4, 69, 0); }, steel, 2.4);
    outline(c, () => { c.moveTo(62, -2.8); c.lineTo(80, -2.4); c.lineTo(79, -5.4); c.lineTo(99, 0); c.lineTo(79, 5.4); c.lineTo(80, 2.4); c.lineTo(62, 2.8); }, steel, 2.4);
    line(c, '#5a6686', 0.9, [66, 0], [94, 0]); line(c, '#ffffff', 1, [82, -2.4], [96, -0.3]); line(c, '#ffffff', 0.9, [80, -13], [90, -10]); line(c, '#ffffff', 0.9, [80, 7.2], [90, 9.4]);
    outline(c, () => c.roundRect(59, -4.6, 7, 9.2, 1.4), down(c, -5, 5, '#fff0b8', '#d99a34', '#6b3f10'), 1.8); bolt(c, 62.5, 0, 1.5, '#d3122a');
  },
  /** Red, and built like a machine: a hook of steel that folds out of a gun. */
  scythe(c) {
    outline(c, () => { c.moveTo(-48, -1.8); c.quadraticCurveTo(10, -4.4, 66, -1.8); c.lineTo(66, 1.8); c.quadraticCurveTo(10, -0.6, -48, 1.8); }, down(c, -4, 2, '#4a4f66', '#1b1d2c', '#0f1018'), 2.4);
    outline(c, () => { c.moveTo(-52, 0); c.lineTo(-44, -5); c.lineTo(-38, -2.4); c.lineTo(-38, 2.4); c.lineTo(-44, 3.6); }, '#c4132c', 1.8);
    for (const [x, w] of [[-20, 9], [22, 15]]) outline(c, () => c.roundRect(x, -4.6, w, 5.8, 1), down(c, -5, 1, '#ff5a5e', '#b40f26', '#5a0614'), 1.8);
    line(c, '#ff9aa0', 0.8, [24, -3.4], [35, -3.4]);
    const steel = () => { c.moveTo(58, 5); c.quadraticCurveTo(71, 22, 60, 45); c.quadraticCurveTo(51, 60, 27, 65); c.quadraticCurveTo(46, 50, 50, 34); c.quadraticCurveTo(53, 20, 48, 6); };
    outline(c, steel, '#1a1c2a', 2.8);
    inside(c, steel, () => {
      c.fillStyle = '#c9d2e6'; c.beginPath(); c.moveTo(48, 6); c.quadraticCurveTo(53, 20, 50, 34); c.quadraticCurveTo(46, 50, 27, 65); c.quadraticCurveTo(50, 55, 54.6, 36); c.quadraticCurveTo(57, 20, 52, 5); c.fill();
      line(c, '#ffffff', 1.5, [49, 8], [51.6, 20], [50.4, 34], [45, 47], [36, 57], [29, 63.6]);
      c.strokeStyle = 'rgba(90,100,130,0.7)'; c.lineWidth = 0.7; c.beginPath(); for (const [x, y, u, v] of [[52, 14, 56, 13], [53, 26, 56.6, 27], [50, 40, 53.4, 42], [43, 51, 46, 54]]) { c.moveTo(x, y); c.lineTo(u, v); } c.stroke();
    });
    for (const [a, b, d, e, f, g, h, i] of [[59, 4, 70, 8, 74, 22, 64.6, 24], [65.6, 26, 73, 25, 70, 42, 61.6, 41], [60.6, 43, 68, 45, 58, 57, 51, 53]]) { // plates along its back
      outline(c, () => { c.moveTo(a, b); c.lineTo(d, e); c.lineTo(f, g); c.lineTo(h, i); }, down(c, b, g, '#ff5a5e', '#c4132c', '#6d0818'), 2); line(c, '#ffb0b2', 0.8, [d - 1, e + 1.6], [f - 1.4, g - 2]);
      bolt(c, (a + d + f + h) / 4 - 0.6, (b + e + g + i) / 4, 1.1);
    }
    outline(c, () => { c.moveTo(60, -6); c.quadraticCurveTo(69, -20, 82, -21); c.quadraticCurveTo(75, -13, 74, -3); c.lineTo(66, 0); }, down(c, -21, 0, '#ff5a5e', '#b40f26', '#5a0614'), 2.2); // the small hook on the other side
    outline(c, () => c.roundRect(46, -8.6, 24, 14.6, 2.4), down(c, -9, 6, '#e8213c', '#a30d22', '#4c0410'), 2.4);
    outline(c, () => c.roundRect(68, -4, 14, 5.4, 1), down(c, -4, 1.4, '#59607c', '#23263a'), 2); c.fillStyle = '#ff4a56'; c.fillRect(80.6, -2.8, 1.8, 3); // where it shoots from
    line(c, '#ff9aa0', 1, [49, -6.6], [66, -6.6]); bolt(c, 58, -1.2, 3.2, '#8f9ab8'); bolt(c, 58, -1.2, 1.3, '#1a1c2a'); bolt(c, 49.6, 2.6, 1.1); bolt(c, 66, 2.6, 1.1);
  },
  /** An iron sleeve, and three blades where the knuckles are. */
  claws(c) {
    const steel = down(c, -10, 12, '#f4faff', '#a9bdd4', '#54688a');
    for (const [y, w, d] of [[-6.4, 32, -4], [0, 37, 0.4], [6.4, 32, 4.8]]) {
      outline(c, () => { c.moveTo(2, y - 2.5); c.quadraticCurveTo(w * 0.6, y - 5.2 + d * 0.4, w + 1, y + d + 2.6); c.quadraticCurveTo(w * 0.55, y + 2.6 + d * 0.3, 2, y + 2.5); }, steel, 2.2);
      line(c, '#ffffff', 1, [5, y + 1.4], [w * 0.55, y + 0.8 + d * 0.3], [w - 1, y + d + 2]);
    }
    outline(c, () => { c.moveTo(-17, -5.4); c.lineTo(-2, -8.6); c.lineTo(5, -9.4); c.lineTo(7.4, 0); c.lineTo(5, 9.4); c.lineTo(-2, 8.6); c.lineTo(-17, 5.4); }, down(c, -9, 9, '#8ea2bf', '#46536f', '#1c2234'), 2.4);
    for (const x of [-12, -6]) line(c, OUT, 1, [x, -6 - (x + 17) * 0.2], [x + 1.6, 0], [x, 6 + (x + 17) * 0.2]);
    lit(c, '#ff8a24', 2.4, () => line(c, '#ffb04a', 1.6, [-15, 0], [-1, 0])); for (const y of [-5.4, 0, 5.4]) bolt(c, 3, y, 1.4);
  },
  /** Half a moon of blue light in a steel rim, with a point at either end. */
  moon(c) {
    const disc = () => { c.moveTo(-14, -39); c.quadraticCurveTo(26, -29, 25, 0); c.quadraticCurveTo(26, 29, -14, 39); c.quadraticCurveTo(7, 22, 6, 0); c.quadraticCurveTo(7, -22, -14, -39); };
    outline(c, disc, down(c, -38, 38, '#9fd0ff', '#2f6cff', '#1235a8', '#2f6cff', '#9fd0ff'), 3);
    inside(c, disc, () => {
      c.fillStyle = '#0b1f72'; c.beginPath(); c.moveTo(-12, -37); c.quadraticCurveTo(19, -25, 18, 0); c.quadraticCurveTo(19, 25, -12, 37); c.quadraticCurveTo(12, 22, 11, 0); c.quadraticCurveTo(12, -22, -12, -37); c.fill();
      lit(c, '#6fb4ff', 3, () => { c.strokeStyle = '#f2faff'; c.lineWidth = 3; c.beginPath(); c.moveTo(-14, -39); c.quadraticCurveTo(26, -29, 25, 0); c.quadraticCurveTo(26, 29, -14, 39); c.stroke(); });
      c.strokeStyle = '#6fb4ff'; c.lineWidth = 1; c.beginPath(); for (const y of [-20, -10, 0, 10, 20]) { c.moveTo(8, y * 0.9); c.lineTo(20 - Math.abs(y) * 0.12, y); } c.stroke();
    });
    line(c, OUT, 4.4, [7, -11], [0, -6], [0, 6], [7, 11]); line(c, '#c9d6ee', 2, [7, -11], [0, -6], [0, 6], [7, 11]);
  },
  /** Low, red and angry. The back wheel is on fire inside. */
  bike(c) {
    for (const [x, r] of [[-33, 16], [35, 15.4]]) { // tyres and rims
      outline(c, () => c.arc(x, -r, r, 0, TAU), '#16131f', 2.6);
      c.strokeStyle = '#3a3448'; c.lineWidth = 1.2; c.beginPath(); c.arc(x, -r, r - 2, 0, TAU); c.stroke();
      outline(c, () => c.arc(x, -r, r - 5, 0, TAU), x < 0 ? '#5a1206' : '#2a2c3e', 1.8);
      if (x < 0) lit(c, '#ff7a1e', 4, () => { c.strokeStyle = '#ff9a2e'; c.lineWidth = 3; c.beginPath(); c.arc(x, -r, r - 5.4, 0, TAU); c.stroke(); c.strokeStyle = '#fff0b0'; c.lineWidth = 1; c.stroke(); });
      else { c.strokeStyle = '#8d97b5'; c.lineWidth = 1.5; c.beginPath(); c.arc(x, -r, r - 6, 0, TAU); c.stroke(); }
      bolt(c, x, -r, 2.6, '#c4cde2');
    }
    line(c, OUT, 6.4, [-33, -16], [-8, -19]); line(c, '#59607c', 3.4, [-33, -16], [-8, -19]); // the swing arm
    line(c, OUT, 6.6, [35, -15.4], [20, -44]); line(c, '#aab3cf', 3.8, [35, -15.4], [20, -44]); line(c, '#ffffff', 1, [33, -17], [21, -41]); // the fork
    outline(c, () => { c.moveTo(-16, -31); c.lineTo(17, -31); c.lineTo(19, -12); c.lineTo(8, -6.4); c.lineTo(-10, -6.4); c.lineTo(-18, -14); }, down(c, -31, -6, '#59607c', '#2b2e44', '#141522'), 2.6); // the engine
    for (let i = 0; i < 5; i++) line(c, i % 2 ? '#7d88a8' : '#0d0f1c', 1.4, [-11, -28 + i * 3.4], [5, -28 + i * 3.4]);
    outline(c, () => c.arc(9, -17, 5.6, 0, TAU), down(c, -23, -11, '#c4cde2', '#59607c'), 2); bolt(c, 9, -17, 2, '#d3122a');
    for (const y of [-13, -8]) { line(c, OUT, 5.6, [-4, y], [-22, y - 1], [-52, y - 8]); line(c, '#b9c3dd', 3, [-4, y], [-22, y - 1], [-52, y - 8]); line(c, '#ffffff', 0.8, [-8, y - 1], [-24, y - 2], [-50, y - 9]); } // pipes
    const red = down(c, -56, -18, '#ff6a5e', '#e01f38', '#8a0a1e');
    outline(c, () => { c.moveTo(-54, -44); c.lineTo(-30, -39); c.lineTo(-12, -40); c.lineTo(-16, -30); c.lineTo(-36, -31.4); }, red, 2.6); // the tail
    outline(c, () => { c.moveTo(-31, -40); c.quadraticCurveTo(-18, -34, -5, -42); c.lineTo(-8, -36); c.lineTo(-27, -35); }, '#1b1826', 2); // the seat
    outline(c, () => { c.moveTo(-10, -36); c.quadraticCurveTo(-2, -48, 14, -48); c.lineTo(25, -41); c.lineTo(17, -29); c.lineTo(-6, -29); }, red, 2.6); // the tank
    outline(c, () => { c.moveTo(12, -50); c.quadraticCurveTo(29, -53, 46, -36); c.lineTo(56, -27); c.lineTo(43, -29); c.lineTo(40, -20); c.lineTo(30, -28); c.lineTo(23, -24); c.lineTo(21, -37); }, red, 2.6); // the nose
    c.strokeStyle = 'rgba(90,4,18,0.8)'; c.lineWidth = 1; c.beginPath(); for (const [x, y] of [[0, -40], [7, -43], [6, -36], [13, -39], [26, -44], [33, -40], [30, -35], [39, -34], [-40, -38], [-34, -35]]) { c.moveTo(x + 4.4, y - 2.6); c.arc(x + 1, y, 4, -0.8, 1.3); } c.stroke(); // scales
    line(c, '#ffb7ae', 1.3, [15, -48.6], [28, -48.4], [42, -37.6]); line(c, '#ffb7ae', 1.2, [-6, -38], [2, -45], [13, -46.6]); line(c, '#ffb7ae', 1, [-51, -42.6], [-31, -37.6]);
    lit(c, '#ffd23f', 4, () => { c.fillStyle = '#fff7c0'; poly(c, [38, -40], [49, -31.4], [41, -32.6]); });
    line(c, OUT, 5.4, [21, -46], [13, -57], [4, -60]); line(c, '#c4cde2', 2.6, [21, -46], [13, -57], [4, -60]); // handlebars like horns
  },
  /** Silver and bent like a new moon, so that what is not shot is cut. There are two. */
  pistol(c) {
    outline(c, () => { c.moveTo(-4, -3); c.lineTo(5, -2); c.quadraticCurveTo(4, 7, 0, 15); c.quadraticCurveTo(-5, 17, -10, 13); c.quadraticCurveTo(-7, 6, -6, 0); }, down(c, -3, 16, '#4a3a4e', '#1d1624'), 2.2);
    line(c, '#ffc23a', 1, [-6.6, 10.6], [-0.4, 11.6]);
    outline(c, () => { c.moveTo(4, 2); c.quadraticCurveTo(16, 14, 33, 8.4); c.quadraticCurveTo(22, 19.6, 6, 12); c.quadraticCurveTo(3, 8, 4, 2); }, down(c, 2, 16, '#ffffff', '#c4cfe4', '#7e8bab'), 2); // the blade under it
    outline(c, () => { c.moveTo(-9, -9); c.lineTo(24, -10); c.lineTo(34, -6.6); c.lineTo(34, -1.6); c.lineTo(12, 0.6); c.lineTo(-6, 1.4); c.lineTo(-12, -4); }, down(c, -10, 1.4, '#ffffff', '#b7c3dc', '#5f6c8e'), 2.4);
    c.fillStyle = '#e8952a'; poly(c, [0, -7.6], [20, -8.4], [24, -5.6], [0, -5]); c.fillStyle = OUT; for (const x of [5, 10, 15]) c.fillRect(x, -7.6, 1.6, 2);
    c.fillStyle = OUT; c.fillRect(31.4, -5.6, 3, 3.2); line(c, '#ffffff', 0.9, [-7, -8], [22, -9]); bolt(c, -2, -1.4, 1.4, '#ffc23a');
  },
  /** Black, longer than it should be, with a star for a guard. What light there is runs along the middle. */
  longsword(c) {
    grip(c, -27, 4, 2.3, '#15161f', '#6f8a3a', 4.2);
    outline(c, () => { c.moveTo(-33, 0); c.lineTo(-28, -4); c.lineTo(-24.4, 0); c.lineTo(-28, 4); }, '#b6ff2e', 2);
    const blade = () => { c.moveTo(6, -6.4); c.lineTo(20, -7.4); c.lineTo(88, -6); c.lineTo(108, 0); c.lineTo(88, 6); c.lineTo(20, 7.4); c.lineTo(6, 6.4); };
    outline(c, blade, down(c, -7.4, 7.4, '#5a6078', '#23263a', '#0d0e16', '#33374c'), 2.8);
    lit(c, '#b6ff2e', 4, () => { c.fillStyle = '#b6ff2e'; poly(c, [12, -2.3], [84, -1.7], [94, 0], [84, 1.7], [12, 2.3]); }); line(c, '#fbffe8', 1.2, [15, 0], [84, 0]);
    line(c, '#f2f5ff', 1.5, [8, 6], [20, 6.8], [88, 5.4], [106, 0.2]); line(c, '#b4bcd4', 1.2, [8, -6], [20, -6.8], [88, -5.4], [106, -0.2]);
    const star = () => { for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU, r = i % 2 ? 4 : i % 4 ? 14.6 : 9.4; c.lineTo(5 + r * Math.cos(a), r * Math.sin(a)); } };
    outline(c, star, down(c, -14, 14, '#ffffff', '#9aa5c0', '#ffffff'), 2.4); line(c, '#5a6686', 0.9, [5, -12], [5, 12]); bolt(c, 5, 0, 2.3, '#b6ff2e');
  },
  /** Red lacquer and gold, with an iron cage at both ends for what burns in there. */
  staff(c) {
    outline(c, () => c.roundRect(-64, -2.6, 128, 5.2, 1.6), down(c, -3, 3, '#ff6a4e', '#b91c22', '#5a0810'), 2.4);
    for (const x of [-46, -24, -12, 9, 21, 43]) outline(c, () => c.roundRect(x, -3.2, 3.2, 6.4, 0.8), down(c, -3, 3, '#fff0b8', '#d99a34', '#6b3f10'), 1.3);
    line(c, '#ffb09a', 0.9, [-60, -1.4], [60, -1.4]);
    for (const s of [-1, 1]) {
      outline(c, () => { c.moveTo(s * 58, -3.4); c.lineTo(s * 63, -6.8); c.lineTo(s * 74, -4.6); c.lineTo(s * 78, 0); c.lineTo(s * 74, 4.6); c.lineTo(s * 63, 6.8); c.lineTo(s * 58, 3.4); }, '#3a0d08', 2.4);
      lit(c, '#ff9a2e', 4, () => { c.fillStyle = '#ffb63a'; c.beginPath(); c.ellipse(s * 67, 0, 6.4, 3.4, 0, 0, TAU); c.fill(); c.fillStyle = '#fff3c8'; c.beginPath(); c.ellipse(s * 67, 0, 3.6, 1.7, 0, 0, TAU); c.fill(); });
      for (const x of [62, 67, 72]) line(c, '#d99a34', 1.5, [s * x, -6 + (x - 62) * 0.16], [s * x, 6 - (x - 62) * 0.16]); line(c, '#d99a34', 1.3, [s * 61, 0], [s * 77, 0]);
    }
  },
  /** One half of a pair: what holds them together is lightning, and that is not painted here. */
  stick(c) {
    outline(c, () => c.roundRect(-8, -3.8, 38, 7.6, 3), down(c, -4, 4, '#a24ae0', '#5a1a96', '#26084a'), 2.4);
    for (const x of [-3, 9, 21]) { outline(c, () => c.roundRect(x, -4.2, 3, 8.4, 0.8), '#1a0a2c', 1); lit(c, '#ff6ae6', 1.6, () => { c.fillStyle = '#ff9cf0'; c.fillRect(x + 0.8, -3.6, 1.4, 7.2); }); }
    line(c, '#e6b8ff', 1, [-5, -2.2], [27, -2.2]); outline(c, () => c.roundRect(28, -2.7, 5, 5.4, 1.4), '#dfe5f5', 1.8);
  },
  /** Longer than he is tall. Two rails, and a blue nothing between them. */
  gun(c) {
    outline(c, () => { c.moveTo(-36, -5); c.lineTo(-10, -8); c.lineTo(-6, 3); c.lineTo(-18, 5); c.lineTo(-30, 14); c.lineTo(-37, 13); }, down(c, -8, 14, '#eef4ff', '#a9b9d6', '#54628a'), 2.4); // against the shoulder
    outline(c, () => { c.moveTo(-6, 2); c.lineTo(3, 2); c.lineTo(1, 14); c.lineTo(-7, 14); }, '#1b2238', 2.2);
    outline(c, () => { c.moveTo(14, 5); c.lineTo(26, 5); c.lineTo(24, 19); c.lineTo(15, 17); }, down(c, 5, 19, '#2b3a68', '#111a38'), 2.2); lit(c, '#54c2ff', 2, () => { c.fillStyle = '#54c2ff'; c.fillRect(17.4, 8, 5, 6.4); });
    outline(c, () => c.rect(26, -5.4, 74, 7.4), '#081a4a', 2);
    lit(c, '#54c2ff', 3, () => { c.fillStyle = '#54c2ff'; c.fillRect(32, -3.2, 66, 2.8); c.fillStyle = '#f4fcff'; c.fillRect(34, -2.4, 63, 1.2); });
    outline(c, () => { c.moveTo(20, -10.4); c.lineTo(94, -8.6); c.lineTo(105, -5.4); c.lineTo(94, -4); c.lineTo(20, -4.4); }, down(c, -11, -4, '#ffffff', '#c2cfe8', '#7485ac'), 2.4);
    outline(c, () => { c.moveTo(20, 1); c.lineTo(94, 0.6); c.lineTo(105, 2); c.lineTo(92, 6.4); c.lineTo(20, 6.4); }, down(c, 0, 7, '#c2cfe8', '#6b7ba4', '#3a4670'), 2.4);
    for (const x of [44, 62, 80]) { outline(c, () => c.roundRect(x, -10.8, 5, 18, 1), down(c, -11, 7, '#3c4a78', '#141c38'), 1.6); c.fillStyle = '#54c2ff'; c.fillRect(x + 1.8, -8.6, 1.4, 3); }
    outline(c, () => { c.moveTo(-14, -9); c.lineTo(20, -12); c.lineTo(28, -8); c.lineTo(28, 5); c.lineTo(8, 7); c.lineTo(-12, 4); }, down(c, -12, 7, '#ffffff', '#b9c7e2', '#5d6e98'), 2.6);
    c.fillStyle = '#141c38'; poly(c, [-8, -4.6], [18, -6.6], [22, -3.6], [18, 1], [-8, 0.6]); lit(c, '#54c2ff', 2, () => line(c, '#8fdcff', 1.6, [-5, -2], [16, -3]));
    outline(c, () => c.roundRect(-4, -20, 24, 6.4, 2.6), down(c, -20, -13, '#59689a', '#141c38'), 2.2); for (const x of [0, 13]) outline(c, () => c.rect(x, -14, 3, 4), '#3c4a78', 1.2); c.fillStyle = '#8fdcff'; c.beginPath(); c.ellipse(19.6, -16.8, 1.5, 2.6, 0, 0, TAU); c.fill();
    line(c, '#ffffff', 1, [-10, -8], [18, -10.4]); bolt(c, 24, 2, 1.4);
  },
  /** As broad as a door and split by what is burning inside of it. */
  greatsword(c) {
    grip(c, -26, 8, 2.9, '#1c0a10', '#c4132c', 4.4);
    const red = down(c, -9, 9, '#ff5a5e', '#c4132c', '#5a0614');
    outline(c, () => { for (const [x, y] of [[-26, -2.6], [-29, -2.6], [-29, -8], [-34, -8], [-34, -2.6], [-39, -2.6], [-39, 2.6], [-34, 2.6], [-34, 8], [-29, 8], [-29, 2.6], [-26, 2.6]]) c.lineTo(x, y); }, red, 2.2); // a cross at the end
    const blade = () => { c.moveTo(14, -10); c.lineTo(24, -13); c.lineTo(94, -14.4); c.lineTo(117, 4); c.lineTo(98, 14); c.lineTo(60, 12.6); c.lineTo(55, 15.6); c.lineTo(50, 12.4); c.lineTo(24, 13); c.lineTo(14, 9.4); };
    outline(c, blade, down(c, -14, 15, '#4a0a14', '#7d1220', '#a81c28', '#d8404a'), 3.2);
    inside(c, blade, () => {
      c.fillStyle = '#2a0610'; poly(c, [14, -10], [94, -15], [106, -5], [30, -5.4], [14, -3]);
      c.fillStyle = '#ffb7ae'; poly(c, [14, 9.4], [24, 10], [50, 9.6], [55, 12.4], [60, 9.8], [97, 11], [117, 4], [98, 16], [14, 17]); // the edge
      lit(c, '#ff7a1e', 2.6, () => { for (const p of [[[18, 2], [30, -1], [38, 4], [52, 0], [60, 4], [74, -1], [88, 3], [104, 1]], [[38, 4], [43, 9]], [[52, 0], [56, -6], [66, -8]], [[74, -1], [80, -8]], [[88, 3], [91, 9]], [[30, -1], [33, -7]]]) line(c, '#ff9a2e', 1.8, ...p); });
      line(c, '#fff0c0', 0.7, [18, 2], [30, -1], [38, 4], [52, 0], [60, 4], [74, -1], [88, 3], [104, 1]);
      line(c, 'rgba(255,190,180,0.5)', 0.9, [26, -11.4], [92, -12.6]);
    });
    outline(c, () => { c.moveTo(6, -4); c.lineTo(2, -17); c.lineTo(11, -21); c.lineTo(17, -10); c.lineTo(18, 0); c.lineTo(17, 10); c.lineTo(11, 21); c.lineTo(2, 17); c.lineTo(6, 4); }, down(c, -21, 21, '#59303a', '#1c0a10', '#59303a'), 2.6); // horns for a guard
    line(c, '#ff5a5e', 1.4, [5, -16], [11, -9], [12, 0], [11, 9], [5, 16]); lit(c, '#ff7a1e', 2, () => bolt(c, 12, 0, 3, '#ffb63a'));
  },
  /** For when it is over. */
  hat(c) {
    outline(c, () => c.ellipse(0, 1, 19, 4.6, 0, 0, TAU), down(c, -4, 6, '#ffffff', '#c4cbe0'), 2.4);
    outline(c, () => { c.moveTo(-11, 1); c.quadraticCurveTo(-12, -14, -7, -16); c.quadraticCurveTo(0, -12.6, 7, -16.4); c.quadraticCurveTo(12, -13, 11, 1); c.quadraticCurveTo(0, 4, -11, 1); }, down(c, -16, 2, '#ffffff', '#dde2f0', '#b4bcd6'), 2.4);
    c.fillStyle = '#c4132c'; c.beginPath(); c.moveTo(-11.4, -4.6); c.quadraticCurveTo(0, -1.4, 11.4, -4.6); c.lineTo(11, 1); c.quadraticCurveTo(0, 4, -11, 1); c.fill(); line(c, 'rgba(120,130,165,0.6)', 1, [-2, -13], [-1, -6]);
  },
  // Both moved so that his hand is in the middle of the grip.
  // In a fight it is so small that only what is bright is seen of it: an outline, a pale back, and more of the edge.
  tachi(c) {
    c.translate(9, 0);
    const blade = (up: number, low: number) => { c.moveTo(2, -up); c.quadraticCurveTo(38, -up - 1.4, 65, -5.6); c.quadraticCurveTo(60, low - 3.4, 54, low - 3.8); c.quadraticCurveTo(30, low - 0.4, 2, low); };
    outline(c, () => blade(2.7, 2.9), '#d3ece0', 2.6);
    inside(c, () => blade(2.7, 2.9), () => { c.fillStyle = '#5f7aa8'; c.beginPath(); blade(2.7, -0.9); c.fill(); c.lineCap = 'round'; for (const [color, w] of [[EDGE[1], 3.4], ['#ffffff', 1.3]] as const) { c.strokeStyle = color; c.lineWidth = w; c.beginPath(); c.moveTo(2, 2.9); c.quadraticCurveTo(30, 2.5, 54, -0.9); c.quadraticCurveTo(60, -0.5, 65, -5.6); c.stroke(); } });
    c.save(); c.beginPath(); c.rect(-40, -20, 44, 40); c.clip(); sword(c); c.restore();
  },
  saya(c) { c.translate(9, 0); sword(c, 0); c.rotate(Math.PI); scabbard(c); },
  evenfall: (c) => evenfall(c), evenlit: (c) => evenfall(c, { lit: 1, seed: 4 }), daybreak: (c) => daybreak(c),
};

const PICTURES = Object.fromEntries((Object.keys(PAINT) as Arm[]).map((a) => [a, once(() => {
  const [x, y, w, h] = FRAME[a], [cv, c] = canvas(w * RES, h * RES);
  c.scale(RES, RES); c.translate(-x, -y); PAINT[a](c);
  return cv;
})])) as Record<Arm, () => HTMLCanvasElement>;
/** So that the first swing does not stutter. */
export const ARMORY = Object.values(PICTURES);

export function drawArm(c: Ctx, a: Arm) { const [x, y, w, h] = FRAME[a]; c.drawImage(PICTURES[a](), x, y, w, h); }
/** Slow, and sharp at any size. */
export const paintArm = (c: Ctx, a: Arm) => { c.save(); PAINT[a](c); c.restore(); };

const flats = new Map<string, HTMLCanvasElement>();
/** Its outline alone, in one color. */
export function flatArm(c: Ctx, a: Arm, color: string) {
  const key = a + color, [x, y, w, h] = FRAME[a];
  let img = flats.get(key);
  if (!img) {
    const [cv, d] = canvas(w * 2.5, h * 2.5);
    d.drawImage(PICTURES[a](), 0, 0, cv.width, cv.height); d.globalCompositeOperation = 'source-in'; d.fillStyle = color; d.fillRect(0, 0, cv.width, cv.height);
    flats.set(key, img = cv);
  }
  c.drawImage(img, x, y, w, h);
}

/** One of them in somebody's hand. Angles in degrees: 0 is ahead of him, 90 up, 180 behind, before the body is turned over. */
export interface Held {
  arm: Arm;
  /** The joint it hangs on (see figure.ts): a hand, the head for a hat, the hip for whatever he sits on. */
  at: number;
  ang: number;
  /** The edge is up instead of down. */
  flip?: boolean;
  /** How far the hand has slid toward the tip. */
  slide?: number;
  /** Where the other hand holds it: so far toward the tip from this one. */
  both?: number;
  size?: number;
  /** Seen at a slant, as when it is whirled overhead: how high the circle looks, of 1. */
  tilt?: number;
  /** Stuck in the ground he stands on: nothing is seen below his feet. */
  sunk?: boolean;
  alpha?: number;
  /** Thrown up: so far over the hand. */
  lift?: number;
}
/** How he is turned over, as in motion.ts. */
export interface Turned { rot: number; turn: number }
const RAD = Math.PI / 180;
/** How big they are in a fight. */
export const SIZE: Record<Arm, number> = { katana: 0.86, dagger: 1.05, trident: 0.84, scythe: 0.92, claws: 1, moon: 0.94, bike: 0.94, pistol: 0.9, longsword: 0.88, staff: 0.86, stick: 0.9, gun: 0.84, greatsword: 0.96, hat: 1, tachi: 0.88, saya: 0.8, evenfall: 0.84, evenlit: 0.92, daybreak: 0.92 };

/** Moves the canvas to where it is held: the hand at 0,0, along +x. */
function into(c: Ctx, h: Held, p: { x: number; y: number }, way: number, t: Turned) {
  c.translate(p.x, p.y - (h.lift ?? 0)); c.scale(way, 1); c.rotate(t.rot * RAD); c.scale(Math.cos(t.turn * RAD) || 0.05, 1);
  if (h.tilt) c.scale(1, h.tilt);
  c.rotate(-h.ang * RAD);
  const s = h.size ?? SIZE[h.arm];
  c.scale(s, h.flip ? -s : s);
  c.translate(-(h.slide ?? 0), 0);
}
/** The place `dist` along it from the hand, on the same canvas. */
export function along(h: Held, p: { x: number; y: number }, way: number, t: Turned, dist: number): [number, number] {
  const d = (dist - (h.slide ?? 0)) * (h.size ?? SIZE[h.arm]), a = h.ang * RAD, x = Math.cos(a) * d * (Math.cos(t.turn * RAD) || 0.05), y = -Math.sin(a) * d * (h.tilt ?? 1), [n, m] = [Math.sin(t.rot * RAD), Math.cos(t.rot * RAD)];
  return [p.x + (x * m - y * n) * way, p.y + x * n + y * m];
}
/** Draws it where it is held; `flat` paints only its outline, `floor` is the ground it may be stuck in. */
export function drawHeld(c: Ctx, h: Held, p: { x: number; y: number }, way: number, t: Turned, flat?: string, floor = 0) {
  c.save();
  if (h.sunk) { c.beginPath(); c.rect(p.x - 400, floor - 400, 800, 400); c.clip(); }
  if (h.alpha !== undefined) c.globalAlpha *= h.alpha;
  into(c, h, p, way, t);
  if (flat) flatArm(c, h.arm, flat); else drawArm(c, h.arm);
  c.restore();
}
