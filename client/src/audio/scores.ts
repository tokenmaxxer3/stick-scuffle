// The music and noises under each ultimate's cutscene, timed to its shots in render/scenes, and of the catch before it. Notes are recordings from synth.ts played at another pitch.
import { ROSTER } from '../sim/characters';
import { SCENE } from '../sim/characters/kj';
import type { SoundName } from './synth';

/** [second, sound, loudness, semitones up, cut off after]. 'clip' is a recording of their own. */
export type Cue = [at: number, sound: SoundName | 'clip', gain: number, semis?: number, len?: number];

type Id = 'ace' | 'brick' | 'zip' | 'volt' | 'comet' | 'twine' | 'jun' | 'shinji' | 'arsen';
/** Their light hits in turn, so that no two in a row are the same. */
const light = (id: Id, i: number): SoundName => `${id}${(['A', 'C', 'B', 'D'] as const)[i % 4]}`;

/** Notes one after another, `step` seconds apart; null is a rest. */
const run = (at: number, step: number, sound: SoundName, gain: number, notes: (number | null)[], len?: number): Cue[] => notes.flatMap((n, i) => (n === null ? [] : [[at + i * step, sound, gain, n, len] as Cue]));
const chord = (at: number, sound: SoundName, gain: number, notes: number[], len?: number): Cue[] => notes.map((n) => [at, sound, gain, n, len]);
/** An impact frame: everything hits at once. */
const hit = (at: number, gain: number, ...more: SoundName[]): Cue[] => (['crack', 'taiko', ...more] as SoundName[]).map((s) => [at, s, gain]);
/** Three in a row, one per picture. */
const strobes = (at: number, step = 0.133): Cue[] => [0, 1, 2].flatMap((i) => hit(at + i * step, 0.4 + i * 0.08));
/** Everything from `from` on comes `by` seconds later: something new goes in there. */
const later = (from: number, by: number, cues: Cue[], ...more: Cue[]): Cue[] => [...cues.map((q): Cue => (q[0] >= from ? [q[0] + by, ...(q.slice(1) as [SoundName, number])] : q)), ...more];
/** A string of blows at `hits` seconds after `at`; the ones in `big` are heavy. Under it a pulse on `notes`. */
const bout = (at: number, hits: number[], big: number[], id: Id, notes: number[], pulse: SoundName = 'bass'): Cue[] => [
  ...hits.flatMap((u, i): Cue[] => [[at + u, big.includes(i) ? `${id}Heavy` : light(id, i), 0.46], [at + u, 'taiko', 0.32, [0, 3, 5, 0, -5, 5, -7, 2][i % 8]], [at + u, 'stab', big.includes(i) ? 0.2 : 0.13, notes[i % notes.length] + (big.includes(i) ? 12 : 0)]]),
  ...run(at, 0.13, pulse, 0.17, Array.from({ length: Math.ceil((hits[hits.length - 1] + 0.3) / 0.13) }, (_, i) => notes[(i * 3) % notes.length] + (i % 5 === 4 ? 12 : 0))),
];
/** So much happens in this one that it would drown out the others; or so little (above 1) that nobody would hear it. */
const softer = (k: number, cues: Cue[]): Cue[] => cues.map(([at, sound, gain, ...rest]) => [at, sound, gain * k, ...rest]);

