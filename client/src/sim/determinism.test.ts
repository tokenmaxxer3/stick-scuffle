import { describe, it, expect } from 'vitest';
import { createGame, step, type MatchConfig } from './sim';
import { checksum } from './checksum';
import { ROSTER } from './characters';
import { STAGES } from './stages';
import { RollbackSession, CHECK_EVERY, type NetMsg } from '../net/rollback';
import type { GameState, SimEvent } from './types';
import { IN_LEFT, IN_RIGHT, IN_JUMP, IN_MOVES, IN_ATTACK, IN_BLOCK } from './constants';
import { MAX_INPUT } from '@stick/shared';

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), a | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Seeded players that chase each other, attack, jump, dodge and mash. */
function bots(players: number, seed: number) {
  const r = mulberry(seed);
  const cur = new Array(players).fill(0);
  const hold = new Array(players).fill(0);
  return (s: GameState, p: number): number => {
    if (hold[p]-- > 0) return cur[p];
    const me = s.fighters[p];
    const dx = s.fighters[(p + 1) % players].x - me.x;
    const toward = dx > 0 ? IN_RIGHT : IN_LEFT;
    const x = r();
    if (Math.abs(me.x) > 330 || me.y > 10) cur[p] = (me.x < 0 ? IN_RIGHT : IN_LEFT) | (x < 0.4 ? IN_JUMP : 0) | (x > 0.8 ? IN_MOVES[0] : 0);
    else if (Math.abs(dx) > 80) cur[p] = toward | (x < 0.1 ? IN_JUMP : 0);
    else if (x < 0.75) cur[p] = (Math.floor(r() * (MAX_INPUT + 1)) & ~IN_BLOCK) | IN_ATTACK; // mash near the foe
    else if (x < 0.85) cur[p] = IN_BLOCK;
    else cur[p] = toward | IN_MOVES[1 + Math.floor(r() * 4)];
    hold[p] = 1 + Math.floor(r() * 8);
    return cur[p];
  };
}

/** inputs[frame][player] of the bots playing a match. */
function recordInputs(players: number, frames: number, seed: number, cfg: MatchConfig): number[][] {
  const bot = bots(players, seed);
  const s = createGame(cfg);
  return Array.from({ length: frames }, () => {
    const row = s.fighters.map((_, p) => bot(s, p));
    step(s, row, null);
    return row;
  });
}

function cfgFor(chars: number[], seed: number): MatchConfig {
  // Endless stocks so the match never ends early and every frame is simulated.
  return { stage: seed % STAGES.length, stocks: 0, timer: false, weapons: true, ez: seed % 2 === 1, breakouts: seed % 6, seed, players: chars.map((c, i) => ({ char: c, color: i })) };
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

/** n clients, each message 1-7 frames late (in order per link); all must agree with a plain run of the confirmed inputs. */
function laggyMatch(cfg: MatchConfig, inputSeed: number, lagSeed: number) {
  const n = cfg.players.length;
  const bot = bots(n, inputSeed);
  const r = mulberry(lagSeed);
  const queue: { at: number; to: number; from: number; msg: NetMsg }[] = [];
  const lastAt = new Map<string, number>();
  let tickNo = 0;
  const sessions = Array.from({ length: n }, (_, me) =>
    new RollbackSession(createGame(cfg), n, me, 2, (msg) => {
      for (let to = 0; to < n; to++) {
        if (to === me) continue;
        const k = `${me}>${to}`;
        const at = Math.max(lastAt.get(k) ?? 0, tickNo + 1 + Math.floor(r() * 7));
        lastAt.set(k, at);
        queue.push({ at, to, from: me, msg: structuredClone(msg) });
      }
    }));
  while (Math.min(...sessions.map((x) => x.frame)) < FRAMES) {
    for (const q of queue.filter((q) => q.at <= tickNo)) sessions[q.to].receive(q.msg, q.from);
    queue.splice(0, queue.length, ...queue.filter((q) => q.at > tickNo));
    sessions.forEach((x, i) => x.tick(bot(x.state, i)));
    tickNo++;
    expect(tickNo).toBeLessThan(FRAMES * 3);
  }
  for (const x of sessions) expect(x.desyncFrame).toBeNull();
  // Replay the inputs everyone confirmed, without any rollback.
  const len = Math.min(...sessions.map((x) => x.confirmed)) + 1;
  const used = Array.from({ length: len }, (_, f) => sessions.map((x, p) => x.inputs[p][f]));
  for (const x of sessions) for (let p = 0; p < n; p++) for (let f = 0; f < len; f++) expect(x.inputs[p][f]).toBe(used[f][p]);
  const plain = plainRun(cfg, used);
  let compared = 0;
  for (const [f, h] of sessions[0].localChecks) {
    if (!plain.checks.has(f)) continue;
    expect(h).toBe(plain.checks.get(f));
    for (const x of sessions) expect(x.localChecks.get(f)).toBe(h);
    compared++;
  }
  expect(compared).toBeGreaterThan(10);
  expect(Math.max(...sessions.map((x) => x.stats.rollbackMax))).toBeGreaterThan(0);
  expect(plain.hits).toBeGreaterThan(2);
}

describe('determinism', () => {
  it('four clients, one of each character, over laggy links', () => {
    laggyMatch(cfgFor([0, 1, 2, 3], 4242), 11, 12);
  });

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
      expect(a.hits).toBeGreaterThan(2); // the run really exercised combat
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
      expect(plain.hits).toBeGreaterThan(2);
    });

    it(`${name}: two clients over a laggy link agree with each other and with a plain run`, () => {
      laggyMatch(cfgFor([c, opp], 31 + c), 7 + c, 5 + c);
    });
  }
});
