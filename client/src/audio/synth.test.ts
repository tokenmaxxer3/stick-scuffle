import { describe, expect, it } from 'vitest';
import { ROSTER } from '../sim/characters';
import { POWERS } from './sound';
import { RATE, RECIPES } from './synth';

describe('sounds', () => {
  it('every recipe is audible, never clips and ends silent', () => {
    for (const [name, make] of Object.entries(RECIPES)) {
      const w = make();
      const peak = w.reduce((m, v) => Math.max(m, Math.abs(v)), 0); // NaN would show up here too
      expect(peak, name).toBeCloseTo(1, 3);
      expect(Math.abs(w[w.length - 1]), name).toBe(0);
    }
  });

  it('every power with a sound is a real move', () => {
    for (const key of Object.keys(POWERS)) {
      const [id, move] = key.split(' ');
      expect(ROSTER.find((c) => c.id === id)?.moves[move], key).toBeDefined();
    }
  });

  it('a gunshot is loudest at once, then dies away with an echo', () => {
    const w = RECIPES.gun();
    const loud = (from: number, to: number) => Math.sqrt(w.slice(from * RATE, to * RATE).reduce((s, v) => s + v * v, 0) / ((to - from) * RATE));
    expect(loud(0, 0.01)).toBeGreaterThan(0.4);
    expect(loud(0, 0.01)).toBeGreaterThan(loud(0.1, 0.2) * 3);
    expect(loud(0.2, 0.3)).toBeGreaterThan(0.005);
  });
});
