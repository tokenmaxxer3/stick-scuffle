// F1 debug overlay: hitboxes, hurtboxes, states, move frames, net stats.
import { ST, STATE_NAMES, WEAPON_MULT } from '../sim/constants';
import { ROSTER } from '../sim/characters';
import type { GameState, SimEvent } from '../sim/types';
import { FONT } from './hud';
import type { Renderer } from './renderer';

export interface NetDebug {
  ping?: number;
  rollbackLast?: number;
  rollbackMax?: number;
  confirmed?: number;
  stalls?: number;
  skips?: number;
  desyncFrame?: number | null;
  delay?: number;
}

const ACTIONABLE = new Set<number>([ST.IDLE, ST.RUN, ST.AIR]);

/** Frame advantage after a hit: victim's first actionable frame minus attacker's. */
export class FrameAdvTracker {
  value: number | null = null;
  private pending: { a: number; v: number; af: number; vf: number } | null = null;

  onEvents(events: SimEvent[]) {
    for (const e of events) if (e.kind === 'hit' && e.victim !== undefined) this.pending = { a: e.slot, v: e.victim, af: -1, vf: -1 };
  }

  update(s: GameState) {
    const p = this.pending;
    if (!p) return;
    const a = s.fighters[p.a], v = s.fighters[p.v];
    if (p.af < 0 && ACTIONABLE.has(a.state)) p.af = s.frame;
    if (p.vf < 0 && (ACTIONABLE.has(v.state) || v.state === ST.DEAD)) p.vf = s.frame;
    if (p.af >= 0 && p.vf >= 0) {
      this.value = p.vf - p.af;
      this.pending = null;
    }
  }
}

export function drawDebugWorld(ctx: CanvasRenderingContext2D, s: GameState) {
  ctx.save();
  ctx.lineWidth = 1.5;
  for (const f of s.fighters) {
    if (f.state === ST.DEAD || f.state === ST.OUT) continue;
    const ch = ROSTER[f.char];
    const st = ch.stats;
    ctx.strokeStyle = f.invuln > 0 ? 'rgba(120,255,140,0.9)' : 'rgba(255,230,80,0.9)';
    ctx.strokeRect(f.x - st.width / 2, f.y - st.height, st.width, st.height);
    if (f.state !== ST.ATTACK) continue;
    const mv = ch.moveList[f.move];
    const w = WEAPON_MULT[f.weapon];
    for (const hb of mv.hitboxes) {
      const start = hb.start ?? mv.startup + 1;
      const end = hb.end ?? mv.startup + mv.active;
      const on = f.moveFrame >= start && f.moveFrame <= end;
      ctx.strokeStyle = on ? 'rgba(255,60,60,1)' : 'rgba(255,60,60,0.25)';
      ctx.fillStyle = on ? 'rgba(255,40,40,0.3)' : 'rgba(0,0,0,0)';
      ctx.beginPath();
      ctx.arc(f.x + f.facing * hb.x * w.range, f.y - hb.y, hb.r * w.range, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }
  }
  for (const p of s.projectiles) {
    ctx.strokeStyle = 'rgba(80,200,255,1)';
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.stroke();
  }
  ctx.restore();
}

export function drawDebugText(ctx: CanvasRenderingContext2D, r: Renderer, s: GameState, net: NetDebug | null, adv: number | null) {
  const lines: string[] = [`frame ${s.frame}`];
  for (const f of s.fighters) {
    const ch = ROSTER[f.char];
    const mv = f.move >= 0 ? `${ch.moveKeys[f.move]} f${f.moveFrame}${f.charging ? ` charge ${f.charge}` : ''}` : '';
    lines.push(`P${f.slot + 1} ${ch.name}  ${STATE_NAMES[f.state]} ${mv}  stun ${f.hitstun} stop ${f.hitstop}  ${f.percent.toFixed(1)}%`);
  }
  lines.push(`frame advantage ${adv === null ? '-' : (adv > 0 ? '+' : '') + adv}`);
  if (net) {
    lines.push(`ping ${net.ping ?? '-'} ms   delay ${net.delay ?? '-'}   confirmed ${net.confirmed ?? '-'}`);
    lines.push(`rollback ${net.rollbackLast ?? 0} (max ${net.rollbackMax ?? 0})   stalls ${net.stalls ?? 0}   skips ${net.skips ?? 0}`);
  }
  const u = Math.max(0.8, r.scale);
  ctx.save();
  ctx.font = `500 ${13 * u}px ${FONT}`;
  ctx.textBaseline = 'top';
  const lh = 17 * u;
  const h = lines.length * lh + (net?.desyncFrame != null ? 30 * u : 0) + 12 * u;
  ctx.fillStyle = 'rgba(8,10,24,0.72)';
  ctx.fillRect(10 * u, 10 * u, 520 * u, h);
  ctx.fillStyle = '#e8ebff';
  lines.forEach((l, i) => ctx.fillText(l, 18 * u, 16 * u + i * lh));
  if (net?.desyncFrame != null) {
    ctx.fillStyle = '#ff4d5e';
    ctx.font = `800 ${22 * u}px ${FONT}`;
    ctx.fillText(`DESYNC at frame ${net.desyncFrame}`, 18 * u, 16 * u + lines.length * lh + 4 * u);
  }
  ctx.restore();
}
