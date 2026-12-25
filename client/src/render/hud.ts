// The fight screen's display: a plate for every fighter, your moves, combos, the score, the clock and the big words.
import { COLORS } from '@stick/shared';
import { ST, PHASE, FPS, GUN, AMMO, BASIC, BURST_AFTER, LOW, READY_FRAMES, SLIP_WINDOW, UPTILT } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import { doomedBy, linkOf, untilBlow } from '../sim/sim';
import type { ComboPlace } from '../settings';
import type { Fighter, GameState } from '../sim/types';
import type { Effects } from './effects';
import { emblem } from './arsen';
import { drawFace, Figure } from './figure';
import { SPLASH } from './gore';
import { burst, count, FONT, SOOT, INK, land, LEAN, placard, slab, sprite, swift } from './lettering';
import { sample } from './motion';
import { CHEER_FRAMES, darken, hash, poly, TAU, type Ctx } from './paint';
import { animOf, STANCE } from './poses';
import { colorsOf, portrait, tint, type Face } from './portrait';
import { weaponIcon } from './arms';
import { colorOf, type Renderer } from './renderer';
import { drawOrb } from './ultimates';

export interface HudInfo {
  names: string[];
  pings: (number | null)[];
  /** The fighter whose moves are shown, and the keys bound to them. */
  me: number;
  keys: string[];
  /** The keys for attack, up, down and dodge. */
  plain?: [string, string, string, string];
  /** The key that skips the versus screen, if it can be skipped. */
  skip?: string;
  /** Where combos are counted. */
  combos: ComboPlace;
}

interface Plate {
  percent: number;
  shown: number; // the number rolls up to `percent`
  hitAt: number;
  power: number; // of that hit, 0 to 1
  stocks: number;
  koAt: number;
  cds: number[];
  readyAt: number[];
  combo: { n: number; dmg: number; by: number; at: number; over: number; x: number; y: number; from: number; row: number };
}
/** What the display remembers between frames, to animate what changed. Times are on the renderer's clock. */
export class HudState {
  plates: Plate[] = [];
  overAt = -1;
  last = 0;
}
const LONG_AGO = -1000;

const gone = (f: Fighter) => f.state === ST.DEAD || f.state === ST.OUT;

/** White, then yellow, orange, red and at last a red that is nearly black. */
const HEAT: [number, number, number, number][] = [[0, 255, 255, 255], [35, 255, 240, 150], [70, 255, 186, 48], [110, 255, 92, 40], [160, 226, 24, 44], [240, 150, 8, 40]];
export function percentColor(p: number, k = 1): string {
  let i = 1;
  while (i < HEAT.length - 1 && HEAT[i][0] < p) i++;
  const [a, b] = [HEAT[i - 1], HEAT[i]], t = Math.max(0, Math.min(1, (p - a[0]) / (b[0] - a[0])));
  return `rgb(${[1, 2, 3].map((j) => Math.round((a[j] + (b[j] - a[j]) * t) * k)).join(',')})`;
}

export function drawHead(ctx: Ctx, f: { char: number; color: number }, x: number, y: number, r: number, facing = 1) {
  const c = colorOf(f);
  ctx.save();
  ctx.translate(x, y);
  drawFace(ctx, ROSTER[f.char].body, r, facing, c, darken(c, 0.28), 'angry', 0);
  ctx.restore();
}
/** The same as a picture with the head in the middle, `r` wide; for stocks. */
const headIcon = (f: { char: number; color: number }, r: number) => sprite(`head ${f.char} ${f.color}`, r * 5, r * 5, (c) => {
  for (const [x, y] of [[-1, 0], [1, 0], [0, -1], [0, 1]]) c.drawImage(sprite(`headshape ${f.char}`, r * 5, r * 5, (d) => { drawHead(d, f, r * 2.5, r * 2.8, r); d.globalCompositeOperation = 'source-in'; d.fillStyle = INK; d.fillRect(0, 0, r * 5, r * 5); }), x * r * 0.24, y * r * 0.24);
  drawHead(c, f, r * 2.5, r * 2.8, r);
});
/** Head and shoulders, `w` wide. */
export const bust = (f: { char: number; color: number }, mood: Face, w: number, flip = false) => sprite(`bust ${f.char} ${f.color} ${mood} ${flip}`, w, w, (c) => c.drawImage(portrait(f.char, f.color, mood, flip), 74, 36, 540, 540, 0, 0, w, w));

