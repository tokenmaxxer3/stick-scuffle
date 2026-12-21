import { describe, it, expect } from 'vitest';
import { createGame, step, type MatchConfig } from './sim';
import { checksum } from './checksum';
import { ROSTER } from './characters';
import { RollbackSession, CHECK_EVERY, type NetMsg } from '../net/rollback';
import type { SimEvent } from './types';
import { IN_LEFT, IN_RIGHT, IN_JUMP, IN_UP, IN_HEAVY, IN_LIGHT } from './constants';

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Record inputs[frame][player] from seeded bots that chase each other, attack, jump, dodge and mash. */
function recordInputs(players: number, frames: number, seed: number, cfg?: MatchConfig): number[][] {
  const r = mulberry(seed);
  const s = createGame(cfg ?? cfgFor(Array.from({ length: players }, () => 0), seed));
  const cur = new Array(players).fill(0);
  const hold = new Array(players).fill(0);
  const out: number[][] = [];
  for (let f = 0; f < frames; f++) {
    for (let p = 0; p < players; p++) {
      if (hold[p]-- > 0) continue;
      const me = s.fighters[p];
      const foe = s.fighters[(p + 1) % players];
      const dx = foe.x - me.x;
      const toward = dx > 0 ? IN_RIGHT : IN_LEFT;
      const x = r();
      if (Math.abs(me.x) > 330 || me.y > 10) cur[p] = (me.x < 0 ? IN_RIGHT : IN_LEFT) | (x < 0.4 ? IN_JUMP : 0) | (x > 0.8 ? IN_UP | IN_HEAVY : 0);
      else if (Math.abs(dx) > 80) cur[p] = toward | (x < 0.1 ? IN_JUMP : 0);
      else if (x < 0.75) cur[p] = Math.floor(r() * 256) | IN_LIGHT; // mash near the foe
      else cur[p] = toward | IN_HEAVY;
      hold[p] = 1 + Math.floor(r() * 8);
    }
    out.push([...cur]);
    step(s, cur, null);
  }
  return out;
}

function cfgFor(chars: number[], seed: number): MatchConfig {
  // Endless stocks so the match never ends early and every frame is simulated.
  return { stage: seed % 3, stocks: 0, timer: false, weapons: true, seed, players: chars.map((c, i) => ({ char: c, color: i })) };
}

/** Plain run: checksums after frames CHECK_EVERY, 2*CHECK_EVERY, ... (same points the session checks). */
function plainRun(cfg: MatchConfig, inputs: number[][]) {
  const s = createGame(cfg);
  const checks = new Map<number, number>();
  let hits = 0;
  for (let f = 0; f < inputs.length; f++) {
    const ev: SimEvent[] = [];
    step(s, inputs[f], ev);
    hits += ev.filter((e) => e.kind === 'hit').length;
    if (f % CHECK_EVERY === 0 && f > 0) checks.set(f, checksum(s));
  }
  return { checks, final: checksum(s), hits };
}

const FRAMES = 1500;

describe('determinism', () => {
  for (let c = 0; c < ROSTER.length; c++) {
    const name = ROSTER[c].name;
    const opp = (c + 1) % ROSTER.length;

    it(`${name}: the same recorded inputs give the same checksums twice`, () => {
      const cfg = cfgFor([c, opp], 1234 + c);
      const inputs = recordInputs(2, FRAMES, 99 + c, cfg);
      const a = plainRun(cfg, inputs);
      const b = plainRun(cfg, inputs);
      expect([...a.checks.values()]).toEqual([...b.checks.values()]);
      expect(a.final).toBe(b.final);
      expect(a.hits).toBeGreaterThan(5); // the run really exercised combat
    });

    it(`${name}: random forced rollbacks end with the same checksum`, () => {
      const cfg = cfgFor([c, opp, c], 777 + c);
      const inputs = recordInputs(3, FRAMES, 555 + c, cfg);
      const plain = plainRun(cfg, inputs);
      // One session; the other players' inputs arrive instantly, and we force rollbacks at random.
      const s = new RollbackSession(createGame(cfg), 3, 0, 0, () => {});
      const r = mulberry(42 + c);
      for (let f = 0; f < FRAMES; f++) {
        s.receive({ t: 'in', f, b: [inputs[f][1]], fr: f, d: [0, 0, 0] }, 1);
        s.receive({ t: 'in', f, b: [inputs[f][2]], fr: f, d: [0, 0, 0] }, 2);
        if (f > 10 && r() < 0.25) s.forceRollback(1 + Math.floor(r() * 8));
        s.tick(inputs[f][0]);
      }
      expect(s.frame).toBe(FRAMES);
      expect(checksum(s.state)).toBe(plain.final);
      expect(plain.hits).toBeGreaterThan(5);
    });

    it(`${name}: two clients over a laggy link agree with each other and with a plain run`, () => {
      const cfg = cfgFor([c, opp], 31 + c);
      const script = recordInputs(2, FRAMES + 200, 7 + c, cfg);
      const r = mulberry(5 + c);
      const queue: { at: number; to: number; msg: NetMsg }[] = [];
      let tickNo = 0;
      const sessions: RollbackSession[] = [];
      const lastAt = [0, 0];
      const link = (from: number) => (msg: NetMsg) => {
        const to = 1 - from;
        const at = Math.max(lastAt[to], tickNo + 1 + Math.floor(r() * 7)); // 1-7 frames late, in order
        lastAt[to] = at;
        queue.push({ at, to, msg: structuredClone(msg) });
      };
      sessions.push(new RollbackSession(createGame(cfg), 2, 0, 2, link(0)));
      sessions.push(new RollbackSession(createGame(cfg), 2, 1, 2, link(1)));
      while (Math.min(sessions[0].frame, sessions[1].frame) < FRAMES) {
        const due = queue.filter((q) => q.at <= tickNo);
        for (const q of due) sessions[q.to].receive(q.msg, 1 - q.to);
        queue.splice(0, queue.length, ...queue.filter((q) => q.at > tickNo));
        sessions[0].tick(script[Math.min(tickNo, script.length - 1)][0]);
        sessions[1].tick(script[Math.min(tickNo, script.length - 1)][1]);
        tickNo++;
        expect(tickNo).toBeLessThan(FRAMES * 3);
      }
      const [a, b] = sessions;
      expect(a.desyncFrame).toBeNull();
      expect(b.desyncFrame).toBeNull();
      // Replay the inputs both clients actually confirmed, without any rollback.
      const n = Math.min(a.confirmed, b.confirmed) + 1;
      const used = Array.from({ length: n }, (_, f) => [a.inputs[0][f], a.inputs[1][f]]);
      expect(used.map((x) => x[1])).toEqual(Array.from({ length: n }, (_, f) => b.inputs[1][f]));
      const plain = plainRun(cfg, used);
      let compared = 0;
      for (const [f, h] of a.localChecks) {
        if (!plain.checks.has(f)) continue;
        expect(h).toBe(plain.checks.get(f));
        expect(b.localChecks.get(f)).toBe(h);
        compared++;
      }
      expect(compared).toBeGreaterThan(10);
      expect(a.stats.rollbackMax).toBeGreaterThan(0);
    });
  }
});
