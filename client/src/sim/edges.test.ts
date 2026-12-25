import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE, ST } from './constants';
import { ROSTER } from './characters';
import { STAGE_IDS } from '@stick/shared';
import { STAGES, platformX } from './stages';

describe('platform edges', () => {
  ROSTER.forEach((ch, char) => {
    it(`${ch.name} never gets stuck landing on one`, () => {
      STAGES.forEach((stage, si) => stage.platforms.forEach((p, pi) => {
        for (let off = -20; off <= 20; off++) {
          for (const side of [0, 1]) {
            const s = createGame({ stage: si, stocks: 0, timer: false, weapons: false, seed: 1, players: [{ char, color: 0 }] });
            s.phase = PHASE.PLAY;
            const f = s.fighters[0];
            f.x = platformX(p, s.frame) + side * p.w + off;
            f.y = p.y - 30;
            f.grounded = false;
            f.ground = -1;
            f.state = ST.AIR;
            let landing = 0, longest = 0;
            for (let t = 0; t < 90; t++) {
              step(s, [0], null);
              landing = f.state === ST.LAND ? landing + 1 : 0;
              longest = Math.max(longest, landing);
            }
            expect(longest, `${stage.id} platform ${pi} side ${side} offset ${off}`).toBeLessThan(20);
          }
        }
      }));
    });
  });
});

it('rooms know every stage, in the same order', () => {
  expect(STAGES.map((s) => s.id)).toEqual([...STAGE_IDS]);
});
