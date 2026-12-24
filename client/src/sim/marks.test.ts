import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { ROSTER } from './characters';
import { IN_ATTACK, IN_BLOCK, IN_DODGE, IN_MOVES, LATE, MARKS, PHASE, ST } from './constants';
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

  it('of Sen give him back his breath, a third each', () => {
    const left = (marks: number) => { // the moment the finisher lands: afterwards he stands still again
      const s = game(by('sen')), [a, v] = s.fighters;
      Object.assign(v, { x: a.x + 50, marks, markBy: 0, markLeft: MARKS.life });
      for (let t = 0; t < 40 && !v.percent; t++) step(s, [t < 2 ? IN_MOVES[3] : 0, 0], null);
      return a.breath;
    };
    expect([0, 1, 3].map(left)).toEqual([0, ROSTER[by('sen')].mark!.breath, ROSTER[by('sen')].breath]);
  });

  describe('of Shinji go off by themselves', () => {
    const late = (press: (t: number) => number, frames = 90) => {
      const s = game(by('shinji')), [a, v] = s.fighters, ev: SimEvent[] = [];
      Object.assign(v, { marks: 3, markBy: 0, markLeft: 20 });
      a.x = -300; // long gone
      for (let t = 0; t < frames; t++) step(s, [0, press(t)], ev);
      return { v, hits: ev.filter((e) => e.kind === 'hit' && e.weapon === LATE), ev };
    };
    it('one after another, from both sides, as one combo', () => {
      const { v, hits, ev } = late(() => 0);
      expect(hits.map((e) => Math.sign(e.dx!))).toEqual([1, -1, 1]);
      expect([v.marks, v.lastHitBy, ev.filter((e) => e.kind === 'pop').length]).toEqual([0, 0, 0]);
      expect(v.percent).toBeGreaterThan(ROSTER[by('shinji')].mark!.dmg * 2.5);
    });
    it('unless they are blocked, or dodged in time', () => {
      const blocked = late(() => IN_BLOCK);
      expect([blocked.v.percent, blocked.ev.filter((e) => e.kind === 'block').length]).toEqual([0, 3]);
      expect(late((t) => (t === 14 ? IN_DODGE : 0)).hits.length).toBeLessThan(3);
    });
    it('and get through armor that shrugged off the first blow', () => {
      const s = createGame({ stage: 1, stocks: 3, timer: false, weapons: false, seed: 5, players: [{ char: by('shinji'), color: 0 }, { char: by('brick'), color: 1 }] }), ev: SimEvent[] = [];
      s.phase = PHASE.PLAY;
      const [a, v] = s.fighters;
      Object.assign(a, { x: -20, facing: 1 }); Object.assign(v, { x: 15, facing: -1 });
      for (let t = 0; t < 30; t++) step(s, [t === 6 ? IN_ATTACK : 0, t < 2 ? IN_MOVES[3] : 0], ev);
      expect(ev.map((e) => e.kind)).toContain('armor');
      expect(ev.some((e) => e.kind === 'hit' && e.weapon === LATE && e.victim === 1)).toBe(true);
      expect(v.state).toBe(ST.HITSTUN);
    });
    it('and wait while somebody holds them or time stands still', () => {
      const s = game(by('shinji')), v = s.fighters[1];
      Object.assign(v, { marks: 1, markBy: 0, markLeft: 20, hitstop: 50 });
      for (let t = 0; t < 45; t++) step(s, [0, 0], null);
      expect([v.marks, v.markLeft]).toEqual([1, 20]);
    });
  });
});
