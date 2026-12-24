// The music and noises under each ultimate's cutscene, timed to its shots in render/scenes, and of the catch before it. Notes are recordings from synth.ts played at another pitch.
import { ROSTER } from '../sim/characters';
import { SCENE } from '../sim/characters/kj';
import type { SoundName } from './synth';

/** [second, sound, loudness, semitones up, cut off after]. 'clip' is a recording of their own. */
export type Cue = [at: number, sound: SoundName | 'clip', gain: number, semis?: number, len?: number];

type Id = 'ace' | 'brick' | 'zip' | 'volt' | 'comet' | 'twine' | 'jun' | 'shinji';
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
/** So much happens in this one that it would drown out the others. */
const softer = (k: number, cues: Cue[]): Cue[] => cues.map(([at, sound, gain, ...rest]) => [at, sound, gain * k, ...rest]);

// Roots: taiko and horn C2, bass C3, strings, koto and stab C4, bell C5.
export const SCORES: Record<string, Cue[]> = {
  kj: [[0, 'clip', 0.5], [(SCENE - 1) / 60 - 3.7, 'finale', 0.5]],

  // D minor, taiko and brass: a fire that goes out, and does not stay out.
  ace: later(1.7, 3.35, [
    [0, 'heart', 0.4], ...chord(0, 'strings', 0.05, [-10, -3], 1.7), [0.6, 'puff', 0.3], [0.66, 'blaze', 0.22],
    ...chord(0.95, 'horn', 0.24, [2, 9]), [1.0, 'counter', 0.12], [1.35, 'heart', 0.5],
    ...hit(1.75, 0.55, 'aceHeavy'), [1.8, 'puff', 0.3],
    [2.45, 'riser', 0.26, 0, 0.78], ...run(2.45, 0.1, 'taiko', 0.26, [5, 3, 5, 3, 7, 5, 8, 10]), ...chord(2.45, 'strings', 0.09, [2, 5, 9], 0.8),
    ...[0, 1, 2, 3, 4].flatMap((i): Cue[] => [[3.25 + i * 0.2, 'crack', 0.36], [3.25 + i * 0.2, 'aceHeavy', 0.32], [3.25 + i * 0.2, 'stab', 0.24, [2, 5, 7, 9, 14][i]]]), ...run(3.25, 0.1, 'bass', 0.2, [2, 2, 5, 2, 7, 2, 9, 7, 12, 9]), ...run(3.25, 0.1, 'taiko', 0.2, [0, 7, 3, 7, 0, 7, 3, 7, 0, 3]),
    [4.25, 'firebird', 0.34], ...chord(4.25, 'horn', 0.24, [2, 9, 17]), ...chord(4.25, 'strings', 0.09, [2, 9, 14, 17], 1), ...run(4.25, 0.2, 'taiko', 0.3, [0, 0, 3, 0, 3]),
    [5.25, 'riser', 0.32, 2, 0.72], [5.25, 'streak', 0.24, -5], ...run(5.25, 0.09, 'taiko', 0.24, [0, 3, 5, 7, 8, 10, 12, 14]), ...run(5.25, 0.18, 'stab', 0.17, [9, 10, 12, 14]),
    [5.97, 'fireball', 0.42], [6.02, 'heart', 0.5], [6.28, 'heart', 0.6],
    ...hit(6.54, 0.62, 'sunburst'), ...chord(6.54, 'horn', 0.3, [2, 14]),
    ...chord(7.21, 'strings', 0.06, [2, 9, 17], 0.8), [7.21, 'heart', 0.36], [7.83, 'counter', 0.1], [7.95, 'riser', 0.26, 9, 0.36],
  ],
    ...[0.26, 0.5, 0.76, 1.04, 1.34, 1.72, 2.06].flatMap((u, i): Cue[] => [[1.75 + u, i === 4 || i === 6 ? 'aceHeavy' : light('ace', i), 0.46], [1.75 + u, 'taiko', 0.34, [0, 3, 5, 0, -5, 5, -7][i]], [1.75 + u, 'stab', 0.16, [2, 5, 9, 7, 14, 12, 2][i]]]),
    ...run(1.75, 0.13, 'bass', 0.18, [2, 2, 5, 2, 7, 2, 9, 7, 2, 2, 5, 2, 7, 9, 12, 14, 2, 2, 5]), ...chord(1.75, 'horn', 0.16, [2, 9], 0.7),
    [4.25, 'riser', 0.22, 7, 0.16], ...hit(4.41, 0.66, 'aceBig'), ...chord(4.41, 'horn', 0.26, [2, 9, 14], 0.6), [4.45, 'blaze', 0.3],
    ...run(10.6, 0.5, 'aceStep', 0.3, [0, -2, -1]), ...chord(10.7, 'strings', 0.06, [2, 9, 14], 1.2)),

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
  jun: softer(0.64, [
    // the throw, and the elbow
    [0, 'grab', 0.4], ...run(0, 0.12, 'koto', 0.26, [-5, -5, 3, 2]), [0.24, 'junSwing', 0.4, -5], [0.24, 'riser', 0.2, 7, 0.36], ...run(0.24, 0.09, 'taiko', 0.26, [0, 3, 5, 7]),
    ...hit(0.62, 0.56, 'slam'), [0.62, 'bass', 0.4, -5], [0.9, 'junSwing', 0.3],
    ...hit(1.23, 0.6, 'junBig'), [1.23, 'break', 0.28, -4], [1.23, 'splat', 0.3],
    ...strobes(1.62, 0.07), [1.62, 'stab', 0.24, -5], [1.96, 'inch', 0.34], [1.98, 'ripple', 0.4, -7], ...chord(1.96, 'horn', 0.22, [-5, 7], 0.5),
    ...hit(2.46, 0.5), [2.48, 'streak', 0.3, -4, 0.4],
    // NO. MORE. GAMES.
    [2.9, 'heart', 0.5], ...chord(2.9, 'strings', 0.05, [-5, 2], 1.5), [2.9, 'howl', 0.12, -9],
    [3.1, 'taiko', 0.5, -5], [3.1, 'bass', 0.36, -5], [3.28, 'taiko', 0.52, -5], [3.28, 'bass', 0.36, -5], [3.5, 'taiko', 0.6, -7], [3.5, 'bass', 0.42, -9], [3.5, 'gong', 0.26],
    [3.6, 'charge', 0.18, 5, 0.6], [3.88, 'lightson', 0.3], [3.9, 'counter', 0.16, 7], [4.2, 'heart', 0.5],
    // they get up, and run at him
    ...chord(4.5, 'strings', 0.07, [-5, 2, 3], 0.95), [4.5, 'ripple', 0.2, -12], [4.9, 'riser', 0.28, 0, 0.55], ...run(4.86, 0.075, 'taiko', 0.24, [0, 0, 3, 0, 3, 5, 7, 8]),
    // every hand of theirs, stopped
    ...[0, 1, 2, 3, 4, 5].flatMap((i): Cue[] => [[5.47 + i * 0.2, i % 2 ? 'block' : 'dodge', 0.3, i], [5.48 + i * 0.2, 'crack', 0.26], [5.47 + i * 0.2, 'stab', 0.16, [7, 9, 10, 14, 15, 14][i]]]),
    ...run(5.45, 0.1, 'taiko', 0.3, [0, 7, 3, 7, 0, 7, 3, 7, 0, 7, 3, 5]), ...run(5.45, 0.1, 'bass', 0.24, [-5, -5, -2, -5, 2, -5, 3, 2, -5, -5, -2, 2]), ...run(5.45, 0.1, 'koto', 0.16, [7, 14, 10, 15, 14, 19, 15, 22, 21, 19, 15, 14]),
    ...hit(6.67, 0.56, 'junHeavy'), [6.85, 'junCut', 0.4], [6.89, 'claws', 0.3], [6.87, 'splat', 0.34], [6.85, 'crack', 0.4],
    // three fingertips
    ...[0, 1, 2].flatMap((i): Cue[] => [[7.19 + i * 0.25, 'ripple', 0.5, i * 3 - 3], [7.19 + i * 0.25, 'koto', 0.34, [7, 14, 19][i]], [7.19 + i * 0.25, 'heart', 0.5]]),
    // faster than counting
    ...Array.from({ length: 13 }, (_, i): Cue[] => { const at = 7.9 + 1.6 * (1 - (1 - i / 13) ** 1.45); return [[at, i % 2 ? 'junCut' : (['junD', 'junA', 'claws'] as const)[(i >> 1) % 3], 0.34, i % 2 ? -3 : 0], [at, i % 2 ? 'gong' : 'crack', i % 2 ? 0.1 : 0.3, i % 2 ? 7 : 0, 0.2], [at, 'taiko', 0.32, (i * 3) % 8]]; }).flat(),
    ...run(7.9, 0.1, 'bass', 0.26, [-5, -5, -2, -5, 2, 3, 2, -2, -5, -5, 7, 5, 3, 2, -2, 2]), ...run(7.9, 0.1, 'koto', 0.2, [7, 10, 14, 15, 19, 15, 14, 10, 7, 10, 14, 19, 22, 26, 27, 31]), [8.5, 'howl', 0.2, -3],
    // the X, eleven lines, and what is left
    ...hit(9.5, 0.58, 'gong'), ...chord(9.5, 'horn', 0.26, [-5, 7]), [9.7, 'cuts', 0.34, 0, 0.34], ...run(9.7, 0.03, 'slice', 0.12, [0, 2, 4, 5, 7, 9, 11, 12, 14]),
    ...hit(10, 0.5, 'junHeavy'), [10, 'dark', 0.34, 3], [10.44, 'junSwing', 0.3, -7],
    ...strobes(10.58, 0.067), [10.58, 'inch', 0.4], [10.71, 'slam', 0.4], [10.71, 'bass', 0.42, -17],
    // dust, two eyes, and everything he knows
    [11.02, 'heart', 0.44], [11.45, 'heart', 0.44], ...chord(11, 'strings', 0.045, [-5, 2], 1.8), ...run(11.36, 0.15, 'koto', 0.26, [7, 9, 10, 14, 15, 19, 21, 22]), ...run(11.36, 0.15, 'taiko', 0.26, [7, 5, 7, 3, 5, 3, 3, 0]), ...run(11.36, 0.3, 'gong', 0.08, [12, 14, 15, 19], 0.6), [11.9, 'riser', 0.24, -2, 0.88],
    [12.8, 'howl', 0.5], [12.8, 'pack', 0.2, 0, 0.36], [12.82, 'riser', 0.24, 10, 0.3], ...run(12.8, 0.055, 'taiko', 0.26, [0, 3, 5, 7, 8, 10]),
    ...strobes(13.14, 0.067), ...hit(13.36, 0.66, 'inch', 'slam'), ...chord(13.36, 'horn', 0.34, [-5, 7, 14]), [13.36, 'bass', 0.5, -17], [13.36, 'howl', 0.24, -7],
    [13.72, 'break', 0.36, -5], [13.72, 'ripple', 0.44, -12], [13.98, 'crack', 0.4], [14.06, 'crack', 0.3],
    // nobody has understood yet
    [14.2, 'heart', 0.36], [14.72, 'heart', 0.4], [14.86, 'counter', 0.14, 12], [14.95, 'riser', 0.16, 14, 0.32], [15.28, 'streak', 0.3, 5, 0.3], ...hit(15.35, 0.5, 'gong'), [15.48, 'spark', 0.24, 7], [15.56, 'spark', 0.24, 10],
    // four characters
    ...[0, 1, 2, 3].flatMap((i): Cue[] => [...hit(15.68 + i * 0.27, 0.62), [15.68 + i * 0.27, 'gameover', 0.3, i * 2], [15.68 + i * 0.27, 'gong', 0.24, [0, 3, 5, 7][i], 0.5], [15.68 + i * 0.27, 'horn', 0.28, [-5, -2, 0, 2][i], 0.4], [15.68 + i * 0.27, 'koto', 0.3, [7, 10, 14, 19][i]]]),
    [16.78, 'slice', 0.44, 3], ...chord(16.78, 'strings', 0.07, [-5, 2, 10], 0.4),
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
};

/** Who has a recording instead of a score, and up to which second. Until the file has loaded, or if there is none (`<id>.mp3` next to this file), the score plays. */
export const RECORDED: Record<string, number> = { shinji: 17 };
/** What to play under a cutscene. A recording replaces everything it covers; the catch before it and what comes after it stay. */
export const scoreOf = (id: string, recording: boolean): Cue[] => {
  const until = RECORDED[id];
  return recording && until ? [...SCORES[id].filter(([at]) => at < 0 || at >= until), [0, 'clip', 0.5 / 0.45, 0, until]] : SCORES[id]; // as loud as KJ's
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
  shinji: [[1, 'bolt', 0.3, 0, 0.1], ...hit(2, 0.58, 'shinjiHeavy', 'splat'), ...run(10, 3, 'bolt', 0.34, [0, 4, 7, 9, 12], 7), ...run(10, 3, 'dodge', 0.24, [0, 1, 2, 3, 4]), [24, 'counter', 0.12, 11], ...hit(27, 0.62, 'splat'), ...run(27, 1.7, 'late', 0.34, [0, 2, 1, 4, 3, 5, 7]), ...run(28.7, 1.7, 'taiko', 0.3, [2, 4, 0, 5, 3]), [38, 'bolt', 0.46, -4], [39, 'riser', 0.26, 9, 0.2], [49, 'lightson', 0.3, 5]],
};
for (const { id, moves } of ROSTER) SCORES[id].unshift(...CATCHES[id].map(([fr, sound, gain, semis, len]): Cue => [(fr - 1 - moves.ult2.lead!) / 60, sound, gain * (id === 'kj' ? 0.45 : 1), semis, len && len > 2 ? len / 60 : len]));