// Roots: taiko and horn C2, bass C3, strings, koto and stab C4, bell C5.
export const SCORES: Record<string, Cue[]> = {
  kj: [[0, 'clip', 0.5], [(SCENE - 1) / 60 - 3.7, 'finale', 0.5]],

  // As little as possible: one breath, water, a few plucked strings (C, Db, F, G, Ab), and one sound that everybody has to wait for.
  sen: [
    ...softer(1.9, [...chord(0, 'strings', 0.045, [-24, -17], 3.2), [0.12, 'senDrop', 0.24, -3], [0.4, 'senStep', 0.16, -2], [0.8, 'senStep', 0.2], [1.35, 'senStep', 0.16, 2], [1.0, 'koto', 0.2, 0], [1.55, 'koto', 0.13, 1],
    [1.9, 'senIn', 0.42], [2.94, 'bell', 0.1, 0], [2.94, 'koto', 0.26, -12],
    ...[3.34, 3.62, 3.88].map((at, i): Cue => [at, 'senOut', 0.2 + 0.03 * i, 5 - i, 0.24]), [3.42, 'heart', 0.3], [4.0, 'heart', 0.36], [4.12, 'riser', 0.16, 0, 0.38]]),
    // Three blows that hit nothing, and one short answer.
    ...run(4.52, 0.14, 'senStep', 0.24, [0, 2, -1, 3]), ...run(4.5, 0.32, 'taiko', 0.24, [5, 3, 5, 0, null, 5, 3, 0]), [4.5, 'bass', 0.12, 0], [5.14, 'bass', 0.12, 1], [5.78, 'bass', 0.12, -4],
    [4.92, 'kjSwing', 0.32], [4.97, 'koto', 0.24, 5], [5.44, 'senStep', 0.16, 3], [5.52, 'kjSwing', 0.32, 2], [5.57, 'koto', 0.24, 8], [6.0, 'senStep', 0.16, 2], [6.18, 'kjSwing', 0.38, -2], [6.22, 'koto', 0.26, 12], [6.3, 'koto', 0.2, 13], [6.24, 'senStep', 0.24], [6.46, 'senStep', 0.26, -3],
    [7.04, 'senClick', 0.5, -5], [7.04, 'taiko', 0.44, -2], [7.06, 'splat', 0.1, 4], [7.1, 'koto', 0.24, -7], [7.62, 'senStep', 0.3, -4], [7.7, 'senTide', 0.18, 7, 0.3],
    // They come with everything they have, and it gets quieter instead of louder.
    [7.96, 'senOut', 0.24, -4, 0.4], ...run(8.22, 0.12, 'senStep', 0.24, [0, 2, -2, 1, 3, 0]), ...run(8.22, 0.12, 'taiko', 0.22, [0, 3, 0, 5, 3, 7]), [7.95, 'riser', 0.24, 0, 0.95], ...chord(7.95, 'strings', 0.06, [-12, -11], 0.95),
    [8.9, 'heart', 0.4], [9.32, 'senThumb', 0.5], [9.5, 'heart', 0.44], [10.05, 'heart', 0.4], [10.62, 'senDrop', 0.5], [10.64, 'heart', 0.34], [10.98, 'lightson', 0.1, 7, 0.36],
    // Now.
    [11.35, 'senCut', 0.8], [11.35, 'taiko', 0.44, -7],
    // Nothing. Then the water remembers that it can fall.
    ...softer(2, [[12.5, 'heart', 0.24], ...run(13.02, 0.075, 'senDrop', 0.13, [4, 9, 1, 12, 6, 15, 3, 10, 7]), [13.05, 'senOut', 0.12, 3, 0.5],
    ...[14.11, 14.19, 14.27].map((at, i): Cue => [at, 'land', 0.16, 8 + i]), [14.37, 'senOut', 0.24, 4, 0.55], [14.5, 'koto', 0.16, 5],
    [15.17, 'bell', 0.1, 13], ...chord(15.2, 'strings', 0.07, [-12, -11], 1.2), ...chord(15.5, 'strings', 0.055, [-5, 1], 0.9), [15.42, 'splat', 0.1, -9], [15.6, 'heart', 0.3], [16.05, 'heart', 0.34]]),
    [16.33, 'senSheath', 0.6], [17.29, 'senClick', 1],
    [17.56, 'senCut', 0.16, 7, 0.4], [17.72, 'gravity', 0.2, 5, 0.26],
    ...hit(17.99, 0.6, 'senBig', 'gong', 'splat'), ...chord(17.99, 'horn', 0.26, [0, -5, 1]), ...chord(18.0, 'strings', 0.08, [-12, 1, 8], 1.2), ...[18.056, 18.123].flatMap((at) => hit(at, 0.36)),
    [18.49, 'senStep', 0.3, -5], [18.87, 'senTide', 0.36, 3, 0.4], [18.87, 'splat', 0.3, -4], [18.88, 'taiko', 0.46, -5],
    // And out.
    ...softer(1.5, [...run(19.25, 0.4, 'senStep', 0.2, [0, -2, 1]), [19.3, 'koto', 0.22, 12], [19.7, 'koto', 0.2, 8], [20.1, 'koto', 0.2, 7], [20.17, 'senOut', 0.42], [20.55, 'koto', 0.24, 0], [20.55, 'bell', 0.07, 0], ...chord(19.3, 'strings', 0.04, [-24, -17], 1.7)]),
  ],

  // D minor, and a bell that only knows two notes. Noon has hardly any music: it has been going on too long. Every hour that passes takes something away, until there is only the bell.
  vesper: [
    ...softer(1.8, [...chord(0, 'strings', 0.045, [-10, -3, 4], 2.2), ...run(0.1, 0.55, 'vesperStep', 0.18, [0, -2, 1, -1]), [0.3, 'vesperChime', 0.07, 5], [0.95, 'land', 0.14, 3], [1.2, 'vesperChime', 0.06, 2], [1.55, 'land', 0.16, 0], [1.72, 'kjSwing', 0.1, 4]]),
    // Three ticks, and it is noon again.
    [2.2, 'vesperA', 0.3, 5], [2.48, 'vesperA', 0.34, 3], [2.82, 'vesperA', 0.38, 5], [3.16, 'vesperA', 0.5, -2], [3.17, 'vesperToll', 0.2, 12], [3.16, 'heart', 0.24],
    ...run(3.62, 0.11, 'step', 0.24, [0, 2, -1, 3, 1]), ...run(3.62, 0.16, 'taiko', 0.2, [0, 3, 5, 7]), [3.8, 'riser', 0.18, 2, 0.44],
    ...hit(4.26, 0.5, 'vesperD', 'vesperHeavy'), [4.27, 'vesperChime', 0.3, -12], [4.42, 'vesperHum', 0.4, 0, 1], [4.66, 'land', 0.16, 4], [5.0, 'heart', 0.32], ...chord(4.5, 'strings', 0.05, [-22, -21], 1.1),
    // It lands between them, and it gets quiet, and then it gets late.
    [5.42, 'vesperSwing2', 0.4, -3], ...hit(5.8, 0.44, 'vesperHeavy', 'slam'), [5.8, 'bass', 0.3, 2], [6.3, 'heart', 0.3], ...chord(6.36, 'strings', 0.07, [-10, -7, -3], 1.3), [6.4, 'riser', 0.1, -10, 1.1], ...run(6.5, 0.2, 'vesperA', 0.16, [7, 5, 3, 2, 0, -2]), [7.0, 'heart', 0.34],
    ...chord(7.6, 'strings', 0.08, [-15, -8, -3, 0], 1.1), ...chord(8.65, 'strings', 0.08, [-17, -10, -7, 2], 1.0), [7.9, 'koto', 0.16, 9], [8.2, 'koto', 0.16, 7], [8.5, 'koto', 0.18, 5], [8.8, 'koto', 0.18, 4], [9.1, 'koto', 0.2, 2], [8.8, 'heart', 0.32], [9.34, 'heart', 0.38],
    // The lid.
    [9.94, 'grab', 0.4, -3], [10.24, 'vesperShut', 0.4, 5], [10.32, 'vesperDraw', 0.56], [10.4, 'gravity', 0.24, -3, 0.9], [10.46, 'vesperHum', 0.34, -5], ...chord(10.4, 'strings', 0.06, [-22, -21, -10], 1),
    // Twelve.
    ...hit(11.42, 0.36, 'vesperOpen'), [11.42, 'vesperToll', 0.44], ...chord(11.44, 'strings', 0.09, [-22, -10, -3, 2], 2.1), ...chord(11.44, 'horn', 0.14, [2, 9], 1.8), ...run(12.36, 0.04, 'vesperChime', 0.07, [-12, -10, -7, -5, -3, 0, 2, 5, 7, 9]), [12.5, 'gong', 0.26, -7], [12.5, 'gravity', 0.2, -7, 1],
    [13.62, 'heart', 0.42], [13.9, 'vesperToll', 0.7], [14.32, 'heart', 0.36], [14.4, 'vesperSwing2', 0.2, -7], // nothing after this until it falls
    // Six.
    [14.98, 'vesperBig', 0.62], ...hit(15.0, 0.66, 'vesperFall', 'gong'), [15.0, 'bass', 0.5, -10], ...chord(15.02, 'horn', 0.26, [2, 5, 9]), ...hit(15.133, 0.4), ...chord(15.04, 'strings', 0.1, [-22, -10, 2, 9], 1.5), [15.5, 'splat', 0.24, -5],
    [16.6, 'slice', 0.5, -5], [16.62, 'vesperToll', 0.36, 12], ...hit(16.8, 0.44, 'vesperOpen'), [17.03, 'break', 0.44, -3], ...run(17.06, 0.05, 'vesperChime', 0.09, [12, 7, 14, 5, 9, 2, 7, 0]),
    // And there is a night after all.
    ...softer(1.7, [...chord(17.62, 'strings', 0.05, [-22, -10, -6, 4], 2.4), [17.9, 'koto', 0.14, 14], [18.2, 'koto', 0.13, 9], [18.0, 'vesperDraw', 0.14, -5, 0.6], [18.5, 'koto', 0.14, 6], [18.82, 'vesperShut', 0.36], [18.84, 'vesperChime', 0.12, -5], [19.6, 'land', 0.14, 2], [20.0, 'land', 0.12, 4]]),
    [19.7, 'riser', 0.3, 2, 0.8], ...hit(20.5, 0.56, 'lightson', 'gong'), [20.52, 'vesperToll', 0.4, 12], ...chord(20.52, 'horn', 0.24, [2, 6, 9]), ...chord(20.52, 'strings', 0.09, [-10, 2, 6, 14], 1.6), [20.92, 'vesperSwing2', 0.4, 5], ...run(21.0, 0.08, 'vesperChime', 0.1, [2, 6, 9, 14, 18, 14, 9, 14]),
  ],

  // D minor, taiko and brass, and four notes that are his (D, F, A, D). They go out one by one with the fires, come back with him, and in the morning they are in major.
  ace: [
    ...softer(2.1, [...chord(0, 'strings', 0.05, [-10, -3], 1.7), [0.04, 'bell', 0.08, 14], [0.42, 'bell', 0.06, 9], [0.8, 'puff', 0.22, 5], [0.98, 'land', 0.2, -3], [1.0, 'heart', 0.34]]),
    [1.26, 'blaze', 0.4], [1.26, 'aceA', 0.34], [1.26, 'taiko', 0.42], [1.26, 'bass', 0.2, 2],
    ...[1.94, 2.1, 2.26, 2.42].flatMap((at, i): Cue[] => [[at, 'puff', 0.3, i * 2], [at, 'taiko', 0.28, [0, 3, 5, 7][i]], [at, 'horn', 0.18, [2, 5, 9, 14][i], 0.5]]), [2.44, 'blaze', 0.24], ...chord(2.44, 'strings', 0.07, [2, 5, 9], 0.8), ...run(2.8, 0.13, 'bell', 0.2, [-5, -5, -5]),
    [3.36, 'heart', 0.34], ...hit(3.72, 0.44, 'aceHeavy'), [3.74, 'blaze', 0.22], ...chord(3.72, 'horn', 0.2, [2, 9], 0.6), [4.16, 'stab', 0.15, 9], [4.3, 'stab', 0.16, 14],
    [4.5, 'heart', 0.4], [4.84, 'senDrop', 0.3, -9], [4.9, 'heart', 0.44], [5.1, 'riser', 0.24, 3, 0.3],
    // One round. He has the beat, and they are always a little late.
    ...run(5.4, 0.15, 'bass', 0.18, [2, 2, 14, 2, 5, 2, 9, 7, 2, 2, 14, 2, 5, 9, 12, 14, 2, 2, 5, 9]), ...run(5.4, 0.3, 'taiko', 0.26, [0, null, 3, 0, null, 5, 0, 3, 0, null]),
    [5.72, 'kjSwing', 0.3], [7.36, 'kjSwing', 0.34, -2], [7.62, 'kjSwing', 0.34, 2], [7.4, 'aceStep', 0.2, 3], [7.66, 'aceStep', 0.2],
    [6.02, 'aceHeavy', 0.48], [6.02, 'stab', 0.18, 5], [6.42, 'aceA', 0.44], [6.42, 'stab', 0.14, 9], ...hit(6.68, 0.4, 'aceBig'), ...chord(6.68, 'stab', 0.17, [2, 14]), [8.0, 'aceSwing', 0.24], ...hit(8.02, 0.42, 'aceHeavy'), ...chord(8.02, 'stab', 0.17, [5, 17]),
    [8.36, 'stab', 0.13, 9], [8.48, 'stab', 0.13, 12], [8.6, 'stab', 0.13, 13],
    // And there it stops.
    ...hit(8.7, 0.68, 'brickHeavy'), [8.7, 'gong', 0.24, -5], [8.74, 'counter', 0.22, -4], [8.95, 'puff', 0.3, -4],
    [9.5, 'slam', 0.36], [9.5, 'taiko', 0.54, -7], ...softer(1.4, [...[9.82, 10.02, 10.24, 10.46].flatMap((at, i): Cue[] => [[at, 'puff', 0.26 - 0.03 * i, -3 - 2 * i], [at, 'horn', 0.13 - 0.015 * i, [14, 9, 5, 2][i], 0.4]]), [10.0, 'heart', 0.3], [10.66, 'heart', 0.24],
    ...chord(10.9, 'strings', 0.045, [-10, -9], 1.4), [11.3, 'heart', 0.18], ...run(11.76, 0.17, 'stab', 0.11, [9, 9, 14]),
    // One spark.
    [12.44, 'heart', 0.24], [12.44, 'bell', 0.07, 14], [12.8, 'heart', 0.28], [12.8, 'bell', 0.07, 14], [13.14, 'puff', 0.2, 7], [13.14, 'bell', 0.1, 9]]),
    [13.28, 'riser', 0.28, 0, 0.56], [13.3, 'streak', 0.22, -4, 0.5], ...run(13.3, 0.09, 'koto', 0.2, [2, 5, 9, 14, 17, 21]),
    ...hit(13.84, 0.5, 'firebird', 'phoenix'), ...chord(13.84, 'horn', 0.28, [2, 9, 14, 17], 0.7), ...chord(13.84, 'strings', 0.09, [2, 9, 14], 0.66),
    [14.52, 'stab', 0.1, 9], [14.6, 'blaze', 0.34], ...chord(14.6, 'strings', 0.09, [-10, -3, 2], 1.1), [14.66, 'heart', 0.46], [15.02, 'heart', 0.52], [15.34, 'heart', 0.58], ...chord(15.02, 'horn', 0.18, [2, 5], 0.6),
    [15.72, 'aceSwing2', 0.32], [15.84, 'riser', 0.3, 5, 0.28], ...hit(16.12, 0.68, 'aceBig', 'splat'), ...chord(16.12, 'horn', 0.3, [2, 14], 0.6), [16.24, 'fireball', 0.42],
    [16.6, 'firebird', 0.34], ...run(16.6, 0.1, 'taiko', 0.24, [0, 3, 5, 7, 0, 3, 5, 7, 8, 10, 12, 14]), ...run(16.6, 0.16, 'stab', 0.15, [2, 5, 9, 14, 17, 21, 24, 26]), [17.26, 'streak', 0.3, 3], ...chord(17.28, 'horn', 0.22, [2, 9, 14], 0.6),
    // Where he goes for the morning it is very quiet.
    ...softer(1.5, [...chord(17.92, 'strings', 0.06, [2, 6, 9, 14], 1.25), [17.96, 'bell', 0.09, 2], [18.24, 'bell', 0.08, 6], [18.52, 'bell', 0.08, 9], [18.8, 'bell', 0.08, 14], [18.06, 'phoenix', 0.14, 3, 0.9], [19.22, 'heart', 0.3]]),
    [19.54, 'gravity', 0.36, 0, 0.36], [19.74, 'land', 0.36, -7], [19.74, 'heart', 0.5], [19.9, 'sunburst', 0.32, 0, 0.3], [19.9, 'counter', 0.16, 5],
    [20.2, 'fireball', 0.44], [20.2, 'riser', 0.36, 0, 0.78], ...run(20.2, 0.08, 'taiko', 0.26, [0, 3, 5, 7, 8, 10, 12, 14, 15, 17]), ...run(20.2, 0.16, 'stab', 0.17, [14, 13, 12, 10, 9]),
    ...hit(21, 0.56, 'slam', 'quake'), ...[21.067, 21.133].flatMap((at) => hit(at, 0.28)), [21.42, 'streak', 0.24, 5, 0.24],
    ...hit(21.66, 0.46, 'sunburst', 'gong'), [21.68, 'beam', 0.22, 0, 0.7], ...chord(21.66, 'horn', 0.24, [2, 9, 14, 18], 1), ...chord(21.7, 'strings', 0.09, [2, 9, 14, 18], 1.1),
    // Morning.
    ...softer(1.6, [...run(22.74, 0.385, 'aceStep', 0.2, [0, -2, -1]), ...chord(22.74, 'strings', 0.05, [-10, 2, 9], 1.2), ...chord(23.9, 'strings', 0.05, [-10, 2, 6], 1.15), ...run(23.0, 0.38, 'koto', 0.17, [2, 6, 9, 14]), [24.06, 'puff', 0.18, 4], [24.54, 'senOut', 0.2, 5, 0.5], [24.62, 'bell', 0.08, 18]]),
  ],

  // C minor and slow: horns the size of a mountain. Nothing for the punches but the sound of a wall.
  brick: [
    [0, 'rumble', 0.2], ...[0.06, 0.36].flatMap((at): Cue[] => [[at, 'brickC', 0.4], [at, 'crack', 0.2, -5]]), [0.76, 'brickHeavy', 0.44], [0.78, 'crack', 0.32], ...chord(0.76, 'horn', 0.24, [0], 0.7), [1.02, 'gravity', 0.26, 2],
    [1.5, 'gravity', 0.34], ...chord(1.5, 'strings', 0.08, [0, 3, 7], 0.5), [1.94, 'taiko', 0.55, -5], [1.96, 'quake', 0.3, 3],
    ...hit(2.36, 0.56, 'quake'), ...chord(2.36, 'horn', 0.32, [0, -5]), [2.92, 'taiko', 0.5, -2], [2.92, 'brickBig', 0.34], [3.34, 'taiko', 0.56, -4], [3.34, 'brickHeavy', 0.4, -2],
    ...[0, 1, 2, 3, 4, 5].map((i): Cue => [3.06 + i * 0.07, light('brick', i), 0.34]), ...chord(3.34, 'horn', 0.22, [-4, 3], 0.6),
    ...[4.42, 5.06, 5.7].flatMap((at, i): Cue[] => [[at, 'taiko', 0.5 + i * 0.07, -7], [at, 'quake', 0.2 + i * 0.06, -3], [at + 0.02, 'brickStep', 0.5]]), ...chord(4.05, 'strings', 0.05, [0, 1], 1.9), [4.1, 'heart', 0.4], [4.74, 'heart', 0.44], [5.38, 'heart', 0.5],
    [6.0, 'gravity', 0.36, 7], ...run(6.0, 0.12, 'bell', 0.07, [0, 3, 7, 10, 12, 15, 19]), ...chord(6.0, 'strings', 0.08, [3, 7, 12], 0.8), [6.1, 'riser', 0.26, 0, 0.72],
    ...[0.14, 0.4, 0.62, 0.82, 0.98, 1.12, 1.24, 1.34].flatMap((u, i): Cue[] => [[6.85 + u, 'brickHeavy', 0.36 + i * 0.02, i], [6.85 + u, 'taiko', 0.4, i], [6.85 + u, 'horn', 0.18, [0, 3, 2, 7, 5, 8, 7, 12][i], 0.14]]), ...hit(8.28, 0.5),
    [8.42, 'riser', 0.34, -3, 0.4], [8.42, 'rumble', 0.4, 5, 0.42], ...hit(8.84, 0.66, 'slam', 'quake'), ...chord(8.84, 'horn', 0.34, [0, 12], 0.7),
    [9.65, 'gravity', 0.3, -5], [9.7, 'rumble', 0.3], ...run(9.7, 0.155, 'brickB', 0.24, [0, 2, 3, 5, 7, 8, 10, 12]), ...run(9.65, 0.155, 'taiko', 0.26, [-5, -5, -3, -5, -2, -5, 0, 0]), [10.1, 'riser', 0.36, -5, 0.85], ...chord(9.65, 'strings', 0.08, [0, 6, 9], 1.3),
    ...hit(11.11, 0.5), ...chord(11.11, 'horn', 0.34, [0, 7], 0.7), [11.13, 'counter', 0.2, -5],
    [11.75, 'colossus', 0.5], ...chord(11.75, 'horn', 0.36, [-12, 0, 3], 1.5), [12.3, 'quake', 0.28, -5], ...run(11.75, 0.36, 'taiko', 0.5, [-7, -5, -7, -5]), ...chord(11.75, 'strings', 0.1, [0, 3, 7, 12], 1.5),
    [13.2, 'riser', 0.42, -7, 1.06], [13.2, 'gravity', 0.3, 5], ...run(13.2, 0.18, 'taiko', 0.36, [0, 0, 2, 2, 3, 5]), ...run(13.2, 0.18, 'strings', 0.12, [0, 1, 3, 6, 9, 12], 0.4),
    ...hit(14.3, 0.5), ...hit(14.46, 0.6), ...hit(14.62, 0.7),
    [14.76, 'quake', 0.6, -7], [14.76, 'slam', 0.5, -5], ...chord(14.76, 'horn', 0.36, [-12, 0, 7], 1.4), [15.2, 'rumble', 0.4, -3],
    ...[16.6, 17.18].map((at): Cue => [at, 'brickStep', 0.4]), ...chord(16.3, 'strings', 0.06, [0, 7], 1.3), ...run(16.4, 0.19, 'brickStep', 0.1, [9, 12, 7, 14, 10]), [17.38, 'click', 0.3, -10], [17.5, 'riser', 0.2, 0, 0.18],
  ],

  // A handful of strings, a lot of silence, and one breath of a bell.
  zip: later(1.7, 2.85, later(5.8, 1.2, [
    ...run(0, 0.3, 'koto', 0.3, [-3, 4, null, 2]), [0, 'cyclone', 0.05],
    [0.95, 'counter', 0.16], [0.95, 'koto', 0.3, 9], [1.3, 'bladeSwing', 0.1],
    [1.55, 'slice', 0.4], [1.55, 'crack', 0.3],
    ...Array.from({ length: 19 }, (_, i): Cue => [1.96 + 1.5 * (1 - (1 - i / 19) ** 2.1), 'slice', 0.16, (i % 5) * 2]), ...run(1.96, 0.105, 'koto', 0.24, [-3, 0, 2, 4, 7, 9, 7, 4, 2, 4, 7, 9, 12, 9, 14, 12]), ...run(1.96, 0.21, 'taiko', 0.32, [5, 5, 8, 5, 8, 10, 8, 12]),
    [3.62, 'shadows', 0.26], ...chord(3.62, 'strings', 0.08, [-3, 4, 11], 1), [3.62, 'taiko', 0.5],
    ...strobes(4.62), [4.62, 'cuts', 0.24, 0, 0.4],
    [5.1, 'koto', 0.26, -3], [5.56, 'koto', 0.2, 4], [5.62, 'step', 0.14, 3], [5.83, 'click', 0.24, -8], [5.84, 'counter', 0.16, 5],
    ...hit(5.96, 0.62, 'bloom'), ...chord(5.96, 'horn', 0.26, [-3, 9]), [5.98, 'cuts', 0.3],
    ...run(6.92, 0.14, 'koto', 0.24, [9, 7, 4, -3]), [7.04, 'slice', 0.3, -5], [7.48, 'riser', 0.2, 12, 0.2],
  ]), ...bout(1.78, [0.24, 0.44, 0.62, 0.84, 1.08, 1.24, 1.4, 1.68], [3, 7], 'zip', [-3, 0, 4, 7, 9], 'koto'), ...run(2.2, 0.2, 'dodge', 0.12, [3, 5, 2, 6, 4, 7]),
    [3.92, 'riser', 0.2, 9, 0.12], ...hit(4.04, 0.6, 'zipBig'), ...chord(4.04, 'horn', 0.22, [-3, 9], 0.5),
    [8.7, 'koto', 0.2, 7], [9.2, 'koto', 0.18, 9], ...run(8.75, 0.42, 'zipStep', 0.2, [-4, -2, -3])),

  // E minor, distorted sixteenths: the storm has a pulse.
  volt: later(1, 0.2, later(2, 1.9, [
    [0, 'rumble', 0.4], ...chord(0, 'strings', 0.07, [-8, -1], 1), [0.5, 'thunder', 0.26],
    [1.05, 'charge', 0.26], ...run(1.05, 0.105, 'bass', 0.16, [-8, -8, -5, -8, -1, -8]), [1.47, 'spark', 0.3, 5],
    [1.7, 'warp', 0.4], ...run(1.7, 0.085, 'taiko', 0.26, [3, 5, 8, 10]),
    ...hit(2.04, 0.58, 'zap'), [2.04, 'stab', 0.22, 4],
    [2.72, 'zap', 0.4, -3], [2.86, 'lash', 0.32], [3.06, 'zap', 0.34, 2], [3.24, 'lash', 0.3, 4], ...run(2.72, 0.105, 'bass', 0.24, [4, 4, 7, 4, 3, 4, 11]),
    ...hit(3.62, 0.56, 'voltBig'), [3.62, 'stab', 0.2, -1],
    [4.1, 'riser', 0.24, -2, 0.48], [4.6, 'dragon', 0.55], ...chord(4.6, 'horn', 0.24, [4, 11]), [4.6, 'taiko', 0.5],
    ...run(5.3, 0.075, 'bass', 0.24, [4, 7, 11, 16, 4, 7, 11, 16, 5, 9, 12, 17]), ...run(5.3, 0.15, 'taiko', 0.32, [0, 5, 0, 5, 0, 5]), ...chord(5.3, 'strings', 0.08, [4, 7, 11], 0.9),
    [6.2, 'riser', 0.34, 5, 0.36], [6.54, 'slam', 0.3, 4, 0.2],
    ...strobes(6.72), [6.72, 'zap', 0.36],
    [7.13, 'streak', 0.2, 7, 0.22], ...hit(7.36, 0.62, 'skybolt'), ...chord(7.36, 'horn', 0.24, [4, 16]), [7.6, 'thunder', 0.26, -4],
  ]), [0.4, 'skybolt', 0.44], [0.4, 'taiko', 0.5, -7], ...chord(0.4, 'horn', 0.2, [-8, 4], 0.8),
    ...bout(2.24, [0.22, 0.42, 0.66, 0.9, 1.2, 1.52], [3, 5], 'volt', [4, 7, 11, 4, 3]), ...run(2.84, 0.3, 'warp', 0.16, [2, 5, 3, 7]),
    [10.42, 'dragon', 0.2, -5, 0.8], ...chord(10.45, 'strings', 0.08, [-8, -1, 4, 11], 1.4), ...run(10.6, 0.42, 'voltStep', 0.2, [0, 2, 1]), [10.9, 'spark', 0.14, 5], [11.4, 'thunder', 0.16, -6]),

  // C major with stars in it.
  comet: later(0.9, 1.9, later(4.2, 0.75, [
    ...run(0, 0.155, 'bell', 0.16, [4, 7, 11, 14, 11, 7]), ...chord(0, 'strings', 0.06, [0, 7, 16], 0.95),
    ...hit(0.95, 0.5, 'cometHeavy'), [0.95, 'stab', 0.18, 0],
    [1.6, 'streak', 0.36], ...chord(1.6, 'strings', 0.09, [5, 9, 12, 16], 0.95), ...run(1.6, 0.118, 'bell', 0.13, [5, 9, 12, 16, 17, 16, 12, 9]), ...chord(1.6, 'horn', 0.18, [5, 12]),
    ...[0, 1, 2, 3, 4, 5, 6].flatMap((i): Cue[] => [[2.55 + i * 0.19, light('comet', i), 0.38, [0, 2, 4, 7, 9, 12, 16][i]], [2.55 + i * 0.19, 'bell', 0.24, [0, 2, 4, 7, 9, 12, 16][i]], [2.55 + i * 0.19, 'taiko', 0.26, i], [2.55 + i * 0.19, 'spark', 0.12, i]]),
    [3.9, 'starfall', 0.26],
    ...chord(4.3, 'strings', 0.1, [0, 4, 7, 11, 16], 1), [4.3, 'gather', 0.26], ...run(4.4, 0.15, 'bell', 0.1, [16, 19, 23, 24, 23, 19]),
    ...chord(5.3, 'horn', 0.26, [-4, 3]), [5.3, 'gather', 0.24, -5, 0.8], ...run(5.3, 0.2, 'taiko', 0.36, [0, 0, 3, 5]),
    [6.1, 'riser', 0.3, 2, 0.64], [6.32, 'cometSwing', 0.22], ...chord(6.1, 'strings', 0.1, [-2, 2, 5, 10], 0.64),
    ...strobes(6.76, 0.11),
    ...run(7.1, 0.07, 'bell', 0.14, [28, 24, 19, 16, 12]), ...hit(7.52, 0.56, 'newstar'), ...chord(7.52, 'horn', 0.24, [0, 7, 16]), ...chord(7.52, 'strings', 0.1, [0, 4, 7, 14], 0.85),
  ]), ...bout(0.95, [0.26, 0.5, 0.76, 1, 1.24, 1.54], [5], 'comet', [0, 4, 7, 11, 12]), ...run(0.95, 0.13, 'bell', 0.1, [12, 16, 19, 16, 23, 19, 24, 23, 19, 16, 12, 16]),
    [6.2, 'streak', 0.3, 5, 0.14], ...hit(6.36, 0.62, 'cometBig'), ...chord(6.36, 'horn', 0.24, [0, 7, 12], 0.55), ...run(6.4, 0.06, 'bell', 0.12, [12, 16, 19, 24, 28]),
    ...chord(11.05, 'strings', 0.08, [0, 7, 11, 16], 1.4), ...run(11.1, 0.16, 'bell', 0.14, [19, 16, 11, 12, 23, 24]), [11.77, 'gather', 0.14, 9, 0.2], [12.1, 'bell', 0.16, 28]),

  // A music box waltz in A minor that somebody keeps winding up.
  twine: later(2.9, 2.7, [
    [0.34, 'hammerPickup', 0.3], [0.34, 'heart', 0.4], ...run(0.4, 0.18, 'bell', 0.12, [-3, 4, 3]),
    ...[0, 1, 2, 3, 4].flatMap((i): Cue[] => [[0.95 + i * 0.13, 'tug', 0.22, i * 2], [0.95 + i * 0.13, 'koto', 0.26, [-3, 0, 3, 4, 9][i]]]), [1.6, 'cable', 0.3, 0, 0.3],
    ...chord(1.86, 'horn', 0.2, [-3, 4]), ...chord(1.86, 'strings', 0.07, [-3, 0, 4], 1.1), ...run(1.86, 0.18, 'bell', 0.2, [9, 12, 11, 9, 4, 8]), ...run(1.86, 0.18, 'koto', 0.24, [-15, -8, -8, -13, -8, -8]),
    ...run(2.96, 0.13, 'bell', 0.22, [9, 12, 16, 15, 16, 12, 9, 8, 9, 11, 12, 15]), ...[0, 1, 2, 3, 4, 5].flatMap((i): Cue[] => [[2.96 + i * 0.26, 'stab', 0.2, [-3, 4, 0, -4, -3, 3][i]], [2.96 + i * 0.26, 'crack', 0.26], [2.96 + i * 0.26, 'taiko', 0.32, i % 2 ? 5 : 0], [2.96 + i * 0.26, 'twineHeavy', 0.24]]),
    ...hit(4.52, 0.55, 'cradle'), ...run(4.6, 0.09, 'strings', 0.08, [8, 9, 10, 11, 12, 13], 0.14),
    [5.16, 'weave', 0.3], ...chord(5.16, 'strings', 0.08, [-3, 3, 9, 15], 0.96), ...run(5.16, 0.245, 'heart', 0.44, [0, 0, 2, 4]), [5.3, 'riser', 0.24, 4, 0.8],
    [6.14, 'shears', 0.5], ...hit(6.34, 0.56),
    ...chord(6.72, 'bell', 0.16, [9, 12, 16]), [6.95, 'applause', 0.22], ...run(7.1, 0.16, 'bell', 0.14, [4, 8, 9]), [7.6, 'cable', 0.24, 5],
  ], [2.96, 'tug', 0.36, 4], [3.02, 'riser', 0.2, 7, 0.16], ...hit(3.2, 0.62, 'twineBig'), ...chord(3.2, 'horn', 0.22, [-3, 4], 0.5), [3.3, 'bell', 0.16, 9],
    ...bout(3.76, [0.26, 0.48, 0.74, 1.02, 1.3, 1.6], [4, 5], 'twine', [-3, 0, 4, 9, 8], 'koto'), ...run(3.76, 0.18, 'bell', 0.16, [9, 12, 16, 12, 9, 8, 9, 12, 16, 21]),
    [10.62, 'applause', 0.26], ...run(10.7, 0.18, 'bell', 0.14, [9, 12, 11, 9, 4, 8, 9]), ...run(10.8, 0.4, 'twineStep', 0.24, [0, -2, 1]), [10.75, 'cable', 0.12, -4, 1]),

  // G minor on five notes: a koto that hunts in packs. Quiet twice, and both times that is worse than the noise.
  // Cut to the shots of render/scenes/jun.ts, which are cut to the clip they come from.
  jun: softer(0.57, [
    // hands, and what they can get hold of
    [0, 'grab', 0.4], [0.13, 'block', 0.2, -4], ...([[0.5, 'block', -2], [0.59, 'dodge', 2], [0.68, 'block', 1], [0.77, 'dodge', 5], [0.85, 'junSwing', 2], [0.93, 'block', 3], [1.01, 'dodge', 0], [1.1, 'grab', 2], [1.39, 'block', 4], [1.48, 'block', 0], [1.6, 'dodge', 3], [1.68, 'block', 5], [1.77, 'junSwing', 4], [1.85, 'block', 2], [2.05, 'block', -1], [2.18, 'dodge', 1], [2.27, 'junSwing', -3], [2.36, 'grab', 0], [2.45, 'grab', 3]] as const).flatMap(([at, sound, n], i): Cue[] => [[at, sound, 0.3, n], [at, 'koto', 0.2, [7, 10, 14, 9, 15, 14, 10, 7, 14, 15, 19, 14, 21, 19, 10, 15, 14, 9, 7][i]]]),
    ...run(0, 0.121, 'taiko', 0.2, [0, null, 7, 3, 0, 7, null, 3, 0, null, 7, 0, 3, 7, 0, null, 7, 3, 0, 5, 7]), ...run(0, 0.242, 'bass', 0.26, [-5, -5, -2, -5, 2, 3, -5, -2, 2, 5]), [0.3, 'heart', 0.3],
    ...hit(1.18, 0.46, 'junHeavy'), [1.18, 'ripple', 0.24, 3], [1.18, 'horn', 0.18, -5, 0.16], ...hit(1.94, 0.48, 'junHeavy'), [1.94, 'ripple', 0.26, 5], [1.94, 'horn', 0.2, -2, 0.16],
    // over the shoulder
    [2.52, 'junSwing', 0.42, -6], [2.54, 'riser', 0.26, 7, 0.4], [2.7, 'launch', 0.24, -3], ...run(2.54, 0.09, 'taiko', 0.26, [0, 3, 5, 7, 8]), ...hit(3, 0.5, 'land'), [3.02, 'puff', 0.24, -5], ...hit(3.24, 0.52, 'slam'), [3.24, 'bass', 0.42, -5], [3.24, 'horn', 0.24, -5, 0.3],
    // they turn around, and there is nobody
    [3.56, 'counter', 0.16, 9, 0.2], [3.56, 'heart', 0.46], [3.64, 'streak', 0.28, 5, 0.12],
    ...hit(3.81, 0.66, 'junBig', 'gong'), ...chord(3.81, 'horn', 0.3, [-5, 2, 7], 0.42), [3.81, 'bass', 0.5, -5], [3.83, 'splat', 0.28], [3.86, 'ripple', 0.3, -4],
    ...[4.26, 4.344, 4.427].flatMap((at, i): Cue[] => [...hit(at, 0.4 + i * 0.05), [at, 'stab', 0.24, [-5, 2, 7][i], 0.1]]), [4.27, 'break', 0.44, -3], [4.43, 'break', 0.36, 2], [4.51, 'gravity', 0.24, -7, 0.55], ...chord(4.51, 'strings', 0.06, [-5, -4, 2], 0.55), [4.6, 'break', 0.16, 9, 0.1], [4.76, 'break', 0.14, 12, 0.1], [4.86, 'riser', 0.24, 9, 0.24],
    ...hit(5.1, 0.6, 'slam'), [5.1, 'streak', 0.36, -4, 0.36], [5.1, 'bass', 0.42, -5], [5.46, 'land', 0.4, -5], [5.48, 'puff', 0.26, -4],
    // NO. MORE. GAMES.
    [5.68, 'heart', 0.5], ...chord(5.66, 'strings', 0.05, [-5, 2], 1.7), [5.66, 'howl', 0.12, -9], ...run(5.86, 0.15, 'koto', 0.14, [7, 10]),
    [6.17, 'taiko', 0.52, -5], [6.17, 'bass', 0.38, -5], [6.39, 'taiko', 0.54, -5], [6.39, 'bass', 0.38, -5], [6.62, 'taiko', 0.64, -7], [6.62, 'bass', 0.44, -9], [6.62, 'gong', 0.28], [6.62, 'howl', 0.14, -5, 0.5],
    [6.84, 'riser', 0.2, 12, 0.1], ...hit(6.93, 0.44, 'sunburst'), [6.93, 'charge', 0.24, 5, 0.5], [6.93, 'counter', 0.16, 7], [6.93, 'horn', 0.24, -5, 0.4], [7.2, 'heart', 0.46],
    // he gets down, and the ground knows it
    [7.4, 'gravity', 0.24, -3, 0.46], [7.5, 'riser', 0.26, 2, 0.36], ...hit(7.86, 0.62, 'quake', 'junHeavy'), ...chord(7.86, 'horn', 0.3, [-5, 7], 0.6), [7.86, 'howl', 0.26, -5], [7.88, 'ripple', 0.4, -9], [7.9, 'puff', 0.3, -6],
    ...chord(8.1, 'strings', 0.07, [-5, 2, 3], 0.62), ...run(8.42, 0.066, 'taiko', 0.24, [0, 3, 5, 7, 8]), [8.44, 'riser', 0.26, 5, 0.3],
    // he has seen it all now
    [8.76, 'streak', 0.3, 0, 0.2], ...([[9.02, 'junSwing', -2], [9.1, 'grab', 3], [9.19, 'block', 4], [9.27, 'dodge', 2], [9.44, 'block', 0], [9.52, 'dodge', 5], [9.6, 'block', 2], [9.69, 'grab', 1], [9.77, 'grab', 4], [9.86, 'block', 3], [10, 'dodge', 0], [10.1, 'block', 5], [10.45, 'dodge', 3], [10.53, 'block', -3]] as const).flatMap(([at, sound, n], i): Cue[] => [[at, sound, 0.32, n], [at, 'crack', 0.16], [at, 'koto', 0.24, [14, 15, 19, 14, 21, 19, 15, 22, 21, 19, 14, 15, 9, 10][i]]]),
    ...run(8.76, 0.105, 'taiko', 0.24, [0, 7, 3, 7, 0, 7, 3, 7, 0, 7, 3, 5, 0, 7, 3, 7, 5, 7]), ...run(8.76, 0.105, 'bass', 0.24, [-5, -5, -2, -5, 2, -5, 3, 2, -5, -5, -2, 2, 3, 2, 5, 3, 7, 5]), ...hit(9.35, 0.44, 'junHeavy'),
    // everything they have left
    [10.12, 'charge', 0.3, 9, 0.2], [10.27, 'fireball', 0.3, 5, 0.2], [10.27, 'dodge', 0.36, -5], [10.3, 'streak', 0.2, 4, 0.14], [10.56, 'riser', 0.3, 12, 0.12],
    ...hit(10.68, 0.64, 'junCut', 'claws'), [10.68, 'horn', 0.3, -5, 0.3], [10.7, 'splat', 0.34], [10.68, 'gong', 0.24, 0, 0.3], [10.8, 'claws', 0.32, -4], [10.88, 'junSwing', 0.36, -6],
    // where it hurts
    ...[0, 1, 2, 3].flatMap((i): Cue[] => [[11 + i * 0.1375, 'ripple', 0.42, i * 2 - 3, 0.2], [11 + i * 0.1375, 'junHeavy', 0.3, i], [11 + i * 0.1375, 'koto', 0.34, [7, 10, 14, 19][i]], [11 + i * 0.1375, 'taiko', 0.44, i * 2], [11.03 + i * 0.1375, 'break', 0.16, 5 + i, 0.08]]), [11.3, 'riser', 0.26, 7, 0.25],
    // the storm: red, and what was really there, ten times
    ...Array.from({ length: 10 }, (_, i): Cue[] => { const at = 11.55 + i * 0.166; return [[at, (['claws', 'junCut'] as const)[i % 2], 0.36, i % 3], [at, 'crack', 0.34], [at, 'taiko', 0.4, (i * 3) % 8], [at, 'gong', 0.12, i % 2 ? 7 : 0, 0.14], [at, 'horn', 0.18, [-5, -5, -2, -5, 2, 3, 2, 5, 7, 10][i], 0.1], [at + 0.083, (['junD', 'junA', 'junB'] as const)[i % 3], 0.32], [at + 0.083, 'splat', 0.14, i % 4]]; }).flat(),
    ...run(11.55, 0.083, 'koto', 0.18, [7, 10, 14, 15, 19, 15, 14, 10, 7, 10, 14, 19, 22, 19, 15, 14, 19, 22, 26, 27]), ...run(11.55, 0.083, 'bass', 0.22, [-5, -5, -2, -5, 2, 3, 2, -2, -5, -5, 7, 5, 3, 2, -2, 2, 3, 5, 7, 10]), [12.2, 'howl', 0.18, -3, 0.9],
    ...hit(13.21, 0.68, 'claws', 'gong'), ...chord(13.21, 'horn', 0.3, [-5, 7, 14], 0.34), [13.21, 'cuts', 0.34, 0, 0.3], [13.21, 'howl', 0.3, 2, 0.34], [13.23, 'splat', 0.34, -3], [13.555, 'dark', 0.3, 9, 0.05],
    ...hit(13.59, 0.52, 'slam'), [13.59, 'streak', 0.36, -5, 0.32], [13.66, 'puff', 0.26, -5], [13.92, 'heart', 0.5], [13.92, 'shinjiStep', 0.18, -5], [14.02, 'junSwing', 0.34, -4],
    // both palms
    ...hit(14.15, 0.68, 'junBig', 'slam'), [14.15, 'horn', 0.34, -5, 0.3], [14.15, 'bass', 0.5, -5], [14.16, 'splat', 0.36, -2], [14.18, 'ripple', 0.4, -7, 0.3], ...hit(14.42, 0.56, 'inch'), [14.42, 'streak', 0.4, -7, 0.3], [14.45, 'puff', 0.42, -8], [14.48, 'quake', 0.24, 2, 0.4],
    // one breath
    ...run(14.75, 0.045, 'koto', 0.24, [7, 9, 10, 14, 15, 19, 21, 22]), ...run(14.75, 0.09, 'gong', 0.08, [12, 14, 15, 19], 0.3), ...chord(14.72, 'strings', 0.06, [-5, 2, 7], 0.46), [14.76, 'junSwing', 0.22, 3], [14.94, 'junSwing', 0.22, 5],
    [15.17, 'howl', 0.44, 0, 0.3], [15.17, 'charge', 0.3, 7, 0.28], [15.17, 'lightson', 0.24, 5], ...run(15.18, 0.048, 'taiko', 0.24, [0, 3, 5, 7, 8]),
    // what is behind the ribs
    [15.4, 'streak', 0.36, 7, 0.06], ...hit(15.45, 0.7, 'inch', 'junBig'), ...chord(15.45, 'horn', 0.32, [-5, 2, 14], 0.3), [15.45, 'bass', 0.52, -17], [15.5, 'gravity', 0.24, 5, 0.28],
    ...[15.765, 15.81, 15.86, 15.926].flatMap((at, i): Cue[] => [[at, 'crack', 0.36], [at, 'taiko', 0.34, i * 2], [at, 'stab', 0.24, [-5, -4, -5, 2, 7][i], 0.05]]), [15.765, 'break', 0.4, 2], [15.926, 'break', 0.5, -5],
    ...hit(16.01, 0.76, 'inch', 'slam'), ...chord(16.01, 'horn', 0.34, [-5, 7, 14], 0.7), [16.01, 'howl', 0.26, -7, 0.8], [16.12, 'ripple', 0.44, -12],
    // nobody has understood yet
    ...chord(16.4, 'strings', 0.045, [-5, 2, 26], 1.6), [16.5, 'heart', 0.32], [17.02, 'heart', 0.36], [17.24, 'koto', 0.12, 19], [17.54, 'heart', 0.42], [17.66, 'riser', 0.22, 12, 0.38], [17.94, 'counter', 0.14, 14, 0.1],
    ...hit(18.05, 0.6, 'sunburst'), [18.05, 'streak', 0.3, 7, 0.3], ...[18.13, 18.17, 18.29, 18.33].flatMap((at, i): Cue[] => [[at, 'crack', 0.34], [at, 'stab', 0.24, [2, 7, 10, 14][i], 0.05]]), ...run(18.17, 0.04, 'break', 0.14, [5, 9, 2, 7, 12], 0.05), ...hit(18.29, 0.56, 'inch'), [18.36, 'riser', 0.3, 14, 0.09],
    // four characters
    ...[0, 0.17, 0.34, 0.51].flatMap((u, i): Cue[] => [...hit(18.45 + u, 0.6), [18.45 + u, 'gameover', 0.3, i * 2, 0.3], [18.45 + u, 'gong', 0.24, [0, 3, 5, 7][i], 0.4], [18.45 + u, 'horn', 0.28, [-5, -2, 0, 2][i], 0.18], [18.45 + u, 'koto', 0.3, [7, 10, 14, 19][i]]]), [18.96, 'howl', 0.2, -5, 0.8], ...chord(18.96, 'horn', 0.24, [-5, 7], 0.5), [18.96, 'quake', 0.24, 0, 0.6],
    [19.38, 'slice', 0.36, 3], ...chord(19.4, 'strings', 0.06, [-5, 2, 10], 0.5),
  ]),

  // E minor. Hardly anything while he gets up; then twice the speed of anybody's heart; then nothing, for as long as it takes to say two words; then all of it.
  // Cut to the shots of render/scenes/shinji.ts, which are cut to the clip they come from.
  shinji: softer(0.57, [
    // he gets up
    [0, 'heart', 0.5], ...chord(0, 'strings', 0.07, [4, 11], 0.92), [0.2, 'step', 0.24, -6], [0.36, 'heart', 0.5], [0.44, 'shinjiStep', 0.24, -4], [0.66, 'shinjiSwing', 0.18, -5], [0.72, 'heart', 0.56], [0.6, 'riser', 0.3, 4, 0.32],
    // enough
    ...hit(0.92, 0.6, 'aftermath', 'sunburst'), [0.92, 'enough', 0.5], ...chord(0.92, 'horn', 0.3, [4, 11, 16], 0.6), [0.92, 'bass', 0.5, 4], ...chord(0.92, 'strings', 0.1, [4, 7, 11, 16], 0.9), ...run(1.02, 0.058, 'taiko', 0.2, [0, 0, 2, 4, 4, 7, 9, 11]), [1.1, 'bolt', 0.26, 3], [1.32, 'bolt', 0.26, 7],
    [1.5, 'riser', 0.32, 9, 0.24], [1.72, 'dark', 0.36, 7, 0.14], [1.75, 'counter', 0.2, 11],
    // a line of light, again and again, and now and then a fist at the end of it
    ...([[1.9, 0], [2.03, 4], [2.78, 2], [2.91, 5], [3.28, 0], [3.41, 7], [3.8, 3], [3.94, 9], [4.87, 2], [5, 5], [10.06, 0], [10.2, 5], [11.52, 7]] as const).flatMap(([at, n]): Cue[] => [[at, 'bolt', 0.34, n], [at, 'streak', 0.18, 5 + n, 0.16]]),
    ...hit(2.08, 0.62, 'shinjiHeavy', 'splat'), [2.08, 'horn', 0.32, 4, 0.46], [2.08, 'bass', 0.5, 4], [2.1, 'gravity', 0.24, 3, 0.44], [2.58, 'streak', 0.36, -2, 0.24], [2.58, 'through', 0.28], [2.93, 'land', 0.34, -4],
    ...hit(3.01, 0.56, 'shinjiD', 'splat'), [3.01, 'horn', 0.28, 7, 0.2], [3.18, 'streak', 0.34, 0, 0.2], [3.2, 'sunburst', 0.2, 4, 0.4],
    ...hit(3.47, 0.58, 'shinjiB', 'splat'), [3.47, 'horn', 0.28, 2, 0.2], [3.66, 'streak', 0.34, 2, 0.2], [3.68, 'sunburst', 0.2, 7, 0.4],
    [4.09, 'lightson', 0.3, 5], ...hit(4.12, 0.66, 'slam', 'shinjiHeavy'), ...chord(4.12, 'horn', 0.3, [4, 11], 0.3), ...hit(4.32, 0.5, 'sunburst', 'splat'), [4.32, 'bass', 0.5, -8], [4.64, 'land', 0.44, -6], [4.66, 'splat', 0.24, -3],
    ...run(2.08, 0.116, 'taiko', 0.2, [0, null, 4, 0, null, 0, 4, 7, 0, null, 4, 7, 0, null, 4, 7, 4, 0, null, 0, 4, 0, null, 7, 4, 7]), ...run(2.08, 0.232, 'bass', 0.24, [4, 4, 7, 2, 4, 9, 7, 4, 11, 9, 7, 2, 4]), ...run(2.545, 0.464, 'stab', 0.13, [16, 19, 14, 21, 23]),
    // nobody is ever there
    ...Array.from({ length: 6 }, (_, i): Cue[] => { const at = 5.09 + i * 0.208; return [[at + 0.06, 'dodge', 0.3, i % 3], [at + 0.11, i < 5 ? 'late' : 'click', 0.28, i % 4], [at + 0.11, 'bolt', 0.15, [7, 4, 9, 2, 11, 7][i], 0.14], [at, 'stab', 0.17, [16, 19, 18, 23, 21, 26][i]]]; }).flat(),
    ...run(5.09, 0.104, 'taiko', 0.18, [0, 7, 4, 7, 0, 7, 4, 7, 0, 4, 7, 9]), ...run(5.09, 0.208, 'bass', 0.26, [4, 4, 2, 4, 7, 9]),
    // the only one that lands, and what he thinks of it
    [6.34, 'shinjiC', 0.5], [6.34, 'counter', 0.22, 11], ...hit(6.47, 0.5, 'gong'), [6.47, 'horn', 0.32, 4, 0.2], [6.6, 'gameover', 0.26, 5, 0.2], [6.66, 'aftermath', 0.36, -3, 0.4], [6.66, 'charge', 0.3, 4, 0.3], [6.66, 'riser', 0.32, 9, 0.3], [6.96, 'bolt', 0.4, 9], [6.96, 'streak', 0.3, 7, 0.2],
    // a blow, a word, a light
    ...[0, 0.29, 0.5, 0.75, 1, 1.25, 1.46, 2, 2.25].flatMap((u, i): Cue[] => {
      const at = 7.14 + u, next = 7.14 + [0.29, 0.5, 0.75, 1, 1.25, 1.46, 2, 2.25, 2.59][i];
      return [...hit(at, i === 6 ? 0.56 : 0.42, i % 2 ? 'shinjiHeavy' : light('shinji', i >> 1)), [at, 'horn', 0.24, [4, 2, 0, 7, 4, 9, 4, 11, 14][i], 0.2], [at + 0.02, 'splat', 0.2], [next - 0.15, 'bolt', 0.28, (i * 5) % 12, 0.14], [next - 0.075, 'gameover', 0.26, [0, 2, 3, 5, 7, 8, 10, 12, 14][i], 0.14], [next - 0.075, 'slice', 0.24, i % 5], [next - 0.075, 'stab', 0.22, [16, 14, 12, 19, 16, 21, 19, 23, 26][i]]];
    }), ...run(7.14, 0.125, 'taiko', 0.16, [7, 4, 0, 7, 4, 0, 7, 4, 7, 0, 7, 4, null, null, 0, 4, 7, 4, 9, 7, 11]), ...run(7.14, 0.25, 'bass', 0.26, [4, 4, 2, 0, 7, 4, 4, 9, 11, 14]),
    // up
    [9.73, 'dodge', 0.3, -3], ...hit(9.8, 0.64, 'shinjiHeavy', 'splat'), ...chord(9.8, 'horn', 0.3, [2, 9, 14], 0.3), [9.8, 'gong', 0.3, 2, 0.4], [9.88, 'launch', 0.34], [9.9, 'strings', 0.12, 28, 0.36],
    // one fist
    [10.26, 'enough', 0.3, -2, 0.3], ...chord(10.26, 'horn', 0.32, [4, 5, 11], 0.24), [10.26, 'riser', 0.4, 9, 0.24], [10.26, 'charge', 0.3, 7, 0.24], ...run(10.26, 0.048, 'taiko', 0.24, [0, 2, 4, 5, 7]),
    [10.5, 'streak', 0.46, -7, 0.24], [10.5, 'fireball', 0.4, -4, 0.24], [10.72, 'dark', 0.4, 9, 0.05], ...hit(10.77, 0.72, 'slam', 'splat', 'shinjiBig'), ...chord(10.77, 'horn', 0.34, [4, -8], 0.3), [10.84, 'break', 0.32, -5],
    [11.05, 'onePunch', 0.5, 0, 0.6], ...hit(11.12, 0.6, 'sunburst'), [11.12, 'bass', 0.5, -8], [11.22, 'shinjiSwing', 0.3, -4], [11.3, 'puff', 0.3, -4],
    // from above
    [11.43, 'streak', 0.3, -3, 0.2], ...hit(11.63, 0.64, 'shinjiHeavy', 'splat'), [11.63, 'horn', 0.3, 2, 0.26], [11.72, 'splat', 0.3, -4], [11.905, 'gong', 0.36, -5, 0.4], [11.98, 'ripple', 0.44, -5], [11.98, 'puff', 0.3, -6],
    // they have understood
    [12.22, 'heart', 0.6], [12.24, 'strings', 0.12, 29, 0.3], [12.33, 'riser', 0.36, 12, 0.22], [12.36, 'bolt', 0.36, -7], [12.44, 'heart', 0.6],
    ...hit(12.55, 0.74, 'slam', 'splat', 'shinjiBig'), ...chord(12.55, 'horn', 0.34, [4, -8, 5], 0.5), [12.55, 'bass', 0.56, -8], [12.6, 'break', 0.4, -7], [12.68, 'splat', 0.34, -3],
    ...Array.from({ length: 5 }, (_, i): Cue[] => [...hit(13.08 + i / 18, 0.46 + i * 0.04), [13.08 + i / 18, 'stab', 0.26, [4, 5, 4, 5, 4][i]]]).flat(),
    // what is under it
    [13.33, 'gravity', 0.34, -4, 1.3], [13.33, 'gong', 0.36, -8, 1.3], ...chord(13.33, 'strings', 0.07, [4, 5, 11], 1.3), ...run(13.43, 0.14, 'break', 0.13, [7, 10, 5, 12, 9, 14], 0.12), [13.38, 'heart', 0.5], [13.76, 'heart', 0.5], [14.1, 'heart', 0.56],
    ...[14.37, 14.49, 14.62].flatMap((at, i): Cue[] => [[at, 'break', 0.4 + 0.05 * i, i * 2 - 4], [at, 'taiko', 0.5, i * 3], [at, 'crack', 0.34]]), [14.3, 'riser', 0.44, 0, 0.48],
    ...hit(14.78, 0.66, 'sunburst', 'splat'), ...chord(14.78, 'horn', 0.32, [4, 11], 0.6),
    // the dust comes down
    [14.9, 'puff', 0.4, -7], [15.08, 'puff', 0.26, -3], ...chord(14.95, 'strings', 0.06, [4, 11, 16], 0.95), [15.2, 'shinjiStep', 0.26, -3], [15.4, 'heart', 0.36], [15.72, 'heart', 0.32],
    // they have not landed yet
    [15.86, 'streak', 0.36, -6, 0.5], ...hit(16.38, 0.5, 'splat'), [16.38, 'quake', 0.32, 3, 0.4], [16.38, 'land', 0.5, -7], [16.42, 'streak', 0.24, -2, 0.5],
    // two words
    [17, 'lightson', 0.24, -2], ...chord(17, 'strings', 0.05, [16, 23], 0.9), [17.12, 'heart', 0.46], [17.5, 'heart', 0.5], [17.62, 'lightson', 0.4, 5], [17.62, 'counter', 0.24, 4], [17.72, 'riser', 0.3, 12, 0.22], [17.86, 'heart', 0.56],
    // eleven of them, and nobody is there
    ...Array.from({ length: 11 }, (_, i): Cue[] => { const at = 17.95 + 0.72 * (1 - (1 - i / 11) ** 1.35); return [[at, 'late', 0.44, i % 5], [at, 'crack', 0.4], [at, i % 2 ? 'taiko' : 'shinjiHeavy', 0.4, i >> 1], [at, 'stab', 0.24, [4, 7, 4, 9, 7, 11, 9, 14, 11, 16, 19][i]], [at, 'splat', 0.18, i]]; }).flat(), ...run(17.95, 0.1, 'bass', 0.3, [4, 4, 7, 4, 9, 7, 11, 14]),
    // and he has somewhere to be
    ...hit(18.75, 0.76, 'aftermath', 'slam'), ...chord(18.75, 'horn', 0.34, [4, 11, 16], 0.9), ...chord(18.75, 'strings', 0.11, [16, 19, 23, 28], 1), [18.75, 'bass', 0.56, -8], [18.78, 'quake', 0.4, -3], [18.95, 'shinjiStep', 0.36], [19.1, 'bolt', 0.24, -5], [19.3, 'shinjiStep', 0.3, -1], [19.16, 'riser', 0.2, 12, 0.2],
  ]),
  // D minor, and every weapon has its own instrument. Only heard until arsen.mp3 has arrived.
  arsen: softer(0.6, [
    ...chord(0.1, 'strings', 0.06, [2, 9, 14], 1.7), [0.55, 'arsenStep', 0.3], [1.0, 'arsenStep', 0.3, -2], [1.36, 'counter', 0.2, 2], ...hit(1.4, 0.4, 'arsenA'),
    // longsword
    ...bout(1.96, [0.24, 0.5, 0.78], [2], 'arsen', [2, 9, 5, 0]), [3, 'charge', 0.3, 0, 0.3], [3.3, 'streak', 0.4, -3, 0.2], ...hit(3.36, 0.66, 'arsenBig', 'splat'), ...chord(3.36, 'horn', 0.3, [2, 9], 0.45),
    // daggers
    ...hit(3.92, 0.4, 'arsenB'), [3.92, 'counter', 0.18, 9], ...bout(4.48, [0.14, 0.28, 0.42, 0.56], [3], 'arsen', [9, 14, 12, 17], 'koto'), [5.4, 'arsenSwing', 0.36, 3], ...hit(5.5, 0.46, 'arsenB', 'splat'), [5.8, 'warp', 0.3, 5], ...hit(6.12, 0.6, 'arsenHeavy', 'slice'), ...chord(6.12, 'horn', 0.26, [5, 12], 0.4),
    // chain sticks
    ...hit(6.6, 0.4, 'arsenD'), [6.6, 'counter', 0.18, 5], [7.2, 'lash', 0.4], [7.4, 'zap', 0.36], [7.5, 'arsenSwing2', 0.44], [7.66, 'arsenSwing2', 0.4, 5], ...hit(7.9, 0.7, 'arsenBig', 'skybolt'), ...chord(7.9, 'horn', 0.32, [2, 9, 14], 0.8), [8.1, 'thunder', 0.4, -3, 1], ...run(8.1, 0.12, 'zap', 0.14, [0, 5, 3, 7, 2, 9, 5, 0], 0.12),
    // motorbike
    ...hit(9.25, 0.4, 'arsenD'), [9.25, 'gravity', 0.36, 7, 0.45], [9.73, 'launch', 0.4, -4, 0.5], ...run(9.73, 0.1, 'bass', 0.26, [2, 2, 5, 2, 7, 5]), [10.1, 'heart', 0.5], ...hit(10.36, 0.7, 'arsenHeavy', 'slam'), [10.36, 'break', 0.36, -4], ...chord(10.62, 'horn', 0.3, [5, 12, 17], 0.8), [10.7, 'streak', 0.3, 4, 0.5],
    // long gun
    ...hit(11.67, 0.4, 'click', 'arsenC'), [12.24, 'charge', 0.36, -5, 0.6], [12.3, 'gather', 0.3, -5, 0.6], [12.88, 'riser', 0.4, 9, 0.46], [12.9, 'heart', 0.5], [13.16, 'heart', 0.5], ...hit(13.4, 0.76, 'gun', 'beam', 'arsenBig'), ...chord(13.4, 'horn', 0.34, [2, -10, 9], 0.6), [14.06, 'puff', 0.36, -5], [14.4, 'land', 0.4, -4],
    // scythe
    ...hit(14.58, 0.4, 'arsenA'), [14.58, 'counter', 0.18, -3], ...bout(15.15, [0.3, 0.62, 0.92], [2], 'arsen', [2, 5, 3, 8]), [16.3, 'gong', 0.4, -5, 0.4], [16.3, 'dark', 0.3, 0, 0.3], ...hit(16.64, 0.72, 'arsenBig', 'slice', 'splat'), ...chord(16.64, 'horn', 0.3, [3, 10], 0.6),
    // katana
    [17.4, 'arsenSwing', 0.36, -4], [17.5, 'lightson', 0.3, 5], [17.5, 'bell', 0.24, 2], [18.16, 'click', 0.5, 4], [18.2, 'arsenSwing', 0.4, 5], ...run(18.54, 0.09, 'slice', 0.36, [0, 4, 7, 2, 9, 5, 12]), [19.3, 'heart', 0.4], [19.7, 'heart', 0.44], [20.14, 'click', 0.6, 9], ...hit(20.18, 0.7, 'cuts', 'splat', 'arsenHeavy'), ...chord(20.18, 'horn', 0.3, [2, 9, 14], 0.4),
    // greatsword
    [20.62, 'streak', 0.36, -7, 0.24], ...hit(20.8, 0.7, 'slam', 'quake'), [21.4, 'charge', 0.4, -7, 0.7], [21.4, 'riser', 0.36, -3, 0.7], ...hit(22.1, 0.5, 'blaze'), ...chord(22.12, 'strings', 0.09, [14, 17, 21], 0.7), [22.54, 'heart', 0.6], ...hit(22.9, 0.7, 'fireball', 'arsenBig'), [22.95, 'phoenix', 0.4, -4, 0.6], ...strobes(23.56), ...run(23.8, 0.075, 'arsenA', 0.34, [0, 2, 3, 5, 7, 8, 10, 12]), ...hit(24.42, 0.8, 'sunburst', 'slam', 'quake'), ...chord(24.42, 'horn', 0.34, [2, 9, 14, -10], 0.9),
    // everything he owns comes back down
    ...[25.35, 25.5, 25.62, 25.74, 25.84].flatMap((at, i): Cue[] => [[at, 'arsenC', 0.32, i * 2 - 4], [at, 'land', 0.3, i]]), [25.94, 'puff', 0.3, 4], [25.94, 'arsenStep', 0.4, 4], ...chord(26.04, 'strings', 0.06, [2, 9, 14, 17], 1), [26.06, 'bell', 0.2, 14], [26.3, 'arsenC', 0.2, 5],
  ]),
};

