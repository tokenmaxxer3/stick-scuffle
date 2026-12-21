import { COLORS } from '@stick/shared';
import { ST, CRATE_SIZE, POSTURE, BULLET, GUN, IN_AIM } from '../sim/constants';
import { aimAngle, gunLoaded } from '../sim/sim';
import { dir } from '../sim/dirs';
import { ROSTER } from '../sim/characters';
import { CROUCH, DIZZY, FALL, GUARD, HURT, JUMP, TUCK } from '../sim/characters/poses';
import { STAGES, platformX } from '../sim/stages';
import type { Fighter, GameState, Pose } from '../sim/types';
import { Figure, lerpPose } from './figure';
import { drawBackground } from './background';
import type { Effects } from './effects';
import { drawHud, type HudInfo } from './hud';
import { drawDebugText, drawDebugWorld, type NetDebug } from './debug';

export interface DrawOpts {
  fx: Effects;
  hud: HudInfo | null;
  debug: { net: NetDebug | null; adv: number | null } | null;
}

export interface Camera { x: number; y: number; zoom: number }

interface FighterVisual {
  fig: Figure;
  runDist: number;
  char: number;
}

export function darken(hex: string, k = 0.45): string {
  const n = parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) * k, g = ((n >> 8) & 255) * k, b = (n & 255) * k;
  return `rgb(${r | 0},${g | 0},${b | 0})`;
}

export function colorOf(f: Fighter): string {
  return COLORS[f.color % COLORS.length];
}

/** A loaded gun is held out where it points, whenever the fighter is free to shoot. */
function aiming(f: Fighter): boolean {
  const free = f.state === ST.ATTACK ? ROSTER[f.char].moveKeys[f.move] === 'shot' : f.state === ST.IDLE || f.state === ST.RUN || f.state === ST.AIR || f.state === ST.LAND || f.state === ST.JUMPSQUAT;
  return free && (gunLoaded(f) || (f.weapon === GUN && f.state === ST.ATTACK));
}

export class Renderer {
  readonly ctx: CanvasRenderingContext2D;
  cam: Camera = { x: 0, y: -120, zoom: 1 };
  W = 0;
  H = 0;
  scale = 1; // screen pixels per world unit at zoom 1
  time = 0;
  shake = 0;
  /** Close-up on one fighter (the match-winning KO), for a number of sim frames. */
  focus: { slot: number; frames: number } | null = null;
  private visuals: FighterVisual[] = [];

  constructor(readonly canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d')!;
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    this.W = this.canvas.width = Math.floor(this.canvas.clientWidth * dpr);
    this.H = this.canvas.height = Math.floor(this.canvas.clientHeight * dpr);
    this.scale = Math.min(this.W / 1280, this.H / 720);
  }

  /** Reset per-match visual state (call when a new match starts). */
  reset(s: GameState) {
    this.visuals = [];
    this.focus = null;
    this.snapCamera(s);
  }

  /** Advance visuals by one sim frame. */
  update(s: GameState) {
    this.time++;
    this.updateCamera(s, false);
    s.fighters.forEach((f, i) => {
      let v = this.visuals[i];
      if (!v || v.char !== f.char) v = this.visuals[i] = { fig: new Figure(ROSTER[f.char].body), runDist: 0, char: f.char };
      if (f.state === ST.DEAD || f.state === ST.OUT) {
        v.fig.reset(f.x, f.y);
        return;
      }
      if (f.state === ST.RUN) v.runDist += Math.abs(f.vx);
      let { pose, limp } = this.poseFor(f, v);
      if (aiming(f)) {
        const recoil = f.state === ST.ATTACK ? Math.max(0, 6 - f.moveFrame) * 6 : 0;
        pose = pose.map((a, j) => (j === 3 ? 90 + aimAngle(f) + recoil : j === 4 ? 0 : a));
      }
      v.fig.update(f.x, f.y, f.facing, pose, f.grounded, limp);
    });
    this.shake *= 0.85;
    if (this.focus && --this.focus.frames <= 0) this.focus = null;
  }

