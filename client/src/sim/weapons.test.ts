import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE, IN_LIGHT, IN_HEAVY, CRATE_EVERY, MAX_CRATES } from './constants';
import type { SimEvent } from './types';

function game(weapons: boolean) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons, seed: 5, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  return s;
}

describe('weapons', () => {
  it('drops crates about every 15 s, and none with weapons off', () => {
    for (const on of [true, false]) {
      const s = game(on);
      let seen = 0, most = 0;
      const ids = new Set<number>();
      for (let f = 0; f < CRATE_EVERY * 4; f++) {
        // Out of reach, so nobody picks anything up.
        for (const p of s.fighters) { p.y = -300; p.vy = 0; }
        step(s, [0, 0], null);
        for (const c of s.crates) if (!ids.has(c.id)) { ids.add(c.id); seen++; }
        most = Math.max(most, s.crates.length);
      }
      if (on) expect(seen).toBeGreaterThanOrEqual(3);
      else expect(seen).toBe(0);
      expect(most).toBeLessThanOrEqual(MAX_CRATES);
    }
  });

  it('Light picks up a crate you touch; touching alone does not', () => {
    const s = game(true);
    const [a] = s.fighters;
    s.crates.push({ id: 99, x: a.x, y: a.y, vy: 0, kind: 2, grounded: true, plat: 0, life: 600 });
    step(s, [0, 0], null);
    expect(a.weapon).toBe(0);
    step(s, [IN_LIGHT, 0], null);
    expect(a.weapon).toBe(2);
    expect(a.move).toBe(-1); // the press is spent on the pickup, not on a jab
    expect(s.crates.length).toBe(0);
  });

  for (const [name, inputs] of [
    ['together', [IN_LIGHT | IN_HEAVY]],
    ['one frame apart', [IN_LIGHT, IN_LIGHT | IN_HEAVY]],
  ] as const) {
    it(`Light and Heavy pressed ${name} throws the weapon for 8%`, () => {
      const s = game(true);
      const [a, v] = s.fighters;
      a.x = -100; v.x = 60; a.facing = 1; a.weapon = 1;
      const ev: SimEvent[] = [];
      for (let f = 0; f < 60; f++) step(s, [inputs[f] ?? 0, 0], ev);
      expect(a.weapon).toBe(0);
      expect(ev.filter((e) => e.kind === 'throw').length).toBe(1);
      expect(v.percent).toBeCloseTo(8);
    });
  }
});
