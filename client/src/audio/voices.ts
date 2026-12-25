// What each fighter sounds like. Everybody is made of something else, and it is never the same thing at another pitch:
// Ace leather and gas flames, Brick loose rock, Zip wooden clappers and silk, Volt arcs of current, Comet tuned starlight,
// Twine wood, wire and a music box, Jun skin, bone and one knife, Shinji the air that is missing where he hit, Arsen a rack full of steel,
// Sen water, and wood that a blade slides into, Vesper two edges and a fire that breathes in.
// `npm test` measures that they stay apart. For each: four light hits (A to D), a heavy one, the biggest one, two swings, a dash and a step.
import { add, air, arc, backwards, body, build, drive, echo, fade, filtered, glide, gravel, grains, knock, pops, ring, rnd, room, saws, sparks, struck, swell, thump, tube, twang, whoomp, wobble, type Curve, type Modes, type Wave } from './tools';

const LEATHER: Modes = [[128, 1, 0.03], [236, 0.8, 0.02], [410, 0.55, 0.013], [770, 0.4, 0.008], [1480, 0.22, 0.004]];
const ROCK: Modes = [[168, 1, 0.034], [281, 0.9, 0.028], [447, 0.8, 0.022], [713, 0.6, 0.015], [1130, 0.45, 0.009], [1890, 0.3, 0.005]];
const SLAB: Modes = [[61, 1, 0.09], [97, 0.9, 0.07], [158, 0.8, 0.05], [262, 0.6, 0.035], [431, 0.4, 0.02]];
const CLAPPER: Modes = [[1180, 1, 0.017], [2240, 0.8, 0.012], [3510, 0.45, 0.007], [5230, 0.2, 0.004]];
const BAMBOO: Modes = [[392, 1, 0.05], [1015, 0.5, 0.02], [1910, 0.25, 0.01]];
const PUPPET: Modes = [[534, 1, 0.022], [876, 0.8, 0.017], [1395, 0.6, 0.011], [2310, 0.35, 0.006]];
const STEEL: Modes = [[2930, 0.8, 0.16], [4410, 0.7, 0.12], [6170, 0.5, 0.09], [8350, 0.35, 0.06]];
const BONE: Modes = [[690, 1, 0.009], [1240, 0.8, 0.007], [2150, 0.6, 0.004]];
const SKIN: Modes = [[340, 0.5, 0.012], [980, 1, 0.006], [1720, 0.9, 0.0045], [2890, 0.6, 0.003]];
/** A long blade that goes on singing, a short one that doesn't, and the anvil they all came from. */
const BLADE: Modes = [[1310, 1, 0.2], [2087, 0.8, 0.24], [3390, 0.7, 0.15], [5230, 0.4, 0.09]];
const SHORT: Modes = [[2470, 1, 0.03], [3880, 0.8, 0.022], [5410, 0.5, 0.014]];
const ANVIL: Modes = [[204, 0.9, 0.13], [577, 1, 0.3], [1093, 0.8, 0.24], [1874, 0.6, 0.15], [3210, 0.35, 0.08]];
/** A bell of `f`: what hums under the note, the note, and a third in it that is a little sad. `long` how long it goes on. */
const bell = (f: number, g: number, long: number): Curve => struck(([[0.5, 0.7, 1.4], [1, 1, 1], [1.19, 0.62, 0.72], [1.5, 0.34, 0.5], [2, 0.8, 0.44], [2.52, 0.26, 0.26], [3.01, 0.3, 0.2], [4.1, 0.2, 0.11], [5.4, 0.12, 0.07]] as const).map(([m, a, tau]) => [m * f, a * g, tau * long]));
const OAK: Modes = [[142, 1, 0.036], [233, 0.9, 0.027], [371, 0.6, 0.018], [640, 0.42, 0.01], [1080, 0.2, 0.006]];
const IRON: Modes = [[1720, 1, 0.016], [2630, 0.8, 0.012], [3940, 0.45, 0.008]];
const POLE: Modes = [[287, 1, 0.045], [612, 0.7, 0.03], [1490, 0.35, 0.014]];
const TINE: Modes = [[1, 1, 0.5], [6.27, 0.3, 0.05], [17.5, 0.1, 0.012]];
/** Comet never plays a wrong note: whatever happens, it is on this scale. */
const NOTE = (n: number) => 523.25 * 2 ** ([0, 2, 4, 7, 9][((n % 5) + 5) % 5] / 12 + Math.floor(n / 5));
const tine = (f: number, g: number): Curve => struck(TINE.map(([m, a, tau]) => [m * f, a * g, tau]));
/** Glass and light: a note with a wet edge. */
const star = (n: number, g: number, tau = 0.2): Curve => ring(() => NOTE(n), 3.007, fade(2.2, tau * 0.35), fade(g, tau, 0.001));
const glitter = (w: Wave, from: number, len: number, n: number, gain: number) => grains(w, from, len, n, () => star(8 + Math.floor(rnd(0, 9)), gain * rnd(0.3, 1), rnd(0.03, 0.12)), 0.5, 1.3);
/** Cloth pulled tight: a hiss that flaps. */
const silk = (len: number, a: number, b: number, gain: number, flap = 46): Curve => { const lift = swell(gain, len, 0.3); return air('band', (t) => a + (b - a) * Math.min(1, t / len), 3.2, (t) => lift(t) * (0.45 + 0.55 * Math.abs(Math.sin(Math.PI * flap * t)))); };
/** Breath over the end of a bamboo flute. */
const flute = (f: Curve, len: number, gain: number): Curve => { const g = swell(gain, len, 0.25); return tube(air('band', (t) => f(t) * 1.02, 2, g), (t) => 1 / f(t), 0.93, 0.15); };
const drop = (f: number, gain: number): Curve => thump((t) => f * (0.62 + 9 * t), fade(gain, 0.034, 0.003));
const wire = (f0: number, f1: number, tau: number, gain: number, back = 0.988): Curve => twang(glide(f0, f1, tau), gain, back, 0.18);
/** The air is gone, and comes back all at once. */
const vacuum = (w: Wave, len: number) => { add(w, 0, air('band', (t) => 500 + 5200 * (t / len) ** 2, 1.1, (t) => (t < len ? 1.7 * (t / len) ** 4 : 0)), len); };

