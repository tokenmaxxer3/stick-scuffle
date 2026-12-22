import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { ROSTER } from './characters';
import { IN_BLOCK, IN_MOVES, MARKS, PHASE, ST } from './constants';
import type { SimEvent } from './types';

const by = (id: string) => ROSTER.findIndex((c) => c.id === id);
function game(char: number, others = 1) {
  const s = createGame({ stage: 1, stocks: 3, timer: false, weapons: false, seed: 5, players: [{ char, color: 0 }, ...Array(others).fill({ char: 0, color: 1 })] });
  s.phase = PHASE.PLAY;
  s.fighters.forEach((f, i) => { f.x = [-20, 20, 110, 500][i]; f.facing = i ? -1 : 1; });
  return s;
}
/** Marks them and uses the finisher. */
function finish(char: number, marks: number, others = 1, markBy = 0, block = 0) {
  const s = game(char, others), v = s.fighters[1], ev: SimEvent[] = [];
  v.x = s.fighters[0].x + 50;
  if (marks) Object.assign(v, { marks, markBy, markLeft: MARKS.life });
  s.fighters[0].cds[1] = 200;
  for (let t = 0; t < 90; t++) step(s, [t < 2 ? IN_MOVES[3] : 0, block], ev);
  return { s, v, ev, pops: ev.filter((e) => e.kind === 'pop'), hit: Math.max(...ev.filter((e) => e.kind === 'hit' && e.victim === 1).map((e) => e.kb!)) };
}

describe('marks', () => {
  it.each(ROSTER.map((c, i) => [c.id, i] as const).filter(([, i]) => ROSTER[i].mark))('%s leaves one with a move, and the finisher sets them all off for more', (_, char) => {
    const s = game(char), v = s.fighters[1];
    for (let t = 0; t < 40; t++) step(s, [t < 2 ? IN_MOVES[0] : 0, 0], null);
    expect([v.marks, v.markBy]).toEqual([1, 0]);
    const [none, one, full] = [0, 1, 3].map((n) => finish(char, n));
    expect(none.pops.length).toBe(0);
    expect(full.pops.map((e) => e.marks)).toEqual([3]);
    expect(full.v.marks).toBe(0);
    expect(full.v.percent).toBeGreaterThan(one.v.percent);
    expect(one.v.percent).toBeGreaterThan(none.v.percent);
    expect(full.hit).toBeGreaterThan(none.hit);
  });

  it('are only set off by whoever left them, and not through a block', () => {
    expect(finish(0, 3, 2, 2).pops.length).toBe(0);
    const { v, pops } = finish(0, 3, 1, 0, IN_BLOCK);
    expect([pops.length, v.marks]).toEqual([0, 3]);
  });

  it('wear off, burn while they last, and are gone with a stock', () => {
    const s = game(by('ace')), v = s.fighters[1];
    Object.assign(v, { marks: 2, markBy: 0, markLeft: MARKS.life });
    for (let t = 0; t < MARKS.life; t++) step(s, [0, 0], null);
    expect(v.marks).toBe(0);
    expect(v.percent).toBeCloseTo((MARKS.life / MARKS.burnEvery) * 2 * ROSTER[by('ace')].mark!.burn!);
    Object.assign(v, { marks: 2, markBy: 0, markLeft: MARKS.life, x: 9000 });
    step(s, [0, 0], null);
    expect([v.state, v.marks]).toEqual([ST.DEAD, 0]);
  });

  it('make a victim of Brick fall faster', () => {
    const fall = (marks: number) => { const s = game(by('brick')), v = s.fighters[1]; Object.assign(v, { marks, markBy: 0, markLeft: MARKS.life, y: -400, grounded: false, ground: -1, state: ST.AIR }); for (let t = 0; t < 12; t++) step(s, [0, 0], null); return v.y; };
    expect(fall(3)).toBeGreaterThan(fall(0) + 5);
  });

  it('of Volt jump to whoever is close, once each', () => {
    const { ev } = finish(by('volt'), 2, 3);
    expect(ev.filter((e) => e.kind === 'hit').map((e) => e.victim)).toEqual([1, 2]);
    expect(finish(by('volt'), 0, 3).ev.filter((e) => e.kind === 'hit').map((e) => e.victim)).toEqual([1]);
  });

  it('of Comet give him his moves back sooner, and those of Twine keep them on his thread', () => {
    expect(finish(by('comet'), 0).s.fighters[0].cds[1] - finish(by('comet'), 3).s.fighters[0].cds[1]).toBeGreaterThan(100);
    for (const marks of [0, 1]) {
      const s = game(by('twine')), v = s.fighters[1];
      Object.assign(v, { x: 300, marks, markBy: 0, markLeft: MARKS.life });
      for (let t = 0; t < 14; t++) step(s, [t < 2 ? IN_MOVES[1] : 0, 0], null);
      expect(v.state === ST.GRABBED).toBe(marks > 0);
    }
  });
});
