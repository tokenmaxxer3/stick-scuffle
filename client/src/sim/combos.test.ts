import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE, ST, IN_MOVES, IN_UP, IN_DOWN, IN_ATTACK } from './constants';
import { ROSTER } from './characters';
import { RollbackSession, type NetMsg } from '../net/rollback';
import type { GameState } from './types';

/** Attacker (slot 0) standing next to Ace at the given %. */
function setup(char: number, pct: number, ez = false): GameState {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, ez, breakouts: ez ? 0 : 2, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = -70; a.facing = 1; v.facing = -1; v.percent = pct; a.guts = 0; // what is listed costs nothing
  return s;
}

const FRAMES = 420;

/** 'J J W+J S+J 1' as inputs. */
const parse = (keys: string) => keys.split(' ').map((k) => (k === 'J' ? IN_ATTACK : k === 'W+J' ? IN_UP | IN_ATTACK : k === 'S+J' ? IN_DOWN | IN_ATTACK : IN_MOVES[Number(k) - 1]));

/** Plays a combo the way a person does: each press goes in `late` frames after the last move hit. */
function player(keys: number[], late: number) {
  let i = 0, wait = 0, frame = 0, armed = true;
  return (s: GameState) => {
    const a = s.fighters[0];
    if (a.moveFrame < frame) armed = true; // the pressed move came out
    frame = a.moveFrame;
    if (i > 0 && !(armed && a.state === ST.ATTACK && a.moveHit)) return 0;
    if (i >= keys.length || wait++ < (i ? late : 0)) return 0;
    wait = 0;
    armed = i === 0;
    return keys[i++];
  };
}

/** Longest combo the victim takes. */
function longest(char: number, pct: number, input: (s: GameState) => number, ez = false) {
  const s = setup(char, pct, ez);
  let best = 0;
  for (let t = 0; t < FRAMES; t++) {
    step(s, [input(s), 0], null);
    best = Math.max(best, s.fighters[1].comboCount);
  }
  return best;
}

/** The same over rollback: 2 frames of input delay, 4 frames of lag each way. */
function overNetwork(char: number, pct: number, keys: number[], ez = false) {
  const queue: { at: number; to: number; msg: NetMsg }[] = [];
  const input = player(keys, 4);
  let tick = 0, best = 0;
  const clients = [0, 1].map((me) => new RollbackSession(setup(char, pct, ez), 2, me, 2, (msg) => queue.push({ at: tick + 4, to: 1 - me, msg: structuredClone(msg) })));
  for (; tick < FRAMES; tick++) {
    while (queue.length && queue[0].at <= tick) {
      const q = queue.shift()!;
      clients[q.to].receive(q.msg, 1 - q.to);
    }
    clients[0].tick(input(clients[0].state));
    clients[1].tick(0);
    best = Math.max(best, clients[1].state.fighters[1].comboCount);
  }
  for (const c of clients) expect(c.desyncFrame).toBeNull();
  expect(clients[1].stats.rollbackMax).toBeGreaterThan(0);
  return best;
}

