import { describe, expect, it } from 'vitest';
import { ROSTER } from '../sim/characters';
import { IN_BLOCK, IN_DODGE, IN_JUMP, IN_LEFT, IN_RIGHT, IN_MOVES, IN_ATTACK, IN_UP, PHASE, ST } from '../sim/constants';
import { createGame, step } from '../sim/sim';
import { Motion } from './motion';
import { solvePose } from './figure';
import { animOf } from './poses';

describe('move animations', () => {
  it('exist for every move, run in order and end where they began', () => {
    for (const ch of ROSTER) {
      for (const key of ch.moveKeys) {
        for (const weapon of [0, 1, 2, 3]) {
          const a = animOf(ch.id, key, weapon);
          expect(a, `${ch.id} ${key}`).toBeDefined();
          const at = a.keys.map((k) => k[0]);
          expect(at, `${ch.id} ${key}`).toEqual([...at].sort((x, y) => x - y));
          expect(at[0]).toBeGreaterThan(0);
          expect(at[at.length - 1]).toBeLessThan(3);
          for (const k of a.keys) expect([9, 12], `${ch.id} ${key}`).toContain(k[1].length);
          const [, , rot = 0, turn = 0] = a.keys[a.keys.length - 1];
          expect([Math.abs(rot % 360), Math.abs(turn % 360)], `${ch.id} ${key} ends mid-turn`).toEqual([0, 0]);
        }
      }
    }
  });

  it('have a whole body from the first frame, whatever that is: the fight behind the menu goes on where it was, and somebody may be dashing', () => {
    const s = createGame({ stage: 0, stocks: 0, timer: false, weapons: false, seed: 3, players: ROSTER.slice(0, 4).map((_, char) => ({ char, color: char })) });
    s.phase = PHASE.PLAY;
    for (const [name, state] of Object.entries(ST)) {
      const m = new Motion();
      m.update({ ...s.fighters[0], state, move: 0 }, s, 1);
      expect([9, 12], name).toContain(m.pose.length);
      expect([...m.pose, m.rot, m.turn, m.limp].every(Number.isFinite), name).toBe(true);
    }
  });

  it.each([[[0, 1, 2, 3]], [[3, 4, 5, 6]]])('stay sane whatever happens in a fight of %j', (chars) => {
    const s = createGame({ stage: 0, stocks: 0, timer: false, weapons: true, seed: 3, players: chars.map((char) => ({ char, color: char })) });
    s.phase = PHASE.PLAY;
    const motions = s.fighters.map(() => new Motion());
    const keys = [...IN_MOVES, IN_LEFT, IN_RIGHT, IN_JUMP, IN_DODGE, IN_BLOCK, IN_ATTACK, IN_UP];
    let x = 7;
    const rnd = () => (x = (Math.imul(x, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff;
    let flips = 0;
    for (let t = 0; t < 6000; t++) {
      step(s, s.fighters.map(() => (rnd() < 0.6 ? keys[Math.floor(rnd() * keys.length)] : 0)), null);
      s.fighters.forEach((f, i) => {
        const m = motions[i];
        m.update(f, s, t);
        expect([...m.pose, m.rot, m.turn, m.limp].every(Number.isFinite)).toBe(true);
        expect([9, 12]).toContain(m.pose.length);
        if (Math.abs(m.rot) > 170) flips++;
      });
    }
    expect(flips).toBeGreaterThan(20);
  });

  /** Hits somebody who is standing there, and where that leaves them: x away from whoever did it, y up. */
  const struck = (lvx: number, lvy: number, facing = -1, hits = 1) => {
    const s = createGame({ stage: 0, stocks: 0, timer: false, weapons: false, seed: 3, players: [0, 1].map((char) => ({ char, color: char })) });
    s.phase = PHASE.PLAY;
    const f = s.fighters[1], m = new Motion();
    m.update(f, s, 1);
    for (let i = 0; i < hits; i++) {
      Object.assign(f, { state: ST.HITSTUN, facing, grounded: true, hitstop: 5, hitstun: 30, lvx, lvy, lastHitBy: 0, lastHitFrame: 10 + i });
      m.update(f, s, 2 + i);
    }
    const body = ROSTER[1].body, at = (pose: number[]) => solvePose(pose, body, true).map(([x, y]) => [(x + m.push) * facing, y]);
    return { f, s, m, at, now: at(m.pose), stood: at(new Motion().pose) };
  };
  const [HEAD, HIP, HAND, FOOT] = [0, 2, 6, 10];

  it('bend away from a blow, and never the same way twice in a row', () => {
    const first = struck(5, -2).now, second = struck(5, -2, -1, 2).now;
    expect(first[HEAD][0]).toBeGreaterThan(first[HIP][0] + 8); // the head snaps back
    expect(second[HIP][0]).toBeGreaterThan(second[FOOT][0] + 8); // the hips go, the feet and hands stay
    expect(second[HIP][0]).toBeGreaterThan(second[HAND][0] + 8);
  });

  it('fold around a hard one, get longer from an uppercut and shorter from a hammer', () => {
    const hard = struck(16, -8).now, up = struck(1, -12).now, down = struck(1, 9).now;
    expect(hard[HIP][0]).toBeGreaterThan(Math.max(hard[HAND][0], hard[FOOT][0]) + 8);
    expect(up[HEAD][1]).toBeGreaterThan(hard[HEAD][1] + 8);
    expect(down[HEAD][1]).toBeLessThan(up[HEAD][1] - 15);
  });

  it('go hips first when it comes from behind', () => {
    const { now } = struck(8, -2, 1);
    expect(now[HIP][0]).toBeGreaterThan(Math.max(now[HEAD][0], now[HAND][0], now[FOOT][0]));
  });

  it('straighten up again before the stun is over', () => {
    const { f, s, m } = struck(5, -2), worst = [...m.pose];
    Object.assign(f, { hitstop: 0, lvx: 0, lvy: 0 });
    const off = (left: number) => { f.hitstun = left; m.update(f, s, 9); return Math.abs(m.pose[0] - worst[0]); };
    expect(off(29)).toBeLessThan(3);
    expect(off(2)).toBeGreaterThan(20);
  });
});