  private poseFor(f: Fighter, v: FighterVisual): { pose: Pose; limp: number } {
    const ch = ROSTER[f.char];
    const idle = ch.poses.idle;
    switch (f.state) {
      case ST.IDLE: {
        const b = Math.sin(this.time * 0.08) * 3;
        return { pose: idle.map((a, i) => (i === 0 ? a + b * 0.5 : i === 2 || i === 4 ? a + b : a)), limp: 0 };
      }
      case ST.RUN: {
        const run = ch.poses.run;
        const ph = (v.runDist / 26) % run.length;
        const i = Math.floor(ph);
        return { pose: lerpPose(run[i], run[(i + 1) % run.length], ph - i), limp: 0 };
      }
      case ST.JUMPSQUAT:
      case ST.LAND:
        return { pose: CROUCH, limp: 0 };
      case ST.AIR:
      case ST.RESPAWN:
        return { pose: f.vy < 0 ? JUMP : FALL, limp: 0 };
      case ST.HITSTUN:
        return { pose: HURT, limp: 1 };
      case ST.GRABBED:
        return { pose: HURT, limp: 0.6 };
      case ST.BLOCK:
        return { pose: GUARD, limp: 0 };
      case ST.BREAK:
        return { pose: DIZZY.map((a, i) => a + Math.sin(this.time * 0.12 + i) * 8), limp: 0.3 };
      case ST.DODGE:
        return { pose: TUCK, limp: 0 };
      case ST.ATTACK: {
        const mv = ch.moveList[f.move];
        const ap = ch.poses.attacks[mv.pose];
        if (!ap) return { pose: idle, limp: 0 };
        const df = f.moveFrame;
        if (df <= mv.startup) return { pose: lerpPose(idle, ap.wind, mv.hold ? 1 : Math.min(1, df / Math.max(1, mv.startup - 1))), limp: 0 };
        if (df <= mv.startup + mv.active) return { pose: ap.hit, limp: 0 };
        const t = (df - mv.startup - mv.active) / Math.max(1, mv.recovery);
        return { pose: lerpPose(ap.hit, f.grounded ? idle : FALL, t * t), limp: 0 };
      }
    }
    return { pose: idle, limp: 0 };
  }

  private snapCamera(s: GameState) {
    this.updateCamera(s, true);
  }

  private updateCamera(s: GameState, snap: boolean) {
    const ff = this.focus ? s.fighters[this.focus.slot] : null;
    if (ff && !snap && ff.state !== ST.DEAD && ff.state !== ST.OUT) {
      this.cam.x += (ff.x - this.cam.x) * 0.15;
      this.cam.y += (ff.y - 40 - this.cam.y) * 0.15;
      this.cam.zoom += (1.8 - this.cam.zoom) * 0.12;
      return;
    }
    let minX = Infinity, maxX = -Infinity, minY = Infinity, maxY = -Infinity;
    for (const f of s.fighters) {
      if (f.state === ST.DEAD || f.state === ST.OUT) continue;
      const h = ROSTER[f.char].stats.height;
      minX = Math.min(minX, f.x);
      maxX = Math.max(maxX, f.x);
      minY = Math.min(minY, f.y - h);
      maxY = Math.max(maxY, f.y);
    }
    if (minX === Infinity) { minX = -200; maxX = 200; minY = -200; maxY = 0; }
    const b = STAGES[s.stage].blast;
    // Keep the camera inside the blast zones so off-screen fighters show as bubbles instead.
    minX = Math.max(minX, b.l + 150); maxX = Math.min(maxX, b.r - 150);
    minY = Math.max(minY, b.t + 150); maxY = Math.min(maxY, b.b - 100);
    const bw = Math.max(maxX - minX + 420, 760);
    const bh = Math.max(maxY - minY + 300, 460);
    const zoom = Math.min(1280 / bw, 720 / bh, 1.35);
    const tx = (minX + maxX) / 2;
    const ty = (minY + maxY) / 2 - 30;
    if (snap) {
      this.cam = { x: tx, y: ty, zoom };
      return;
    }
    this.cam.x += (tx - this.cam.x) * 0.1;
    this.cam.y += (ty - this.cam.y) * 0.1;
    this.cam.zoom += (zoom - this.cam.zoom) * 0.06;
  }

  /** World -> screen pixels. */
  toScreen(x: number, y: number): [number, number] {
    const z = this.cam.zoom * this.scale;
    return [(x - this.cam.x) * z + this.W / 2, (y - this.cam.y) * z + this.H / 2];
  }

  beginWorld() {
    const z = this.cam.zoom * this.scale;
    const sx = (Math.random() - 0.5) * this.shake;
    const sy = (Math.random() - 0.5) * this.shake;
    this.ctx.setTransform(z, 0, 0, z, this.W / 2 - this.cam.x * z + sx, this.H / 2 - this.cam.y * z + sy);
  }

  draw(s: GameState, o: DrawOpts) {
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    drawBackground(ctx, s.stage, this.W, this.H, this.cam, this.scale, this.time);
    this.beginWorld();
    this.drawStage(s);
    this.drawCrates(s);
    this.drawProjectiles(s);
    s.fighters.forEach((f, i) => this.drawFighter(f, this.visuals[i]));
    o.fx.draw(ctx, false);
    if (o.debug) drawDebugWorld(ctx, s);
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    o.fx.draw(ctx, true);
    o.fx.drawFlash(ctx, this.W, this.H);
    if (o.hud) drawHud(ctx, this, s, o.hud, o.fx);
    if (o.debug) drawDebugText(ctx, this, s, o.debug.net, o.debug.adv);
  }