/** Who has a recording instead of a score: the second it starts, the second our own cues take over again, and the second it ends if that is later. Until the file has loaded, the score plays. */
export const RECORDED: Record<string, [from: number, until: number, end?: number]> = { arsen: [0, 25.9, 27.1], jun: [0.2, 19.38, 19.9], shinji: [0, 17] };
/** What to play under a cutscene. A recording replaces everything it covers; the catch before it and what comes after it stay. */
export const scoreOf = (id: string, recording: boolean): Cue[] => {
  if (!recording || !RECORDED[id]) return SCORES[id];
  const [from, until, end = until] = RECORDED[id], ours = SCORES[id].filter(([at]) => at < from || at >= until);
  const lead = ours.map((cue): Cue => cue[0] >= 0 && cue[0] < from ? [cue[0], cue[1], cue[2], cue[3], Math.min(cue[4] ?? Infinity, from - cue[0])] : cue); // what leads into it makes room for it
  return [...lead, [from, 'clip', 0.5 / 0.45, 0, end - from]]; // as loud as KJ's
};

/** The catch before it, timed to render/catches.ts: the same, but it counts frames and ends where the music begins. */
const CATCHES: Record<string, Cue[]> = {
  kj: [...hit(3, 0.6, 'kjHeavy', 'splat'), [3, 'bass', 0.5, -5], [4, 'break', 0.3, -4], ...run(27, 5, 'click', 0.1, [-14, -12]), [33, 'riser', 0.3, 9, 0.27]],
  ace: [[1, 'grab', 0.4], [2, 'aceSwing', 0.3, -3], ...hit(7, 0.58, 'aceHeavy', 'splat'), [9, 'puff', 0.3], [18, 'blaze', 0.3, 0, 0.5], [30, 'fireball', 0.44, -3, 0.34], [30, 'riser', 0.24, 5, 0.2], [40, 'puff', 0.34, -7]],
  brick: [[1, 'gravity', 0.36, 5, 0.3], [1, 'heart', 0.4], [10, 'riser', 0.28, 5, 0.17], ...hit(21, 0.66, 'slam', 'quake'), [21, 'bass', 0.5, -7], [23, 'break', 0.3, -5], [35, 'gravity', 0.4, -3, 0.32], [50, 'taiko', 0.44, 5], [50, 'counter', 0.14, 3]],
  zip: [[3, 'zipSwing', 0.3], [4, 'slice', 0.44], ...run(9, 2, 'slice', 0.07, [7, 9, 12, 14, 16, 19, 21, 24, 26], 3), [26, 'click', 0.34, -5], ...hit(29, 0.6, 'cuts', 'splat'), [29, 'koto', 0.3, -3], [42, 'heart', 0.44], [48, 'counter', 0.14, 5], [50, 'heart', 0.5]],
  volt: [[1, 'lash', 0.44], [1, 'crack', 0.4], [2, 'charge', 0.3, 0, 0.42], [6, 'zap', 0.26, -4], [14, 'spark', 0.3, 5], [20, 'spark', 0.3, 9], ...hit(28, 0.64, 'skybolt'), [28, 'thunder', 0.34, 3], [35, 'streak', 0.36, 7, 0.28], [36, 'riser', 0.24, 7, 0.24]],
  comet: [[1, 'streak', 0.3, 5, 0.1], ...hit(3, 0.58, 'cometHeavy'), ...run(5, 3, 'bell', 0.16, [4, 7, 11, 16]), [16, 'gather', 0.3, 7, 0.14], ...hit(25, 0.5, 'launch'), [34, 'riser', 0.3, 9, 0.18], [34, 'streak', 0.26, 0, 0.3], [45, 'newstar', 0.2, 5, 0.3]],
  twine: [[1, 'cable', 0.36, 5, 0.2], ...hit(1, 0.4), [1, 'stuck', 0.3], ...[10, 16, 22, 29].flatMap((fr, i): Cue[] => [[fr, 'tug', 0.3, i * 2], [fr + 1, 'bell', 0.2, [9, 12, 16, 15][i]], [fr + 1, 'koto', 0.24, [-3, 0, 4, 3][i]]]), [35, 'bell', 0.2, 9], [36, 'click', 0.4, 3], [38, 'junSwing', 0.3, -7], [45, 'land', 0.4, -5], [48, 'lightson', 0.24, -7]],
  jun: [[1, 'grab', 0.4], ...run(4, 2, 'step', 0.3, [0, 3, -2, 5, 1, 7]), ...run(4, 2, 'koto', 0.2, [-5, 2, 3, 7, 9, 10]), [4, 'pack', 0.16, -3, 0.3], [23, 'junSwing', 0.2], ...hit(25, 0.68, 'junHeavy', 'gong'), [25, 'bass', 0.5, -5], [26, 'ripple', 0.4, -5], ...run(36, 2.2, 'junSwing', 0.26, [-5, -3, 0, 2, 4])],
  sen: [[1, 'senCut', 0.5], ...hit(2, 0.5, 'splat'), [8, 'heart', 0.3], [17, 'senSheath', 0.3, 7, 10], [26, 'senClick', 0.6], [32, 'senStep', 0.34, -5], [33, 'koto', 0.24, -12], [35, 'senTide', 0.5], ...chord(36, 'strings', 0.045, [-24, -17], 22)],
  // Their guard flies open; up to twelve; and a hand that goes all the way round, ticking.
  vesper: [[1, 'vesperChime', 0.3, -12], ...hit(2, 0.5, 'vesperOpen', 'vesperHeavy'), [12, 'vesperDraw', 0.3, 5], [22, 'vesperToll', 0.3, 12], [26, 'heart', 0.4], ...run(35, 2, 'vesperA', 0.18, [12, 11, 10, 9, 8, 7, 6, 5, 4, 3, 2, 0]), [34, 'riser', 0.16, -3, 0.4]],
  arsen: [[1, 'arsenSwing2', 0.4], ...hit(4, 0.62, 'arsenHeavy', 'splat'), ...run(14, 4, 'arsenA', 0.26, [-5, -2, 0, 3, 5]), ...run(15, 4, 'arsenC', 0.24, [0, -3, 2, -5, 4]), [36, 'riser', 0.26, 5, 0.25], [40, 'arsenSwing', 0.3, -5]],
  shinji: [[1, 'bolt', 0.3, 0, 0.1], ...hit(2, 0.58, 'shinjiHeavy', 'splat'), ...run(10, 3, 'bolt', 0.34, [0, 4, 7, 9, 12], 7), ...run(10, 3, 'dodge', 0.24, [0, 1, 2, 3, 4]), [24, 'counter', 0.12, 11], ...hit(27, 0.62, 'splat'), ...run(27, 1.7, 'late', 0.34, [0, 2, 1, 4, 3, 5, 7]), ...run(28.7, 1.7, 'taiko', 0.3, [2, 4, 0, 5, 3]), [38, 'bolt', 0.46, -4], [39, 'riser', 0.26, 9, 0.2], [49, 'lightson', 0.3, 5]],
};
for (const { id, moves } of ROSTER) SCORES[id].unshift(...CATCHES[id].map(([fr, sound, gain, semis, len]): Cue => [(fr - 1 - moves.ult2.lead!) / 60, sound, gain * (id === 'kj' ? 0.45 : 1), semis, len && len > 2 ? len / 60 : len]));