export const VOICES = {
  // ---------- Ace: gloves, and gas catching light ----------

  aceA: () => build(0.22, (w) => { add(w, 0, knock(LEATHER, 0.0032, 0.55)); add(w, 0.004, air('low', 620, 0.8, fade(0.5, 0.016))); pops(w, 0.03, 0.12, 5, 0.5); }), // a jab: leather, and a few sparks off it
  aceB: () => build(0.4, (w) => { add(w, 0, knock(LEATHER, 0.006, 0.4, 0.62, 1.1)); add(w, 0.012, whoomp(0.34, 0.95, 1.9)); add(w, 0.012, air('band', glide(900, 340, 0.09), 1.1, (t) => swell(0.9, 0.3, 0.2)(t) * (0.55 + 0.45 * Math.sin(t * 190)))); pops(w, 0.05, 0.28, 8, 0.6); }), // into the ribs, and his glove flares up
  aceC: () => build(0.42, (w) => { add(w, 0, knock([[310, 1, 0.012], [890, 0.9, 0.006], [1660, 0.6, 0.004]], 0.0011, 0.7)); add(w, 0.01, air('high', (t) => 3200 + 2600 * t / 0.3, 0.8, (t) => 0.62 * Math.min(1, t / 0.02) * Math.exp(-t / 0.1) * (0.7 + 0.3 * Math.random()))); pops(w, 0.03, 0.3, 26, 0.8); }), // a shin, and it sizzles where it was
  aceD: () => build(0.46, (w) => { add(w, 0, knock(LEATHER, 0.003, 0.5, 1.1)); add(w, 0.052, knock(LEATHER, 0.005, 0.5, 0.74, 1.5)); add(w, 0.06, whoomp(0.36, 0.75, 1.1)); pops(w, 0.1, 0.3, 14, 0.7); }), // one-two, and the second one burns
  aceHeavy: () => build(0.95, (w) => { add(w, 0, knock(LEATHER, 0.007, 0.5, 0.58, 1.9)); add(w, 0, knock(BONE, 0.0008, 0.5, 0.8, 0.5)); drive(w, 1.3); add(w, 0.03, whoomp(0.72, 1.25, 1.2)); add(w, 0.01, thump(glide(104, 40, 0.06), fade(0.8, 0.16))); pops(w, 0.08, 0.7, 40, 0.9); room(w, 0.7, 0.16); }),
  aceBig: () => build(1.5, (w) => { add(w, 0, knock(LEATHER, 0.008, 0.6, 0.5, 2)); drive(w, 1.5); add(w, 0.02, whoomp(1.2, 1.9, 1.7)); add(w, 0.02, air('band', (t) => 380 + 1500 * Math.min(1, t / 0.4), 0.8, (t) => swell(1.1, 1, 0.2)(t) * (0.6 + 0.4 * Math.sin(t * 71 + 3 * Math.sin(t * 23))))); add(w, 0, thump(glide(120, 33, 0.09), fade(1, 0.3))); pops(w, 0.1, 1.2, 80, 1); room(w, 1.2, 0.24); }),
  aceSwing: () => build(0.2, (w) => { const f = wobble(38, 0.8); add(w, 0, air('low', (t) => 420 + 900 * swell(1, 0.19, 0.4)(t), 1.1, (t) => swell(1, 0.19, 0.4)(t) * f(t))); pops(w, 0.05, 0.12, 4, 0.16); }),
  aceSwing2: () => build(0.36, (w) => { add(w, 0, whoomp(0.34, 1, 1.5)); add(w, 0, air('band', glide(300, 1300, 0.16), 1, swell(0.8, 0.34, 0.6))); pops(w, 0.1, 0.22, 10, 0.4); }),
  aceDash: () => build(0.42, (w) => { add(w, 0, knock(LEATHER, 0.004, 0.6, 0.9, 0.4)); add(w, 0.01, whoomp(0.38, 0.9, 1.8)); add(w, 0, air('band', glide(700, 2400, 0.1), 1, swell(0.8, 0.3, 0.2))); pops(w, 0.05, 0.3, 14, 0.5); }),
  aceStep: () => build(0.13, (w) => { add(w, 0, knock([[142, 1, 0.014], [330, 0.4, 0.007]], 0.005, 0.8)); add(w, 0.008, air('high', 3400, 0.7, fade(0.1, 0.014))); }),

  // ---------- Brick: nothing on him is soft ----------

  brickA: () => build(0.3, (w) => { add(w, 0, knock(ROCK, 0.0009, 0.5)); add(w, 0.007, knock(ROCK, 0.0007, 0.5, 1.31, 0.6)); gravel(w, 0.03, 0.2, 9, 0.5); }), // stone on something softer
  brickB: () => build(0.42, (w) => { add(w, 0, knock(SLAB, 0.004, 0.5, 1.3)); add(w, 0.02, body(grit(0.24, 210, 0.5), ROCK, 0.8)); gravel(w, 0.05, 0.3, 8, 0.4, 300, 1500); }), // it lands, and then it slides
  brickC: () => build(0.36, (w) => { for (const [i, at] of [0, 0.011, 0.018, 0.036, 0.041, 0.067].entries()) add(w, at, knock(ROCK, 0.0006, 0.6, rnd(0.8, 1.9), 1 - i * 0.12)); gravel(w, 0.05, 0.26, 16, 0.55, 700, 4200); }), // something in there breaks
  brickD: () => build(0.6, (w) => { const [a, b]: Modes[] = [[[830, 1, 0.026], [1370, 0.9, 0.018], [2190, 0.7, 0.011], [3300, 0.4, 0.006]], [[610, 1, 0.02], [1490, 0.7, 0.012]]]; add(w, 0, knock(a, 0.0004, 0.4, 1, 1.5)); for (const [at, g] of [[0.1, 0.7], [0.178, 0.5], [0.234, 0.36], [0.272, 0.26], [0.297, 0.18]]) add(w, at, knock(b, 0.0005, 0.4, rnd(0.9, 1.2), g)); }), // two boulders, and one of them bounces
  brickHeavy: () => build(1.3, (w) => { add(w, 0, knock(SLAB, 0.005, 0.8, 0.9, 2)); add(w, 0, knock(ROCK, 0.0011, 0.8, 0.7, 1.4)); add(w, 0.012, knock(ROCK, 0.0009, 0.7, 1.1, 1)); drive(w, 1.7); add(w, 0, thump(glide(84, 29, 0.09), fade(1.1, 0.3))); gravel(w, 0.05, 1, 74, 0.75, 240, 2900); gravel(w, 0.03, 0.4, 14, 1.2, 140, 420); room(w, 0.8, 0.14); }),
  brickBig: () => build(2.2, (w) => { for (const [at, p] of [[0, 0.7], [0.03, 0.95], [0.075, 0.6]]) { add(w, at, knock(SLAB, 0.006, 1, p, 2)); add(w, at, knock(ROCK, 0.001, 0.9, p, 1.2)); } drive(w, 2); add(w, 0, body(grit(1.6, 60, 0.9), SLAB, 0.9)); add(w, 0, thump(glide(74, 22, 0.2), fade(1.3, 0.6))); gravel(w, 0.08, 1.9, 150, 0.8, 200, 2600); gravel(w, 0.05, 1, 26, 1.4, 110, 360); room(w, 1.6, 0.26, 0.6); }),
  brickSwing: () => build(0.36, (w) => { add(w, 0, air('low', 210, 1.6, swell(1.4, 0.34, 0.45))); add(w, 0.04, body(grit(0.22, 90, 0.16), ROCK, 0.7)); }),
  brickSwing2: () => build(0.6, (w) => { add(w, 0, air('low', (t) => 120 + 260 * swell(1, 0.56, 0.6)(t), 2.2, swell(1.6, 0.56, 0.6))); add(w, 0, thump((t) => 34 + 30 * t, swell(0.5, 0.55, 0.6))); add(w, 0.05, body(grit(0.4, 60, 0.22), ROCK, 0.55)); }),
  brickDash: () => build(0.5, (w) => { add(w, 0, knock(SLAB, 0.004, 0.6, 1.5, 0.8)); add(w, 0.02, body(grit(0.42, 160, 0.9), ROCK, 0.9)); gravel(w, 0.03, 0.4, 24, 0.5, 500, 2600); }),
  brickStep: () => build(0.4, (w) => { add(w, 0, knock(SLAB, 0.007, 0.5, 0.85, 1.2)); add(w, 0, thump(glide(70, 36, 0.03), fade(0.5, 0.07))); gravel(w, 0.03, 0.24, 6, 0.22); }),

  // ---------- Zip: you hear where he was ----------

  zipA: () => build(0.12, (w) => { add(w, 0, knock(CLAPPER, 0.0005, 0.3)); }), // one clean clack
  zipB: () => build(0.16, (w) => { add(w, 0, air('high', 3600, 0.8, fade(0.5, 0.0025))); add(w, 0.014, air('band', 2500, 2.4, fade(1.6, 0.006))); add(w, 0.014, silk(0.12, 5200, 2100, 0.7, 70)); }), // a sleeve, snapped straight
  zipC: () => build(0.26, (w) => { add(w, 0, knock(CLAPPER, 0.0004, 0.2, 1.42, 0.7)); add(w, 0.032, knock(CLAPPER, 0.0005, 0.3, 0.9)); add(w, 0.02, knock(STEEL, 0.0002, 0.3, 1.3, 0.16)); }), // two, close together
  zipD: () => build(0.42, (w) => { add(w, 0, knock(BAMBOO, 0.0011, 0.3, 1, 0.8)); add(w, 0, flute(glide(660, 440, 0.06), 0.36, 0.9)); add(w, 0.004, silk(0.24, 1800, 6400, 0.3, 30)); }), // hollow bamboo, and wind through it
  zipHeavy: () => build(0.8, (w) => { for (const [at, p, g] of [[0, 1.3, 0.35], [0.05, 1.15, 0.55], [0.085, 1, 1.4]]) add(w, at, knock(CLAPPER, 0.0006, 0.4, p, g)); add(w, 0.085, knock(BAMBOO, 0.0014, 0.4, 0.72, 0.9)); add(w, 0.09, flute((t) => 330 + 210 * Math.exp(-t / 0.08), 0.6, 0.42)); add(w, 0.085, silk(0.5, 7000, 1500, 0.5, 26)); room(w, 0.9, 0.2, 0.3); }), // ta, ta-TAK, and the wind behind it
  zipBig: () => build(1.6, (w) => { add(w, 0, knock(BAMBOO, 0.002, 0.4, 0.55, 1.5)); add(w, 0, knock(CLAPPER, 0.0008, 0.5, 0.8, 1.2)); add(w, 0.02, flute((t) => 196 + 60 * Math.sin(t * 6), 1.3, 0.6)); add(w, 0.02, flute((t) => 294 + 50 * Math.sin(t * 5 + 2), 1.2, 0.4)); add(w, 0, silk(1.1, 900, 5200, 0.6, 19)); add(w, 0.12, knock(STEEL, 0.0003, 0.2, 0.8, 0.18)); room(w, 1.6, 0.34, 0.25); }),
  zipSwing: () => build(0.11, (w) => { add(w, 0, silk(0.1, 3200, 7600, 1, 90)); }),
  zipSwing2: () => build(0.26, (w) => { add(w, 0, silk(0.24, 1700, 8200, 1, 52)); add(w, 0, flute((t) => 520 + 900 * t, 0.22, 0.3)); }),
  zipDash: () => build(0.24, (w) => { add(w, 0, silk(0.2, 8200, 1900, 1, 64)); add(w, 0.005, flute(glide(880, 300, 0.05), 0.2, 0.24)); }),
  zipStep: () => build(0.05, (w) => { add(w, 0, air('band', 2900, 1.4, swell(1, 0.045, 0.3))); }),

  // ---------- Volt: he is not touching you, the current is ----------

  voltA: () => build(0.13, (w) => { add(w, 0, body(arc(() => 236, fade(1, 0.028)), [[1700, 1, 0.0012], [3400, 0.7, 0.0008]])); add(w, 0, air('high', 5200, 0.8, fade(0.6, 0.0016))); }), // bzt
  voltB: () => build(0.3, (w) => { add(w, 0, body(arc(glide(150, 74, 0.09), swell(1, 0.28, 0.08), 0.3), [[620, 1, 0.002], [1500, 0.8, 0.0012], [2900, 0.4, 0.0008]])); }), // bzzzrt, lower and longer
  voltC: () => build(0.24, (w) => { for (const at of [0, 0.021, 0.034, 0.075, 0.082, 0.13]) add(w, at, knock([[rnd(1700, 4200), 1, 0.0032], [rnd(5000, 8000), 0.7, 0.0014]], 0.00012, 0.8, 1, rnd(0.5, 1.2))); add(w, 0, sparks(fade(2600, 0.07), fade(0.6, 0.08))); add(w, 0, body(arc(() => 118, fade(0.5, 0.05), 0.6), [[1400, 1, 0.0014]])); }), // static off a doorknob
  voltD: () => build(0.34, (w) => { for (const [at, f] of [[0, 180], [0.07, 270], [0.13, 405]]) add(w, at, body(arc(() => f, fade(1, 0.03), 0.05), [[f * 6, 1, 0.0016], [f * 11, 0.6, 0.001]]), 0.12); }), // three rungs up a ladder
  voltHeavy: () => build(1.1, (w) => { add(w, 0, air('high', 1600, 0.7, fade(1.4, 0.006))); add(w, 0, body(arc(glide(128, 58, 0.2), fade(1.7, 0.2), 0.5), [[480, 1, 0.003], [1300, 0.9, 0.0016], [3300, 0.7, 0.0009]])); add(w, 0, sparks(fade(3200, 0.2), fade(0.8, 0.22))); drive(w, 1.4); for (const at of [0.19, 0.27, 0.41, 0.47, 0.66]) add(w, at, knock([[rnd(1800, 5200), 1, 0.002]], 0.0002, 0.9, 1, rnd(0.4, 0.9))); add(w, 0.03, air('low', glide(700, 90, 0.16), 0.9, swell(0.9, 0.9, 0.1))); room(w, 0.8, 0.14, 0.3); }),
  voltBig: () => build(1.9, (w) => { add(w, 0, body(arc((t) => 70 + 520 * (t / 0.13) ** 2, (t) => (t < 0.13 ? 0.2 + t * 5 : 0), 0.1), [[900, 1, 0.002], [2600, 0.8, 0.001]]), 0.13); for (const d of [0, 0.006, 0.02, 0.05]) add(w, 0.13 + d, air('high', 900, 0.7, fade(2.4, 0.009))); add(w, 0.13, body(arc(glide(96, 44, 0.3), fade(1.8, 0.3), 0.6), [[340, 1, 0.004], [1100, 0.9, 0.002], [3100, 0.7, 0.001]])); drive(w, 1.7); for (const [at, g] of [[0.16, 1], [0.34, 0.7], [0.55, 0.8], [0.86, 0.45]]) add(w, at, air('low', glide(1100, 80, 0.12), 0.8, swell(g, 0.55, 0.12))); room(w, 1.5, 0.24, 0.5); }), // it charges, and it goes
  voltSwing: () => build(0.24, (w) => { const near = swell(1, 0.23, 0.45); add(w, 0, filtered(saws(100, [0, 0.05, 12]), (t) => 260 + 2100 * near(t), 2.4, near)); }), // a transformer going by
  voltSwing2: () => build(0.38, (w) => { const near = swell(1, 0.36, 0.55); add(w, 0, filtered(saws(60, [0, 0.07, 12, 19]), (t) => 200 + 3200 * near(t), 3, near)); add(w, 0.05, body(arc((t) => 90 + 300 * t, swell(0.6, 0.3, 0.6), 0.4), [[2200, 1, 0.001]])); }),
  voltDash: () => build(0.3, (w) => { add(w, 0, body(arc((t) => 700 * Math.exp(-t / 0.05) + 80, fade(1.3, 0.08), 0.1), [[1300, 1, 0.0018], [3900, 0.7, 0.0008]])); add(w, 0.09, knock([[4100, 1, 0.0015]], 0.0002, 0.8)); }),
  voltStep: () => build(0.07, (w) => { add(w, 0, body(arc(() => 310, fade(1, 0.014)), [[2600, 1, 0.001]])); }),

  // ---------- Comet: every hit is a note, and the string is the tune ----------

  cometA: () => build(0.34, (w) => { add(w, 0, thump(glide(NOTE(0) * 3.4, NOTE(0) * 0.5, 0.016), fade(0.9, 0.05))); add(w, 0.008, star(5, 0.35, 0.09)); }), // pew
  cometB: () => build(0.38, (w) => { add(w, 0, thump((t) => NOTE(1) * (0.4 + 7 * t), fade(1, 0.055, 0.002))); add(w, 0.05, star(7, 0.34, 0.1)); add(w, 0.09, star(8, 0.2, 0.08)); }), // bwip, the other way around
  cometC: () => build(0.46, (w) => { [2, 4, 7, 9].forEach((n, i) => add(w, i * 0.026, star(n, 0.6 - i * 0.08, 0.1))); add(w, 0, thump(glide(420, 120, 0.02), fade(0.5, 0.04))); }), // four notes up
  cometD: () => build(0.62, (w) => { for (const [n, d] of [[0, 0], [3, 0.004], [5, 0.009], [7, 0.013]] as const) add(w, d, star(n, 0.5, 0.18)); add(w, 0, tube(air('band', 2600, 0.8, fade(0.9, 0.04)), (t) => 0.0011 + 0.0024 * t, 0.86, 0.1)); glitter(w, 0.06, 0.4, 7, 0.16); }), // the whole chord
  cometHeavy: () => build(1.3, (w) => { add(w, 0, air('high', 3000, 0.7, fade(0.7, 0.004))); add(w, 0, tube(air('band', glide(4200, 500, 0.12), 0.8, fade(1.6, 0.11)), (t) => 0.0006 + 0.009 * t, 0.9, 0.12)); add(w, 0, thump(glide(310, 46, 0.045), fade(1.1, 0.16))); add(w, 0.01, filtered(saws(NOTE(-5), [0, 0.12, 7, 12, 16]), glide(5200, 420, 0.16), 1.4, fade(0.9, 0.2, 0.003))); glitter(w, 0.05, 0.95, 26, 0.24); room(w, 1, 0.2, 0.15); }),
  cometBig: () => build(2.3, (w) => { glitter(w, 0.02, 0.2, 14, 0.4); backwards(w, 0, 0.26); add(w, 0.26, tube(air('band', glide(6000, 300, 0.3), 0.7, fade(1.9, 0.3)), (t) => 0.0005 + 0.0065 * t, 0.92, 0.1)); add(w, 0.26, thump(glide(360, 34, 0.08), fade(1.3, 0.4))); for (const [d, n] of [[0, -5], [0.02, -2], [0.04, 0], [0.06, 2], [0.09, 5]] as const) add(w, 0.26 + d, filtered(saws(NOTE(n), [0, 0.13, -0.12]), glide(6000, 600, 0.4), 1, fade(0.42, 0.5, 0.004))); glitter(w, 0.35, 1.7, 60, 0.26); room(w, 1.8, 0.3, 0.1); }),
  cometSwing: () => build(0.24, (w) => { add(w, 0, tube(air('band', 1900, 0.7, swell(0.6, 0.22, 0.4)), (t) => 0.0034 - 0.011 * t, 0.9, 0.05)); }),
  cometSwing2: () => build(0.44, (w) => { add(w, 0, tube(air('band', 1400, 0.6, swell(0.7, 0.4, 0.5)), (t) => 0.0062 - 0.013 * t, 0.93, 0.04)); glitter(w, 0.1, 0.28, 8, 0.16); }),
  cometDash: () => build(0.5, (w) => { add(w, 0, tube(air('band', 2400, 0.6, swell(0.8, 0.34, 0.15)), (t) => 0.0008 + 0.011 * t, 0.92, 0.05)); [5, 7, 8, 10].forEach((n, i) => add(w, 0.02 + i * 0.035, star(n, 0.3, 0.09))); }),
  cometStep: () => build(0.16, (w) => { add(w, 0, star(5 + Math.floor(rnd(0, 5)), 0.6, 0.04)); add(w, 0, knock([[190, 1, 0.01]], 0.003, 0.4, 1, 0.7)); }),

  // ---------- Twine: an old puppet, and what it hangs from ----------

  twineA: () => build(0.26, (w) => { for (const [at, g] of [[0, 1], [0.038, 0.62], [0.068, 0.44], [0.091, 0.33], [0.108, 0.24], [0.121, 0.17]]) add(w, at, knock(PUPPET, 0.0009, 0.3, rnd(0.8, 1.15), g)); add(w, 0, wire(140, 118, 0.05, 0.4, 0.95)); }), // loose joints, rattling
  twineB: () => build(0.5, (w) => { add(w, 0, wire(330, 176, 0.08, 1)); add(w, 0, knock(PUPPET, 0.0007, 0.3, 1.2, 0.3)); }), // dwoing
  twineC: () => build(0.28, (w) => { for (let i = 0; i < 5; i++) add(w, i * 0.021 - i * i * 0.0014, knock([[1900 + i * 160, 1, 0.003], [3700, 0.5, 0.002]], 0.0002, 0.4, 1, 0.5 + i * 0.08)); add(w, 0.09, knock(PUPPET, 0.0011, 0.4, 0.7, 1.2)); }), // a ratchet, and then the arm it winds up
  twineD: () => build(0.6, (w) => { add(w, 0, twang(glide(74, 65, 0.05), 1.1, 0.99, 0.42, 0.012)); add(w, 0, air('high', 3000, 0.8, fade(0.4, 0.002))); add(w, 0.002, knock(PUPPET, 0.0006, 0.4, 1.5, 0.6)); add(w, 0.06, tine(1318, 0.12)); }), // the thickest string, slapped
  twineHeavy: () => build(1.2, (w) => { add(w, 0, wire(240, 1500, 0.05, 1.2, 0.985)); add(w, 0.05, air('high', 2400, 0.8, fade(1.2, 0.005))); for (const [i, at] of [0.055, 0.075, 0.11, 0.135, 0.19, 0.26, 0.31, 0.43].entries()) add(w, at, knock(PUPPET, 0.0009, 0.4, rnd(0.55, 1.3), 1.5 - i * 0.15)); add(w, 0.055, thump(glide(150, 58, 0.04), fade(0.7, 0.1))); [0, 0.13, 0.22].forEach((d, i) => add(w, 0.3 + d, tine([1318, 1245, 988][i], 0.14))); room(w, 0.8, 0.16); }), // the cable goes, and all of him comes down
  twineBig: () => build(2.4, (w) => { for (let i = 0; i < 6; i++) add(w, i * 0.018, wire(rnd(160, 520), rnd(90, 1900), rnd(0.04, 0.2), 0.7, 0.99)); for (let i = 0; i < 20; i++) add(w, 0.06 + rnd(0, 1) ** 2 * 1.1, knock(PUPPET, 0.001, 0.4, rnd(0.4, 1.4), rnd(0.4, 1.5))); add(w, 0.05, thump(glide(130, 41, 0.08), fade(0.6, 0.14))); for (let i = 0; i < 4; i++) add(w, 0.12 + i * 0.05, wire(rnd(70, 130), rnd(300, 700), 0.5, 0.8, 0.994)); [1760, 1661, 1318, 1245, 1047, 988, 831, 880].forEach((f, i) => add(w, 0.35 + i * 0.15 + i * i * 0.012, tine(f, 0.42))); room(w, 1.6, 0.26, 0.3); }),
  twineSwing: () => build(0.18, (w) => { const g = swell(1, 0.17, 0.45); add(w, 0, thump((t) => 1900 + 1700 * g(t) + 60 * Math.sin(t * 260), (t) => g(t) * 0.5)); add(w, 0, air('band', (t) => 1900 + 1700 * g(t), 9, (t) => g(t) * 2)); }), // a wire through the air
  twineSwing2: () => build(0.36, (w) => { add(w, 0, body(creak(0.3, 52, 130), PUPPET, 0.7)); const g = swell(1, 0.33, 0.7); add(w, 0, air('band', (t) => 900 + 2600 * g(t), 8, (t) => g(t) * 1.6)); }),
  twineDash: () => build(0.4, (w) => { add(w, 0, tube(air('band', 3000, 0.8, swell(0.5, 0.3, 0.2)), (t) => 1 / (180 + 1500 * t), 0.95, 0.1)); for (const [at, p] of [[0, 1], [0.24, 0.8], [0.27, 1.1]]) add(w, at, knock(PUPPET, 0.0009, 0.3, p, 0.6)); }),
  twineStep: () => build(0.09, (w) => { add(w, 0, knock(PUPPET, 0.0016, 0.3, 0.62)); add(w, 0.018, knock(PUPPET, 0.001, 0.3, 1.1, 0.25)); }),

  // ---------- Jun: skin, bone, and one knife ----------

  junA: () => build(0.16, (w) => { add(w, 0, knock(SKIN, 0.0006, 0.9)); add(w, 0.001, air('band', 1500, 1, fade(0.4, 0.005))); }), // an open hand
  junB: () => build(0.42, (w) => { add(w, 0, knock([[210, 1, 0.012]], 0.002, 0.1, 1, 0.4)); for (const [at, f, g] of [[0.012, 300, 1], [0.09, 430, 0.6], [0.15, 610, 0.34]]) add(w, at, drop(f, g)); }), // two fingers, and something under the skin gives
  junC: () => build(0.4, (w) => { add(w, 0, air('band', glide(9600, 3400, 0.03), 4, swell(1.5, 0.1, 0.2))); add(w, 0.002, knock(STEEL, 0.0002, 0.3, 1.12, 0.2)); add(w, 0.022, wet(0.12, 0.7)); }), // the knife
  junD: () => build(0.3, (w) => { add(w, 0, knock([[150, 1, 0.02], [260, 0.6, 0.012]], 0.004, 0.3)); for (const at of [0.006, 0.017, 0.024, 0.047]) add(w, at, knock(BONE, 0.0003, 0.5, rnd(0.8, 1.5), rnd(0.5, 1.1))); }), // an elbow, and a rib
  junHeavy: () => build(1.4, (w) => { add(w, 0, knock(SKIN, 0.0008, 1, 0.9, 0.7)); add(w, 0.07, thump(glide(96, 47, 0.05), fade(1.4, 0.32, 0.002))); add(w, 0.07, knock([[74, 1, 0.12], [118, 0.6, 0.08], [171, 0.35, 0.05]], 0.006, 0.4, 1, 1.4)); for (const at of [0.08, 0.1, 0.108, 0.15, 0.21]) add(w, at, knock(BONE, 0.0003, 0.5, rnd(0.6, 1.4), rnd(0.4, 0.9))); add(w, 0.09, wet(0.2, 0.4)); room(w, 1.3, 0.3, 0.55); }), // he touches them. Then the drum.
  junBig: () => build(2.4, (w) => { add(w, 0, knock(SKIN, 0.001, 1, 0.8, 0.8)); add(w, 0, knock(STEEL, 0.0002, 0.3, 0.7, 0.14)); add(w, 0.11, thump(glide(110, 34, 0.09), fade(1.7, 0.55, 0.002))); add(w, 0.11, knock([[52, 1, 0.3], [83, 0.8, 0.2], [139, 0.5, 0.12]], 0.007, 0.6, 1, 1.8)); for (let i = 0; i < 9; i++) add(w, 0.12 + i * i * 0.006, knock(BONE, 0.0004, 0.5, rnd(0.5, 1.3), 1 - i * 0.09)); [0.3, 0.46, 0.64].forEach((at, i) => add(w, at, drop(260 + i * 90, 0.3 - i * 0.08))); room(w, 2.1, 0.4, 0.6); }),
  junCut: () => build(0.5, (w) => { for (const [at, f] of [[0, 10500], [0.05, 8200]]) { add(w, at, air('band', glide(f, 2900, 0.028), 4.5, swell(1.6, 0.11, 0.15))); add(w, at, knock(STEEL, 0.0002, 0.3, 1.2 - at * 4, 0.24)); } add(w, 0.06, wet(0.2, 0.8)); }), // there and back
  junSwing: () => build(0.11, (w) => { add(w, 0, air('low', 900, 1.4, swell(1, 0.1, 0.55))); add(w, 0.062, knock([[1900, 1, 0.002], [3600, 0.6, 0.0015]], 0.0004, 1, 1, 0.3)); }),
  junSwing2: () => build(0.28, (w) => { add(w, 0, air('band', glide(5200, 9000, 0.1), 7, swell(1.4, 0.24, 0.4))); add(w, 0.02, knock(STEEL, 0.0002, 0.2, 1.4, 0.1)); }),
  junDash: () => build(0.26, (w) => { add(w, 0, knock(SKIN, 0.001, 1, 0.6, 0.6)); add(w, 0.01, air('low', glide(2400, 300, 0.05), 1, swell(1.1, 0.22, 0.12))); add(w, 0.15, air('band', 1700, 1.2, fade(0.5, 0.007))); }),
  junStep: () => build(0.07, (w) => { add(w, 0, knock([[250, 1, 0.007], [900, 0.4, 0.003]], 0.0018, 0.9)); }),

  // ---------- Shinji: the air that was there ----------

  shinjiA: () => build(0.26, (w) => { vacuum(w, 0.024); add(w, 0.024, knock([[1050, 1, 0.003], [2700, 0.8, 0.002], [5100, 0.5, 0.001]], 0.0002, 0.9, 1, 1.3)); add(w, 0.026, air('band', glide(2400, 700, 0.05), 1.2, fade(0.42, 0.04))); add(w, 0.024, thump(glide(230, 74, 0.014), fade(0.6, 0.035))); }), // sucked in, cut off
  shinjiB: () => build(0.24, (w) => { for (const [at, g] of [[0, 1], [0.017, 0.8], [0.034, 0.65]]) add(w, at, air('high', 2000, 0.8, fade(g, 0.0014))); add(w, 0.034, thump(glide(190, 88, 0.012), fade(0.5, 0.03))); }), // three of them, though you only saw one
  shinjiC: () => build(0.44, (w) => { add(w, 0, thump(glide(74, 43, 0.03), fade(1, 0.07, 0.004))); add(w, 0.05, air('band', (t) => 240 + 2300 * t, 1.6, swell(1.1, 0.34, 0.5))); }), // all weight and no sound, and then the air comes back
  shinjiD: () => build(0.6, (w) => { add(w, 0, air('band', 1250, 0.9, fade(2, 0.0065))); add(w, 0.003, air('high', 3600, 0.8, fade(0.5, 0.004))); add(w, 0.002, thump(glide(310, 96, 0.012), fade(0.5, 0.03))); echo(w, [[0.067, 0.5], [0.139, 0.34], [0.233, 0.22], [0.351, 0.13]]); }), // it comes back off every wall
  shinjiHeavy: () => build(1.5, (w) => { vacuum(w, 0.07); for (const [at, g] of [[0.084, 1], [0.133, 0.85]]) { add(w, at, air('high', 700, 0.7, fade(2 * g, 0.0035))); add(w, at, thump(glide(150, 26, 0.035), fade(1.5 * g, 0.16))); } drive(w, 1.5); add(w, 0.14, air('low', (t) => 900 * Math.exp(-t / 0.3) + 70, 0.8, swell(1.2, 1.25, 0.1))); echo(w, [[0.21, 0.2], [0.43, 0.13]]); }), // the boom has two ends
  shinjiBig: () => build(2.8, (w) => { vacuum(w, 0.16); for (const [at, g] of [[0.21, 1], [0.275, 0.9]]) { add(w, at, air('high', 500, 0.7, fade(2.2 * g, 0.005))); add(w, at, air('low', glide(5200, 120, 0.06), 0.8, fade(1.4 * g, 0.1))); add(w, at, thump(glide(130, 21, 0.06), fade(1.8 * g, 0.4))); } drive(w, 1.9); const roll = wobble(5, 0.7); add(w, 0.3, air('low', (t) => 620 * Math.exp(-t / 0.7) + 60, 0.8, (t) => swell(1.5, 2.4, 0.12)(t) * roll(t))); echo(w, [[0.29, 0.26], [0.61, 0.18]]); }),
  shinjiSwing: () => build(0.09, (w) => { add(w, 0, air('high', 6200, 0.9, (t) => (t < 0.05 ? (t / 0.05) ** 3 : 0))); add(w, 0, air('low', 240, 1, swell(0.7, 0.08, 0.6))); }),
  shinjiSwing2: () => build(0.3, (w) => { vacuum(w, 0.2); add(w, 0.2, air('low', 170, 1, fade(1, 0.03))); }),
  shinjiDash: () => build(0.34, (w) => { add(w, 0, air('high', 2600, 0.8, fade(1.4, 0.002))); add(w, 0.045, air('high', 1400, 0.8, fade(1, 0.003))); add(w, 0.045, thump(glide(240, 38, 0.02), fade(0.9, 0.06))); add(w, 0.05, air('low', glide(1300, 140, 0.06), 0.9, swell(0.7, 0.28, 0.1))); }),
  shinjiStep: () => build(0.1, (w) => { add(w, 0, knock([[118, 1, 0.012], [410, 0.3, 0.004]], 0.006, 0.5)); }),

  // ---------- Arsen: whatever he holds, it was forged ----------

  arsenA: () => build(0.5, (w) => { add(w, 0, air('high', 3200, 0.8, fade(1, 0.006))); add(w, 0, struck(BLADE.map(([f, g, tau]) => [f, g * 0.5, tau]))); add(w, 0.012, air('band', glide(5200, 1700, 0.05), 1.6, fade(0.6, 0.05))); }), // cut, and the blade sings
  arsenB: () => build(0.2, (w) => { for (const [at, k] of [[0, 1], [0.052, 1.22]]) { add(w, at, struck(SHORT, k)); add(w, at, air('band', 3600 * k, 1.5, fade(0.8, 0.005))); add(w, at, thump(glide(260, 120, 0.01), fade(0.35, 0.02))); } }), // one for each hand
  arsenC: () => build(0.34, (w) => { add(w, 0, struck(POLE)); add(w, 0.004, knock([[163, 1, 0.03], [340, 0.6, 0.016]], 0.002, 0.7)); add(w, 0.01, struck(ANVIL.map(([f, g, tau]) => [f * 2.3, g * 0.22, tau * 0.4]))); }), // a shaft, and what is on the end of it
  arsenD: () => build(0.5, (w) => { add(w, 0, thump(glide(170, 62, 0.02), fade(0.7, 0.05))); grains(w, 0.01, 0.2, 16, () => struck(SHORT.map(([f, g, tau]) => [f * rnd(0.4, 0.75), g * rnd(0.2, 0.6), tau * 0.7]), 1), 0.2, 1.2); }), // links, one after the other
  arsenHeavy: () => build(1.3, (w) => { add(w, 0, air('low', glide(4200, 300, 0.03), 0.8, fade(1.6, 0.03))); add(w, 0, thump(glide(140, 41, 0.03), fade(1.3, 0.16))); add(w, 0.004, struck(ANVIL)); drive(w, 1.3); add(w, 0.05, air('band', glide(2600, 900, 0.2), 2.2, fade(0.3, 0.24))); }),
  arsenBig: () => build(2.4, (w) => { add(w, 0, air('low', glide(6200, 160, 0.05), 0.8, fade(2.2, 0.09))); add(w, 0, thump(glide(118, 28, 0.05), fade(1.9, 0.36))); add(w, 0.006, struck(ANVIL, 0.72)); add(w, 0.03, struck(ANVIL, 1.09)); drive(w, 1.7); add(w, 0.04, whoomp(1.5, 1.1)); add(w, 0.05, struck(BLADE.map(([f, g, tau]) => [f * 0.8, g * 0.16, tau * 4]))); }),
  arsenSwing: () => build(0.26, (w) => { add(w, 0, air('band', glide(7200, 2600, 0.07), 2.4, swell(1, 0.22, 0.2))); add(w, 0.01, struck(BLADE.map(([f, g, tau]) => [f * 1.7, g * 0.1, tau * 0.6]))); }), // drawn
  arsenSwing2: () => build(0.44, (w) => { for (const [at, k] of [[0, 0.7], [0.14, 1]]) add(w, at, air('low', glide(1700, 260, 0.09), 1.4, swell(1.2 * k, 0.26, 0.35))); add(w, 0, air('band', 2900, 3, swell(0.2, 0.36, 0.5))); }), // once around, and then it comes
  arsenDash: () => build(0.36, (w) => { add(w, 0, silk(0.3, 700, 2300, 0.8, 30)); add(w, 0.02, struck(SHORT, 0.8)); add(w, 0.05, struck(SHORT, 0.93)); add(w, 0, thump(glide(150, 60, 0.03), fade(0.5, 0.05))); }),
  arsenStep: () => build(0.16, (w) => { add(w, 0, knock([[104, 1, 0.018], [230, 0.45, 0.01]], 0.006, 0.6)); add(w, 0.014, struck(SHORT.map(([f, g, tau]) => [f * 1.3, g * 0.06, tau]))); }), // something always jingles

  // ---------- Sen: breath, still water, lacquered wood, and one blade ----------

  senA: () => build(0.34, (w) => { add(w, 0, knock([[176, 1, 0.026], [402, 0.7, 0.014], [830, 0.3, 0.007]], 0.0026, 0.4)); add(w, 0.006, air('low', 420, 0.9, fade(0.5, 0.02))); bubble(w, 0.03, 520, 0.42, 0.03); bubble(w, 0.085, 860, 0.2, 0.018); }), // the end of the grip: a dull knock, and a drop that comes loose
  senB: () => build(0.4, (w) => { add(w, 0, knock(BAMBOO, 0.0011, 0.5, 0.74, 1.4)); add(w, 0.001, knock(BAMBOO, 0.0006, 0.5, 1.46, 0.7)); for (const [at, g] of [[0.018, 0.5], [0.041, 0.32], [0.07, 0.16]]) add(w, at, struck(SHORT.map(([f, a, tau]) => [f * 0.72, a * g, tau * 1.3]))); }), // hollow wood, and what rattles in it
  senC: () => build(0.62, (w) => { // over before it is heard. Then the wet part
    add(w, 0, air('band', glide(9800, 3600, 0.03), 2.6, fade(1.5, 0.026))); add(w, 0.004, struck([[2510, 0.06, 0.16], [3760, 0.09, 0.22], [6020, 0.05, 0.12]]));
    add(w, 0.085, air('low', glide(1700, 380, 0.05), 1.1, fade(1.3, 0.045, 0.004))); for (let i = 0; i < 10; i++) bubble(w, 0.1 + 0.34 * Math.random() ** 1.5, rnd(480, 1300), rnd(0.12, 0.3), rnd(0.012, 0.026));
  }),
  senD: () => build(0.6, (w) => { add(w, 0, air('low', glide(3400, 520, 0.03), 0.8, fade(1.7, 0.04))); add(w, 0, thump(glide(168, 58, 0.03), fade(0.9, 0.06))); for (let i = 0; i < 22; i++) bubble(w, 0.02 + 0.42 * Math.random() ** 1.7, rnd(300, 1100), rnd(0.12, 0.4), rnd(0.014, 0.034)); }), // a flat hand on a lake
  senHeavy: () => build(1.5, (w) => {
    add(w, 0, air('band', glide(10400, 2300, 0.045), 2, fade(2, 0.045))); add(w, 0, struck([[1880, 0.1, 0.4], [3140, 0.12, 0.5], [4870, 0.06, 0.3]])); add(w, 0.05, thump(glide(122, 36, 0.05), fade(1.5, 0.22, 0.002))); drive(w, 1.5);
    add(w, 0.05, air('low', glide(3100, 340, 0.12), 0.8, fade(1.4, 0.14, 0.004))); for (let i = 0; i < 26; i++) bubble(w, 0.1 + 0.8 * Math.random() ** 1.4, rnd(280, 1300), rnd(0.06, 0.22), rnd(0.012, 0.034)); room(w, 1.2, 0.2, 0.25);
  }),
  senSwing: () => build(0.14, (w) => { add(w, 0, air('band', glide(1500, 700, 0.05), 1.8, swell(0.8, 0.13, 0.4))); }), // a sleeve, no more
  senSwing2: () => build(0.42, (w) => { const g = swell(1, 0.13, 0.7); add(w, 0, air('band', (t) => 2300 + 26000 * t, 3.6, (t) => 1.2 * g(t))); add(w, 0.1, struck([[3270, 0.12, 0.09], [4905, 0.09, 0.07]])); add(w, 0.11, air('band', glide(7600, 3000, 0.05), 2.8, swell(0.9, 0.2, 0.15))); }), // out of the wood, and through
  senDash: () => build(0.4, (w) => { add(w, 0, air('band', glide(1900, 620, 0.09), 1, swell(1.2, 0.3, 0.12))); for (let i = 0; i < 12; i++) bubble(w, 0.02 + 0.026 * i, rnd(500, 1400), rnd(0.1, 0.26), rnd(0.01, 0.02)); }), // a flat stone, skipping
  senWell: () => build(1.2, (w) => { const f = wobble(13, 0.45); add(w, 0, air('low', (t) => 420 + 2300 * Math.min(1, t / 0.4), 1, (t) => swell(1.7, 1.1, 0.16)(t) * f(t))); add(w, 0, thump(glide(74, 128, 0.2), swell(0.8, 0.5, 0.2))); for (let i = 0; i < 44; i++) bubble(w, rnd(0, 0.95), rnd(360, 1500) * (1 + 0.5 * Math.random()), rnd(0.06, 0.24), rnd(0.012, 0.03)); }), // the ground was only a lid
  senStill: () => build(2, (w) => { add(w, 0, struck([[294, 0.34, 0.8], [588, 0.16, 0.6], [882, 0.07, 0.4], [1764, 0.03, 0.2]])); bubble(w, 0.02, 1180, 0.4, 0.03); room(w, 1.6, 0.5, 0.4); }), // enough: a bowl, touched once

  senIn: () => build(1, (w) => { const f = wobble(30, 0.35); add(w, 0, air('band', (t) => 620 + 1500 * Math.min(1, t / 0.85) ** 1.5, 1.7, (t) => swell(1.3, 0.92, 0.8)(t) * f(t))); add(w, 0, air('high', 4200, 0.8, swell(0.16, 0.9, 0.85))); }), // through the nose, and then nothing
  senOut: () => build(2, (w) => { const f = wobble(22, 0.3); add(w, 0, air('band', glide(1500, 430, 0.6), 1.3, (t) => swell(1.4, 1.9, 0.16)(t) * f(t))); add(w, 0, air('low', 700, 0.9, swell(0.6, 1.5, 0.2))); }),
  senDrop: () => build(1.5, (w) => { bubble(w, 0, 640, 0.9, 0.06); bubble(w, 0.055, 980, 0.35, 0.03); add(w, 0, air('high', 3800, 0.8, fade(0.2, 0.002))); room(w, 1.6, 0.6, 0.35); }), // one drop, in a lot of quiet
  senStep: () => build(0.5, (w) => { add(w, 0, air('band', glide(2600, 900, 0.05), 0.9, fade(0.9, 0.045, 0.004))); add(w, 0, thump(glide(130, 62, 0.03), fade(0.5, 0.05))); for (let i = 0; i < 9; i++) bubble(w, 0.02 + 0.26 * Math.random() ** 1.6, rnd(420, 1500), rnd(0.1, 0.34), rnd(0.012, 0.03)); }), // ankle deep
  senThumb: () => build(1.6, (w) => { add(w, 0, knock(BAMBOO, 0.0007, 0.5, 1.7, 0.9)); add(w, 0.006, knock(SHORT, 0.0002, 0.3, 1.1, 0.5)); add(w, 0.01, struck([[3270, 0.09, 0.5], [4905, 0.05, 0.36], [7610, 0.03, 0.2]])); room(w, 1.4, 0.35, 0.2); }), // it leaves the wood by the width of a finger
  senCut: () => build(2.4, (w) => { // the air doesn't know yet either
    add(w, 0, air('high', 2400, 0.7, fade(2.6, 0.005))); add(w, 0, air('band', glide(11500, 2600, 0.05), 2.4, fade(3.2, 0.055)));
    add(w, 0, thump(glide(210, 34, 0.035), fade(1.1, 0.13))); drive(w, 1.8);
    add(w, 0.012, struck([[2090, 0.13, 0.5], [3388, 0.16, 0.75], [5230, 0.1, 0.55], [8120, 0.05, 0.3]])); room(w, 2, 0.22, 0.15);
  }),
  senSheath: () => build(1.05, (w) => { const g = swell(1, 1, 0.6), f = wobble(60, 0.5); add(w, 0, air('band', (t) => 1500 + 2900 * t, 3.4, (t) => 1.1 * g(t) * f(t))); add(w, 0, body(air('band', 4600, 1, (t) => 0.06 * g(t)), BLADE, 1.25)); add(w, 0, body(air('low', 900, 1, (t) => 0.1 * g(t) * f(t)), BAMBOO, 0.8)); }), // steel along wood
  senClick: () => build(1.8, (w) => { add(w, 0, knock(CLAPPER, 0.0006, 0.3, 0.72, 1.3)); add(w, 0.004, knock(BAMBOO, 0.0012, 0.4, 0.8, 1)); add(w, 0.014, knock(SHORT, 0.0002, 0.3, 0.8, 0.45)); add(w, 0, thump(glide(150, 74, 0.02), fade(0.7, 0.05))); room(w, 1.8, 0.4, 0.3); }), // and that is what they hear
  senTide: () => build(1.05, (w) => { const f = wobble(9, 0.4); add(w, 0, air('low', (t) => 160 + 1700 * Math.min(1, t / 0.8) ** 2, 1.1, (t) => swell(1.6, 1.03, 0.8)(t) * f(t))); for (let i = 0; i < 26; i++) bubble(w, rnd(0.05, 0.9), rnd(260, 900), rnd(0.05, 0.2), rnd(0.015, 0.04)); }), // the water comes up
  senBig: () => build(2.4, (w) => { // everything that was cut finds out at once
    add(w, 0, air('high', 1500, 0.7, fade(2.8, 0.008))); add(w, 0, air('band', glide(9000, 1200, 0.05), 1.6, fade(2.4, 0.06))); add(w, 0, thump(glide(170, 29, 0.06), fade(1.4, 0.3))); drive(w, 1.9);
    add(w, 0.03, air('low', glide(5200, 420, 0.22), 0.8, swell(1.7, 1.5, 0.08))); for (let i = 0; i < 70; i++) bubble(w, 0.18 + 1.5 * Math.random() ** 1.3, rnd(300, 1900), rnd(0.04, 0.17), rnd(0.012, 0.035)); add(w, 0.01, struck([[3388, 0.12, 0.6], [5230, 0.07, 0.4]])); room(w, 1.6, 0.2, 0.3);
  }),

  // ---------- Vesper: two edges, and a fire that breathes in instead of out ----------

  vesperA: () => build(0.3, (w) => { add(w, 0, air('band', glide(7400, 2100, 0.03), 1.9, fade(1.2, 0.022))); add(w, 0.006, knock(IRON, 0.0004, 0.4, 0.86, 0.8)); add(w, 0.012, body(air('low', 760, 0.8, fade(0.7, 0.016)), OAK, 0.8)); pops(w, 0.03, 0.16, 5, 0.3); }), // the long one
  vesperB: () => build(0.24, (w) => { for (const at of [0, 0.042]) { add(w, at, knock(IRON, 0.0003, 0.45, at ? 1.5 : 1.24, 0.9)); add(w, at, air('high', at ? 6800 : 5200, 0.8, fade(0.7, 0.012))); } add(w, 0.042, thump(glide(190, 90, 0.015), fade(0.4, 0.03))); }), // the short one: in, and out again
  vesperC: () => build(0.36, (w) => { add(w, 0, knock(OAK, 0.0034, 0.55, 0.82, 2.1)); add(w, 0.004, body(air('low', 900, 0.8, fade(0.9, 0.02)), OAK, 0.9)); add(w, 0, thump(glide(140, 66, 0.02), fade(0.8, 0.06))); room(w, 0.5, 0.14, 0.2); }), // a heel
  vesperD: () => build(0.6, (w) => { add(w, 0, air('band', glide(8600, 1500, 0.05), 1.7, fade(1.2, 0.04))); add(w, 0.034, air('band', glide(5400, 900, 0.07), 1.5, fade(1.3, 0.06))); add(w, 0.034, knock(IRON, 0.0005, 0.4, 0.62, 0.9)); add(w, 0.03, whoomp(0.4, 1.1, 1.3)); add(w, 0.036, struck(BLADE.map(([f, g, tau]) => [f * 0.62, g * 0.16, tau * 0.9]))); }), // both of them through the same place
  vesperHeavy: () => build(1.5, (w) => { add(w, 0, air('band', glide(9800, 700, 0.07), 1.4, fade(1.9, 0.06))); add(w, 0, thump(glide(132, 40, 0.04), fade(1.3, 0.2))); add(w, 0.004, knock(IRON, 0.0005, 0.4, 0.5, 1.1)); drive(w, 1.7); add(w, 0.03, whoomp(1, 1.2, 0.8)); add(w, 0.006, struck(ANVIL.map(([f, g, tau]) => [f * 0.8, g * 0.3, tau]))); room(w, 0.9, 0.16, 0.25); }),
  vesperBig: () => build(2.6, (w) => { add(w, 0, air('high', 1500, 0.7, fade(2.4, 0.01))); add(w, 0, thump(glide(110, 26, 0.06), fade(1.9, 0.4))); add(w, 0, air('low', glide(6200, 260, 0.06), 0.8, fade(1.8, 0.08))); drive(w, 2.1); add(w, 0.05, whoomp(2, 2.2, 0.6)); pops(w, 0.1, 1.5, 46, 0.6); add(w, 0.008, struck(ANVIL.map(([f, g, tau]) => [f * 0.5, g * 0.42, tau * 1.6]))); room(w, 1.6, 0.24, 0.3); }), // and the ground stays on fire
  vesperSwing: () => build(0.17, (w) => { add(w, 0, air('band', glide(5200, 1700, 0.05), 2.6, swell(1.1, 0.15, 0.3))); add(w, 0.02, air('high', 6400, 0.8, swell(0.26, 0.1, 0.4))); }),
  vesperSwing2: () => build(0.46, (w) => { add(w, 0, air('low', (t) => 240 + 1500 * swell(1, 0.38, 0.6)(t), 1.4, swell(1.5, 0.42, 0.6))); add(w, 0.12, air('band', glide(6400, 1500, 0.09), 2.2, swell(1.1, 0.3, 0.25))); }), // the burning one
  vesperDash: () => build(0.34, (w) => { vacuum(w, 0.09); add(w, 0.09, thump(glide(220, 60, 0.03), fade(0.8, 0.05))); add(w, 0.09, air('band', glide(4200, 700, 0.05), 1.6, fade(1, 0.06))); }), // gone; there
  vesperStep: () => build(0.14, (w) => { add(w, 0, knock([[128, 1, 0.014], [292, 0.5, 0.008]], 0.004, 0.7)); add(w, 0.004, air('high', 5200, 0.7, fade(0.06, 0.02))); }),

  vesperToll: () => build(3.4, (w) => { add(w, 0, air('high', 1900, 0.7, fade(2.6, 0.007))); add(w, 0, air('band', glide(10400, 1100, 0.06), 1.8, fade(2.6, 0.07))); add(w, 0, thump(glide(150, 27, 0.05), fade(1.9, 0.42))); drive(w, 2); add(w, 0.01, struck(BLADE.map(([f, g, tau]) => [f * 0.5, g * 0.5, tau * 2.4]))); add(w, 0.06, whoomp(1.8, 1.7, 0.5)); room(w, 2.2, 0.28, 0.35); }), // the lights go out
  vesperChime: () => build(0.5, (w) => { add(w, 0, bell(784, 0.5, 0.17)); add(w, 0, knock(IRON, 0.0004, 0.3, 1.2, 0.3)); }), // how far it still is
  vesperOpen: () => build(2.4, (w) => { add(w, 0, air('high', 2600, 0.8, fade(1.8, 0.012))); for (let i = 0; i < 9; i++) add(w, 0.012 * i + 0.02 * Math.random(), knock(IRON, 0.0004, 0.5, rnd(0.6, 1.8), 0.9 - i * 0.07)); add(w, 0, thump(glide(150, 34, 0.05), fade(1.5, 0.24))); drive(w, 1.7); add(w, 0.02, bell(196, 0.6, 0.8)); room(w, 1.6, 0.25, 0.25); }), // it gives
  vesperRope: () => build(0.5, (w) => { for (let i = 0; i < 4; i++) add(w, i * 0.055, air('band', glide(4600, 2400, 0.03), 3, swell(0.9 - i * 0.12, 0.05, 0.5))); add(w, 0.23, knock(IRON, 0.0004, 0.4, 1.3, 0.8)); }), // the short one, end over end
  vesperHum: () => build(1.1, (w) => { const f = wobble(16, 0.45), g = swell(1, 1.05, 0.75); add(w, 0, air('low', (t) => 190 + 900 * t, 1.6, (t) => 1.5 * g(t) * f(t))); add(w, 0, thump(glide(44, 78, 0.9), g)); add(w, 0.2, air('band', (t) => 1100 + 3600 * t, 2.4, (t) => 0.7 * g(t) * f(t))); }), // it catches fire, inward
  vesperDraw: () => build(1.3, (w) => { add(w, 0, struck(BLADE.map(([f, g, tau]) => [f * 1.1, g * 0.3, tau * 2.6]))); add(w, 0, air('band', (t) => 2600 + 5200 * Math.min(1, t / 0.24), 2.8, swell(1.1, 0.3, 0.8))); add(w, 0.24, whoomp(1, 2.4, 1)); add(w, 0.24, thump(glide(96, 38, 0.1), fade(1.5, 0.3))); drive(w, 1.4); add(w, 0.3, air('low', (t) => 300 + 1300 * t, 1.2, swell(1.1, 0.95, 0.8))); }), // out it comes, and the fire with it
  vesperFall: () => build(3.6, (w) => { add(w, 0, air('high', 1200, 0.7, fade(3, 0.012))); add(w, 0, air('low', glide(9200, 120, 0.09), 0.9, fade(3.4, 0.14))); add(w, 0, thump(glide(140, 23, 0.07), fade(2.6, 0.6))); drive(w, 2.5); for (let i = 0; i < 13; i++) add(w, 0.03 + i * 0.021, air('band', glide(9000 - i * 260, 1500, 0.03), 2.2, fade(1.1, 0.03))); add(w, 0.05, whoomp(3, 2, 0.45)); room(w, 2.2, 0.3, 0.35); }), // all thirteen, at once
  vesperShut: () => build(1, (w) => { add(w, 0, knock(IRON, 0.0005, 0.4, 0.9, 1)); add(w, 0.004, struck(BLADE.map(([f, g, tau]) => [f * 1.3, g * 0.14, tau]))); add(w, 0.01, thump(glide(120, 58, 0.03), fade(0.6, 0.06))); room(w, 0.9, 0.2, 0.2); }),

  // ---------- KJ keeps the sounds he has; these are only the ones that were missing ----------

  kjDash: () => build(0.34, (w) => { add(w, 0, knock([[92, 1, 0.04], [160, 0.7, 0.025]], 0.004, 0.8)); add(w, 0.004, air('low', glide(1900, 180, 0.07), 0.9, swell(1.4, 0.32, 0.1))); drive(w, 1.4); }),
  kjStep: () => build(0.16, (w) => { add(w, 0, knock([[84, 1, 0.024], [205, 0.4, 0.01]], 0.007, 0.6)); }),
} satisfies Record<string, () => Wave>;