  private drawProjectiles(s: GameState) {
    const ctx = this.ctx;
    for (const p of s.projectiles) {
      if (p.kind === BULLET) {
        ctx.save();
        ctx.lineCap = 'round';
        for (const [color, width, len] of [['rgba(255,210,63,0.45)', 6, 1.6], ['#fff6d0', 3, 0.7]] as const) {
          ctx.strokeStyle = color;
          ctx.lineWidth = width;
          ctx.beginPath();
          ctx.moveTo(p.x - p.vx * len, p.y - p.vy * len);
          ctx.lineTo(p.x, p.y);
          ctx.stroke();
        }
        ctx.restore();
        continue;
      }
      if (p.kind > 0) {
        // Thrown weapon, spinning.
        ctx.save();
        ctx.translate(p.x, p.y);
        ctx.rotate(this.time * 0.45 * Math.sign(p.vx || 1));
        drawWeapon(ctx, p.kind, -18, 0, 1, 0);
        ctx.restore();
        continue;
      }
      ctx.save();
      const flick = 0.8 + 0.2 * Math.sin(this.time * 0.9 + p.id);
      ctx.shadowColor = '#7ff6ff';
      ctx.shadowBlur = 22;
      ctx.fillStyle = 'rgba(127,246,255,0.35)';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 1.3 * flick, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e9feff';
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r * 0.7, 0, Math.PI * 2);
      ctx.fill();
      // crackle
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      for (let i = 0; i < 4; i++) {
        const a = this.time * 0.3 + i * 1.7 + p.id;
        ctx.moveTo(p.x + Math.cos(a) * p.r * 0.4, p.y + Math.sin(a) * p.r * 0.4);
        ctx.lineTo(p.x + Math.cos(a + 0.4) * p.r * 1.3, p.y + Math.sin(a + 0.4) * p.r * 1.3);
      }
      ctx.stroke();
      ctx.restore();
    }
  }

  private drawCrates(s: GameState) {
    const ctx = this.ctx;
    for (const c of s.crates) {
      // Blink during the last 3 seconds before it vanishes.
      if (c.life < 180 && Math.floor(c.life / 6) % 2) continue;
      const half = CRATE_SIZE / 2;
      ctx.save();
      ctx.translate(c.x, c.y - half);
      if (!c.grounded) ctx.rotate(Math.sin(this.time * 0.15 + c.id) * 0.08);
      ctx.fillStyle = '#2c3150';
      ctx.strokeStyle = '#d6dcff';
      ctx.lineWidth = 3;
      roundRect(ctx, -half, -half, CRATE_SIZE, CRATE_SIZE, 4);
      ctx.fill();
      ctx.stroke();
      ctx.rotate(-Math.PI / 4);
      drawWeapon(ctx, c.kind, -11, 0, 0.62, 0);
      ctx.restore();
    }
  }

  private drawStage(s: GameState) {
    const ctx = this.ctx;
    for (const p of STAGES[s.stage].platforms) {
      const x = platformX(p, s.frame);
      if (p.soft) {
        ctx.fillStyle = 'rgba(0,0,0,0.25)';
        ctx.fillRect(x + 6, p.y + 8, p.w - 12, 8);
        ctx.fillStyle = '#9aa3d8';
        roundRect(ctx, x, p.y, p.w, p.h, 6);
        ctx.fill();
        ctx.fillStyle = '#e4e8ff';
        ctx.fillRect(x + 4, p.y, p.w - 8, 3);
      } else {
        const g = ctx.createLinearGradient(0, p.y, 0, p.y + p.h);
        g.addColorStop(0, '#363c5c');
        g.addColorStop(1, '#151829');
        ctx.fillStyle = g;
        roundRect(ctx, x, p.y, p.w, p.h, 10);
        ctx.fill();
        ctx.fillStyle = '#d6dcff';
        roundRect(ctx, x, p.y, p.w, 6, 3);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 2;
        for (let yy = p.y + 30; yy < p.y + p.h - 10; yy += 28) {
          ctx.beginPath();
          ctx.moveTo(x + 14, yy);
          ctx.lineTo(x + p.w - 14, yy);
          ctx.stroke();
        }
      }
    }
  }

  private drawFighter(f: Fighter, v: FighterVisual | undefined) {
    if (!v || f.state === ST.DEAD || f.state === ST.OUT) return;
    const ctx = this.ctx;
    const color = colorOf(f);
    if (f.state === ST.RESPAWN) {
      // Respawn platform
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      roundRect(ctx, f.x - 34, f.y, 68, 7, 3);
      ctx.fill();
    }
    let alpha = 1;
    if (f.invuln > 0 || (f.state === ST.DODGE && f.stateFrame >= 3 && f.stateFrame <= 14)) alpha = 0.45 + 0.25 * Math.sin(this.time * 0.9);
    const mv = f.move >= 0 ? ROSTER[f.char].moveList[f.move] : null;
    const glow = mv?.armor && f.moveFrame <= mv.startup ? 0.8 : 0; // armored
    // Shudder while frozen in hitstop after being hit.
    const jitter = f.hitstop > 0 && f.state === ST.HITSTUN ? (Math.random() - 0.5) * 6 : 0;
    ctx.save();
    ctx.translate(jitter, 0);
    v.fig.draw(ctx, color, darken(color), f.facing, alpha, glow);
    if (f.weapon && v.fig.pts.length) {
      // Held in the front hand, pointing along the forearm.
      const [el, hand] = [v.fig.pts[5], v.fig.pts[6]];
      ctx.globalAlpha = alpha;
      ctx.translate(hand.x, hand.y);
      ctx.rotate(Math.atan2(hand.y - el.y, hand.x - el.x));
      if (f.weapon === GUN) ctx.scale(1, aiming(f) && aimAngle(f) > 90 ? -f.facing : f.facing); // grip down
      drawWeapon(ctx, f.weapon, 0, 0, 1, 1);
    }
    ctx.restore();
    if (aiming(f) && IN_AIM.some((bit) => f.prevInput & bit)) {
      // Dotted line along the path a bullet would take.
      const [dx, up] = dir(aimAngle(f));
      const y = f.y - ROSTER[f.char].stats.height * 0.62;
      ctx.save();
      ctx.strokeStyle = color;
      ctx.globalAlpha = 0.55;
      ctx.lineWidth = 2.5;
      ctx.setLineDash([3, 11]);
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(f.x + dx * f.facing * 60, y - up * 60);
      ctx.lineTo(f.x + dx * f.facing * 230, y - up * 230);
      ctx.stroke();
      ctx.restore();
    }
    this.drawPosture(f, color);
  }

  /** The guard while blocking, and a bar under the feet until posture is full again. */
  private drawPosture(f: Fighter, color: string) {
    const ctx = this.ctx;
    const left = f.posture / POSTURE;
    const h = ROSTER[f.char].stats.height;
    if (f.state === ST.BLOCK) {
      ctx.save();
      ctx.beginPath();
      ctx.ellipse(f.x, f.y - h / 2, h * 0.42, h * 0.62, 0, 0, Math.PI * 2);
      ctx.fillStyle = color;
      ctx.globalAlpha = 0.12 + (f.hitstop > 0 ? 0.3 : 0);
      ctx.fill();
      ctx.globalAlpha = 0.35 + 0.65 * left;
      ctx.strokeStyle = left < 0.35 ? '#ff6b6b' : '#ffffff';
      ctx.lineWidth = 1 + 3 * left;
      ctx.stroke();
      ctx.restore();
    }
    if (left >= 1) return;
    ctx.fillStyle = 'rgba(8,10,24,0.7)';
    ctx.fillRect(f.x - 22, f.y + 8, 44, 6);
    ctx.fillStyle = f.state === ST.BREAK || left < 0.35 ? '#ff6b6b' : '#ffd23f';
    ctx.fillRect(f.x - 21, f.y + 9, 42 * left, 4);
  }
}

