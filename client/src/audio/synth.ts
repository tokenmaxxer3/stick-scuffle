// Every sound in the game, computed sample by sample from the recipes below; only the cutscenes of KJ, Jun and Shinji bring recordings (kj21.mp3, jun.mp3, shinji.mp3).
// Each recipe imitates what makes the real thing: blasts, struck objects, sparks, splinters, moving air.

import { add, air, blank, build, buzz, drive, echo, fade, filtered, glide, level, pluck, RATE, ring, rnd, saws, sparks, struck, swell, thump, type Curve, type Wave } from './tools';
import { FEATS } from './feats';
import { bubble, VOICES } from './voices';
export { RATE, type Wave } from './tools';

const whoosh = (len: number, freq: number, q: number, extra?: (w: Wave) => void) => () => build(len, (w) => {
  const lift = swell(1, len, 0.35);
  add(w, 0, air('band', (t) => freq * (0.5 + lift(t)), q, lift));
  extra?.(w);
});

/** Burning: a soft roar with things popping in it. */
const flames = (len: number, gain: number): Curve => {
  const roar = air('low', (t) => 520 + 160 * Math.sin(t * 31) + 90 * Math.sin(t * 77), 0.8, swell(1.3, len, 0.2));
  const pops = sparks(() => 130, swell(0.9, len, 0.3));
  return (t) => gain * (roar(t) + pops(t));
};

const BLADE: [number, number, number][] = [[3150, 0.3, 0.13], [4720, 0.24, 0.1], [6890, 0.16, 0.07], [8210, 0.1, 0.05]];
const bladeOut = (t: number) => 4200 + 14000 * t;
const LATCH: [number, number, number][] = [[1900, 0.7, 0.014], [3300, 0.6, 0.011], [5200, 0.4, 0.008]];

