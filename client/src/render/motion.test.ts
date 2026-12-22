import { describe, expect, it } from 'vitest';
import { ROSTER } from '../sim/characters';
import { IN_BLOCK, IN_DODGE, IN_JUMP, IN_LEFT, IN_RIGHT, IN_MOVES, IN_ATTACK, IN_UP, PHASE, ST } from '../sim/constants';
import { createGame, step } from '../sim/sim';
import { Motion } from './motion';
import { animOf } from './poses';

describe('move animations', () => {
  it('exist for every move, run in order and end where they began', () => {
    for (const ch of ROSTER) {
      for (const key of ch.moveKeys) {
        for (const armed of [false, true]) {
          const a = animOf(ch.id, key, armed);
          expect(a, `${ch.id} ${key}`).toBeDefined();
          const at = a.keys.map((k) => k[0]);
          expect(at, `${ch.id} ${key}`).toEqual([...at].sort((x, y) => x - y));
          expect(at[0]).toBeGreaterThan(0);
          expect(at[at.length - 1]).toBeLessThan(3);
          for (const k of a.keys) expect(k[1], `${ch.id} ${key}`).toHaveLength(9);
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
      expect(m.pose, name).toHaveLength(9);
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
        expect(m.pose).toHaveLength(9);
        if (Math.abs(m.rot) > 170) flips++;
      });
    }
    expect(flips).toBeGreaterThan(20);
  });
});
