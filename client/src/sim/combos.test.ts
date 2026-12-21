import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE } from './constants';
import { ROSTER } from './characters';
import { RollbackSession, type NetMsg } from '../net/rollback';
import type { ComboDef, GameState } from './types';

/** Attacker (slot 0) standing next to Ace at the given %. */
function setup(char: number, pct: number): GameState {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = -70; a.facing = 1; v.facing = -1; v.percent = pct;
  return s;
}

const FRAMES = 110;
const maskAt = (script: ComboDef['script'], t: number) => script.reduce((m, [f, k, hold]) => (t >= f && t < f + hold ? m | k : m), 0);

/** Longest combo the victim takes from these attacker inputs. */
function longest(char: number, pct: number, inputs: number[]) {
  const s = setup(char, pct);
  let best = 0;
  for (const m of inputs) {
    step(s, [m, 0], null);
    best = Math.max(best, s.fighters[1].comboCount);
  }
  return best;
}

/** The same script played over rollback: 2 frames of input delay, 4 frames of lag each way. Returns the inputs both clients settled on. */
function overNetwork(char: number, pct: number, script: ComboDef['script']) {
  const queue: { at: number; to: number; msg: NetMsg }[] = [];
  let tick = 0;
  const clients = [0, 1].map((me) => new RollbackSession(setup(char, pct), 2, me, 2, (msg) => queue.push({ at: tick + 4, to: 1 - me, msg: structuredClone(msg) })));
  for (; tick < FRAMES + 20; tick++) {
    while (queue.length && queue[0].at <= tick) {
      const q = queue.shift()!;
      clients[q.to].receive(q.msg, 1 - q.to);
    }
    clients[0].tick(maskAt(script, tick));
    clients[1].tick(0);
  }
  for (const c of clients) expect(c.desyncFrame).toBeNull();
  expect(clients[1].stats.rollbackMax).toBeGreaterThan(0);
  return clients[1].inputs[0].slice(0, FRAMES);
}

describe('listed combos really work across their % range', () => {
  ROSTER.forEach((ch, i) => {
    for (const c of ch.combos) {
      const percents = [c.from, Math.round((c.from + c.to) / 20) * 10, c.to];

      it(`${ch.name}: ${c.name}, with any press up to 3 frames late`, () => {
        for (const p of percents) {
          for (const from of new Set(c.script.slice(1).map(([f]) => f))) {
            for (let late = 0; late <= 3; late++) {
              const script = c.script.map(([f, k, hold]): [number, number, number] => [f >= from ? f + late : f, k, hold]);
              const inputs = Array.from({ length: FRAMES }, (_, t) => maskAt(script, t));
              expect(longest(i, p, inputs), `${p}%, press at ${from} late by ${late}`).toBeGreaterThanOrEqual(c.hits);
            }
          }
        }
      });

      it(`${ch.name}: ${c.name}, online at 2 frames of delay`, () => {
        for (const p of percents) expect(longest(i, p, overNetwork(i, p, c.script)), `${p}%`).toBeGreaterThanOrEqual(c.hits);
      });
    }
    it(`${ch.name} has two combos`, () => expect(ch.combos.length).toBe(2));
  });
});
