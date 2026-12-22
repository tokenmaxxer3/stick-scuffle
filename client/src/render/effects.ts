// Particles, hit sparks, KO bursts and screen shake. Visual only, driven by sim events.
import { COLORS } from '@stick/shared';
import { ST } from '../sim/constants';
import type { GameState, SimEvent } from '../sim/types';
import type { Renderer } from './renderer';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number;
  kind: 'spark' | 'dust' | 'smoke' | 'ring' | 'burst' | 'star' | 'beam';
  color: string;
  size: number;
  ang: number;
  screen: boolean; // drawn in screen space (KO bursts at the edge)
  eff: string; // id of the event that made it, so rolled-back events can be removed
}

export const CHEER_FRAMES = 260;

export class Effects {
  parts: Particle[] = [];
  flash = 0;
  flashColor = '#fff';
  /** Darkens the scenery behind the hardest hits. */
  dim = 0;
  /** Frames left of the kingdom celebrating a KO. */
  cheer = 0;
  private cheerFor = ''; // the KO's event id
  /** % shake per fighter slot, decays over time. */
  hudShake: number[] = [0, 0, 0, 0];

  clear() {
    this.parts = [];
    this.flash = this.dim = this.cheer = 0;
  }

  private add(p: Partial<Particle> & { x: number; y: number; eff: string }) {
    this.parts.push({ vx: 0, vy: 0, life: 20, max: 20, kind: 'spark', color: '#fff', size: 4, ang: 0, screen: false, ...p } as Particle);
  }

  /** Remove everything spawned by an event that a rollback undid. */
  cancel(effId: string) {
    if (effId === this.cheerFor) this.cheer = 0;
    this.parts = this.parts.filter((p) => p.eff !== effId);
  }

