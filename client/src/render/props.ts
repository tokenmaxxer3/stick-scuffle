// What the fighters have with them while nothing happens, and what their feet leave on the ground.
// Follows the poses in life.ts frame by frame; nothing here is ever seen by the simulation.
import { ST } from '../sim/constants';
import type { Fighter } from '../sim/types';
import { glow } from './downpour';
import type { Figure } from './figure';
import { burn } from './fire';
import { puff } from './jun';
import { fidgeting } from './life';
import { hash, TAU, type Ctx } from './paint';
import { ELEMENT, thread, twinkle } from './powers';
import { boulder, CLOUDLET, CYAN, FIRE, fork, GREEN, PINK, STAR, VIOLET } from './sets';
import { HEAT, surge } from './shinji';

const clamp = (k: number) => Math.max(0, Math.min(1, k));
const smooth = (k: number) => { const q = clamp(k); return q * q * (3 - 2 * q); };

/** Before the body is drawn. */
export function propsBehind(c: Ctx, id: string, f: Fighter, stood: number, time: number) {
  if (id === 'brick' && stood > 30) { // what lies around him does not stay on the ground
    const k = smooth((stood - 30) / 60);
    for (const [i, x] of [-33, 30, -20, 40].entries()) {
      const y = f.y - 4 - k * (9 + i * 3 + 5 * Math.sin(time * 0.035 + i * 1.9)), r = 3.6 + 2.6 * hash(i + 3);
      glow(c, VIOLET, f.x + x, y + 4, 13, 0.6 * k);
      boulder(c, i, f.x + x, y, r, time * 0.012 * (i % 2 ? 1 : -1) + i);
    }
  }
  if (id === 'volt' && f.grounded && (f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.LAND || f.state === ST.BLOCK)) {
    c.save(); c.translate(f.x, f.y - 1); c.scale(1, 0.24); glow(c, CYAN, 0, 0, 34, 0.75); c.restore();
  }
}
/** After it. `cheer`: they have won. */
export function propsFront(c: Ctx, id: string, f: Fighter, fig: Figure, stood: number, time: number, cheer: boolean) {
  const P = fig.pts, hand = P[6], n = Math.floor(time / 5);
  if (!hand) return;
  const [fid, which] = fidgeting(id, stood);
  switch (id) {
    case 'ace':
      if (cheer) { glow(c, FIRE, hand.x, hand.y, 34, 0.9); burn(c, hand.x, hand.y + 5, 9, -Math.PI / 2, time, 4.2); }
      break;
    case 'volt': {
      if (!f.grounded || f.state === ST.ATTACK || f.state === ST.HITSTUN) break;
      for (const [i, foot] of [P[8], P[10]].entries()) if (hash(n * 3 + i) < 0.6) fork(c, foot.x, foot.y + 2, foot.x + (hash(n + i * 7) - 0.5) * 22, f.y, 4.5, n + i * 3);
      if (cheer) for (let i = 0; i < 5; i++) { const a = hash(n + i * 5) * TAU; fork(c, P[1].x, P[1].y + 8, P[1].x + Math.cos(a) * 58, P[1].y + 8 + Math.sin(a) * 50, 6, n + i * 2); }
      break;
    }
    case 'comet': {
      if (cheer) { glow(c, PINK, hand.x, hand.y - 8, 40, 0.8); twinkle(c, hand.x, hand.y - 9, 15 + 3 * Math.sin(time * 0.2), time * 0.03, '#fff6da'); break; }
      if (!stood) break;
      // Up at frame 17 of the loop, back in the hand at 84. With both hands behind his head it goes around him by itself.
      const at = stood % 104, up = clamp((at - 17) / 67), size = 7.5 * smooth(stood / 14), h = up > 0 && up < 1 ? 46 * 4 * up * (1 - up) : 0;
      let x = hand.x + f.facing * 3, y = hand.y - 7 - h;
      if (fid >= 0) { const k = smooth(fid / 16) * smooth((86 - fid) / 16), a = time * 0.13; x += (P[0].x + Math.cos(a) * 24 - x) * k; y += (P[0].y - 17 + Math.sin(a) * 6 - y) * k; }
      glow(c, PINK, x, y, 24, 0.9 * smooth(stood / 14));
      if (h > 0) { const down = up > 0.5; for (let i = 1; i < 4; i++) { const q = clamp(up - 0.035 * i), yy = hand.y - 7 - 46 * 4 * q * (1 - q); c.globalAlpha = 0.34 - i * 0.08; twinkle(c, x, yy, size * (0.8 - i * 0.14), 0, down ? '#ffc6ea' : '#fff0c4'); } c.globalAlpha = 1; }
      c.save(); c.translate(x, y); c.rotate(time * 0.07); c.drawImage(STAR(), -size, -size, size * 2, size * 2); c.restore();
      break;
    }
    case 'twine': if (f.state === ST.BLOCK) thread(c, P[4].x, P[4].y, hand.x, hand.y, 0, 2, ELEMENT.twine); break;
    case 'shinji':
      if (which === 0 && fid > 18 && fid < 100) { // the light in his palm, and then his fist around it
        const on = smooth((fid - 18) / 24) * (fid < 84 ? 1 : clamp((100 - fid) / 16));
        glow(c, HEAT, hand.x, hand.y - 3, 28 * on, 1);
        if (fid < 84) twinkle(c, hand.x, hand.y - 5, 8 * on, time * 0.05, '#ffffff'); else for (let i = 0; i < 4; i++) { const a = hash(n + i * 3) * TAU; surge(c, hand.x, hand.y, hand.x + Math.cos(a) * 20 * on, hand.y + Math.sin(a) * 20 * on, n + i, 4); }
      }
      break;
  }
}
/** How far around his fingers Jun's dagger has gone, or 0. */
export const twirl = (id: string, stood: number): number => { if (id !== 'jun') return 0; const [at] = fidgeting(id, stood); return at < 14 || at > 60 ? 0 : TAU * 4 * smooth((at - 14) / 46); };