export function drawHud(ctx: Ctx, r: Renderer, s: GameState, info: HudInfo, fx: Effects) {
  const st = r.hud, u = r.scale;
  const steps = Math.max(0, Math.min(10, r.time - st.last));
  st.last = r.time;
  ctx.save();
  s.fighters.forEach((f, i) => watch(st, f, i, r, steps));
  if (s.phase === PHASE.OVER ? st.overAt < 0 : true) st.overAt = s.phase === PHASE.OVER ? r.time : -1;

  s.fighters.forEach((_, i) => drawCombo(ctx, r, s, st.plates[i], info.combos));
  drawEdgeBubbles(ctx, r, s);

  const n = s.fighters.length;
  const w = Math.min(262 * u, (r.W - 60 * u) / Math.max(n, 1));
  s.fighters.forEach((f, i) => drawPlate(ctx, r, s, f, st.plates[i], r.W / 2 + (i - n / 2) * w - 6 * u, w - 20 * u, arrival(s, 4 * i), info, fx, i));
  drawMoves(ctx, r, s, s.fighters[info.me], st.plates[info.me], info.keys, info.plain);
  if (info.plain && s.phase === PHASE.PLAY) drawWayOut(ctx, r, s, s.fighters[info.me], info.plain[3]);
  if (s.ez) {
    const w = letterWidth(ctx, 'EZ Mode', 17 * u) + 26 * u, x = 12 * u - (1 - arrival(s, 18)) * 200 * u, y = r.H - 92 * u;
    slab(ctx, x, y, w, 25 * u); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 6 * u; ctx.stroke(); ctx.fillStyle = '#1fae5b'; ctx.fill();
    placard(ctx, 'EZ Mode', x + 14 * u, y - 6 * u, 17 * u, { fill: '#ffffff', depth: 0 });
  }
  if (s.stocks > 0 && n > 1 && s.phase === PHASE.PLAY) drawScore(ctx, r, s, CHEER_FRAMES - fx.cheer, st);
  if (s.timer) drawTimer(ctx, r, s);
  if (s.phase === PHASE.COUNTDOWN) drawCountdown(ctx, r, s.phaseTimer);
  if (st.overAt >= 0) bigWord(ctx, r, 'Game!', r.time - st.overAt - 30, 70, '#ffffff', '#ff4d5e');
  ctx.restore();
}

/** Everything flies in as the countdown starts: 0 away, 1 in place. */
const arrival = (s: GameState, late: number) => (s.phase === PHASE.COUNTDOWN ? land((READY_FRAMES - s.phaseTimer - late) / 16) : 1);

/** Notices what has changed since the last picture. */
function watch(st: HudState, f: Fighter, i: number, r: Renderer, steps: number) {
  const now = r.time;
  const p = (st.plates[i] ??= { percent: f.percent, shown: f.percent, hitAt: LONG_AGO, power: 0, stocks: f.stocks, koAt: LONG_AGO, cds: [...f.cds], readyAt: f.cds.map(() => LONG_AGO), combo: { n: 0, dmg: 0, by: 0, at: 0, over: LONG_AGO, x: 0, y: 0, from: 0, row: 0 } });
  if (f.percent > p.percent + 0.5) { p.hitAt = now; p.power = Math.min(1, (f.percent - p.percent) / 16); }
  p.percent = f.percent;
  p.shown += (f.percent - p.shown) * (f.percent < p.shown ? 1 : 1 - 0.7 ** steps);
  if (f.stocks < p.stocks) p.koAt = now;
  p.stocks = f.stocks;
  f.cds.forEach((left, k) => {
    if (!left && p.cds[k] > 0) p.readyAt[k] = now;
    p.cds[k] = left;
  });
  const c = p.combo;
  if (f.comboCount >= 2 && !gone(f)) {
    if (!c.n) { c.from = now; c.row = [0, 1, 2, 3].find((row) => !st.plates.some((q) => q !== p && q.combo.n && q.combo.row === row))!; }
    if (f.comboCount !== c.n || c.over > LONG_AGO) c.at = now;
    Object.assign(c, { n: f.comboCount, dmg: f.comboDmg, by: f.comboBy, over: LONG_AGO });
    const [x, y] = r.toScreen(f.x, f.y - ROSTER[f.char].stats.height - 46), k = c.x ? 1 - 0.75 ** steps : 1;
    c.x += (x - c.x) * k;
    c.y += (y - c.y) * k;
  } else if (c.n && c.over === LONG_AGO) c.over = now;
}

// ---------- plates ----------