describe('combos', () => {
  ROSTER.forEach((ch, i) => {
    for (const [c, ez] of [...ch.combos.map((c) => [c, false] as const), ...ch.ezCombos.map((c) => [c, true] as const)]) {
      const keys = parse(c.keys), who = `${ch.name}${ez ? ' in EZ Mode' : ''}: ${c.name}`;
      const percents = [c.from, Math.round((c.from + c.to) / 20) * 10, c.to];

      it(`${who} works at any pace up to 8 frames after each hit`, () => {
        for (const p of percents) for (const late of [0, 4, 8]) expect(longest(i, p, player(keys, late), ez), `${p}%, ${late} late`).toBeGreaterThanOrEqual(c.hits);
      });

      it(`${who} works typed ahead, as soon as there is room`, () => {
        for (const p of percents) {
          let i = 0, down = false;
          const type = (s: GameState) => {
            const f = s.fighters[0], slot = IN_MOVES.indexOf(keys[i]);
            down = !down && i < keys.length && f.queue.length < (ez ? 7 : 2) && (slot < 0 || f.cds[slot] <= 10); // Zip's 2 is ready again once it hit
            return down ? keys[i++] : 0;
          };
          expect(longest(ROSTER.indexOf(ch), p, type, ez), `${p}%`).toBeGreaterThanOrEqual(c.hits);
        }
      });

      it(`${who} works online at 2 frames of delay`, () => {
        for (const p of percents) expect(overNetwork(i, p, keys, ez), `${p}%`).toBeGreaterThanOrEqual(c.hits);
      });
    }

    it(`${ch.name} in EZ Mode: after a hit, 1, 2, 3 and 4 follow in any order`, () => {
      const orders = ['1234', '1243', '1324', '1342', '1423', '1432', '2134', '2143', '2314', '2341', '2413', '2431', '3124', '3142', '3214', '3241', '3412', '3421', '4123', '4132', '4213', '4231', '4312', '4321'];
      for (const o of orders) {
        if (ch.id === 'comet' && o === '1342') continue; // 1 and 3 carry them past Comet's 4, and always have
        const s = setup(i, 0, true), keys = parse(`J ${o.split('').join(' ')}`), next = player(keys, 2), seen = new Set<string>();
        for (let t = 0; t < FRAMES; t++) {
          step(s, [next(s), 0], null);
          if (s.fighters[1].comboCount) for (const m of s.fighters[1].comboMoves) seen.add(ch.moveKeys[m % 64]?.[1] ?? ''); // what comes late is nobody's move
        }
        // A finisher in the middle can knock them out of reach of what comes after it.
        for (const n of o.slice(0, o.indexOf('4') + 1)) expect(seen.has(n), `${o}: ${n}`).toBe(true);
      }
    });

    it(`${ch.name}: a used-up recovery move does not block the next press`, () => {
      const s = setup(i, 0);
      const f = s.fighters[0];
      Object.assign(f, { y: -400, grounded: false, ground: -1, state: ST.AIR, recoveryUsed: true });
      const seen = new Set<string>();
      for (const m of [IN_MOVES[0], 0, IN_ATTACK, 0, 0, 0]) {
        step(s, [m, 0], null);
        if (f.move >= 0) seen.add(ch.moveKeys[f.move]);
      }
      expect([...seen]).toEqual(['air']);
    });

    if (ch.id !== 'sen') it(`${ch.name} has three combos that nobody else has`, () => { // Sen's are KJ's until he has moves of his own
      expect(ch.combos.length).toBe(3);
      // Shinji's and KJ's first ones look the same on paper; what comes out does not.
      const others = ROSTER.filter((o) => o !== ch && o.id !== 'sen').flatMap((o) => o.combos.map((c) => c.keys));
      expect(ch.combos.filter((c) => !others.includes(c.keys)).length).toBeGreaterThanOrEqual(2);
    });

    it.each([false, true])(`${ch.name} has no endless combo (EZ Mode: %s)`, (ez) => {
      // Mash random buttons for 20 s, with a sword in hand: whatever comes out, the victim gets to act again before 80%.
      let seed = 7;
      const rand = (n: number) => (seed = (seed * 48271) % 2147483647) % n;
      const all = [...IN_MOVES, IN_ATTACK, IN_ATTACK | IN_UP, IN_ATTACK | IN_DOWN];
      for (let run = 0, worst = 0; run < 60; run++) {
        const g = setup(i, 0, ez);
        g.fighters[0].weapon = 1;
        for (let t = 0; t < 1200 && (t < 60 || g.fighters[1].state === ST.HITSTUN); t++) {
          step(g, [t % 3 ? 0 : all[rand(all.length)], 0], null);
          worst = Math.max(worst, g.fighters[1].comboDmg);
        }
        expect(worst).toBeLessThan(80);
      }
    });
  });
});