  handle(e: SimEvent, s: GameState, r: Renderer) {
    const color = COLORS[(s.fighters[e.slot]?.color ?? 0) % COLORS.length];
    const id = e.id;
    switch (e.kind) {
      case 'hit': {
        const dmg = e.dmg ?? 5;
        const kb = e.kb ?? 30;
        const n = 6 + Math.min(14, Math.floor(dmg));
        const dirA = Math.atan2(e.dy ?? 0, e.dx ?? 1);
        for (let i = 0; i < n; i++) {
          const a = dirA + (Math.random() - 0.5) * (kb > 90 ? 1.6 : 3.2);
          const sp = 4 + Math.random() * (3 + dmg * 0.5);
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 10 + dmg * 0.4, max: 10 + dmg * 0.4, kind: 'spark', color: i % 3 ? '#ffffff' : color, size: 2 + dmg * 0.15, ang: a, eff: id });
        }
        this.add({ x: e.x, y: e.y, life: 10, max: 10, kind: 'ring', color: '#fff', size: 10 + dmg * 1.5, eff: id });
        r.shake = Math.min(26, r.shake + kb * 0.09);
        if (e.victim !== undefined) this.hudShake[e.victim] = Math.min(14, 4 + dmg * 0.6);
        if (kb > 60) {
          const life = 7 + Math.min(10, kb * 0.06);
          this.add({ x: e.x, y: e.y, life, max: life, kind: 'star', color, size: 22 + Math.min(70, kb * 0.3), ang: Math.random() * 3, eff: id });
        }
        if (kb > 120) this.dim = 1;
        break;
      }
      case 'armor':
        for (let i = 0; i < 8; i++) {
          const a = Math.random() * Math.PI * 2;
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * 5, vy: Math.sin(a) * 5, life: 10, max: 10, color: '#ffb347', size: 2.5, ang: a, eff: id });
        }
        r.shake = Math.min(20, r.shake + 4);
        break;
      case 'block':
        this.add({ x: e.x, y: e.y, life: 10, max: 10, kind: 'ring', color: '#ffffff', size: 18, eff: id });
        for (let i = 0; i < 5; i++) {
          const a = Math.random() * Math.PI * 2;
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * 4, vy: Math.sin(a) * 4, life: 9, max: 9, color: '#d6dcff', size: 2.5, ang: a, eff: id });
        }
        r.shake = Math.min(20, r.shake + 3);
        break;
      case 'break':
        for (let i = 0; i < 16; i++) {
          const a = (i / 16) * Math.PI * 2;
          this.add({ x: e.x, y: e.y - 36, vx: Math.cos(a) * 9, vy: Math.sin(a) * 9, life: 18, max: 18, color: i % 2 ? '#ff6b6b' : '#ffffff', size: 4, ang: a, eff: id });
        }
        this.add({ x: e.x, y: e.y - 36, life: 18, max: 18, kind: 'ring', color: '#ff6b6b', size: 70, eff: id });
        r.shake = Math.min(26, r.shake + 14);
        break;
      case 'grab':
        this.add({ x: e.x, y: e.y, life: 12, max: 12, kind: 'ring', color, size: 34, eff: id });
        break;
      case 'counter':
        for (let i = 0; i < 12; i++) {
          const a = (i / 12) * Math.PI * 2;
          this.add({ x: e.x, y: e.y, vx: Math.cos(a) * 7, vy: Math.sin(a) * 7, life: 14, max: 14, color: '#e8f6ff', size: 3, ang: a, eff: id });
        }
        this.add({ x: e.x, y: e.y, life: 16, max: 16, kind: 'ring', color: '#9fe4ff', size: 50, eff: id });
        this.flash = 0.2;
        this.flashColor = '#bfeaff';
        break;
      case 'ko': {
        // Burst at the screen edge where the fighter left.
        const [sx, sy] = r.toScreen(e.x, e.y);
        const m = 30;
        const cx = Math.max(m, Math.min(r.W - m, sx));
        const cy = Math.max(m, Math.min(r.H - m, sy));
        const inward = Math.atan2(r.H / 2 - cy, r.W / 2 - cx);
        for (let i = 0; i < 28; i++) {
          const a = inward + (Math.random() - 0.5) * 2.4;
          const sp = 8 + Math.random() * 22;
          this.add({ x: cx, y: cy, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, life: 26, max: 26, kind: 'burst', color: i % 2 ? color : '#ffffff', size: 6 + Math.random() * 6, ang: a, screen: true, eff: id });
        }
        this.add({ x: cx, y: cy, life: 24, max: 24, kind: 'ring', color, size: 220, screen: true, eff: id });
        this.add({ x: cx, y: cy, life: 34, max: 34, kind: 'beam', color, size: Math.hypot(r.W, r.H) * 0.6, ang: inward, screen: true, eff: id });
        r.shake = 30;
        this.flash = 0.2;
        this.flashColor = color;
        this.cheer = CHEER_FRAMES;
        this.cheerFor = id;
        break;
      }
      case 'attack': // kicking off for a big move
      case 'crate':
      case 'land':
      case 'turn':
      case 'walljump':
        if (e.kind === 'attack' && !(e.heavy && s.fighters[e.slot].grounded)) break;
        for (let i = 0; i < (e.kind === 'land' ? 5 + (e.dmg ?? 0) * 0.5 : 3); i++) {
          const side = i % 2 ? 1 : -1;
          this.add({ x: e.x + side * 8, y: e.y - 2, vx: side * (1 + Math.random() * (2 + (e.dmg ?? 0) * 0.12)), vy: -Math.random() * 1.2, life: 22, max: 22, kind: 'dust', color: 'rgba(255,255,255,0.8)', size: 5 + Math.random() * 4, eff: id });
        }
        break;
      case 'jump':
        this.add({ x: e.x, y: e.y - 2, life: 12, max: 12, kind: 'ring', color: 'rgba(255,255,255,0.7)', size: 22, eff: id });
        break;
      case 'dodge':
        this.add({ x: e.x, y: e.y - 32, life: 12, max: 12, kind: 'ring', color, size: 40, eff: id });
        break;
      case 'spawn':
        this.add({ x: e.x, y: e.y - 30, life: 24, max: 24, kind: 'ring', color, size: 70, eff: id });
        break;
      case 'pickup':
        this.add({ x: e.x, y: e.y, life: 14, max: 14, kind: 'ring', color, size: 30, eff: id });
        break;
      case 'gun': {
        const a = Math.atan2(e.dy!, e.dx!);
        const [x, y] = [e.x + e.dx! * 44, e.y + e.dy! * 44];
        for (let i = 0; i < 6; i++) {
          const b = a + (Math.random() - 0.5) * 0.9;
          this.add({ x, y, vx: Math.cos(b) * 7, vy: Math.sin(b) * 7, life: 7, max: 7, color: i % 2 ? '#ffd23f' : '#ffffff', size: 3, ang: b, eff: id });
        }
        r.shake = Math.min(20, r.shake + 3);
        break;
      }
      case 'shoot':
        this.add({ x: e.x, y: e.y - 36, life: 8, max: 8, kind: 'ring', color: '#aef8ff', size: 26, eff: id });
        break;
    }
  }

  /** Per-frame: move particles, add launch trails. */
  update(s: GameState) {
    for (const f of s.fighters) {
      if (f.state !== ST.HITSTUN || f.hitstop > 0 || f.grounded) continue;
      const [dx, dy] = [f.vx + f.lvx, f.vy + f.lvy];
      const sp = Math.hypot(f.lvx, f.lvy); // only the launch smokes, not the fall after it
      if (sp < 8) continue;
      // A thick trail of smoke in the attacker's color, close enough together to look like one cloud.
      const color = COLORS[(s.fighters[f.lastHitBy] ?? f).color % COLORS.length];
      const n = Math.ceil(sp / 9);
      for (let i = 0; i < n; i++) {
        const life = 24 + Math.random() * 16;
        this.add({ x: f.x - (dx * i) / n + (Math.random() - 0.5) * 9, y: f.y - 32 - (dy * i) / n + (Math.random() - 0.5) * 9, vy: -0.25, life, max: life, kind: 'smoke', color, size: 8 + Math.min(9, sp * 0.25) + Math.random() * 4, eff: '' });
      }
    }
    for (const p of this.parts) {
      p.x += p.vx;
      p.y += p.vy;
      if (p.kind === 'spark' || p.kind === 'burst') { p.vx *= 0.86; p.vy *= 0.86; }
      if (p.kind === 'dust') { p.vx *= 0.9; p.vy -= 0.03; }
      p.life--;
    }
    this.parts = this.parts.filter((p) => p.life > 0);
    this.flash *= 0.8;
    this.dim *= 0.9;
    if (this.cheer > 0) this.cheer--;
    for (let i = 0; i < 4; i++) this.hudShake[i] *= 0.82;
  }

  /** The launch trails, drawn behind the fighters: all the shaded undersides first, then the white tops, so puffs melt together. */
  drawSmoke(ctx: CanvasRenderingContext2D) {
    const puffs = this.parts.filter((p) => p.kind === 'smoke');
    if (!puffs.length) return;
    const each = (color: string, k: number, dy: number, mine?: string) => {
      ctx.fillStyle = color;
      ctx.beginPath();
      for (const p of puffs) {
        if (mine && p.color !== mine) continue;
        const t = p.life / p.max;
        const r = p.size * k * Math.min(1, t * 1.7, (1 - t) * 6 + 0.45);
        ctx.moveTo(p.x + r, p.y + dy * p.size);
        ctx.arc(p.x, p.y + dy * p.size, r, 0, Math.PI * 2);
      }
      ctx.fill();
    };
    ctx.save();
    each('rgba(40,36,90,0.35)', 1.18, 0.06);
    for (const c of new Set(puffs.map((p) => p.color))) each(c, 1.03, 0, c);
    ctx.globalAlpha = 0.72;
    each('#ffffff', 0.95, -0.12);
    ctx.globalAlpha = 1;
    each('#ffffff', 0.62, -0.32);
    ctx.restore();
  }

  draw(ctx: CanvasRenderingContext2D, screen: boolean) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.parts) {
      if (p.screen !== screen || p.kind === 'smoke') continue;
      const t = p.life / p.max;
      ctx.globalAlpha = Math.min(1, t * 1.5);
      switch (p.kind) {
        case 'spark':
        case 'burst': {
          const len = p.size * (p.kind === 'burst' ? 6 : 4) * t;
          ctx.strokeStyle = p.color;
          ctx.lineWidth = p.size;
          ctx.beginPath();
          ctx.moveTo(p.x, p.y);
          ctx.lineTo(p.x - Math.cos(p.ang) * len, p.y - Math.sin(p.ang) * len);
          ctx.stroke();
          break;
        }
        case 'dust':
          ctx.fillStyle = p.color;
          ctx.globalAlpha = t * 0.8;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.4 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
          break;
        case 'star': // a spiky flash: color outside, white inside
          for (const [c, k] of [[p.color, 1], ['#fff3a8', 0.72], ['#ffffff', 0.45]] as const) {
            ctx.fillStyle = c;
            ctx.beginPath();
            for (let i = 0; i < 20; i++) {
              const a = p.ang + (i / 20) * Math.PI * 2;
              const r = p.size * k * (i % 2 ? 0.3 : i % 4 ? 0.75 : 1.25) * (0.5 + t * 0.5);
              ctx.lineTo(p.x + Math.cos(a) * r, p.y + Math.sin(a) * r);
            }
            ctx.fill();
          }
          break;
        case 'beam': // a pillar of light from where a fighter was knocked out
          ctx.save();
          ctx.translate(p.x, p.y);
          ctx.rotate(p.ang);
          for (const [c, k, y] of [[p.color, 1, 0], ['#ffffff', 0.62, 0], ['#ffe75e', 0.12, 0.62], ['#4de1ff', 0.12, -0.62]] as const) {
            const w = p.size * 0.13 * k * Math.sqrt(t);
            const len = p.size * (1.25 - t * 0.5);
            const g = ctx.createLinearGradient(0, 0, len, 0);
            g.addColorStop(0, c);
            g.addColorStop(1, `${c}00`);
            ctx.fillStyle = g;
            ctx.globalAlpha = Math.min(0.85, t * 1.6);
            ctx.fillRect(-60, y * p.size * 0.13 - w, len + 60, w * 2);
          }
          ctx.restore();
          break;
        case 'ring':
          ctx.strokeStyle = p.color;
          ctx.lineWidth = 3 * t + 1;
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1 - t * 0.7), 0, Math.PI * 2);
          ctx.stroke();
          break;
      }
    }
    ctx.restore();
  }

  drawFlash(ctx: CanvasRenderingContext2D, W: number, H: number) {
    if (this.flash < 0.02) return;
    ctx.save();
    ctx.globalAlpha = this.flash;
    ctx.fillStyle = this.flashColor;
    ctx.fillRect(0, 0, W, H);
    ctx.restore();
  }
}