function drawPlate(ctx: Ctx, r: Renderer, s: GameState, f: Fighter, p: Plate, x: number, w: number, here: number, info: HudInfo, fx: Effects, i: number) {
  const u = r.scale, now = r.time, color = colorOf(f), out = f.state === ST.OUT, dead = gone(f);
  const [h, strip] = [58 * u, 22 * u], base = r.H - 40 * u + (1 - here) * 170 * u;
  const hit = Math.max(0, 1 - (now - p.hitAt) / 14), ko = now - p.koAt, sh = fx.hudShake[i] * u;
  ctx.save();
  if (out) ctx.globalAlpha = 0.6;
  ctx.translate((Math.random() - 0.5) * sh * 0.5, (Math.random() - 0.5) * sh * 0.5 + (ko < 16 ? Math.sin(ko * 1.6) * (16 - ko) * u * 0.6 : 0));

  if (f.ult) { // the charge shines out from behind
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    ['#ff4a1c', '#ffa21f', '#b46bff', '#35d6b4', '#6df0ff'].forEach((c, k) => {
      ctx.strokeStyle = c;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = (7 + 4 * Math.sin(now * 0.15 + k * 1.3)) * u;
      slab(ctx, x + Math.sin(now * 0.07 + k * 1.3) * 5 * u, base + Math.cos(now * 0.09 + k * 2.1) * 4 * u, w, h);
      ctx.stroke();
    });
    ctx.restore();
  }
  const m = 8 * u; // room around the slab in its picture
  const back = sprite(`plate ${f.color} ${dead}`, w + h * LEAN + m * 2, h + m * 2, (c) => {
    const g = c.createLinearGradient(0, 0, w, h * 0.5), top = dead ? '#5d5a75' : color;
    g.addColorStop(0, top); g.addColorStop(0.42, darken(dead ? '#5d5a75' : color, 0.42)); g.addColorStop(1, '#150d24');
    slab(c, m, m + h, w, h);
    c.lineJoin = 'round';
    c.strokeStyle = INK; c.lineWidth = 9 * u; c.stroke();
    c.strokeStyle = dead ? '#8d8aa6' : tint(color, 0.35); c.lineWidth = 4 * u; c.stroke();
    c.save();
    c.fillStyle = g; c.fill(); c.clip();
    c.globalAlpha = 0.6;
    for (let k = 0; k < w; k += h * 1.4) c.drawImage(SOOT(), k, m, h * 1.4, h);
    c.globalAlpha = 0.16; c.fillStyle = '#ffffff';
    for (const [a, b] of [[0.46, 0.05], [0.54, 0.022], [0.93, 0.03]]) { slab(c, w * a, m + h, w * b, h, 0.7); c.fill(); }
    c.restore();
  });
  ctx.drawImage(back, x - m, base - h - m);

  const wounds = dead ? 0 : Math.min(5, Math.floor((f.percent - 50) / 25)); // the higher, the more it bleeds
  if (wounds > 0) ctx.drawImage(sprite(`wounds ${i} ${wounds}`, w + h * LEAN, h * 1.75, (c) => {
    c.lineCap = 'round';
    for (const [color, k] of [['#3d0309', 1], ['#a50f1d', 0.72], ['#e8394a', 0.16]] as const) for (let d = 0; d < 3 + wounds * 3; d++) {
      const seed = i * 40 + d, px = h * LEAN + (0.03 + 0.94 * hash(seed)) * w, l = h * (0.12 + (0.14 + 0.2 * wounds) * hash(seed + 9) ** 1.6), b = (1.6 + 3.4 * hash(seed + 21)) * u * k, off = k < 0.2 ? -b * 1.5 : 0, slope = -LEAN * 0.35;
      c.fillStyle = color;
      c.beginPath(); c.moveTo(px - b * 2.6 + off, 0); c.quadraticCurveTo(px - b * 0.8 + off, h * 0.05, px - b * 0.55 + off + l * slope, l); c.arc(px + off + l * slope, l, b, Math.PI, 0, true); c.quadraticCurveTo(px + b * 0.8 + off, h * 0.05, px + b * 2.6 + off, 0); c.fill();
    }
  }), x, base - h - 2 * u);

  const mood: Face = dead ? 'out' : f.state === ST.HITSTUN || f.state === ST.BREAK || hit > 0 ? 'hurt' : 'angry';
  const bw = 100 * u, squash = 1 + 0.12 * hit * p.power;
  const img = bust(f, mood, bw);
  // It ends where the strip begins.
  ctx.drawImage(img, x - 8 * u - (bw * (squash - 1)) / 2, base - bw * 0.93 * (2 - squash) + (dead ? 5 * u : Math.sin(now * 0.06 + i * 2) * 1.2 * u), bw * squash, bw * (2 - squash));

  // The name on a strip of ink, and what is left of their stocks.
  ctx.drawImage(sprite(`strip ${info.names[i]} ${f.color} ${dead}`, w + strip + m * 2, strip + m * 2, (c) => {
    slab(c, m, m + strip, w, strip);
    c.fillStyle = INK; c.strokeStyle = INK; c.lineWidth = 5 * u; c.lineJoin = 'round'; c.stroke(); c.fill();
    slab(c, m, m + strip, 7 * u, strip);
    c.fillStyle = dead ? '#8d8aa6' : color; c.fill();
    placard(c, info.names[i] ?? `P${i + 1}`, m + 14 * u, m + strip - 6 * u, 15.5 * u, { fill: dead ? '#a5a2c0' : '#ffffff', depth: 0, max: w * 0.4 });
  }), x - 9 * u - m, base + 16 * u - strip - m);
  if (!dead && s.breakouts) { // guts: every full part is a way out
    placard(ctx, 'Guts', x - 13 * u, base + 29.5 * u, 11 * u, { fill: f.guts >= 1 ? '#ffd23f' : '#a5a2c0', depth: 0 });
    for (let k = 0; k < s.breakouts; k++) {
      const part = Math.max(0, Math.min(1, f.guts - k)), gw = (w - 40 * u) / s.breakouts, gx = x + 17 * u + k * gw;
      slab(ctx, gx, base + 29 * u, gw - 5 * u, 8 * u); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = 4 * u; ctx.stroke(); ctx.fillStyle = '#33294a'; ctx.fill();
      if (part > 0) { slab(ctx, gx, base + 29 * u, (gw - 5 * u) * part, 8 * u); ctx.fillStyle = part < 1 ? '#a87f2a' : '#ffd23f'; ctx.fill(); }
      if (part === 1) { slab(ctx, gx + 2 * u, base + 23.5 * u, gw - 10 * u, 2 * u); ctx.fillStyle = '#fff3b8'; ctx.fill(); }
    }
  }
  const [sx, sy, gap] = [x + w * 0.52, base + 5 * u, 17 * u];
  if (s.stocks > 0) {
    for (let k = 0; k < s.stocks; k++) {
      const cx = sx + k * gap;
      if (k < f.stocks) ctx.drawImage(headIcon(f, 6 * u), cx - 15 * u, sy - 16.8 * u);
      else { ctx.fillStyle = '#3a3350'; ctx.beginPath(); ctx.arc(cx, sy, 2.6 * u, 0, TAU); ctx.fill(); }
    }
    if (ko < 50) { // the one they just lost breaks in two
      const cx = sx + f.stocks * gap, img2 = headIcon(f, 6 * u), half = img2.width / 2;
      for (const side of [-1, 1]) {
        ctx.save();
        ctx.translate(cx + side * ko * 0.9 * u, sy - ko * 2.6 * u + ko * ko * 0.09 * u);
        ctx.rotate(side * ko * 0.09);
        const big = 1 + 1.4 * Math.max(0, 1 - ko / 10);
        ctx.drawImage(img2, side < 0 ? 0 : half, 0, half, img2.height, side < 0 ? -half * big : 0, (-img2.height / 2) * big, half * big, img2.height * big);
        ctx.restore();
      }
    }
  }
  const ping = info.pings[i];
  if (ping !== null && ping !== undefined) count(ctx, `${ping} ms`, x + w - 4 * u, base + 9 * u, 11 * u, { fill: ping < 80 ? '#8ef0a8' : ping < 150 ? '#ffd23f' : '#ff7a7a', align: 'right', depth: 0 });

  // Damage.
  const nx = x + w - 6 * u, ny = base - 11 * u;
  if (dead) placard(ctx, out ? 'Out' : 'KO', nx, ny, 42 * u, { fill: out ? '#a5a2c0' : ['#ff8b6b', '#d3122a'], align: 'right' });
  else {
    if (hit > 0 && !r.low) { const q = (62 + 96 * p.power) * u * (1.15 - 0.15 * hit); ctx.globalAlpha = Math.min(1, hit * 2.2); ctx.drawImage(SPLASH[(p.hitAt + i) % 3](), nx - 46 * u - q / 2, ny - 14 * u - q * 0.42, q, q); ctx.globalAlpha = 1; }
    const size = 47 * u, k = 1 + (0.18 + 0.4 * p.power) * hit * hit, jit = () => (Math.random() - 0.5) * sh * 1.4;
    const pulse = f.percent >= 120 ? 0.85 + 0.05 * Math.round(3 * Math.sin(now * 0.2)) : 1, heat = Math.round(p.shown / 6) * 6;
    const fill = hit > 0.72 ? '#ffffff' : [percentColor(heat, pulse), percentColor(heat + 40, pulse * 0.92)] as const;
    const [px, py] = [nx + jit(), ny + jit()];
    count(ctx, '%', px, py, size * 0.5, { fill, align: 'right' }, k);
    count(ctx, `${Math.floor(p.shown + 0.01)}`, px - size * 0.44 * k, py, size, { fill, align: 'right' }, k);
  }

  if (f.weapon) {
    ctx.save();
    ctx.translate(x + w * 0.45 + h * LEAN, base - h + 4 * u);
    ctx.rotate(-Math.PI / 5);
    weaponIcon(ctx, f.weapon, 40 * u);
    ctx.restore();
    if (f.weapon === GUN) for (let k = 0; k < AMMO; k++) {
      ctx.fillStyle = INK; slab(ctx, x + w * 0.62 + k * 9 * u - 1.5 * u, base - h + 4.5 * u, 8 * u, 14 * u); ctx.fill();
      ctx.fillStyle = k < f.ammo ? '#ffd23f' : '#4a4066'; slab(ctx, x + w * 0.62 + k * 9 * u, base - h + 3 * u, 5 * u, 11 * u); ctx.fill();
    }
  }
  if (f.ult) drawOrb(ctx, x + w + 2 * u, base - h, 15 * u, now);
  if (ko < 12) { ctx.globalAlpha = 1 - ko / 12; ctx.fillStyle = ko < 4 ? '#ffffff' : '#ff4d5e'; slab(ctx, x, base, w, h); ctx.fill(); }
  ctx.restore();
}

