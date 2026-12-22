import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { ROSTER } from './characters';
import { STAGES } from './stages';
import { IN_ATTACK, IN_BLOCK, IN_GRAB, IN_MOVES, ORB, PHASE, ST, ULT_FREEZE } from './constants';
import type { SimEvent } from './types';

function game(char = 0, weapons = false) {
  const s = createGame({ stage: 1, stocks: 3, timer: false, weapons, seed: 5, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -60; v.x = 60; a.facing = 1;
  return { s, a, v };
}
const orbAt = (x: number, y: number) => ({ id: 99, x, y, vx: 0, vy: 0, tx: x, ty: y, life: 600 });

describe('the orb', () => {
  it('appears, stays over the stage where fighters can reach it, and leaves if nobody wants it', () => {
    const { s } = game(0, true);
    const { crateMin, crateMax } = STAGES[1];
    const ev: SimEvent[] = [];
    let low = 0, frames = 0;
    for (let f = 0; f < ORB.first + ORB.life + 600; f++) {
      step(s, [0, 0], ev);
      if (!s.orb) continue;
      frames++;
      if (s.orb.y > -200) low++;
      expect(s.orb.x).toBeGreaterThan(crateMin - 200);
      expect(s.orb.x).toBeLessThan(crateMax + 200);
      expect(s.orb.y).toBeLessThan(20);
    }
    expect(ev.filter((e) => e.kind === 'orb').length).toBe(1);
    expect(low / frames).toBeGreaterThan(0.25);
    expect(s.orb).toBeNull();
    expect(game().s.orb).toBeNull();
  });

  it('is caught with Grab or by hitting it, not by touching it', () => {
    for (const [press, at] of [[IN_GRAB, 0], [IN_ATTACK, 40]] as const) {
      const { s, a, v } = game();
      v.x = 500;
      s.orb = orbAt(a.x + at, a.y - 40);
      for (let f = 0; f < 5; f++) step(s, [0, 0], null);
      expect(a.ult).toBe(false);
      for (let f = 0; f < 20; f++) step(s, [f ? 0 : press, 0], null);
      expect(a.ult).toBe(true);
      expect(s.orb).toBeNull();
    }
  });

  it('5 does nothing without it, and the charge is gone once used or once its owner is out', () => {
    const { s, a } = game();
    step(s, [IN_MOVES[4], 0], null);
    expect(a.state).not.toBe(ST.ATTACK);
    step(s, [0, 0], null);
    a.ult = true;
    step(s, [IN_MOVES[4], 0], null);
    expect(ROSTER[a.char].moveKeys[a.move]).toBe('ult');
    expect(a.ult).toBe(false);
    const b = game();
    b.a.ult = true;
    b.a.x = 5000;
    step(b.s, [0, 0], null);
    expect(b.a.ult).toBe(false);
  });
});

describe.each(ROSTER.map((c, i) => [c.moves.ult.name, i] as const))('%s', (_, char) => {
  it('stops time, goes through a block, hits hard once and leaves its user where they were', () => {
    const { s, a, v } = game(char);
    a.ult = true;
    a.weapon = 1; // doesn't get in the way
    v.percent = 100;
    const ev: SimEvent[] = [];
    const [x, y] = [a.x, a.y];
    step(s, [IN_MOVES[4], IN_BLOCK], ev);
    const still = [v.x, v.y, v.stateFrame];
    for (let f = 1; f < ULT_FREEZE; f++) step(s, [0, IN_BLOCK], ev);
    expect([v.x, v.y, v.stateFrame]).toEqual(still);
    let out = false;
    for (let f = 0; f < 240; f++) {
      step(s, [0, IN_BLOCK], ev);
      expect(a.percent).toBe(0);
      out ||= ev.some((e) => e.kind === 'ko' && e.slot === 1);
    }
    expect(out).toBe(true);
    const hits = ev.filter((e) => e.kind === 'hit');
    expect(hits.length).toBeGreaterThan(6);
    const total = hits.reduce((n, e) => n + (e.kind === 'hit' ? e.dmg! : 0), 0);
    expect(total).toBeGreaterThan(30);
    expect(total).toBeLessThan(42);
    expect(ev.filter((e) => e.kind === 'ult').length).toBe(1);
    expect(ev.filter((e) => e.kind === 'blast').length).toBe(1);
    expect(Math.abs(a.x - x)).toBeLessThan(30);
    expect(Math.abs(a.y - y)).toBeLessThan(5);
  });
});
