import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE, ST, IN_MOVES, IN_UP, IN_ATTACK, IN_BLOCK, POSTURE } from './constants';
import { ROSTER } from './characters';
import type { SimEvent } from './types';

/** Slot 0 next to slot 1; presses its input once, slot 1 holds `other`. Returns the events. */
function play(char: number, press: number, other: number, frames = 60, weapon = 0, gap = 30) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -100; v.x = a.x + gap; a.facing = 1; v.facing = -1; a.weapon = weapon;
  const ev: SimEvent[] = [];
  let top = 0, selfTop = 0;
  const states = new Set<number>();
  for (let t = 0; t < frames; t++) {
    step(s, [t >= 5 && t < 8 ? press : 0, other], ev);
    states.add(v.state);
    top = Math.min(top, v.y);
    selfTop = Math.min(selfTop, a.y);
  }
  return { s, a, v, ev, states, top, selfTop, kinds: ev.map((e) => e.kind) };
}

describe('basic attack and uptilt', () => {
  ROSTER.forEach((ch, i) => {
    it(`${ch.name}: W + attack takes both into the air; W alone does nothing`, () => {
      const r = play(i, IN_UP | IN_ATTACK, 0);
      expect(r.top).toBeLessThan(-60);
      expect(r.selfTop).toBeLessThan(-60);
      expect(play(i, IN_UP, 0).selfTop).toBe(0);
    });
  });
});

describe('blocking', () => {
  it('stops hits but wears down posture, which comes back', () => {
    const r = play(0, IN_ATTACK, IN_BLOCK, 20);
    expect(r.kinds).toContain('block');
    expect(r.v.percent).toBe(0);
    expect(r.v.posture).toBeLessThan(POSTURE - 2.5);
    for (let t = 0; t < 400; t++) step(r.s, [0, 0], null);
    expect(r.v.posture).toBe(POSTURE);
  });

  it('breaks from one finisher, or from holding it too long', () => {
    expect(play(0, IN_MOVES[3], IN_BLOCK).states).toContain(ST.BREAK);
    expect(play(0, 0, IN_BLOCK, 240).states).toContain(ST.BREAK);
    expect(play(0, 0, IN_BLOCK, 120).states).not.toContain(ST.BREAK);
  });
});

describe('grabs', () => {
  ROSTER.forEach((ch, i) => {
    const grab = [1, 2, 3, 4].find((n) => ch.moves[`m${n}`].grab)!;
    it(`${ch.name} has a grab among 1-4 that goes through a block and lets go again`, () => {
      const r = play(i, IN_MOVES[grab - 1], IN_BLOCK, 120);
      expect(r.kinds).toContain('grab');
      expect(r.v.percent).toBeGreaterThan(5);
      expect(r.v.state).not.toBe(ST.GRABBED);
    });
  });

  it('a hit on the thrower frees the victim', () => {
    const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [0, 0, 0].map((char, color) => ({ char, color })) });
    s.phase = PHASE.PLAY;
    const [a, v, c] = s.fighters;
    a.x = 0; v.x = 30; c.x = -30; a.facing = c.facing = 1;
    let freed = false;
    for (let t = 0; t < 40; t++) {
      const held = v.state === ST.GRABBED;
      step(s, [t < 3 ? IN_MOVES[1] : 0, 0, held ? IN_ATTACK : 0], null);
      if (held && a.state === ST.HITSTUN) { step(s, [0, 0, 0], null); freed = v.state !== ST.GRABBED; break; }
    }
    expect(freed).toBe(true);
    expect(v.percent).toBe(0);
  });
});

describe('weapon abilities', () => {
  it('5 does nothing without a weapon', () => expect(play(0, IN_MOVES[4], 0).kinds).not.toContain('attack'));

  it('sword: impales through a block, then pushes away', () => {
    const r = play(0, IN_MOVES[4], IN_BLOCK, 120, 1, 90);
    expect(r.kinds.filter((k) => k === 'grab').length).toBe(1);
    expect(r.kinds.filter((k) => k === 'hit').length).toBe(3);
    expect(r.v.x - r.a.x).toBeGreaterThan(80);
  });

  it('hammer: breaks a block outright', () => expect(play(0, IN_MOVES[4], IN_BLOCK, 60, 2).states).toContain(ST.BREAK));
});

it('dropping someone who was caught in a combo ends the combo', () => {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const v = s.fighters[1];
  v.state = ST.GRABBED; // and nobody is holding on
  v.comboCount = 3;
  step(s, [0, 0], []);
  expect([v.state, v.comboCount]).toEqual([ST.AIR, 0]);
});