// ---------- your moves ----------

/** The move itself, caught at the moment it lands. */
export const moveIcon = (f: { char: number; color: number }, move: string, size: number) => sprite(`move ${f.char} ${f.color} ${move}`, size, size, (c) => {
  const ch = ROSTER[f.char], [deep, mid, hot] = colorsOf(f.char), color = COLORS[f.color % COLORS.length], k = size / 100;
  c.scale(k, k);
  slab(c, 4, 96, 74, 92);
  c.lineJoin = 'round'; c.strokeStyle = INK; c.lineWidth = 8; c.stroke();
  c.save(); c.clip();
  const g = c.createLinearGradient(0, 100, 60, 0);
  g.addColorStop(0, darken(deep, 0.35)); g.addColorStop(1, deep);
  c.fillStyle = g; c.fillRect(0, 0, 110, 110);
  c.fillStyle = mid; c.globalAlpha = 0.5;
  for (let i = 0; i < 9; i++) { const a = (i / 9) * TAU + 0.2; poly(c, [46, 54], [46 + Math.cos(a - 0.13) * 120, 54 + Math.sin(a - 0.13) * 120], [46 + Math.cos(a + 0.13) * 120, 54 + Math.sin(a + 0.13) * 120]); }
  c.globalAlpha = 1;
  const weapon = ch.id === 'arsen' && emblem(c, move); // with him you want to know what you are about to be holding
  if (!weapon && move[0] === 'w') {
    c.translate(48, 50); c.rotate(-Math.PI / 4);
    weaponIcon(c, Number(move[1]), 92);
  } else if (move === 'ult') c.drawImage(portrait(f.char, f.color), 74, 60, 500, 500, -4, 4, 100, 100);
  else if (!weapon) {
    const anim = animOf(ch.id, move), rest = STANCE[ch.id];
    c.drawImage(SOOT(), 0, 30, 110, 70);
    c.translate(44, 90); c.scale(1.02, 1.02);
    for (const [at, a] of [[0.62, 0.2], [0.8, 0.35], [1.02, 1]]) {
      const { pose, rot, turn } = sample(anim, at, rest), fig = new Figure(ch.body);
      for (let i = 0; i < 6; i++) fig.update(0, 0, 1, { pose, rot, turn, limp: 0, strike: -1 }, true);
      const tip = fig.pts[anim.limb] ?? fig.pts[6];
      if (a === 1) { c.fillStyle = hot; burst(c, tip.x, tip.y, 24, move.charCodeAt(1), 9, 0.4); c.fillStyle = mid; burst(c, tip.x, tip.y, 13, move.charCodeAt(1), 9, 0.4); }
      fig.draw(c, a === 1 ? color : '#ffffff', a === 1 ? INK : 'rgba(255,255,255,0)', 1, a, 0, 'angry');
    }
  }
  c.restore();
  slab(c, 4, 96, 74, 92);
  c.strokeStyle = move === 'ult' ? '#ffffff' : weapon || hot; c.lineWidth = 3; c.stroke();
});