/** Water closes over a bit of air, and it sings on the way up. */
export const bubble = (w: Wave, at: number, f: number, gain: number, tau: number) => add(w, at, thump((t) => f * (1 + 0.9 * Math.min(1, t / (tau * 3))), fade(gain, tau, 0.0015)), tau * 8);
/** Stone dragged over stone, `rate` catches a second. */
function grit(len: number, rate: number, gain: number): Curve {
  const g = swell(gain, len, 0.15);
  let kick = 0;
  return (t) => { if (Math.random() < rate / 44100) kick = rnd(0.4, 1); const v = kick * (Math.random() * 2 - 1); kick *= 0.985; return v * g(t); };
}
/** Old wood that has to turn: it sticks and slips, faster and faster. */
function creak(len: number, from: number, to: number): Curve {
  const g = swell(1, len, 0.5);
  let phase = 0, kick = 0;
  return (t) => { phase += (from + (to - from) * (t / len)) / 44100; if (phase >= 1) { phase -= 1 + rnd(-0.2, 0.2); kick = 1; } const v = kick; kick *= 0.6; return v * g(t); };
}
/** Something you would rather not hear up close. */
function wet(len: number, gain: number): Curve {
  const flap = wobble(140, 1), g = swell(gain * 2.2, len, 0.12);
  return air('band', (t) => 900 + 700 * flap(t), 1.8, (t) => g(t) * flap(t) ** 2);
}