/** The act takes 1.33 seconds, then a dark breath, and at 1.43 the poster lands (render/finish.ts). `home` is the chord of their own music, `tune` what their own instrument makes of it. */
const win = (home: number[], big: SoundName[], [lead, step, gain, tune]: [SoundName, number, number, (number | null)[]], act: Cue[], after: Cue[] = []): Cue[] => {
  const close = 1.43 + step * (tune.length + 1);
  return [
    ...act, [0.8, 'riser', 0.2, 2, 0.5], ...hit(1.43, 0.62, ...big), ...chord(1.43, 'horn', 0.26, home), ...chord(1.43, 'strings', 0.07, home.map((n) => n + 12), 1.2),
    ...run(1.43 + step, step, lead, gain, tune), ...run(1.43 + step, step * 2, 'bass', 0.2, tune.filter((_, i) => i % 2 === 0).map((_, i) => home[i % home.length] - (i % 4 === 3 ? 12 : 0))), ...run(1.43 + step * 2, step * 4, 'taiko', 0.3, [0, 5, 0, 7].slice(0, Math.floor(tune.length / 4))),
    [close, 'taiko', 0.44, -5], ...chord(close, 'horn', 0.18, home.slice(0, 2), 1.2), ...chord(close, 'strings', 0.08, [...home, home[0] + 12], 1.5), ...after,
  ];
};
/** Under the victory screen: a little of what they do there, and a fanfare in the key of their ultimate. */
const WINS: Record<string, Cue[]> = {
  ace: win([2, 9], ['aceBig', 'fireball'], ['stab', 0.12, 0.2, [14, null, 14, 17, null, 14, 21, null, 19, 17, null, 14]], [[0, 'blaze', 0.12, 5, 0.75], [0.02, 'heart', 0.3], [0.5, 'heart', 0.34], [0.8, 'puff', 0.5], [0.84, 'counter', 0.1, -3]]),
  brick: win([0, 7], ['brickBig', 'quake'], ['horn', 0.3, 0.2, [0, null, 3, null, 7]], [[0.2, 'brickSwing', 0.3, -4], [0.47, 'brickHeavy', 0.6], [0.47, 'quake', 0.34, 3], [0.47, 'taiko', 0.5, -7], [1.1, 'brickStep', 0.34]], [[2.03, 'brickB', 0.3], [2.63, 'brickB', 0.34, -2], [3.23, 'slam', 0.3, -4]]),
  zip: win([-3, 4], ['cuts', 'zipHeavy'], ['koto', 0.14, 0.3, [9, null, 12, 9, 7, null, 4, null, 2, 4, null]], [...run(0, 0.045, 'zipStep', 0.22, [7, 5, 6, 4, 5, 3, 4, 2]), [0.05, 'shadows', 0.2, 3, 0.4], [0.4, 'koto', 0.24, -3], [0.76, 'koto', 0.2, 4], [0.77, 'zipSwing', 0.2, -5]]),
  volt: win([4, 11], ['thunder', 'voltBig'], ['stab', 0.105, 0.19, [16, 16, null, 19, 16, null, 23, null, 22, 19, null, 16, 14, null]], [[0, 'charge', 0.24, 0, 0.66], [0.7, 'skybolt', 0.44], [0.72, 'zap', 0.3], [0.86, 'zap', 0.24, 4], [1.0, 'spark', 0.24, 2], [1.12, 'zap', 0.2, 7]], [[3.6, 'thunder', 0.12, -7]]),
  comet: win([0, 7], ['newstar', 'cometHeavy'], ['bell', 0.115, 0.22, [4, 7, 11, 12, null, 11, 14, 16, null, 19, 16, 19, 24]], [[0, 'streak', 0.3, 5, 0.6], ...run(0.63, 0.06, 'bell', 0.2, [16, 19, 23, 28]), [0.63, 'cometA', 0.3, 5], ...chord(0.63, 'strings', 0.05, [12, 16], 0.6)]),
  twine: win([-3, 4], ['twineBig', 'cradle'], ['bell', 0.15, 0.2, [9, 12, 11, 9, 4, 8, 9, null, 12]], [[0.1, 'weave', 0.26, 3], [0.1, 'cable', 0.24, 5, 0.3], ...run(0.2, 0.17, 'koto', 0.2, [-3, 4, 0, 4]), [0.55, 'applause', 0.34, 0, 0.78], [0.7, 'tug', 0.2, -3]], [[1.6, 'applause', 0.36], [2.9, 'applause', 0.24]]),
  kj: win([-3, 4], ['kjHeavy', 'gong'], ['bass', 0.13, 0.34, [-3, -3, null, 0, -3, null, 4, 2, null, -3, 0, null]], [[0.02, 'heart', 0.4], [0.3, 'break', 0.24, 5, 0.16], [0.53, 'break', 0.3, 2, 0.2], [0.8, 'kjStep', 0.4], [1.02, 'heart', 0.46]], [[2.21, 'stab', 0.2, -3], [2.99, 'stab', 0.2, 4]]),
  jun: win([-5, 2], ['junBig', 'gong'], ['koto', 0.13, 0.3, [7, null, 10, 9, 7, null, 2, null, 3, 2, -2, null, -5]], [[0, 'pack', 0.14, -2, 0.5], ...run(0.3, 0.117, 'poof', 0.26, [0, 2, -2, 3]), [0.8, 'junCut', 0.4], [0.82, 'koto', 0.24, -5]], [[1.9, 'howl', 0.26]]),
  shinji: win([4, 11], ['shinjiBig', 'bolt'], ['stab', 0.09, 0.18, [16, null, 16, 19, 21, null, 23, 21, 19, null, 16, null, 14, 16, null, 28]], [[0, 'heart', 0.3], [0.13, 'shinjiDash', 0.44], [0.16, 'streak', 0.3, 7, 0.24], [0.45, 'shinjiStep', 0.2], [0.85, 'bolt', 0.2, 7], [0.9, 'land', 0.34, -2], [1.0, 'land', 0.3], [1.1, 'bolt', 0.16, 11]]),
  arsen: win([2, 9], ['arsenBig', 'slam'], ['stab', 0.13, 0.19, [2, null, 9, 14, null, 12, 9, null, 17, 16, null]], [[0.03, 'arsenSwing', 0.3], [0.05, 'bladePickup', 0.22, 5], [0.26, 'arsenSwing', 0.3, 3], [0.28, 'bladePickup', 0.22, 2], [0.49, 'arsenSwing', 0.3, -3], [0.51, 'bladePickup', 0.22, 7], [0.72, 'hammerPickup', 0.34, -3], [0.84, 'arsenHeavy', 0.44]]),
  // The bell does it alone, and everybody goes home.
  vesper: [
    [0, 'vesperStep', 0.3], [0.26, 'vesperStep', 0.3, -2], [0.5, 'vesperC', 0.36, -4], [0.62, 'vesperRope', 0.2, -5, 0.3], [0.96, 'vesperSwing2', 0.3, -4], [1.1, 'riser', 0.16, -5, 0.32],
    [1.43, 'vesperToll', 0.6], [1.43, 'taiko', 0.46, -7], ...chord(1.45, 'strings', 0.1, [-7, 0, 5], 2.8), ...run(1.95, 0.24, 'vesperChime', 0.2, [-7, null, 0, -2, -4, null, -7, null, -12]), [2.6, 'vesperToll', 0.24, 0],
    [3.5, 'vesperShut', 0.24], ...chord(3.6, 'strings', 0.07, [-7, 0, 3, 8], 1.6), [4.0, 'vesperToll', 0.14],
  ],
  // No fanfare: a gong, water, and a few strings.
  sen: [
    [0, 'senDrop', 0.4], [0.17, 'senSwing', 0.34], [0.27, 'senDrop', 0.3, 5], [0.57, 'senDrop', 0.34, -3], [0.74, 'koto', 0.2, 0], [0.97, 'senOut', 0.34, 0, 0.36],
    [1.43, 'gong', 0.4], [1.43, 'senBig', 0.4], [1.43, 'taiko', 0.44, -7], ...chord(1.45, 'strings', 0.1, [-12, 0, 7], 2.6), [1.5, 'senTide', 0.24, -3],
    ...run(1.9, 0.3, 'koto', 0.32, [12, 8, 7, null, 1, 0]), [2.3, 'senDrop', 0.24, 4], [3.0, 'senDrop', 0.2, 9], [3.7, 'bell', 0.1, 0], [3.75, 'senOut', 0.3, -2],
  ],
};
for (const id in WINS) SCORES[`win ${id}`] = WINS[id];
