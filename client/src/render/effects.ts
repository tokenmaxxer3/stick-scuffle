// Particles, hit sparks, KO bursts and screen shake. Visual only, driven by sim events.
import { COLORS } from '@stick/shared';
import { ST } from '../sim/constants';
import type { GameState, SimEvent } from '../sim/types';
import type { Renderer } from './renderer';

interface Particle {
  x: number; y: number; vx: number; vy: number;
  life: number; max: number;
  kind: 'spark' | 'dust' | 'puff' | 'ring' | 'burst';
  color: string;
  size: number;
  ang: number;
  screen: boolean; // drawn in screen space (KO bursts at the edge)
  eff: string; // id of the event that made it, so rolled-back events can be removed
}

export class Effects {
  parts: Particle[] = [];
  flash = 0;
  flashColor = '#fff';
  /** % shake per fighter slot, decays over time. */
  hudShake: number[] = [0, 0, 0, 0];

  clear() {
    this.parts = [];
    this.flash = 0;
  }

  private add(p: Partial<Particle> & { x: number; y: number; eff: string }) {
    this.parts.push({ vx: 0, vy: 0, life: 20, max: 20, kind: 'spark', color: '#fff', size: 4, ang: 0, screen: false, ...p } as Particle);
  }

  /** Remove everything spawned by an event that a rollback undid. */
  cancel(effId: string) {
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
        if (kb > 120) { this.flash = 0.25; this.flashColor = '#fff'; }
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
        r.shake = 30;
        this.flash = 0.35;
        this.flashColor = color;
        break;
      }
      case 'crate':
      case 'land':
      case 'turn':
      case 'walljump':
        for (let i = 0; i < (e.kind === 'land' ? 6 : 3); i++) {
          const side = i % 2 ? 1 : -1;
          this.add({ x: e.x + side * 8, y: e.y - 2, vx: side * (1 + Math.random() * 2), vy: -Math.random() * 1.2, life: 22, max: 22, kind: 'dust', color: 'rgba(220,225,255,0.55)', size: 5 + Math.random() * 4, eff: id });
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
      if (f.state !== ST.HITSTUN) continue;
      const sp = Math.hypot(f.lvx, f.lvy);
      if (sp > 7) {
        const color = COLORS[f.color % COLORS.length];
        this.add({ x: f.x + (Math.random() - 0.5) * 10, y: f.y - 30 + (Math.random() - 0.5) * 10, life: 18, max: 18, kind: 'puff', color, size: 6 + sp * 0.3, eff: '' });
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
    for (let i = 0; i < 4; i++) this.hudShake[i] *= 0.82;
  }

  draw(ctx: CanvasRenderingContext2D, screen: boolean) {
    ctx.save();
    ctx.lineCap = 'round';
    for (const p of this.parts) {
      if (p.screen !== screen) continue;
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
        case 'puff':
          ctx.fillStyle = p.color;
          ctx.globalAlpha = t * (p.kind === 'puff' ? 0.35 : 0.8);
          ctx.beginPath();
          ctx.arc(p.x, p.y, p.size * (1.4 - t * 0.4), 0, Math.PI * 2);
          ctx.fill();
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