/** Sword (1), hammer (2) or gun (3) lying along +x from (x, y). grip > 0 adds the hand's overlap behind the guard. */
export function drawWeapon(ctx: CanvasRenderingContext2D, kind: number, x: number, y: number, scale: number, grip: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  if (kind === 1) {
    ctx.strokeStyle = '#1b1e33';
    ctx.lineWidth = 7;
    ctx.beginPath(); ctx.moveTo(-4 * grip, 0); ctx.lineTo(38, 0); ctx.stroke();
    ctx.strokeStyle = '#eef1ff';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(4, 0); ctx.lineTo(38, 0); ctx.stroke();
    ctx.strokeStyle = '#f2c94c';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(4, -7); ctx.lineTo(4, 7); ctx.stroke();
  } else if (kind === GUN) {
    ctx.fillStyle = '#4a5078';
    ctx.strokeStyle = '#1b1e33';
    ctx.lineWidth = 2;
    roundRect(ctx, -2, -1, 8, 15, 2); // grip
    ctx.fill();
    ctx.stroke();
    ctx.fillStyle = '#d6dcff';
    roundRect(ctx, -4, -7, 28, 8, 2); // barrel
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.strokeStyle = '#8b6b4f';
    ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(-4 * grip, 0); ctx.lineTo(28, 0); ctx.stroke();
    ctx.fillStyle = '#c3c8e6';
    ctx.strokeStyle = '#1b1e33';
    ctx.lineWidth = 2;
    roundRect(ctx, 24, -10, 13, 20, 3);
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
}

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}
