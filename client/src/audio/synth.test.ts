import { describe, expect, it } from 'vitest';
import { ROSTER } from '../sim/characters';
import { POWERS } from './sound';
import { SCORES } from './scores';
import { RATE, rainLoop, RECIPES } from './synth';

describe('sounds', () => {
  it('every recipe is audible, never clips and ends silent', () => {
    for (const [name, make] of Object.entries(RECIPES)) {
      const w = make();
      const peak = w.reduce((m, v) => Math.max(m, Math.abs(v)), 0); // NaN would show up here too
      expect(peak, name).toBeCloseTo(1, 3);
      expect(Math.abs(w[w.length - 1]), name).toBe(0);
    }
  });

  it('the rain never stops or clicks where it loops', () => {
    const w = rainLoop(2);
    const loud = (from: number) => Math.sqrt(w.slice(from, from + 2000).reduce((s, v) => s + v * v, 0) / 2000);
    for (let i = 0; i < w.length - 2000; i += 2000) expect(loud(i)).toBeGreaterThan(0.01);
    const steps = w.slice(1).map((v, i) => Math.abs(v - w[i]));
    expect(Math.abs(w[0] - w[w.length - 1])).toBeLessThanOrEqual(steps.reduce((m, v) => Math.max(m, v), 0));
  });

  it('every power with a sound is a real move', () => {
    for (const key of Object.keys(POWERS)) {
      const [id, move] = key.split(' ');
      expect(ROSTER.find((c) => c.id === id)?.moves[move], key).toBeDefined();
    }
  });

  it('every ultimate has a score that starts with the catch and ends with its cutscene', () => {
    for (const c of ROSTER) {
      const { cutscene, lead } = c.moves.ult2, end = (cutscene! - lead!) / 60, late = SCORES[c.id].filter(([at, sound]) => at >= end || (sound !== 'clip' && !RECIPES[sound]));
      expect(late, c.id).toEqual([]);
      const times = SCORES[c.id].map(([at]) => at);
      expect(Math.min(...times), c.id).toBeGreaterThanOrEqual(-lead! / 60);
      expect(times.filter((at) => at < 0).length, c.id).toBeGreaterThan(5);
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