/** The local player's moves in the lower left corner, plus the weapon's while holding one, or the ultimate; a cooling-down one fills up from below. */
function drawMoves(ctx: Ctx, r: Renderer, s: GameState, f: Fighter | undefined, p: Plate | undefined, keys: string[], plain?: string[]) {
  if (!f || !p || f.state === ST.OUT) return;
  const prey = f.state === ST.ATTACK && f.moveHit && f.target >= 0 ? s.fighters[f.target] : null; // something just hit: what can follow lights up
  const u = r.scale, now = r.time, ch = ROSTER[f.char], [size, gap] = [50 * u, 6 * u];
  const shown = f.weapon || f.ult ? keys : keys.slice(0, 4);
  shown.forEach((key, i) => {
    const ult = i === 4 && f.ult, id = i < 4 ? `m${i + 1}` : ult ? 'ult' : `w${f.weapon}`, mv = ch.moves[id];
    const y = r.H - 132 * u - (shown.length - 1 - i) * (size + gap), left = f.cds[i], using = f.state === ST.ATTACK && ch.moveKeys[f.move]?.startsWith(id), link = prey && !using ? linkOf(s, f, prey, i) : -1, open = link > 0 && !left;
    const ready = Math.max(0, 1 - (now - p.readyAt[i]) / 16), here = arrival(s, 4 * i);
    ctx.save();
    ctx.translate(14 * u + (shown.length - 1 - i) * 3 * u - (1 - here) * 240 * u + (using ? 9 * u : open ? 6 * u : 0), y);
    if (!link) ctx.globalAlpha = 0.4;
    // Name
    const label = letterWidth(ctx, mv.name, 14 * u);
    ctx.fillStyle = left ? 'rgba(11,7,20,0.62)' : 'rgba(11,7,20,0.86)';
    slab(ctx, size * 0.6, -6 * u, label + 32 * u, 22 * u); ctx.fill();
    if (using || ready > 0) { ctx.fillStyle = using ? colorOf(f) : `rgba(255,255,255,${ready * 0.7})`; ctx.fill(); }
    if (ult) {
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ['#ff4a1c', '#ffa21f', '#b46bff', '#35d6b4', '#6df0ff'].forEach((c, k) => { ctx.strokeStyle = c; ctx.lineWidth = (4 + 3 * Math.sin(now * 0.2 + k)) * u; slab(ctx, 2 * u + Math.sin(now * 0.1 + k * 1.3) * 3 * u, -2 * u + Math.cos(now * 0.12 + k * 2) * 3 * u, size * 0.74, size * 0.92); ctx.stroke(); });
      ctx.restore();
    }
    // Picture
    const img = moveIcon(f, id, size), k = 1 + 0.28 * ready * ready + (using ? 0.08 : open ? 0.1 + 0.04 * Math.sin(now * 0.5) : 0), full = left ? 1 - left / (mv.cd ?? 60) : 1;
    ctx.save();
    ctx.translate(size / 2, -size / 2);
    ctx.scale(k, k);
    if (open) { ctx.strokeStyle = link === 2 ? '#ffd23f' : '#ffffff'; ctx.lineWidth = 9 * u; ctx.lineJoin = 'round'; slab(ctx, -size * 0.46, size * 0.46, size * 0.74, size * 0.92); ctx.stroke(); }
    if (left) { ctx.globalAlpha = 0.4; ctx.drawImage(img, -size / 2, -size / 2, size, size); ctx.globalAlpha = link ? 0.85 : 0.4; }
    const cut = img.height * (1 - full);
    if (cut < img.height - 1) ctx.drawImage(img, 0, cut, img.width, img.height - cut, -size / 2, -size / 2 + size * (1 - full), size, size * full);
    if (ready > 0) { ctx.globalAlpha = ready; ctx.fillStyle = '#ffffff'; slab(ctx, -size * 0.46, size * 0.46, size * 0.74, size * 0.92); ctx.fill(); }
    ctx.restore();
    if (left) count(ctx, (left / FPS).toFixed(1), size * 0.5, -size * 0.32, 20 * u, { fill: '#ffd23f', align: 'center' });
    placard(ctx, mv.name, size * 0.6 + 22 * u, -12 * u, 14 * u, { fill: left ? '#8f8aa8' : '#ffffff', depth: 0 });
    // Key
    ctx.fillStyle = left ? '#4a4066' : '#ffffff';
    slab(ctx, -5 * u, -size + 13 * u, 17 * u, 17 * u); ctx.strokeStyle = INK; ctx.lineWidth = 4 * u; ctx.stroke(); ctx.fill();
    ctx.font = `700 ${13 * u}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = left ? '#b5b0cc' : INK;
    ctx.fillText(key, 5 * u, -size + 9 * u, 17 * u);
    ctx.restore();
  });
  if (!prey || !plain) return;
  // The same for the plain attacks, in a row on top.
  const y = r.H - 132 * u - shown.length * (size + gap) - 12 * u;
  [[BASIC, plain[0]], [UPTILT, `${plain[1]}+${plain[0]}`], [LOW, `${plain[2]}+${plain[0]}`]].reduce((x, [slot, key]) => {
    const on = linkOf(s, f, prey, slot as number) > 0, w = (13 + 9 * (key as string).length) * u;
    keycap(ctx, key as string, x, y, w, 21 * u, on ? '#ffffff' : '#4a4066', on ? INK : '#b5b0cc');
    return x + w + 9 * u;
  }, 26 * u + shown.length * 3 * u);
}

/** A key as it looks on the plates, its lower left corner at (x, y). */
function keycap(ctx: Ctx, key: string, x: number, y: number, w: number, h: number, fill: string, ink: string) {
  slab(ctx, x, y, w, h); ctx.lineJoin = 'round'; ctx.strokeStyle = INK; ctx.lineWidth = h * 0.24; ctx.stroke(); ctx.fillStyle = fill; ctx.fill();
  ctx.font = `700 ${h * 0.76}px ${FONT}`; ctx.textAlign = 'center'; ctx.textBaseline = 'alphabetic'; ctx.fillStyle = ink;
  ctx.fillText(key, x + (w + h * LEAN) / 2, y - h * 0.22);
}

/** You are being beaten up, and there is a way out: the key for it, under your feet. */
function drawWayOut(ctx: Ctx, r: Renderer, s: GameState, f: Fighter | undefined, key: string) {
  if (!f || f.state !== ST.HITSTUN) return;
  const a = doomedBy(s, f), now = !!a && !f.slipLock && untilBlow(a) <= SLIP_WINDOW, out = !a && f.guts >= 1 && f.comboCount >= BURST_AFTER;
  if (!now && !out) return;
  const u = r.scale, [x, y] = r.toScreen(f.x, f.y), h = (now ? 34 : 24) * u, w = Math.max(h, h * (0.5 + 0.55 * key.length)), text = now ? 'Now!' : 'Break out', size = (now ? 25 : 18) * u;
  const all = w + 10 * u + text.length * size * 0.56, left = Math.max(12 * u, Math.min(r.W - all - 12 * u, x - all / 2)), base = Math.min(r.H - 116 * u, y + 46 * u);
  keycap(ctx, key, left, base, w, h, now ? '#c8ff7a' : '#ffd23f', INK);
  placard(ctx, text, left + w + 11 * u, base - h * 0.2, size, { fill: ['#ffffff', now ? '#c8ff7a' : '#ffd23f'] });
}
/** In the corner of a cutscene: the key that skips it, and with several players a dot for each, full once they have voted. */
export function drawSkip(ctx: Ctx, r: Renderer, s: GameState, me: number) {
  const u = r.scale, voters = s.fighters.filter((f) => !f.cpu), voted = (f: Fighter) => !!(s.votes & (1 << f.slot)), mine = voted(s.fighters[me]);
  const dots = voters.length > 1 ? voters.length * 17 * u : 0, x = r.W - 156 * u - dots, y = r.H - 18 * u;
  ctx.save();
  keycap(ctx, 'Space', x, y, 66 * u, 23 * u, mine ? '#c8ff7a' : '#ffffff', INK);
  placard(ctx, 'Skip', x + 82 * u, y - 4 * u, 18 * u, { fill: mine ? '#c8ff7a' : '#ffffff' });
  if (dots) voters.forEach((f, i) => {
    ctx.beginPath();
    ctx.arc(x + (144 + i * 17) * u, y - 11 * u, 5.5 * u, 0, TAU);
    ctx.lineWidth = 6 * u; ctx.strokeStyle = INK; ctx.stroke();
    ctx.fillStyle = voted(f) ? colorOf(f) : INK; ctx.fill();
    ctx.lineWidth = 2 * u; ctx.strokeStyle = colorOf(f); ctx.stroke();
  });
  ctx.restore();
}
const widths = new Map<string, number>();
function letterWidth(c: Ctx, s: string, size: number) {
  const key = `${s} ${size}`;
  let w = widths.get(key);
  if (w === undefined) { c.font = `700 ${size}px ${FONT}`; widths.set(key, (w = c.measureText(s).width)); }
  return w;
}

// ---------- in the middle of the fight ----------

const RANKS: [number, string][] = [[11, 'Merciless'], [8, 'Brutal'], [6, 'Savage'], [4, 'Nasty']];
/** At the side it is this far above the bottom: clear of your moves, five of them with an ultimate, and of the hints on top of those. Several at once stand next to each other. */
const ABOVE_MOVES = 516;
function drawCombo(ctx: Ctx, r: Renderer, s: GameState, p: Plate, place: ComboPlace) {
  const c = p.combo, u = r.scale, live = c.over === LONG_AGO, late = r.time - c.over;
  if (!c.n || (!live && late > 46)) { if (!live && late > 46) Object.assign(c, { n: 0, x: 0, over: LONG_AGO }); return; }
  if (place === 'off') return;
  const by = s.fighters[c.by], color = by ? colorOf(by) : '#ffffff', pop = Math.max(0, 1 - (r.time - c.at) / 10), rank = RANKS.find(([n]) => c.n >= n);
  const side = place === 'side', away = side && !live ? Math.max(0, (late - 34) / 12) ** 2 : 0; // it slides in from the edge and out again
  const x = side ? (138 + 230 * c.row - 280 * (1 - swift((r.time - c.from) / 7) + away)) * u : Math.max(120 * u, Math.min(r.W - 120 * u, c.x)), y = side ? r.H - ABOVE_MOVES * u : Math.max(96 * u, Math.min(r.H - 200 * u, c.y)) - (live ? 0 : late * 0.5 * u);
  ctx.save();
  ctx.globalAlpha = live ? 1 : Math.min(1, (46 - late) / 12);
  ctx.translate(x, y);
  ctx.rotate(-0.06);
  if (side) ctx.scale(1.25, 1.25); // so far from the fight it has to be bigger
  const big = Math.min(1.5, 0.9 + c.n * 0.05), k = big * (1 + 0.55 * pop * pop);
  if (pop > 0.3) { const q = 104 * u * k; ctx.drawImage(SPLASH[c.n % 3](), -20 * u - q / 2, -18 * u - q * 0.42, q, q); }
  count(ctx, `${c.n}`, -4 * u, 0, 60 * u, { align: 'right', fill: pop > 0.6 ? '#ffffff' : [tint(color, 0.55), color] }, k * 0.8);
  placard(ctx, 'hits', 4 * u, -14 * u * big, 28 * u, { fill: '#ffffff' }, big * 0.75);
  count(ctx, `${Math.round(c.dmg)}%`, 0, 5 * u * big, 23 * u, { fill: percentColor(Math.round(c.dmg / 4) * 10) }, big * 0.74);
  if (rank) {
    const since = live ? r.time - c.at : 99, in2 = c.n === rank[0] ? swift(since / 7) : 1;
    ctx.globalAlpha *= in2;
    ctx.translate(0, 27 * u * big);
    ctx.scale(2.2 - 1.2 * in2, 2.2 - 1.2 * in2);
    placard(ctx, rank[1], 0, 0, 24 * u, { align: 'center', fill: ['#ffffff', color], edge: '#d3122a' });
  }
  ctx.restore();
}

/** Everyone's stocks across the screen for a moment after a KO; the lost one is knocked off the number. */
function drawScore(ctx: Ctx, r: Renderer, s: GameState, age: number, st: HudState) {
  if (age >= 134 || age < 40) return; // the knockout itself comes first
  const u = r.scale, a = age - 40, n = s.fighters.length, open = swift(a / 7) * swift((94 - a) / 7);
  const [y, h] = [r.H * 0.31, 112 * u * open], tilt = -0.035, cell = Math.min(250 * u, (r.W * 0.92) / n);
  ctx.save();
  ctx.translate(r.W / 2, y);
  ctx.rotate(tilt);
  ctx.fillStyle = 'rgba(11,7,20,0.88)';
  ctx.fillRect(-r.W, -h / 2, r.W * 2, h);
  s.fighters.forEach((f, i) => { ctx.fillStyle = colorOf(f); ctx.fillRect((i - n / 2) * (r.W / n) * 1.04, -h / 2 - 4 * u, (r.W / n) * 1.04, 4 * u * open); ctx.fillRect((n / 2 - i - 1) * (r.W / n) * 1.04, h / 2, (r.W / n) * 1.04, 4 * u * open); });
  ctx.beginPath(); ctx.rect(-r.W, -h / 2, r.W * 2, h); ctx.clip();
  s.fighters.forEach((f, i) => {
    const side = Math.sign(i - (n - 1) / 2) || 1, come = swift((a - 2) / 10), x = (i - (n - 1) / 2) * cell + (1 - come) * side * r.W * 0.5;
    const lost = r.time - st.plates[i].koAt < 140, flip = lost ? a - 22 : 99; // the moment their number drops
    const size = 132 * u, img = bust(f, lost || gone(f) ? 'out' : 'angry', size, i >= n / 2);
    ctx.save();
    ctx.translate(x - 42 * u, 0);
    if (i >= n / 2) ctx.scale(-1, 1); // everybody looks at the middle
    ctx.drawImage(img, -size / 2, -size * 0.47, size, size);
    ctx.restore();
    const num = flip < 0 ? f.stocks + 1 : f.stocks, slam = flip >= 0 && flip < 8 ? 1 + 1.3 * (1 - flip / 8) ** 2 : 1;
    if (flip >= 0 && flip < 6) { ctx.fillStyle = '#ffffff'; burst(ctx, x + 44 * u, -4 * u, 88 * u, i, 14, 0.5); }
    count(ctx, `${num}`, x + 44 * u, 36 * u * slam, 100 * u, { align: 'center', fill: lost && flip >= 0 ? ['#ff9d86', '#d3122a'] : [tint(colorOf(f), 0.6), colorOf(f)] }, slam);
  });
  ctx.restore();
}

function drawTimer(ctx: Ctx, r: Renderer, s: GameState) {
  const u = r.scale, secs = Math.ceil(s.timeLeft / FPS), hurry = secs <= 10, beat = hurry ? (s.timeLeft % FPS) / FPS : 0;
  const str = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
  ctx.fillStyle = 'rgba(11,7,20,0.86)';
  slab(ctx, r.W / 2 - 62 * u, 50 * u, 114 * u, 44 * u); ctx.fill();
  ctx.fillStyle = hurry ? '#ff4d5e' : '#ffd23f';
  slab(ctx, r.W / 2 - 63 * u, 55 * u, 114 * u, 4 * u); ctx.fill();
  count(ctx, str, r.W / 2, 41 * u + beat * 7 * u, 34 * u, { align: 'center', fill: hurry ? ['#ffb09e', '#e2182c'] : '#ffffff' }, 1 + 0.35 * beat * beat);
}

/** A word that crashes onto the screen over a band of ink and flies apart `life` frames later. */
function bigWord(ctx: Ctx, r: Renderer, word: string, age: number, life: number, fill: string, color: string, size = 150) {
  if (age < 0 || age >= life) return;
  const u = r.scale, come = Math.min(1, age / 5), go = Math.max(0, (age - life + 7) / 7), y = r.H * 0.42;
  ctx.save();
  ctx.translate(r.W / 2, y);
  ctx.rotate(-0.05);
  const band = size * 0.86 * u * swift(age / 4) * (1 - go);
  ctx.fillStyle = 'rgba(11,7,20,0.78)';
  ctx.beginPath(); // a stroke of a wide brush: ragged at both ends
  for (let i = 0; i <= 12; i++) ctx.lineTo(-r.W * 0.5 + (hash(i) * 0.12 - 0.09) * r.W, -band / 2 + (band * i) / 12);
  for (let i = 12; i >= 0; i--) ctx.lineTo(r.W * 0.5 + (hash(i + 20) * 0.12 - 0.03) * r.W, -band / 2 + (band * i) / 12);
  ctx.fill();
  ctx.fillStyle = color;
  for (const side of [-1, 1]) ctx.fillRect(-r.W * 0.44 * swift(age / 8), side * band * 0.5 - 3 * u, r.W * 0.88 * swift(age / 8), 6 * u * (1 - go));
  if (age < 9 && !r.low) { // knocked out of the letters as they land
    ctx.fillStyle = age < 3 ? '#ffffff' : color;
    for (let i = 0; i < 26; i++) { const a = hash(i) * TAU, d = (60 + age * 60 * (0.5 + hash(i + 5))) * u; poly(ctx, [Math.cos(a) * d * 1.8, Math.sin(a) * d * 0.7], [Math.cos(a + 0.02) * (d + 90 * u) * 1.8, Math.sin(a + 0.02) * (d + 90 * u) * 0.7], [Math.cos(a - 0.03) * (d + 20 * u) * 1.8, Math.sin(a - 0.03) * (d + 20 * u) * 0.7]); }
  }
  ctx.globalAlpha = come * (1 - go);
  const k = 1 + 2.2 * (1 - come) ** 2 + 0.03 * swift(age / life) + go * 0.5;
  ctx.transform(1 + go * 1.4, 0, 0, 1 - go * 0.55, 0, 0);
  ctx.translate(age < 9 ? (Math.random() - 0.5) * (9 - age) * 3 * u : 0, age < 9 ? (Math.random() - 0.5) * (9 - age) * 3 * u : 0);
  placard(ctx, word, 0, size * 0.36 * u * k, size * u, { align: 'center', fill: [fill, tint(color, 0.25)] }, k);
  ctx.restore();
}
function drawCountdown(ctx: Ctx, r: Renderer, left: number) {
  const age = 30 - (((left - 1) % 30) + 1);
  if (left > 30) bigWord(ctx, r, left > 60 ? 'Ready' : 'Set', age, 30, '#ffffff', left > 60 ? '#3fa9ff' : '#ffa21f', 118);
  else bigWord(ctx, r, 'Fight!', age, 30, '#fff3b0', '#ff3b1c', 176);
}

/** Fighters outside the camera view appear as bubbles at the screen edge. */
function drawEdgeBubbles(ctx: Ctx, r: Renderer, s: GameState) {
  const u = r.scale;
  const m = 52 * u;
  for (const f of s.fighters) {
    if (gone(f)) continue;
    const [sx, sy] = r.toScreen(f.x, f.y - 32);
    if (sx > 0 && sx < r.W && sy > 0 && sy < r.H) continue;
    const bx = Math.max(m, Math.min(r.W - m, sx));
    const by = Math.max(m, Math.min(r.H - m, sy));
    const dist = Math.hypot(sx - bx, sy - by);
    const rad = Math.max(22, 40 - dist / 60) * u;
    const color = colorOf(f), a = Math.atan2(sy - by, sx - bx), beat = 1 + 0.25 * Math.sin(r.time * 0.3);
    ctx.save();
    ctx.translate(bx, by);
    ctx.fillStyle = color;
    poly(ctx, [Math.cos(a) * (rad + 15 * u * beat), Math.sin(a) * (rad + 15 * u * beat)], [Math.cos(a + 0.5) * rad, Math.sin(a + 0.5) * rad], [Math.cos(a - 0.5) * rad, Math.sin(a - 0.5) * rad]);
    ctx.fillStyle = INK;
    ctx.strokeStyle = color;
    ctx.lineWidth = 4 * u;
    ctx.beginPath();
    ctx.arc(0, 0, rad, 0, TAU);
    ctx.stroke();
    ctx.fill();
    ctx.scale(f.facing, 1);
    ctx.drawImage(sprite(`bubble ${f.char} ${f.color}`, 80 * u, 80 * u, (c) => {
      c.beginPath(); c.arc(40 * u, 40 * u, 38 * u, 0, TAU); c.clip();
      c.drawImage(portrait(f.char, f.color, 'hurt'), 74, 30, 540, 540, 0, 0, 80 * u, 80 * u);
    }), -rad * 0.95, -rad * 0.95, rad * 1.9, rad * 1.9);
    ctx.restore();
  }
}