export interface Step { id: string; x: number; y: number; at: number; way: number; hard: number }
export const STEP_FRAMES = 22;
/** Where a foot came down. */
export function footfall(c: Ctx, s: Step, time: number) {
  const age = time - s.at, k = age / STEP_FRAMES, seed = Math.floor(s.at);
  if (k < 0 || k >= 1) return;
  const was = c.globalAlpha, dust = (n: number, r: number, a: number) => { for (let i = 0; i < n; i++) { const R = r * (0.5 + 0.9 * k) * (0.7 + 0.6 * hash(seed + i)); c.globalAlpha = was * a * (1 - k) ** 1.4; c.drawImage(CLOUDLET(), s.x - s.way * (4 + i * 6 + 16 * k) - R, s.y - 2 - 9 * k * hash(seed + i + 5) - R * 1.2, R * 2, R * 1.4); } };
  switch (s.id) {
    case 'ace': dust(1, 7, 0.4); burn(c, s.x, s.y + 1, 5 * s.hard * (1 - k), -Math.PI / 2 - s.way * 0.5, time + seed, 3); break;
    case 'brick': {
      dust(3, 13 * s.hard, 0.6);
      for (let i = 0; i < 4; i++) { const vx = (hash(seed + i) - 0.5) * 34, h = 60 * k * (1 - k) * (0.5 + hash(seed + i + 9)); boulder(c, i, s.x + vx * (0.4 + k), s.y - 2 - h, 2.2 + 1.6 * hash(seed + i + 4), k * 5 + i); }
      break;
    }
    case 'zip': {
      c.strokeStyle = '#d8fff4'; c.lineCap = 'round';
      for (let i = 0; i < 3; i++) { c.globalAlpha = was * 0.7 * (1 - k); c.lineWidth = 2 - i * 0.5; const l = 16 + 26 * hash(seed + i), x = s.x - s.way * (6 + 34 * k); c.beginPath(); c.moveTo(x, s.y - 3 - i * 4); c.lineTo(x - s.way * l * (1 - k), s.y - 3 - i * 4 - 3 * k); c.stroke(); }
      break;
    }
    case 'comet': glow(c, PINK, s.x, s.y - 2, 20 * (1 - k), 0.8); twinkle(c, s.x, s.y - 3 - 8 * k, 10 * (1 - k), 0.4 * k, '#fff0c4'); break;
    case 'twine': c.save(); c.translate(s.x, s.y - 1); c.scale(1, 0.25); glow(c, GREEN, 0, 0, 22 * (0.5 + k), 0.7 * (1 - k)); c.restore(); break;
    case 'jun': c.globalAlpha = was * 0.75; puff(c, s.x - s.way * 8, s.y - 5, 7 + 3 * k, k, seed); break;
    case 'volt': break; // his feet never touch it
    default: dust(2, 8 * s.hard, 0.45);
  }
  c.globalAlpha = was;
}
