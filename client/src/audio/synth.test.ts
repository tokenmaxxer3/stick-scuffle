import { describe, expect, it } from 'vitest';
import { END, SLAM } from '../render/finish';
import { HEROES } from '../render/heroes';
import { POSTERS } from '../render/posters';
import { ROSTER } from '../sim/characters';
import { HITS, POWERS } from './sound';
import { RECORDED, scoreOf, SCORES } from './scores';
import { RATE, rainLoop, RECIPES, seaLoop, type SoundName } from './synth';
import { loudness } from './tools';

describe('sounds', () => {
  it('every recipe is audible, never clips and ends silent', () => {
    for (const [name, make] of Object.entries(RECIPES)) {
      const w = make();
      const peak = w.reduce((m, v) => Math.max(m, Math.abs(v)), 0); // NaN would show up here too
      expect(peak, name).toBeLessThan(1.001);
      expect(loudness(w), name).toBeGreaterThan(-21);
      expect(Math.abs(w[w.length - 1]), name).toBe(0);
    }
  }, 30000);

  it.each([['rain', () => rainLoop(2), 0.01], ['sea', () => seaLoop(8), 0.004]] as const)('the %s never stops or clicks where it loops', (_, loop, least) => {
    const w = loop();
    const loud = (from: number) => Math.sqrt(w.slice(from, from + 2000).reduce((s, v) => s + v * v, 0) / 2000);
    for (let i = 0; i < w.length - 2000; i += 2000) expect(loud(i)).toBeGreaterThan(least);
    const steps = w.slice(1).map((v, i) => Math.abs(v - w[i]));
    expect(Math.abs(w[0] - w[w.length - 1])).toBeLessThanOrEqual(steps.reduce((m, v) => Math.max(m, v), 0));
  });

  it('no two fighters hit with the same sound, not even at another pitch', () => {
    const ids = ROSTER.map((c) => c.sound).filter((id) => id !== 'kj');
    for (const kinds of [['A', 'B', 'C', 'D'], ['Heavy'], ['Big']]) {
      const all = ids.flatMap((id) => kinds.map((k) => ({ id, pic: picture(RECIPES[(id + k) as SoundName]()) })));
      let sum = 0, n = 0;
      for (const a of all) for (const b of all) if (a.id < b.id) { sum += alike(a.pic, b.pic); n++; }
      expect(sum / n, kinds.join()).toBeLessThan(0.62); // it was 0.75 when each of them had one burst of noise and a thump
    }
  }, 30000);

  it('every power and every blow with a sound is a real move', () => {
    for (const key of [...Object.keys(POWERS), ...Object.entries(HITS).flatMap(([id, moves]) => Object.keys(moves).map((m) => `${id} ${m}`))]) {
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

  it('every fighter has a victory of their own: a pose, a poster and music that is over with it', () => {
    for (const { id } of ROSTER) {
      expect(HEROES[id] && POSTERS[id], id).toBeDefined();
      const cues = SCORES[`win ${id}`];
      expect(cues.filter(([at, sound]) => at < 0 || at >= END / 60 || !(sound in RECIPES)), id).toEqual([]);
      expect(cues.some(([at]) => Math.abs(at - SLAM / 60) < 0.02), id).toBe(true); // the blow is on the picture
    }
  });

  it('a recording replaces the score only as far as it goes', () => {
    for (const [id, [from, until, end = until]] of Object.entries(RECORDED)) {
      expect(scoreOf(id, false)).toBe(SCORES[id]); // no file: nothing changes
      const cues = scoreOf(id, true), rest = cues.filter(([, sound]) => sound !== 'clip');
      expect(cues.filter(([, sound]) => sound === 'clip').map(([at, , , , len]) => [at, at + len!])).toEqual([[from, end]]);
      expect(rest.filter(([at]) => at >= from && at < until)).toEqual([]);
      expect(rest.filter(([at, , , , len = Infinity]) => at >= 0 && at < from && at + len > from + 1e-9), id).toEqual([]); // nothing of ours rings on into it
      expect(rest.some(([at]) => at < 0) && rest.some(([at]) => at >= until), id).toBe(true); // the catch and the ending are ours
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

/** How loud each sixth of an octave is over time: rows of pitch, columns of time that get longer. */
function picture(w: Float32Array) {
  const bands = 44, times = 32, edge = Array.from({ length: times + 1 }, (_, i) => Math.round(0.45 * RATE * (i / times) ** 2)), out: number[][] = [];
  for (let b = 0; b < bands; b++) {
    const k = Math.tan((Math.PI * 70 * 2 ** (b / 6)) / RATE), row = new Array<number>(times).fill(0);
    for (let i = 0, j = 0, s1 = 0, s2 = 0; i < edge[times]; i++) {
      while (i >= edge[j + 1]) j++;
      const band = (s1 + k * ((w[i] ?? 0) - s2)) / (1 + k * (k + 0.2)), low = s2 + k * band;
      s1 = 2 * band - s1; s2 = 2 * low - s2;
      row[j] += (band / 5) ** 2;
    }
    out.push(row.map((v, i) => Math.log10(1e-4 + v / Math.max(1, edge[i + 1] - edge[i]))));
  }
  return out;
}
/** 1 for the same sound at any pitch, 0 for nothing in common: the best match when one picture is slid up and down over the other. */
function alike(a: number[][], b: number[][]) {
  let best = -1;
  for (let up = -12; up <= 12; up++) {
    const xs: number[] = [], ys: number[] = [];
    for (let i = Math.max(0, -up); i < Math.min(a.length, a.length - up); i++) { xs.push(...a[i]); ys.push(...b[i + up]); }
    const mx = xs.reduce((s, v) => s + v, 0) / xs.length, my = ys.reduce((s, v) => s + v, 0) / ys.length;
    let xy = 0, xx = 0, yy = 0;
    for (let i = 0; i < xs.length; i++) { const x = xs[i] - mx, y = ys[i] - my; xy += x * y; xx += x * x; yy += y * y; }
    best = Math.max(best, xy / Math.sqrt(xx * yy));
  }
  return best;
}