const COMMON = {
  // ---------- punches and kicks ----------



  // KJ: dry and close, like a door kicked in, with far more weight than a punch should have.
  kj: () => build(0.3, (w) => {
    add(w, 0, air('high', 1500, 0.7, fade(2.6, 0.004)));
    add(w, 0.003, air('band', 780, 0.9, fade(4.2, 0.018)));
    add(w, 0, struck([[118, 0.9, 0.05], [196, 0.6, 0.035], [343, 0.4, 0.02]]));
    drive(w, 2.4);
    add(w, 0, thump(glide(170, 52, 0.025), fade(0.9, 0.055)));
  }),
  // The big ones hang for a moment, then the room falls in.
  kjHeavy: () => build(1.1, (w) => {
    add(w, 0, air('high', 1100, 0.7, fade(3, 0.007)));
    for (const [at, g] of [[0, 3.4], [0.028, 2.4], [0.06, 1.6]]) add(w, at, air('low', glide(5200, 340, 0.05), 0.8, fade(g, 0.075)));
    add(w, 0, struck([[84, 1, 0.11], [139, 0.7, 0.08], [231, 0.5, 0.05]]));
    drive(w, 2.8);
    add(w, 0, thump(glide(120, 31, 0.07), fade(1.2, 0.24)));
    for (let k = 0; k < 14; k++) add(w, rnd(0.09, 0.7), struck([[rnd(240, 1500), rnd(0.05, 0.2), 0.02]]), 0.15);
    echo(w, [[0.11, 0.18], [0.24, 0.1]]);
  }),


  // The pain catches up: the air is pulled back in, and then it lands without anybody there.
  late: () => build(0.5, (w) => {
    add(w, 0, air('band', (t) => 500 + 60000 * t * t, 1.4, (t) => (t < 0.07 ? 2.4 * (t / 0.07) ** 3 : 0)));
    add(w, 0.07, air('high', 3000, 0.7, fade(3, 0.006)));
    add(w, 0.07, struck([[1310, 0.6, 0.03], [2090, 0.4, 0.022], [3370, 0.26, 0.014]]));
    add(w, 0.07, sparks(fade(6000, 0.03), fade(1.4, 0.03)), 0.1);
    drive(w, 2.1);
    add(w, 0.074, thump(glide(330, 52, 0.028), fade(1.2, 0.08)));
    echo(w, [[0.08, 0.2], [0.17, 0.12]]);
  }),

  // Blood: something wet slaps down, then drips.
  splat: () => build(0.36, (w) => {
    add(w, 0, air('low', glide(2400, 500, 0.03), 2.5, fade(2, 0.03, 0.004)));
    for (let k = 0; k < 7; k++) {
      const f = rnd(350, 900);
      add(w, rnd(0.03, 0.24), thump((t) => f * (1 + 9 * t), fade(rnd(0.12, 0.35), 0.012, 0.003)), 0.08);
    }
  }),

  // ---------- stone and gravity ----------


  // ---------- lightning ----------


  // Thunder over the city: a dull crack far off, then it rolls around the sky.
  rumble: () => build(5, (w) => {
    for (const [at, g] of [[0, 1], [0.09, 0.7], [0.21, 0.5]]) add(w, at, air('low', glide(1500, 260, 0.08), 0.8, fade(1.5 * g, 0.13, 0.012)), 1);
    let at = 0.12;
    for (let k = 0; k < 7; k++) {
      const len = rnd(0.9, 1.9);
      add(w, at, air('low', glide(rnd(260, 420), rnd(80, 130), 0.5), 1.1, swell((4.4 - k * 0.5) * rnd(0.6, 1), len, rnd(0.12, 0.3))), len);
      at += rnd(0.22, 0.55);
    }
    drive(w, 1.6);
    add(w, 0.05, thump((t) => 46 + 7 * Math.sin(t * 9), swell(0.5, 3.4, 0.15)));
  }),

  // ---------- thread ----------


  // ---------- KJ ----------

  // Stoic Bomb: a column of light tears the floor open and lifts him.
  stoic: () => build(1.3, (w) => {
    add(w, 0, air('low', glide(6800, 420, 0.1), 0.8, fade(3, 0.16)));
    add(w, 0, struck([[72, 1, 0.16], [117, 0.7, 0.1]]));
    drive(w, 2.5);
    add(w, 0, thump(glide(140, 34, 0.08), fade(1.1, 0.26)));
    add(w, 0.02, ring((t) => 240 + 900 * t, 1.5, () => 1.6, swell(0.3, 0.7, 0.2)));
    add(w, 0.02, air('band', (t) => 900 + 2600 * t, 1.5, swell(1.4, 0.75, 0.2)));
    for (let k = 0; k < 20; k++) add(w, rnd(0.08, 0.9), struck([[rnd(200, 1300), rnd(0.08, 0.26), 0.02]]), 0.15);
  }),
  // Ravage ends: straight into the floor.
  flatten: () => build(1.4, (w) => {
    add(w, 0, air('high', 900, 0.7, fade(2.4, 0.01)));
    add(w, 0, air('low', glide(3400, 200, 0.07), 0.9, fade(3.2, 0.13)));
    add(w, 0, struck([[58, 1, 0.2], [93, 0.8, 0.15], [171, 0.5, 0.09]]));
    drive(w, 2.8);
    add(w, 0, thump(glide(96, 27, 0.09), fade(1.3, 0.34)));
    for (let k = 0; k < 34; k++) add(w, rnd(0.05, 1.1), struck([[rnd(180, 1700), rnd(0.06, 0.28), 0.022]]), 0.16);
    echo(w, [[0.13, 0.2]]);
  }),
  // Five Seasons: fist after fist after fist, each the size of a car going by, and then the last one.
  seasons: () => build(1.05, (w) => {
    for (const [k, at] of [0, 0.03, 0.066, 0.1, 0.134, 0.15, 0.2, 0.234, 0.267].entries()) add(w, at, air('band', glide(1700 - k * 60, 260, 0.05), 1.1, swell(3.4, 0.13, 0.3)), 0.2);
    for (const at of [0, 0.067, 0.134, 0.2, 0.267]) add(w, at, thump(glide(150, 60, 0.03), fade(0.6, 0.05)), 0.25);
    add(w, 0.2, air('low', (t) => 300 + 5200 * (t / 0.12), 1.2, swell(3, 0.13, 0.9)));
    drive(w, 1.7);
    add(w, 0.317, air('low', glide(4200, 240, 0.08), 0.8, fade(2.4, 0.12)));
    add(w, 0.317, thump(glide(110, 32, 0.08), fade(1, 0.22)));
  }),
  // 20 Series: the air gives way before the fist does.
  twenty: () => build(1.7, (w) => {
    for (const at of [0, 0.009, 0.02]) add(w, at, air('high', 1200, 0.7, fade(3, 0.008)));
    add(w, 0.004, air('low', glide(9500, 300, 0.12), 0.8, fade(3.4, 0.2)));
    add(w, 0, struck([[66, 1, 0.22], [104, 0.7, 0.14], [187, 0.4, 0.07]]));
    drive(w, 3);
    add(w, 0, thump(glide(130, 28, 0.1), fade(1.3, 0.4)));
    add(w, 0.06, air('band', glide(2600, 180, 0.3), 1.1, swell(1.8, 1.1, 0.1)));
    echo(w, [[0.15, 0.24], [0.33, 0.14]]);
  }),

  // ---------- Jun's dagger, his dark and his others ----------

  // A dagger turning over and over in the air.
  toss: () => build(0.5, (w) => {
    const spin = (t: number) => 0.35 + 0.65 * Math.max(0, Math.sin(2 * Math.PI * 21 * t)) ** 3, lift = swell(2.6, 0.46, 0.25);
    add(w, 0, air('band', glide(3000, 5200, 0.2), 6, (t) => lift(t) * spin(t)));
    add(w, 0, struck(BLADE.map(([f, g, tau]) => [f * 1.24, g * 0.5, tau * 1.6])));
    add(w, 0, air('high', 3800, 0.7, fade(0.7, 0.006)));
  }),
  // He is where the dagger was: a line of light, and sleeves snapping straight.
  step: () => build(0.34, (w) => {
    add(w, 0, ring(glide(3400, 5100, 0.05), 1.003, () => 0.4, swell(0.4, 0.3, 0.15)));
    add(w, 0.02, air('high', 2100, 0.8, fade(2.4, 0.006)));
    add(w, 0.045, air('band', 1500, 1.1, fade(2.6, 0.012)));
    add(w, 0.02, thump(glide(620, 90, 0.02), fade(0.8, 0.03)));
  }),
  // Somebody pulls the plug on the world.
  dark: () => build(0.75, (w) => {
    for (const [at, g] of [[0, 1], [0.034, 0.7]]) add(w, at, struck(LATCH.map(([f, k, tau]) => [f * 0.42, k * g, tau * 2.6])));
    add(w, 0.02, filtered(saws(110, [0, 0.12, 7, 12]), glide(2600, 90, 0.11), 1.2, fade(1.1, 0.22)));
    add(w, 0.02, thump(glide(150, 27, 0.16), fade(1.1, 0.3)));
    add(w, 0, air('band', bladeOut, 3, swell(1.6, 0.2, 0.7)));
  }),
  // Both diagonals at once, the blade clicks home, and only then does it arrive.
  lightson: () => build(1.3, (w) => {
    for (const [at, f] of [[0, 9800], [0.035, 7600]]) add(w, at, air('band', glide(f, 2300, 0.05), 3, swell(3.4, 0.19, 0.15)));
    add(w, 0, struck(BLADE.map(([f, g, tau]) => [f, g, tau * 1.8])));
    add(w, 0.1, struck(LATCH));
    add(w, 0.13, air('low', glide(6200, 260, 0.07), 0.8, fade(3, 0.13)));
    add(w, 0.13, thump(glide(150, 30, 0.07), fade(1.4, 0.28)));
    drive(w, 1.9);
    echo(w, [[0.14, 0.2], [0.31, 0.11]]);
  }),
  // Smoke, and somebody already running out of it.
  clone: () => build(0.42, (w) => {
    add(w, 0, air('low', glide(1900, 380, 0.05), 0.9, fade(3, 0.05)));
    add(w, 0, thump(glide(260, 120, 0.02), fade(0.6, 0.03)));
    add(w, 0.05, air('band', (t) => 700 + 7000 * t, 1.6, swell(2.4, 0.3, 0.6)));
  }),
  poof: () => build(0.4, (w) => {
    add(w, 0, air('low', glide(1500, 420, 0.08), 0.8, fade(2, 0.07, 0.004)));
    add(w, 0.01, air('high', 5200, 0.7, swell(0.35, 0.36, 0.15)));
  }),
  // One inch: a breath in, no sound at all, and then everything behind them leaves.
  inch: () => build(1.9, (w) => {
    for (const at of [0, 0.006]) add(w, at, air('high', 1500, 0.7, fade(3, 0.006)));
    add(w, 0.05, air('low', glide(10500, 240, 0.1), 0.8, fade(3.6, 0.19)));
    add(w, 0.05, struck([[61, 1.1, 0.26], [97, 0.8, 0.17], [163, 0.5, 0.09]]));
    drive(w, 2.9);
    add(w, 0.05, thump(glide(145, 26, 0.09), fade(1.4, 0.44)));
    for (const [i, at] of [0.13, 0.21, 0.3].entries()) add(w, at, air('band', glide(2100 - 500 * i, 260, 0.1), 1.2, swell(2 - i * 0.4, 0.32, 0.15))); // ring after ring
    echo(w, [[0.17, 0.22], [0.37, 0.13]]);
  }),
  // A nerve goes numb: a drop into deep water.
  ripple: () => build(0.6, (w) => {
    for (const [at, f, g] of [[0, 330, 1], [0.09, 415, 0.55], [0.17, 523, 0.3]]) add(w, at, thump((t) => f * (0.72 + 0.5 * Math.min(1, t / 0.05)), fade(g, 0.075, 0.004)));
    add(w, 0, struck([[2100, 0.2, 0.006]]));
    echo(w, [[0.11, 0.3], [0.24, 0.18]]);
  }),
  // Not a machine and not quite a wolf.
  howl: () => build(2.3, (w) => {
    for (const [at, k, g] of [[0, 1, 1], [0.13, 1.335, 0.5], [0.21, 0.89, 0.42]]) {
      let a = rnd(0, 6);
      add(w, at, filtered((t) => { a += (2 * Math.PI * k * (215 + 190 * Math.min(1, t / 0.34) ** 1.6 - 95 * Math.max(0, t - 1.05) ** 1.3 + 5 * Math.sin(t * 34) * Math.min(1, t))) / RATE; return Math.sin(a) + 0.5 * Math.sin(2 * a) + 0.34 * Math.sin(3 * a) + 0.16 * Math.sin(5 * a); }, (t) => 620 + 900 * swell(1, 1.9, 0.3)(t), 1.6, swell(g, 1.95, 0.34)));
    }
    add(w, 0, air('band', 900, 1.4, swell(0.14, 1.9, 0.3)));
    echo(w, [[0.16, 0.34], [0.35, 0.24], [0.62, 0.14]]);
  }),
  // The pack goes: a howl cut short by a lot of feet.
  pack: () => build(1.5, (w) => {
    for (let k = 0; k < 26; k++) { const at = 0.02 + 0.85 * (k / 26) + rnd(0, 0.03); add(w, at, thump(glide(rnd(130, 190), 62, 0.014), fade(rnd(0.3, 0.7) * (1 - k / 34), 0.03)), 0.1); add(w, at, air('band', rnd(700, 1700), 1, fade(0.8 * (1 - k / 34), 0.008)), 0.04); }
    add(w, 0, air('low', glide(8200, 420, 0.16), 0.8, fade(3, 0.3)));
    drive(w, 2.2);
    add(w, 0, thump(glide(118, 30, 0.12), fade(1, 0.34)));
    add(w, 0, air('band', glide(3600, 520, 0.3), 1.4, swell(2.4, 1.2, 0.08)));
  }),
  // ---------- Shinji's lightning and his fist ----------

  // One step: he leaves with a crack, and arrives before it is over.
  bolt: () => build(0.42, (w) => {
    for (const at of [0, 0.004, 0.036]) add(w, at, air('high', 2400, 0.7, fade(at ? 2.2 : 3, 0.005)));
    add(w, 0, sparks(fade(9000, 0.05), fade(2, 0.05)), 0.24);
    add(w, 0, air('band', glide(9000, 900, 0.035), 1.6, fade(2.6, 0.05)));
    drive(w, 2.2);
    add(w, 0.034, thump(glide(420, 60, 0.02), fade(0.9, 0.05)));
    add(w, 0.02, buzz(140, fade(0.16, 0.09)));
  }),
  // Left, right, left, right, up: four of them, each higher, and the sky answers.
  skybreak: () => build(1.2, (w) => {
    for (let k = 0; k < 4; k++) { const at = 0.05 + k * 0.05; for (const d of [0, 0.004]) add(w, at + d, air('high', 1900 + 500 * k, 0.7, fade(2.8, 0.006))); add(w, at, sparks(fade(8000, 0.03), fade(1.7, 0.03)), 0.08); add(w, at, thump(glide(300 + 90 * k, 90, 0.018), fade(0.8, 0.03)), 0.12); }
    add(w, 0.24, air('low', glide(7600, 320, 0.08), 0.8, fade(3, 0.16)));
    drive(w, 2.4);
    add(w, 0.24, thump(glide(150, 36, 0.08), fade(1, 0.26)));
    echo(w, [[0.14, 0.24], [0.31, 0.14]]);
  }),
  // Straight through them. Hardly a sound at all, five times.
  through: () => build(0.62, (w) => {
    for (let k = 0; k < 5; k++) { const at = 0.02 + k * 0.05; add(w, at, air('band', glide(7600 - 500 * k, 2400, 0.03), 4, swell(2.4, 0.075, 0.3)), 0.09); add(w, at, struck([[4200 + 380 * k, 0.12, 0.05]]), 0.2); }
    add(w, 0.3, air('low', 380, 0.8, swell(1.2, 0.3, 0.2)));
  }),
  // His fist lights up, and then it is all out of his hand.
  onePunch: () => build(2, (w) => {
    for (const at of [0, 0.007, 0.02]) add(w, at, air('high', 1200, 0.7, fade(3, 0.01)));
    add(w, 0, air('low', glide(11000, 260, 0.13), 0.8, fade(3.6, 0.3)));
    add(w, 0, struck([[58, 1.1, 0.34], [87, 0.8, 0.22], [174, 0.4, 0.1]]));
    drive(w, 2.8);
    add(w, 0, thump(glide(150, 27, 0.11), fade(1.4, 0.5)));
    add(w, 0.02, flames(0.9, 0.5));
    for (const [f, g, tau] of [[587, 0.16, 0.5], [880, 0.12, 0.42], [1174, 0.1, 0.34]]) add(w, 0.02, (t) => Math.sin(2 * Math.PI * f * t) * g * Math.min(1, t / 0.05) * Math.exp(-t / tau)); // a brightness in it
    echo(w, [[0.18, 0.24], [0.4, 0.14]]);
  }),
  // He gets up. Then he is gone, and the crack comes after him.
  enough: () => build(1.7, (w) => {
    for (let k = 0; k < 6; k++) { const at = 0.02 + rnd(0, 0.32); add(w, at, sparks(fade(8000, 0.03), fade(1.1, 0.03)), 0.09); }
    add(w, 0, air('low', glide(9800, 300, 0.12), 0.8, fade(3.2, 0.28)));
    for (const at of [0, 0.006, 0.017]) add(w, at, air('high', 1500, 0.7, fade(3, 0.008)));
    drive(w, 2.7);
    add(w, 0, thump(glide(170, 28, 0.1), fade(1.3, 0.4)));
    add(w, 0, air('band', glide(6400, 420, 0.24), 1.6, swell(2.6, 1.1, 0.06)));
    echo(w, [[0.13, 0.24], [0.29, 0.14]]);
  }),
  // The last of it: a punch, the ground it was thrown on, and light that takes a long time to go.
  aftermath: () => build(3.6, (w) => {
    for (const at of [0, 0.008, 0.02, 0.043, 0.07]) add(w, at, air('high', 1100, 0.7, fade(3, 0.012)));
    add(w, 0, air('low', glide(12000, 190, 0.2), 0.8, fade(3.8, 0.5)));
    add(w, 0, sparks(fade(8000, 0.2), fade(1.6, 0.2)));
    add(w, 0, struck([[49, 1.2, 0.6], [73, 0.9, 0.4], [147, 0.5, 0.2]]));
    drive(w, 2.9);
    add(w, 0, thump(glide(140, 24, 0.16), fade(1.5, 0.8)));
    for (const [f, g, tau] of [[147, 0.26, 1.3], [220, 0.2, 1.1], [294, 0.17, 1], [440, 0.13, 0.9], [587, 0.1, 0.8]]) add(w, 0.05, (t) => Math.sin(2 * Math.PI * f * t) * g * Math.min(1, t / 0.2) * Math.exp(-t / tau));
    for (const at of [0.3, 0.44, 0.63, 0.9]) add(w, at, air('low', glide(900, 160, 0.1), 0.8, fade(1, 0.12))); // skipping over the sand
    echo(w, [[0.22, 0.26], [0.48, 0.17]]);
  }),
  // Bronze as wide as a door. It takes a moment to wake up.
  gong: () => build(3.4, (w) => {
    add(w, 0, struck([[65.4, 0.9, 1.3], [98.6, 0.5, 1], [131.7, 0.42, 0.9], [171, 0.3, 0.8], [228, 0.26, 0.7]]));
    for (const [f, g, tau] of [[317, 0.2, 0.7], [421, 0.18, 0.62], [553, 0.16, 0.55], [741, 0.13, 0.5], [1013, 0.11, 0.42], [1391, 0.09, 0.35], [1877, 0.07, 0.3]]) { let a = 0; add(w, 0, (t) => Math.sin((a += (2 * Math.PI * f * (1 + 0.004 * Math.sin(t * 5 + f))) / RATE)) * g * Math.min(1, t / 0.16) * Math.exp(-t / tau)); }
    add(w, 0, air('band', 900, 0.9, fade(0.9, 0.02)));
    add(w, 0, thump(glide(110, 62, 0.05), fade(0.8, 0.12)));
    echo(w, [[0.19, 0.16]]);
  }),
  // No more games: two palms, and nothing left standing behind them.
  gameover: () => build(3.4, (w) => {
    for (const at of [0, 0.009, 0.024, 0.05]) add(w, at, air('high', 1000, 0.7, fade(3, 0.012)));
    add(w, 0, air('low', glide(11500, 170, 0.22), 0.8, fade(3.7, 0.46)));
    add(w, 0, struck([[52, 1.2, 0.5], [83, 0.9, 0.34], [141, 0.6, 0.18]]));
    drive(w, 2.9);
    add(w, 0, thump(glide(132, 23, 0.15), fade(1.5, 0.75)));
    for (const [f, g, tau] of [[131.7, 0.3, 1.1], [198, 0.22, 0.9], [317, 0.2, 0.8], [553, 0.16, 0.6], [1013, 0.1, 0.5]]) add(w, 0.04, (t) => Math.sin(2 * Math.PI * f * t) * g * Math.min(1, t / 0.14) * Math.exp(-t / tau));
    for (const at of [0.34, 0.52, 0.66, 0.77, 0.86]) add(w, at, struck([[rnd(140, 420), 0.4, 0.04], [rnd(700, 1900), 0.2, 0.02]]), 0.2); // whatever they went through
    echo(w, [[0.2, 0.26], [0.45, 0.17]]);
  }),

  // ---------- ultimates ----------

  // KJ goes: the sound arrives after he does.
  launch: () => build(1.5, (w) => {
    add(w, 0, air('high', 1000, 0.7, fade(2.6, 0.012)));
    add(w, 0, air('low', glide(9000, 500, 0.16), 0.8, fade(3, 0.3)));
    drive(w, 2.6);
    add(w, 0, thump(glide(125, 30, 0.12), fade(1.1, 0.36)));
    add(w, 0, ring(glide(2400, 180, 0.22), 1.41, fade(4, 0.3), fade(0.35, 0.3)));
    echo(w, [[0.12, 0.2], [0.27, 0.12]]);
  }),
  // The twenty-first: everything at once, then the sky ringing.
  flex: () => build(3.4, (w) => {
    for (const at of [0, 0.012, 0.03, 0.055]) add(w, at, air('high', 900, 0.7, fade(3, 0.015)));
    add(w, 0, air('low', glide(11000, 190, 0.26), 0.8, fade(3.8, 0.5)));
    add(w, 0, struck([[47, 1.2, 0.5], [76, 0.9, 0.36], [129, 0.6, 0.2]]));
    drive(w, 3);
    add(w, 0, thump(glide(120, 22, 0.16), fade(1.5, 0.8)));
    add(w, 0.2, air('low', (t) => 420 + 260 * Math.sin(t * 13), 1.1, swell(1.6, 2.7, 0.1)));
    for (let k = 0; k < 70; k++) { const at = rnd(0.1, 2.6); add(w, at, struck([[rnd(1400, 7600), rnd(0.03, 0.14) * (1 - at / 3), 0.05]]), 0.25); }
    echo(w, [[0.21, 0.28], [0.47, 0.18]]);
  }),
  // The end of KJ's cutscene, cut to the pictures in render/cutscene.ts (from END on).
  finale: () => build(3.7, (w) => {
    const part = (at: number, seconds: number, gain: number, make: (p: Wave) => void) => { const p = build(seconds, make); let i = 0; add(w, at, () => gain * (p[i++] ?? 0), seconds); };
    add(w, 0, air('band', (t) => 300 + 9000 * (t / 0.2) ** 2, 1.1, swell(1.1, 0.21, 0.97)), 0.21); // it fills the screen
    for (const [at, f] of [[0.34, 66], [0.47, 54], [0.66, 70], [0.78, 56]]) add(w, at, thump(glide(f * 1.6, f, 0.02), fade(0.5, 0.05, 0.004)), 0.3); // a heart
    add(w, 0.22, (t) => Math.sin(2 * Math.PI * 6800 * t) * swell(0.014, 0.68, 0.4)(t), 0.68); // ears ringing
    add(w, 0.42, struck([[1870, 0.09, 0.2], [2810, 0.06, 0.16], [4410, 0.03, 0.1]]), 0.5); // he is there
    part(0.9, 0.74, 0.62, (p) => { // everything is drawn into one fist
      add(p, 0, thump((t) => 38 + 120 * (t / 0.72) ** 2 + 5 * Math.sin(t * 90), swell(1.1, 0.75, 0.96)));
      add(p, 0, air('low', (t) => 260 + 5200 * (t / 0.72) ** 3, 1.4, swell(2.6, 0.75, 0.96)));
      add(p, 0, ring((t) => 170 * 2 ** (t * 3.4), 1.5, () => 1.8, swell(0.4, 0.75, 0.96)));
      add(p, 0, sparks((t) => 60 + 900 * t, swell(1.2, 0.75, 0.95)));
      drive(p, 1.8);
    });
    part(1.62, 0.13, 0.6, (p) => add(p, 0, air('band', glide(9000, 700, 0.06), 1, swell(3, 0.13, 0.4)))); // and lets go
    part(1.74, 1.2, 1.2, (p) => {
      for (const at of [0, 0.006, 0.016]) add(p, at, air('high', 1000, 0.7, fade(3, 0.01)));
      add(p, 0, air('low', glide(8000, 260, 0.09), 0.8, fade(4.4, 0.2)));
      add(p, 0, struck([[61, 1.2, 0.26], [97, 0.9, 0.18], [168, 0.6, 0.1]]));
      drive(p, 3.4);
      add(p, 0, thump(glide(125, 26, 0.09), fade(1.5, 0.45)));
    });
    part(2.02, 1.3, 0.6, (p) => { // the rest of it arrives
      add(p, 0, air('low', glide(6000, 420, 0.2), 0.8, fade(3, 0.32)));
      add(p, 0, struck([[52, 1, 0.4], [88, 0.7, 0.26]]));
      add(p, 0, air('low', (t) => 520 + 240 * Math.sin(t * 34), 1.2, swell(1.9, 1.1, 0.2)));
      drive(p, 2.8);
    });
    part(2.72, 0.95, 0.65, (p) => { // light
      add(p, 0, ring(glide(5200, 90, 0.1), 1.41, fade(9, 0.3), fade(1.2, 0.3)));
      add(p, 0, air('low', glide(11000, 900, 0.22), 0.8, fade(2.8, 0.36)));
      drive(p, 2.2);
    });
    for (const [at, n] of [[2.95, 8], [3.13, 14], [3.35, 26]]) part(at, 0.35, 0.5 + n * 0.012, (p) => { // glass giving way
      add(p, 0, air('high', 3200, 0.7, fade(2.4, 0.005)));
      add(p, 0, thump(glide(240, 90, 0.02), fade(0.7, 0.03)));
      for (let k = 0; k < n; k++) add(p, rnd(0, 0.13), struck([[rnd(1900, 8800), rnd(0.15, 0.5), rnd(0.008, 0.03)]]), 0.2);
    });
  }),
  // The orb drifts in: glass bowls rubbed one after another.
  orb: () => build(2.2, (w) => {
    [622, 932, 1244, 1865].forEach((f, k) => {
      const beat = rnd(3, 5);
      add(w, k * 0.16, (t) => Math.sin(2 * Math.PI * f * t + 0.8 * Math.sin(2 * Math.PI * beat * t)) * swell(0.42 - k * 0.07, 1.5, 0.35)(t));
    });
    add(w, 0, air('high', 6500, 0.8, swell(0.3, 2, 0.4)));
  }),
  // Caught: it bursts, and the power runs up through the body.
  catch: () => build(1.5, (w) => {
    add(w, 0, air('high', 3200, 0.7, fade(1.4, 0.02)));
    let a = 0;
    add(w, 0, (t) => Math.tanh(2.4 * Math.sin((a += (2 * Math.PI * (90 + 520 * t * t)) / RATE))) * swell(0.5, 0.75, 0.8)(t));
    add(w, 0.05, air('band', (t) => 500 + 5200 * t, 2, swell(2.2, 0.7, 0.8)));
    [784, 1175, 1568, 2349].forEach((f, k) => add(w, 0.42 + k * 0.05, struck([[f, 0.5, 0.4], [f * 2.01, 0.2, 0.2]])));
  }),
  // Time stops: one enormous drum, and everything is pulled in toward what is coming.
  stop: () => build(1.6, (w) => {
    add(w, 0, air('low', glide(5000, 300, 0.05), 0.8, fade(2.6, 0.06)));
    add(w, 0, thump(glide(130, 34, 0.09), fade(1.2, 0.3)));
    drive(w, 2);
    add(w, 0, struck([[98, 0.4, 0.7], [147, 0.3, 0.6], [294, 0.16, 0.4], [587, 0.1, 0.3]]));
    add(w, 0.35, air('band', (t) => 300 + 3600 * (t / 0.8) ** 2, 1.4, (t) => (t < 0.8 ? 1.8 * (t / 0.8) ** 3 : Math.exp(-(t - 0.8) / 0.02) * 1.8)));
  }),

  // ---------- swings ----------

  kjSwing: whoosh(0.13, 620, 1.1, (w) => add(w, 0.03, air('high', 5200, 0.8, swell(0.35, 0.08, 0.3)))),

  // Racking the slide: back, then forward.
  gunPickup: () => build(0.32, (w) => {
    add(w, 0, struck(LATCH, 1.1));
    add(w, 0.015, air('band', glide(2200, 3800, 0.05), 2, swell(0.7, 0.08)));
    add(w, 0.12, struck(LATCH, 0.75));
    add(w, 0.12, air('low', 1800, 0.8, fade(1.1, 0.012)));
    add(w, 0.12, struck([[340, 0.5, 0.02]]));
  }),

  // ---------- defense ----------

  // Block: fists on a wooden shield.
  block: () => build(0.16, (w) => {
    add(w, 0, struck([[405, 1, 0.024], [655, 0.7, 0.018], [1030, 0.4, 0.012]]));
    add(w, 0, thump(glide(150, 95, 0.02), fade(0.7, 0.03)));
    add(w, 0, air('low', 2200, 0.7, fade(0.7, 0.004)));
    drive(w, 1.8);
  }),
  // Guard break: a window goes.
  break: () => build(1, (w) => {
    add(w, 0, air('high', 2400, 0.7, fade(2.4, 0.03)));
    add(w, 0, thump(glide(210, 80, 0.03), fade(0.6, 0.05)));
    drive(w, 1.6);
    for (let k = 0; k < 60; k++) {
      const f = rnd(2200, 9500);
      const ring = rnd(0.008, 0.05);
      add(w, -Math.log(Math.random()) * 0.16, struck([[f, rnd(0.2, 0.7), ring], [f * 1.52, 0.15, 0.012]]), ring * 7);
    }
  }),
  // Armor: a dull steel plate.
  armor: () => build(0.3, (w) => {
    add(w, 0, struck([[188, 0.6, 0.06], [333, 0.7, 0.07], [517, 0.6, 0.06], [911, 0.5, 0.05], [1433, 0.35, 0.035], [2280, 0.2, 0.02]]));
    add(w, 0, air('low', 3000, 0.7, fade(0.6, 0.006)));
    drive(w, 1.3);
  }),
  // Counter: steel sings.
  counter: () => build(1.3, (w) => {
    add(w, 0, air('high', 5000, 0.7, fade(0.9, 0.018)));
    add(w, 0, struck([[2093, 0.5, 0.5], [2101, 0.4, 0.5], [3322, 0.45, 0.42], [4978, 0.35, 0.33], [6270, 0.25, 0.25], [7902, 0.18, 0.18]]));
  }),
  // Dodge: a breath sucked in and cut off.
  dodge: () => build(0.19, (w) => add(w, 0, air('band', (t) => 600 + 160000 * t * t, 1.3, (t) => (t < 0.13 ? (t / 0.13) ** 2 : Math.exp(-(t - 0.13) / 0.012))))),
  // Dash: a foot kicks off, and the air tears past.
  dash: () => build(0.3, (w) => {
    add(w, 0, air('band', 2600, 0.9, fade(1.6, 0.012)));
    add(w, 0, thump(glide(230, 90, 0.02), fade(0.7, 0.028)));
    add(w, 0.015, air('band', glide(3400, 700, 0.09), 1.5, swell(3, 0.26, 0.18)));
  }),
  // Grab: a fistful of jacket.
  grab: () => build(0.24, (w) => {
    add(w, 0, air('band', 1900, 0.9, fade(2.6, 0.018, 0.005)));
    add(w, 0.055, air('band', 850, 0.8, fade(5, 0.032, 0.006)));
    add(w, 0.055, thump(glide(190, 110, 0.03), fade(0.4, 0.03)));
  }),

  // ---------- moving around ----------

  jump: () => build(0.15, (w) => {
    add(w, 0, air('band', (t) => 420 + 7500 * t, 3, swell(3, 0.13, 0.3)));
    add(w, 0, thump(glide(200, 120, 0.02), fade(0.2, 0.015)));
  }),
  walljump: () => build(0.2, (w) => {
    add(w, 0, air('band', 2300, 0.8, fade(3, 0.03)));
    add(w, 0, thump(glide(320, 140, 0.02), fade(0.7, 0.025)));
    add(w, 0.03, air('band', (t) => 600 + 8000 * t, 3, swell(2.6, 0.13, 0.3)));
  }),
  land: () => build(0.2, (w) => {
    add(w, 0, thump(glide(150, 75, 0.02), fade(0.6, 0.03)));
    add(w, 0, air('low', 520, 0.8, fade(1.6, 0.03)));
    add(w, 0.004, air('band', 3200, 0.8, fade(1, 0.02)));
    drive(w, 1.6);
  }),
  // Throw: the weapon tumbles through the air.
  throw: () => build(0.42, (w) => add(w, 0, air('band', 850, 1.6, (t) => swell(1, 0.42, 0.25)(t) * (0.12 + 0.88 * Math.sin(Math.PI * 10 * t) ** 2)))),
  // Crate: a wooden box lands and settles.
  crate: () => build(0.32, (w) => {
    const box: [number, number, number][] = [[118, 1, 0.055], [214, 0.8, 0.045], [347, 0.6, 0.032], [523, 0.45, 0.024], [870, 0.3, 0.014]];
    add(w, 0, struck(box));
    add(w, 0, air('low', 1300, 0.7, fade(1.2, 0.012)));
    add(w, 0.1, struck(box.map(([f, g, tau]) => [f * 1.12, g * 0.35, tau * 0.7])));
  }),

  // ---------- special ----------

  ko: () => build(2, (w) => {
    add(w, 0, air('high', 1200, 0.7, fade(2.5, 0.015)));
    add(w, 0, air('low', glide(7000, 420, 0.16), 0.8, fade(2.8, 0.24)));
    drive(w, 2.2);
    add(w, 0, thump(glide(120, 32, 0.12), fade(0.9, 0.35)));
    echo(w, [[0.17, 0.28], [0.36, 0.2], [0.6, 0.12]]);
    for (let k = 0; k < 34; k++) add(w, rnd(0.08, 1), struck([[rnd(250, 1800), rnd(0.05, 0.22), 0.02]]), 0.15);
  }),
  // Back in the match: a small chime.
  spawn: () => build(0.9, (w) => {
    [523, 659, 784, 1047].forEach((f, k) => add(w, k * 0.065, struck([[f, 0.6, 0.28], [f * 2, 0.2, 0.16], [f * 3.01, 0.08, 0.08]])));
  }),
  // Countdown: a big drum, then drum and cymbal.
  ready: () => build(0.5, (w) => {
    add(w, 0, struck([[152, 0.9, 0.12], [242, 0.6, 0.08], [331, 0.45, 0.06], [448, 0.3, 0.04]]));
    add(w, 0, air('band', 900, 0.7, fade(4, 0.016)));
    drive(w, 1.4);
  }),
  fight: () => build(1.5, (w) => {
    add(w, 0, struck([[131, 0.9, 0.18], [209, 0.6, 0.12], [286, 0.45, 0.09], [388, 0.3, 0.06]]));
    add(w, 0, air('band', 900, 0.7, fade(4, 0.02)));
    drive(w, 1.6);
    add(w, 0, air('high', 4200, 0.8, fade(0.9, 0.38)));
    add(w, 0, struck([[417, 0.12, 0.4], [633, 0.12, 0.35], [951, 0.1, 0.3], [1477, 0.1, 0.25], [2239, 0.08, 0.2]]));
  }),
  // Versus screen: a slab of iron dropped into place, two blades meeting over a deep boom, and the slabs tearing away.
  panel: () => build(0.9, (w) => {
    add(w, 0, air('low', glide(3200, 240, 0.05), 0.8, fade(2.6, 0.06)));
    add(w, 0, struck([[96, 0.9, 0.2], [171, 0.7, 0.16], [259, 0.5, 0.13], [402, 0.35, 0.1], [677, 0.22, 0.07]]));
    drive(w, 2);
    add(w, 0, thump(glide(110, 38, 0.06), fade(0.9, 0.16)));
    add(w, 0.03, air('high', 5200, 0.8, fade(0.35, 0.16)));
  }),
  versus: () => build(2.6, (w) => {
    add(w, 0, air('low', glide(5200, 180, 0.09), 0.8, fade(2.8, 0.16)));
    drive(w, 2.2);
    add(w, 0, thump(glide(92, 29, 0.16), fade(1.1, 0.5)));
    add(w, 0, struck(BLADE.map(([f, g, tau]) => [f * 0.82, g * 1.1, tau * 3.4])));
    add(w, 0.045, struck(BLADE.map(([f, g, tau]) => [f * 1.07, g * 0.8, tau * 3])));
    add(w, 0, air('high', 3800, 0.7, fade(0.5, 0.5)));
    echo(w, [[0.21, 0.25], [0.43, 0.14]]);
  }),
  open: () => build(0.7, (w) => {
    add(w, 0, air('band', (t) => 380 + 4200 * t * t, 0.9, swell(1.6, 0.6, 0.55)));
    add(w, 0.05, air('low', 500, 0.8, swell(0.9, 0.5, 0.4)));
  }),
  // Menu buttons.
  click: () => build(0.035, (w) => add(w, 0, struck([[1450, 1, 0.005], [2620, 0.5, 0.0035]]))),

  // ---------- the orchestra of the cutscenes (scores.ts) ----------

  // An impact frame: the picture tears, and the floor drops out from under it.
  crack: () => build(0.7, (w) => {
    for (const at of [0, 0.007, 0.019]) add(w, at, air('high', 1300, 0.7, fade(3, 0.009)));
    add(w, 0, air('band', glide(5200, 900, 0.05), 1.1, fade(3.4, 0.06)));
    add(w, 0.004, struck([[143, 0.9, 0.06], [2310, 0.24, 0.05], [3870, 0.16, 0.04]]));
    drive(w, 3);
    add(w, 0, thump(glide(150, 31, 0.05), fade(1.2, 0.17)));
  }),
  heart: () => build(0.5, (w) => {
    for (const [at, f, g] of [[0, 58, 1], [0.17, 49, 0.7]]) { add(w, at, thump(glide(f * 1.7, f, 0.02), fade(g, 0.075, 0.004))); add(w, at, air('low', 190, 0.8, fade(g, 0.03))); }
  }),
  taiko: () => build(1.1, (w) => {
    add(w, 0, air('band', 1500, 0.9, fade(1.7, 0.009)));
    add(w, 0, thump(glide(124, 65.4, 0.045), fade(1.1, 0.24)));
    add(w, 0, struck([[104, 0.42, 0.13], [150, 0.26, 0.09], [191, 0.16, 0.06]]));
    add(w, 0.004, air('low', 420, 0.8, fade(0.9, 0.05)));
    drive(w, 1.5);
    echo(w, [[0.09, 0.14], [0.21, 0.08]]);
  }),
  horn: () => build(2.3, (w) => {
    add(w, 0, filtered(saws(65.4, [0, 0.07, -0.08, 12.04]), (t) => 170 + 1500 * Math.min(1, t / 0.09) * Math.exp(-t / 0.75), 1.1, (t) => Math.min(1, t / 0.035) * Math.exp(-t / 0.85)));
    drive(w, 2.4);
    add(w, 0, thump(() => 65.4, fade(0.5, 0.7, 0.03)));
    echo(w, [[0.13, 0.2], [0.31, 0.13]]);
  }),
  strings: () => build(3, (w) => {
    add(w, 0, filtered(saws(261.6, [0, 0.09, -0.1, 0.17]), (t) => 1500 + 900 * Math.min(1, t / 0.6), 0.8, (t) => Math.min(1, t / 0.1) * Math.min(1, (3 - t) / 0.7) * (0.82 + 0.18 * Math.sin(t * 78))));
    echo(w, [[0.11, 0.24], [0.27, 0.16]]);
  }),
  stab: () => build(0.9, (w) => {
    for (const [n, g] of [[-12, 0.9], [0, 1], [3, 0.7], [7, 0.8], [12, 0.6]]) add(w, 0, filtered(saws(261.6 * 2 ** (n / 12), [0, 0.12, -0.11]), glide(5200, 700, 0.09), 0.9, fade(g, 0.13, 0.004)));
    add(w, 0, air('high', 2600, 0.7, fade(0.7, 0.012)));
    drive(w, 1.5);
    echo(w, [[0.08, 0.3], [0.19, 0.2], [0.33, 0.1]]);
  }),
  bass: () => build(0.34, (w) => {
    add(w, 0, filtered(saws(130.8, [0, 0.1, -12]), glide(3800, 260, 0.05), 3, fade(1, 0.12, 0.003)));
    drive(w, 3);
  }),
  koto: () => build(1.7, (w) => {
    add(w, 0, pluck(261.6, 1, 0.9965, 0.55));
    add(w, 0, pluck(262.3, 0.5, 0.995, 0.5));
    add(w, 0, struck([[1900, 0.3, 0.008], [820, 0.2, 0.02]]));
    echo(w, [[0.12, 0.16], [0.29, 0.1]]);
  }),
  bell: () => build(1.5, (w) => {
    add(w, 0, (t) => [[1, 0.8, 0.42], [2.01, 0.22, 0.2], [3.98, 0.3, 0.1], [6.8, 0.12, 0.035]].reduce((v, [m, g, tau]) => v + Math.sin(2 * Math.PI * 523.25 * m * t) * g * Math.exp(-t / tau), 0));
    add(w, 0, struck([[4100, 0.12, 0.005]]));
    echo(w, [[0.14, 0.2], [0.32, 0.12]]);
  }),
  riser: () => build(1.05, (w) => {
    add(w, 0, air('band', (t) => 260 + 6800 * (t / 1) ** 2.4, 1.6, swell(3.4, 1.04, 0.97)));
    add(w, 0, filtered(saws(130.8, [0, 0.2, -0.2]), (t) => 300 + 4200 * t * t, 1.4, (t) => 0.5 * (t / 1.05) ** 2 * (0.6 + 0.4 * Math.sin(2 * Math.PI * (7 * t + 9 * t * t)))));
    add(w, 0, thump((t) => 60 * 2 ** (t * 2.6), swell(0.5, 1.04, 0.95)));
  }),
  /** Water over the whole screen, and off again. */
  flood: () => build(0.75, (w) => {
    add(w, 0, air('low', (t) => 300 + 2600 * Math.sin(Math.min(1, t / 0.6) * Math.PI) ** 2, 0.9, swell(1.5, 0.72, 0.34)));
    add(w, 0, air('band', glide(900, 3200, 0.2), 0.7, swell(0.7, 0.6, 0.3)));
    for (let i = 0; i < 16; i++) bubble(w, rnd(0.08, 0.6), rnd(380, 1100), rnd(0.04, 0.14), rnd(0.012, 0.03));
  }),
  applause: () => build(1.7, (w) => {
    for (let k = 0; k < 330; k++) { const at = rnd(0, 1.45); add(w, at, air('band', rnd(900, 2600), 1.6, fade(rnd(0.3, 1) * Math.min(1, at / 0.25 + 0.2) * Math.min(1, (1.6 - at) / 0.5), 0.007)), 0.05); }
    add(w, 0, air('band', 1500, 0.8, swell(0.5, 1.65, 0.4)));
  }),
} satisfies Record<string, () => Wave>;
/** How loud each one is, in dB: a power as loud as it needs to be, everybody's jabs the same. */
const LOUD: Partial<Record<keyof typeof FEATS | keyof typeof VOICES, number>> = {
  phoenix: -7.5, blaze: -10, fireball: -8.5, beam: -7, puff: -13, firebird: -7, sunburst: -6.5, pillar: -8, gravity: -7, quake: -8.5, meteor: -7, colossus: -8.5, slam: -7.5, cyclone: -10.5, vanish: -15, slice: -11, claws: -11.5, shadows: -10, cuts: -8.5, bloom: -7.5,
  zap: -9.5, lash: -9, warp: -12.5, thunder: -7, shoot: -9, dragon: -8, skybolt: -6.5, streak: -9.5, spark: -12, starfall: -8, charge: -9, brim: -9.5, nova: -7.5, gather: -8, newstar: -7, cable: -13, lines: -11, tug: -9, weave: -10.5, stuck: -10.5, cradle: -8.5, puppets: -10.5, shears: -8.5,
  clash: -8.5, parry: -8.5, punish: -8.5, breakout: -8, windup: -11, slip: -12, tech: -11, guts: -11, blade: -11, bladeSwing: -11, bladePickup: -11, hammer: -7.5, hammerSwing: -12, hammerPickup: -13, gun: -8.5, bullet: -10, hover: -18, senBig: -6.5, senCut: -7.5, senClick: -9.5, senOut: -12, senIn: -10.5, senStill: -13, senWell: -10, senStep: -12.5, confirm: -9, back: -15, junCut: -10.5,
};
const loud = (name: string) => LOUD[name as keyof typeof LOUD] ?? (/Big$/.test(name) ? -7 : /Heavy$/.test(name) ? -9 : /[ABCD]$/.test(name) ? -10.5 : /Step$/.test(name) ? -14 : -12);
const leveled = <T extends Record<string, () => Wave>>(all: T) => Object.fromEntries(Object.entries(all).map(([name, make]) => [name, () => level(make(), loud(name))])) as T;
/** Everything there is: what is written here, the powers and weapons (feats.ts), and what every fighter has of their own (voices.ts). */
export const RECIPES = { ...COMMON, ...leveled(FEATS), ...leveled(VOICES) };

