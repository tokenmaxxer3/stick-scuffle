import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE } from './constants';
import { ROSTER } from './characters';
import type { ComboDef } from './types';

/** Plays a combo script from up close on Ace at the given %, returning the longest combo the victim took. */
function play(char: number, c: ComboDef, pct: number) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = -70; a.facing = 1; v.facing = -1; v.percent = pct;
  let best = 0;
  for (let t = 0; t < 150; t++) {
    let m = 0;
    for (const [f, mask, hold] of c.script) if (t >= f && t < f + hold) m |= mask;
    step(s, [m, 0], null);
    best = Math.max(best, v.comboCount);
  }
  return best;
}

// The scripts are true combos with fixed timing (no reacting needed), so online input delay shifts them as a whole and they still work.
describe('listed combos connect across their % range', () => {
  ROSTER.forEach((ch, i) => {
    it(`${ch.name}: two combos`, () => {
      expect(ch.combos.length).toBe(2);
      for (const c of ch.combos) {
        for (const p of [c.from, Math.round((c.from + c.to) / 10) * 5, c.to]) expect(play(i, c, p), `${c.name} at ${p}%`).toBeGreaterThanOrEqual(c.hits);
      }
    });
  });
});
