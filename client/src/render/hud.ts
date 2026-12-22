import { COLORS } from '@stick/shared';
import { ST, PHASE, FPS, GUN, AMMO } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { Fighter, GameState } from '../sim/types';
import { drawAccessory } from './figure';
import { darken } from './paint';
import { drawWeapon, type Renderer } from './renderer';
import { CHEER_FRAMES, type Effects } from './effects';
import { drawOrb } from './ultimates';

export const FONT = 'Bahnschrift, "DIN Alternate", "Roboto Condensed", "Arial Narrow", system-ui, sans-serif';

export interface HudInfo {
  names: string[];
  pings: (number | null)[];
  /** The fighter whose moves are shown, and the keys bound to them. */
  me: number;
  keys: string[];
}

export function percentColor(p: number): string {
  // white -> yellow at 60% -> red at 140%+
  const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * Math.max(0, Math.min(1, t)));
  if (p < 60) return `rgb(255,255,${lerp(255, 70, p / 60)})`;
  return `rgb(255,${lerp(220, 50, (p - 60) / 80)},${lerp(70, 50, (p - 60) / 80)})`;
}

export function drawHead(ctx: CanvasRenderingContext2D, f: { char: number; color: number }, x: number, y: number, r: number, facing = 1) {
  const color = COLORS[f.color % COLORS.length];
  const body = { ...ROSTER[f.char].body };
  const k = r / body.headR;
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(k, k);
  ctx.fillStyle = color;
  ctx.strokeStyle = darken(color);
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(0, 0, body.headR, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  drawAccessory(ctx, body, 0, 0, facing, darken(color), color);
  ctx.fillStyle = '#fff';
  ctx.beginPath();
  if (body.accessory !== 'kj') ctx.arc(facing * body.headR * 0.45, -body.headR * 0.15, Math.max(1.6, body.headR * 0.2), 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function text(ctx: CanvasRenderingContext2D, s: string, x: number, y: number, size: number, color: string, align: CanvasTextAlign = 'left', weight = 700) {
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.lineWidth = Math.max(2, size / 7);
  ctx.strokeStyle = 'rgba(8,10,24,0.85)';
  ctx.lineJoin = 'round';
  ctx.strokeText(s, x, y);
  ctx.fillStyle = color;
  ctx.fillText(s, x, y);
}

export function drawHud(ctx: CanvasRenderingContext2D, r: Renderer, s: GameState, info: HudInfo, fx: Effects) {
  const { W, H } = r;
  const u = r.scale;
  ctx.save();

  // Combo counters near victims.
  for (const f of s.fighters) {
    if (f.comboCount < 2 || f.state === ST.DEAD || f.state === ST.OUT) continue;
    const [sx, sy] = r.toScreen(f.x, f.y - ROSTER[f.char].stats.height - 40);
    const attacker = s.fighters[f.comboBy];
    const c = attacker ? COLORS[attacker.color % COLORS.length] : '#fff';
    text(ctx, `${f.comboCount} HITS`, sx, sy, 26 * u, c, 'center', 800);
    text(ctx, `${Math.round(f.comboDmg)}%`, sx, sy + 20 * u, 17 * u, '#fff', 'center', 600);
  }

  drawEdgeBubbles(ctx, r, s);

  // Player plates along the bottom.
  const n = s.fighters.length;
  const plateW = Math.min(250 * u, (W - 40 * u) / Math.max(n, 1));
  const startX = W / 2 - (plateW * n) / 2;
  const baseY = H - 22 * u;
  s.fighters.forEach((f, i) => {
    const x = startX + plateW * i + plateW * 0.12;
    const color = COLORS[f.color % COLORS.length];
    const out = f.state === ST.OUT;
    ctx.globalAlpha = out ? 0.4 : 1;
    ctx.fillStyle = 'rgba(24,18,66,0.62)';
    ctx.beginPath();
    ctx.roundRect(x, baseY - 84 * u, plateW * 0.88, 96 * u, 8 * u);
    ctx.fill();
    // color bar
    ctx.fillStyle = color;
    ctx.fillRect(x, baseY - 64 * u, 5 * u, 60 * u);
    drawHead(ctx, f, x + 32 * u, baseY - 44 * u, 17 * u);
    const sh = fx.hudShake[i] * u;
    const pct = Math.floor(f.percent);
    const pctStr = f.state === ST.DEAD ? 'KO' : out ? 'OUT' : `${pct}%`;
    text(ctx, pctStr, x + 58 * u + (Math.random() - 0.5) * sh, baseY - 22 * u + (Math.random() - 0.5) * sh, 46 * u, percentColor(f.percent));
    text(ctx, info.names[i] ?? `P${i + 1}`, x + 14 * u, baseY, 15 * u, '#dfe3ff', 'left', 600);
    // stocks
    if (s.stocks > 0) {
      for (let k = 0; k < f.stocks; k++) drawHead(ctx, f, x + 66 * u + k * 15 * u, baseY - 72 * u, 5.5 * u);
    }
    if (f.weapon) {
      ctx.save();
      ctx.translate(x + plateW * 0.62, baseY - 70 * u);
      ctx.rotate(-Math.PI / 5);
      drawWeapon(ctx, f.weapon, -10 * u, 0, 0.55 * u, 0);
      ctx.restore();
      if (f.weapon === GUN) {
        for (let k = 0; k < AMMO; k++) {
          ctx.fillStyle = k < f.ammo ? '#ffd23f' : 'rgba(255,255,255,0.18)';
          ctx.fillRect(x + plateW * 0.62 + (16 + k * 7) * u, baseY - 78 * u, 4 * u, 11 * u);
        }
      }
    }
    if (f.ult) drawOrb(ctx, x + plateW * 0.88, baseY - 84 * u, 13 * u, r.time);
    const ping = info.pings[i];
    if (ping !== null && ping !== undefined) text(ctx, `${ping} ms`, x + plateW * 0.76, baseY, 12 * u, ping < 80 ? '#8ef0a8' : ping < 150 ? '#ffd23f' : '#ff7a7a', 'right', 500);
    ctx.globalAlpha = 1;
  });

  drawMoves(ctx, r, s.fighters[info.me], info.keys);
  if (s.stocks > 0 && n > 1 && s.phase === PHASE.PLAY) drawScore(ctx, r, s, CHEER_FRAMES - fx.cheer);

  // Timer
  if (s.timer) {
    const secs = Math.ceil(s.timeLeft / FPS);
    const str = `${Math.floor(secs / 60)}:${String(secs % 60).padStart(2, '0')}`;
    text(ctx, str, W / 2, 46 * u, 34 * u, secs <= 10 ? '#ff6b6b' : '#fff', 'center');
  }

  // Countdown
  if (s.phase === PHASE.COUNTDOWN) {
    const t = s.phaseTimer;
    const label = t > 60 ? 'Ready' : t > 30 ? 'Set' : 'Fight!';
    const pop = 1 + ((t % 30) / 30) * 0.25;
    text(ctx, label, W / 2, H * 0.42, 88 * u * pop, '#ffffff', 'center', 800);
  }
  ctx.restore();
}

/** Everyone's stocks across the screen for a moment after a KO. */
function drawScore(ctx: CanvasRenderingContext2D, r: Renderer, s: GameState, age: number) {
  if (age >= 90) return;
  const u = r.scale;
  const slide = Math.min(1, age / 8, (90 - age) / 8);
  const [y, h, gap] = [r.H * 0.2, 104 * u, 150 * u];
  ctx.save();
  ctx.globalAlpha = slide;
  ctx.fillStyle = 'rgba(24,18,66,0.5)';
  ctx.beginPath();
  ctx.moveTo(0, y + 14 * u); ctx.lineTo(r.W, y - 14 * u); ctx.lineTo(r.W, y + h - 14 * u); ctx.lineTo(0, y + h + 14 * u);
  ctx.fill();
  s.fighters.forEach((f, i) => {
    const k = i - (s.fighters.length - 1) / 2;
    const x = r.W / 2 + k * gap + (1 - slide) * Math.sign(k) * r.W * 0.3;
    if (i) text(ctx, '–', x - gap / 2, y + 76 * u, 60 * u, '#ffffff', 'center', 800);
    text(ctx, `${f.stocks}`, x, y + 84 * u, 92 * u, COLORS[f.color % COLORS.length], 'center', 800);
  });
  ctx.restore();
}

/** The local player's moves in the lower left corner, plus the weapon's while holding one, or the ultimate; a cooling-down one refills from the left. */
function drawMoves(ctx: CanvasRenderingContext2D, r: Renderer, f: Fighter | undefined, keys: string[]) {
  if (!f || f.state === ST.OUT) return;
  const u = r.scale;
  const ch = ROSTER[f.char];
  const [x, w, h, gap] = [14 * u, 168 * u, 30 * u, 5 * u];
  const shown = f.weapon || f.ult ? keys : keys.slice(0, 4);
  const top = r.H - 96 * u - shown.length * (h + gap); // above the player plates
  shown.forEach((key, i) => {
    const ult = i === 4 && f.ult;
    const mv = ch.moves[i < 4 ? `m${i + 1}` : ult ? 'ult' : `w${f.weapon}`];
    const y = top + i * (h + gap);
    const left = f.cds[i];
    ctx.fillStyle = 'rgba(24,18,66,0.68)';
    ctx.fillRect(x, y, w, h);
    if (ult) {
      const shine = ctx.createLinearGradient(x, 0, x + w, 0);
      ['#ff4a1c', '#ffa21f', '#b46bff', '#35d6b4', '#6df0ff'].forEach((c, k) => shine.addColorStop((k / 5 + r.time * 0.008) % 1, c));
      ctx.fillStyle = shine;
      ctx.fillRect(x, y, w, h);
      drawOrb(ctx, x + w + 18 * u, y + h / 2, 12 * u, r.time);
    }
    if (left > 0) {
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.fillRect(x, y, w * Math.max(0, 1 - left / (mv.cd ?? 60)), h);
    }
    const color = left > 0 ? '#8b91b8' : '#ffffff';
    ctx.fillStyle = left > 0 ? '#5a6088' : COLORS[f.color % COLORS.length];
    ctx.fillRect(x, y, 4 * u, h);
    text(ctx, key, x + 18 * u, y + 21 * u, 17 * u, color, 'center', 800);
    text(ctx, mv.name, x + 34 * u, y + 20.5 * u, 14 * u, color, 'left', 600);
    if (left > 0) text(ctx, (left / FPS).toFixed(1), x + w - 6 * u, y + 20.5 * u, 14 * u, '#ffd23f', 'right', 700);
  });
}

/** Fighters outside the camera view appear as bubbles at the screen edge. */
function drawEdgeBubbles(ctx: CanvasRenderingContext2D, r: Renderer, s: GameState) {
  const u = r.scale;
  const m = 46 * u;
  for (const f of s.fighters) {
    if (f.state === ST.DEAD || f.state === ST.OUT) continue;
    const [sx, sy] = r.toScreen(f.x, f.y - 32);
    if (sx > 0 && sx < r.W && sy > 0 && sy < r.H) continue;
    const bx = Math.max(m, Math.min(r.W - m, sx));
    const by = Math.max(m, Math.min(r.H - m, sy));
    const dist = Math.hypot(sx - bx, sy - by);
    const rad = Math.max(18, 34 - dist / 60) * u;
    const color = COLORS[f.color % COLORS.length];
    ctx.save();
    ctx.fillStyle = 'rgba(12,14,32,0.8)';
    ctx.strokeStyle = color;
    ctx.lineWidth = 3 * u;
    ctx.beginPath();
    ctx.arc(bx, by, rad, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    const a = Math.atan2(sy - by, sx - bx);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(bx + Math.cos(a) * (rad + 10 * u), by + Math.sin(a) * (rad + 10 * u));
    ctx.lineTo(bx + Math.cos(a + 0.4) * rad, by + Math.sin(a + 0.4) * rad);
    ctx.lineTo(bx + Math.cos(a - 0.4) * rad, by + Math.sin(a - 0.4) * rad);
    ctx.fill();
    drawHead(ctx, f, bx, by, rad * 0.55, f.facing);
    ctx.restore();
  }
}

export function fighterLabel(f: Fighter) {
  return ROSTER[f.char].name;
}