export type SoundName = keyof typeof RECIPES;

/** Steady rain on a rooftop: a soft hiss, and drops pattering on stone, tin and puddles. */
export function rainLoop(seconds = 7): Wave {
  const lap = 0.4;
  const w = blank(seconds + lap);
  const gust: Curve = (t) => 1 + 0.18 * Math.sin((t / seconds) * 2 * Math.PI);
  add(w, 0, air('low', 2300, 0.6, (t) => 0.3 * gust(t)));
  add(w, 0, air('low', 420, 0.7, (t) => 0.12 * gust(t))); // more than this sounds like a storm wind
  for (let k = 0; k < seconds * 95; k++) {
    const at = rnd(0, seconds + lap), f = rnd(800, 3600), g = 0.04 + 0.42 * Math.random() ** 5;
    if (k % 13) add(w, at, thump((t) => f * (1 + 14 * t), fade(g, rnd(0.002, 0.006))), 0.03);
    else add(w, at, struck([[f * 0.32, g * 0.5, 0.03], [f * 0.53, g * 0.35, 0.02], [f * 0.91, g * 0.2, 0.012]]), 0.12); // on tin
  }
  return looped(w, seconds);
}
/** Surf on a beach far enough away to talk over: two waves come in, break and run out over the sand, over a calm sea. */
export function seaLoop(seconds = 13): Wave {
  const w = blank(seconds + 0.4), round = (t: number) => ((t % seconds) + seconds) % seconds;
  const wave = (at: number, size: number): Curve => (t) => { const d = round(t - at); return size * (d < 2.4 ? Math.sin((d / 2.4) * (Math.PI / 2)) ** 3 : Math.exp(-(d - 2.4) / 1.5)); };
  const [one, two] = [wave(0.6, 1), wave(7.4, 0.76)], foam = (t: number) => { const d = one(t - 0.7) + two(t - 0.7); return d * d; };
  add(w, 0, air('low', (t) => 260 + 520 * (one(t) + two(t)), 0.6, (t) => 0.2 + 0.7 * (one(t) + two(t))));
  add(w, 0, air('band', (t) => 1500 + 900 * foam(t), 0.5, (t) => 0.02 + 0.2 * foam(t)));
  for (let k = 0; k < seconds * 60; k++) { const at = rnd(0, seconds + 0.4), f = rnd(1800, 5200), g = 0.3 * foam(at) * Math.random() ** 3; if (g > 0.003) add(w, at, thump((t) => f * (1 + 9 * t), fade(g, 0.004)), 0.03); } // bubbles
  return looped(w, seconds);
}
/** The end of `w` runs on into its start, `seconds` later; as loud as it can be. */
function looped(w: Wave, seconds: number): Wave {
  const n = Math.floor(seconds * RATE), fadeIn = w.length - n;
  const out = w.slice(0, n);
  for (let i = 0; i < fadeIn; i++) out[i] = w[i] * Math.sqrt(i / fadeIn) + w[n + i] * Math.sqrt(1 - i / fadeIn);
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return out.map((v) => v / peak);
}

export const TAKES = 3; // recordings of each sound, so repeats aren't identical
const LONG = 1.2 * RATE; // but one is enough of what goes on for longer than this
const FIRST: SoundName[] = ['click', 'hover', 'confirm', 'back', 'panel', 'versus', 'open', 'ready', 'fight']; // heard in the menu, or right after it

/** Every sound there is, named `ko0`, `ko1`...: the menu, the surf and the rain for each ear, one take of all the others, then the spare takes. */
export function* everySound(): Generator<[id: string, wave: Wave]> {
  const rest = new Set(Object.keys(RECIPES) as SoundName[]);
  const make = (name: SoundName, take: number): [string, Wave] => { const wave = RECIPES[name](); if (wave.length > LONG) rest.delete(name); return [name + take, wave]; };
  for (const name of FIRST) yield make(name, 0);
  for (const [name, loop] of [['sea', seaLoop], ['rain', rainLoop]] as const) for (const ear of [0, 1]) yield [name + ear, loop()];
  for (let take = 0; take < TAKES; take++) for (const name of take ? [...rest] : (Object.keys(RECIPES) as SoundName[])) if (take || !FIRST.includes(name)) yield make(name, take);
}
