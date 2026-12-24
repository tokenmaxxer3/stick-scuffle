// What their powers sound like, what happens between two fighters (a parry, a breakout, a counter), and the weapons.
import { add, air, arc, backwards, body, build, buzz, drive, echo, fade, filtered, glide, gravel, grains, knock, pops, ring, rnd, room, saws, sparks, struck, swell, thump, tube, twang, whoomp, wobble, type Curve, type Modes, type Wave } from './tools';

const SLAB: Modes = [[58, 1, 0.12], [93, 0.9, 0.09], [151, 0.8, 0.06], [258, 0.6, 0.04], [431, 0.4, 0.02]];
const ROCK: Modes = [[168, 1, 0.04], [281, 0.9, 0.03], [447, 0.8, 0.024], [713, 0.6, 0.016], [1130, 0.45, 0.01]];
const WOOD: Modes = [[534, 1, 0.022], [876, 0.8, 0.017], [1395, 0.6, 0.011], [2310, 0.35, 0.006]];
const EDGE: Modes = [[2210, 0.7, 0.26], [3390, 0.8, 0.2], [5130, 0.6, 0.14], [7040, 0.4, 0.09], [9120, 0.25, 0.05]];
const ANVIL: Modes = [[212, 1, 0.1], [377, 0.9, 0.13], [689, 0.8, 0.16], [1127, 0.6, 0.12], [1873, 0.45, 0.08], [2960, 0.3, 0.05]];
const PENTA = (n: number) => 523.25 * 2 ** ([0, 2, 4, 7, 9][((n % 5) + 5) % 5] / 12 + Math.floor(n / 5));
const star = (f: number, g: number, tau = 0.2): Curve => ring(() => f, 3.007, fade(2.2, tau * 0.35), fade(g, tau, 0.001));
const tine = (f: number, g: number): Curve => struck([[f, g, 0.5], [f * 6.27, g * 0.3, 0.05], [f * 17.5, g * 0.1, 0.012]]);
const jet = (a: number, b: number, len: number, gain: number): Curve => { const g = swell(gain, len, 0.25), f = wobble(30, 0.55); return air('band', (t) => a + (b - a) * Math.min(1, t / len), 0.8, (t) => g(t) * f(t)); };
/** One beat of a wing with this much air under it. */
const wing = (len: number, gain: number): Curve => air('low', (t) => 90 + 620 * Math.sin(Math.min(1, t / len) * Math.PI) ** 2, 1.3, swell(gain, len, 0.4));
const reed = (f: Curve, gain: Curve): Curve => tube(air('band', (t) => f(t) * 1.02, 2, gain), (t) => 1 / f(t), 0.94, 0.12);
const sling = (f0: number, f1: number, tau: number, gain: number, back = 0.988): Curve => twang(glide(f0, f1, tau), gain, back, 0.18);
const cut = (w: Wave, at: number, f = 9800, g = 1) => { add(w, at, air('band', glide(f, 2600, 0.03), 4.2, swell(1.5 * g, 0.13, 0.15))); add(w, at + 0.004, knock(EDGE, 0.0002, 0.3, rnd(0.9, 1.3), 0.13 * g)); };
/** Something falls apart in pieces of steel or glass. */
const shards = (w: Wave, at: number, len: number, n: number, gain: number) => grains(w, at, len, n, () => { const f = rnd(2300, 9600); return struck([[f, gain * rnd(0.2, 0.8), rnd(0.01, 0.06)], [f * 1.52, gain * 0.15, 0.012]]); }, 0.4, 1.8);
/** Thunder that has a way to go. */
const rolls = (w: Wave, at: number, len: number, gain: number) => { const f = wobble(7, 0.85); add(w, at, air('low', (t) => 70 + 520 * Math.exp((-3 * t) / len), 0.8, (t) => swell(gain, len, 0.1)(t) * f(t))); };

export const FEATS = {
  // ---------- fire ----------

  phoenix: () => build(1, (w) => { add(w, 0, whoomp(0.5, 1, 1.6)); for (const at of [0.02, 0.26, 0.47]) add(w, at, wing(0.24, 1.3)); add(w, 0.02, jet(420, 2600, 0.8, 0.9)); pops(w, 0.05, 0.8, 34, 0.7); room(w, 0.7, 0.14); }), // wings, three beats of them
  blaze: () => build(1, (w) => { add(w, 0, knock([[190, 1, 0.02]], 0.004, 0.8, 1, 0.4)); add(w, 0, whoomp(0.9, 1.4, 1.5)); add(w, 0, air('band', (t) => 700 + 500 * Math.sin(t * 13), 0.9, (t) => swell(0.9, 0.9, 0.2)(t) * (0.5 + 0.5 * Math.sin(t * 60)))); pops(w, 0.05, 0.85, 60, 0.9); }), // it goes all the way around him
  fireball: () => build(1.4, (w) => { add(w, 0, jet(3200, 500, 0.24, 1)); add(w, 0.2, air('low', glide(5200, 240, 0.09), 0.8, fade(2.2, 0.16))); add(w, 0.2, thump(glide(110, 34, 0.08), fade(1.3, 0.28))); drive(w, 1.6); add(w, 0.22, whoomp(1.1, 1.3, 1.3)); pops(w, 0.26, 1, 60, 1); gravel(w, 0.28, 0.8, 16, 0.4); room(w, 1, 0.2); }), // it arrives, and it spreads
  beam: () => build(1.05, (w) => { const on = (t: number) => Math.min(1, t / 0.025) * (t < 0.82 ? 1 : Math.exp(-(t - 0.82) / 0.05)), f = wobble(46, 0.4); add(w, 0, filtered(saws(82, [0, 0.13, 7, 12]), (t) => 900 + 1400 * f(t), 1.2, (t) => 0.55 * on(t))); add(w, 0, air('band', (t) => 1500 + 900 * f(t), 0.7, (t) => 1.25 * on(t) * f(t))); add(w, 0, air('low', 260, 1, (t) => 1.1 * on(t))); drive(w, 1.6); pops(w, 0.1, 0.85, 40, 0.8); }), // a welding torch the size of a door
  puff: () => build(0.42, (w) => { add(w, 0, whoomp(0.36, 1, 2)); add(w, 0, jet(1800, 700, 0.3, 0.5)); pops(w, 0.04, 0.3, 14, 0.6); }),
  firebird: () => build(2, (w) => { for (const [d, k] of [[0, 1], [0.012, 1.007], [0.02, 1.5]] as const) add(w, d, reed((t) => k * (880 + 720 * Math.sin(Math.min(1, t / 0.6) * Math.PI) + 40 * Math.sin(t * 52)), swell(0.55 / k, 1, 0.25))); add(w, 0, whoomp(1.5, 1.2, 1.7)); for (const at of [0.1, 0.52, 0.95]) add(w, at, wing(0.42, 1.8)); pops(w, 0.1, 1.6, 80, 0.8); room(w, 1.4, 0.26, 0.3); }), // it screams once, and then you hear how big it is
  sunburst: () => build(3, (w) => { for (const at of [0, 0.012, 0.03]) add(w, at, air('high', 900, 0.7, fade(2.4, 0.012))); add(w, 0, air('low', glide(9000, 170, 0.2), 0.8, fade(3, 0.42))); add(w, 0, thump(glide(110, 24, 0.14), fade(1.6, 0.7))); drive(w, 2); add(w, 0.1, whoomp(2.6, 1.8, 1.5)); pops(w, 0.2, 2.5, 190, 1); room(w, 1.9, 0.3, 0.5); }),

  // ---------- stone and weight ----------

  pillar: () => build(1.05, (w) => { add(w, 0, body(grind(0.5, 130), SLAB, 1.2)); add(w, 0, thump((t) => 38 + 50 * t, swell(0.8, 0.5, 0.7))); add(w, 0.36, knock(SLAB, 0.005, 0.8, 1, 2.2)); add(w, 0.36, knock(ROCK, 0.001, 0.8, 0.8, 1.4)); gravel(w, 0.05, 0.9, 54, 0.6); }), // it grinds its way up, and stops
  gravity: () => build(1.2, (w) => { add(w, 0, thump((t) => 96 * Math.exp(-t / 0.55) + 26 + 4 * Math.sin(t * 44), swell(1.4, 1.15, 0.2))); add(w, 0, tube(air('low', 420, 0.8, swell(0.7, 1.1, 0.4)), (t) => 0.004 + 0.012 * t, 0.9, 0.5)); add(w, 0, filtered(saws(55, [0, 0.2, -0.2, 12]), (t) => 120 + 700 * Math.exp(-t / 0.2), 3, swell(0.6, 1.1, 0.12))); }), // everything gets heavier
  quake: () => build(1.5, (w) => { for (let k = 0; k < 6; k++) { const at = k * 0.1 + rnd(0, 0.03); add(w, at, knock(SLAB, 0.004, 0.8, 0.9 + k * 0.12, 1.6 - k * 0.16)); add(w, at, knock(ROCK, 0.001, 0.8, 0.8 + k * 0.14, 0.9)); } drive(w, 1.4); add(w, 0, body(grind(1.2, 46), SLAB, 0.8)); gravel(w, 0.05, 1.3, 90, 0.7); }), // it runs along the ground, away from him
  meteor: () => build(2.4, (w) => { add(w, 0, air('band', (t) => 2600 * Math.exp(-t / 0.12) + 300, 1.2, (t) => (t < 0.16 ? 2 * (t / 0.16) ** 2 : 0))); for (const [at, p] of [[0.16, 0.62], [0.19, 0.9]]) add(w, at, knock(SLAB, 0.007, 1, p, 2.6)); add(w, 0.16, air('low', glide(7000, 200, 0.1), 0.8, fade(2.4, 0.26))); drive(w, 2.2); add(w, 0.16, thump(glide(92, 20, 0.16), fade(1.6, 0.6))); gravel(w, 0.24, 1.9, 130, 0.9, 220, 2700); gravel(w, 0.22, 0.9, 24, 1.5, 100, 340); room(w, 1.6, 0.22, 0.6); }),
  colossus: () => build(2.2, (w) => { add(w, 0, body(grind(1.9, 34), SLAB, 0.62)); add(w, 0, body(grind(1.7, 90), ROCK, 0.6)); add(w, 0.2, filtered(saws(41, [0, 0.14, 7]), (t) => 240 + 500 * swell(1, 1.8, 0.4)(t), 2.4, swell(1.1, 1.9, 0.45))); for (const at of [0.35, 0.8, 1.3]) add(w, at, knock(SLAB, 0.006, 0.8, rnd(0.6, 0.9), 1.4)); gravel(w, 0.1, 1.9, 90, 0.6); drive(w, 1.4); room(w, 1.4, 0.2, 0.6); }), // a mountain, and a voice under it
  slam: () => build(3, (w) => { for (const [at, p] of [[0, 0.55], [0.024, 0.8], [0.06, 1.1]]) { add(w, at, knock(SLAB, 0.008, 1, p, 2.6)); add(w, at, knock(ROCK, 0.0012, 1, p, 1.4)); } add(w, 0, air('low', glide(5200, 150, 0.12), 0.8, fade(2, 0.36))); drive(w, 2.2); add(w, 0, thump(glide(80, 19, 0.2), fade(1.7, 0.85))); add(w, 0.05, body(grind(2.4, 40), SLAB, 0.7)); gravel(w, 0.1, 2.7, 210, 0.8, 200, 2700); room(w, 1.9, 0.24, 0.6); }),

  // ---------- wind, cloth and shadows ----------

  cyclone: () => build(0.95, (w) => { for (const [f, r] of [[330, 7], [494, 9]]) add(w, 0, reed((t) => f * (1 + t * 0.9) * (1 + 0.05 * Math.sin(t * r * 6.3)), (t) => swell(0.7, 0.92, 0.6)(t) * (0.4 + 0.6 * Math.abs(Math.sin(t * r * 3.1 * (1 + t)))))); add(w, 0, air('band', (t) => 700 + 3200 * t, 1.6, (t) => swell(1, 0.9, 0.6)(t) * (0.3 + 0.7 * Math.abs(Math.sin(t * 26 * (1 + t)))))); }), // around and around
  vanish: () => build(0.24, (w) => { add(w, 0, air('band', (t) => 700 + 42000 * t * t, 2, (t) => (t < 0.15 ? (t / 0.15) ** 2 : 0))); add(w, 0.152, knock([[1180, 1, 0.012], [2240, 0.8, 0.008]], 0.0004, 0.3, 1.2, 0.5)); }), // sucked in, and a clapper shuts
  slice: () => build(0.4, (w) => cut(w, 0)),
  claws: () => build(0.5, (w) => { for (const [i, at] of [0, 0.021, 0.039, 0.061].entries()) cut(w, at, 10400 - i * 900, 1 - i * 0.12); add(w, 0.03, air('band', 1300, 1, (t) => swell(1, 0.24, 0.2)(t) * (Math.random() < 0.3 ? 1.6 : 0.3))); }),
  shadows: () => build(0.85, (w) => { for (const [at, f] of [[0, 392], [0.14, 466], [0.28, 587]]) { add(w, at, air('band', (t) => 5200 - 11000 * t, 2.6, swell(1, 0.24, 0.3)), 0.25); add(w, at, reed(() => f, swell(0.5, 0.42, 0.2))); } }), // three of them pass
  cuts: () => build(1.6, (w) => { for (let k = 0; k < 18; k++) cut(w, 0.02 + 0.86 * (1 - (1 - k / 18) ** 1.9), rnd(7600, 11800), rnd(0.5, 1)); add(w, 0, reed((t) => 294 + 120 * t, swell(0.6, 1.5, 0.7))); room(w, 0.9, 0.14, 0.2); }),
  bloom: () => build(2.8, (w) => { add(w, 0, knock([[1180, 1, 0.017], [2240, 0.8, 0.012]], 0.0005, 0.3)); for (let k = 0; k < 7; k++) cut(w, 0.16 + k * 0.009, rnd(8200, 11800), 1); add(w, 0.17, thump(glide(140, 38, 0.05), fade(1.2, 0.26))); add(w, 0.18, air('band', glide(3200, 500, 0.3), 0.9, swell(1.6, 1.3, 0.1))); shards(w, 0.2, 1.4, 34, 0.5); for (const f of [196, 294, 440]) add(w, 0.2, reed(() => f, swell(0.4, 2.2, 0.15))); room(w, 1.9, 0.3, 0.2); }), // the clapper, a breath, and all of it at once

  // ---------- lightning ----------

  zap: () => build(0.6, (w) => { add(w, 0, body(arc(glide(420, 118, 0.12), fade(1.5, 0.16), 0.3), [[760, 1, 0.003], [1900, 0.9, 0.0016], [4200, 0.6, 0.0008]])); add(w, 0, filtered(saws(100, [0, 0.06, 12]), glide(5200, 700, 0.2), 1.4, fade(0.5, 0.16))); add(w, 0, sparks(fade(3000, 0.12), fade(0.6, 0.16))); }), // the coil sings
  lash: () => build(0.65, (w) => { add(w, 0, filtered(saws(74, [0, 0.1, 12]), (t) => 300 + 9000 * t, 2, (t) => (t < 0.16 ? t / 0.16 : 0))); for (const d of [0, 0.005, 0.013]) add(w, 0.16 + d, air('high', 1400, 0.7, fade(1.7, 0.005))); add(w, 0.16, body(arc(glide(260, 80, 0.1), fade(1.3, 0.13), 0.5), [[1200, 1, 0.002], [3600, 0.8, 0.0009]])); echo(w, [[0.12, 0.2]]); }), // it winds up, and cracks
  warp: () => build(0.36, (w) => { add(w, 0, body(arc((t) => 1500 * Math.exp(-t / 0.045) + 60, fade(1.2, 0.09), 0.08), [[1500, 1, 0.002], [4700, 0.7, 0.0008]])); add(w, 0.12, knock([[3600, 1, 0.002]], 0.0002, 0.8, 1, 0.7)); }),
  thunder: () => build(2.6, (w) => { for (const at of [0, 0.007, 0.018, 0.047, 0.09]) add(w, at, air('high', rnd(500, 1500), 0.7, fade(2.4, rnd(0.004, 0.012)))); add(w, 0, body(arc(glide(140, 40, 0.3), fade(1.6, 0.22), 0.8), [[300, 1, 0.005], [1200, 0.9, 0.002], [3600, 0.6, 0.001]])); add(w, 0, thump(glide(130, 30, 0.07), fade(1.2, 0.3))); drive(w, 1.8); rolls(w, 0.08, 2.4, 2); }),
  shoot: () => build(0.5, (w) => { add(w, 0, body(arc((t) => 90 + 620 * Math.exp(-t / 0.07), fade(1.1, 0.12), 0.2), [[900, 1, 0.003], [2600, 0.6, 0.0014]])); add(w, 0, thump(glide(420, 90, 0.03), fade(0.6, 0.06))); add(w, 0.02, buzz(100, swell(0.14, 0.4, 0.2))); }), // a ball of it comes loose
  dragon: () => build(2.3, (w) => { const open = swell(1, 2.1, 0.42), throat = wobble(19, 0.5); add(w, 0, body(arc((t) => (52 + 74 * open(t)) * (0.9 + 0.2 * throat(t)), (t) => open(t), 0.35), [[310, 1, 0.006], [620, 1, 0.004], [1250, 0.7, 0.002], [2500, 0.35, 0.001]])); add(w, 0, filtered(saws(46, [0, 0.2, 7]), (t) => 200 + 1300 * open(t) * throat(t), 2.2, (t) => 0.8 * open(t))); add(w, 0, air('band', (t) => 500 + 1500 * open(t), 0.9, (t) => 0.8 * open(t) * throat(t))); drive(w, 1.7); room(w, 1.5, 0.26, 0.5); }), // a throat full of current
  skybolt: () => build(3.4, (w) => { for (const at of [0, 0.004, 0.011, 0.024, 0.05, 0.083]) add(w, at, air('high', rnd(400, 1400), 0.7, fade(2.8, rnd(0.005, 0.014)))); add(w, 0, body(arc(glide(170, 36, 0.4), fade(1.8, 0.34), 0.7), [[260, 1, 0.006], [1100, 0.9, 0.002], [3300, 0.7, 0.001]])); add(w, 0, thump(glide(120, 21, 0.12), fade(1.8, 0.6))); drive(w, 2.1); rolls(w, 0.1, 3.2, 2.6); }),

  // ---------- starlight ----------

  streak: () => build(0.9, (w) => { add(w, 0, tube(air('band', 2600, 0.6, swell(0.9, 0.7, 0.2)), (t) => 0.0072 * Math.exp(-t / 0.22) + 0.0005, 0.94, 0.04)); [0, 2, 4, 5, 7, 9].forEach((n, i) => add(w, i * 0.045, star(PENTA(n), 0.34, 0.12))); }), // up, and up
  spark: () => build(0.36, (w) => { add(w, 0, thump(glide(2600, 700, 0.03), fade(0.7, 0.05))); add(w, 0.01, star(PENTA(7), 0.5, 0.1)); }),
  starfall: () => build(1.7, (w) => { [12, 10, 9, 7, 5, 4, 2, 0].forEach((n, i) => add(w, i * 0.024, star(PENTA(n), 0.4, 0.08))); add(w, 0.2, thump(glide(260, 36, 0.06), fade(1.4, 0.26))); add(w, 0.2, tube(air('band', glide(5200, 400, 0.18), 0.7, fade(1.7, 0.18)), (t) => 0.0006 + 0.008 * t, 0.91, 0.12)); grains(w, 0.24, 1.2, 40, () => star(PENTA(Math.floor(rnd(5, 16))), rnd(0.08, 0.28), rnd(0.03, 0.12)), 0.5, 1.4); room(w, 1.3, 0.24, 0.12); }), // down the scale, and through the floor
  charge: () => build(0.36, (w) => { add(w, 0, star(PENTA(0), 0.5, 0.14)); add(w, 0, filtered(saws(PENTA(0) / 2, [0, 0.12]), (t) => 500 + 9000 * t, 2, swell(0.5, 0.34, 0.6))); }),
  brim: () => build(1.1, (w) => { [0, 2, 4, 5, 7].forEach((n, i) => add(w, i * 0.02, star(PENTA(n), 0.4, 0.34))); add(w, 0, filtered(saws(PENTA(0) / 2, [0, 0.1, 7, 12]), (t) => 900 + 2600 * Math.sin(t * 40) ** 2, 2, swell(0.5, 1, 0.3))); }),
  nova: () => build(2.2, (w) => { grains(w, 0, 0.16, 16, () => star(PENTA(Math.floor(rnd(5, 15))), rnd(0.2, 0.5), 0.08), 0.4); backwards(w, 0, 0.2); for (const at of [0, 0.008]) add(w, 0.2 + at, air('high', 1200, 0.7, fade(1.8, 0.008))); add(w, 0.2, tube(air('band', glide(7000, 260, 0.26), 0.7, fade(2.2, 0.28)), (t) => 0.0004 + 0.007 * t, 0.93, 0.1)); add(w, 0.2, thump(glide(320, 28, 0.09), fade(1.6, 0.42))); for (const n of [-5, -2, 0, 2, 5]) add(w, 0.2, filtered(saws(PENTA(n), [0, 0.13, -0.11]), glide(7000, 700, 0.4), 1, fade(0.4, 0.45, 0.003))); grains(w, 0.3, 1.7, 60, () => star(PENTA(Math.floor(rnd(5, 18))), rnd(0.06, 0.24), rnd(0.04, 0.16)), 0.6, 1.4); room(w, 1.6, 0.28, 0.1); }),
  gather: () => build(2.2, (w) => { for (let i = 0; i < 26; i++) add(w, 1.7 * (i / 26) ** 0.8, star(PENTA(-4 + i), 0.1 + i * 0.012, 0.24)); for (const n of [-10, -8, -5]) add(w, 0, filtered(saws(PENTA(n), [0, 0.1, -0.1]), (t) => 260 + 1500 * (t / 2) ** 2, 1.6, swell(0.5, 2.15, 0.85))); room(w, 1.6, 0.34, 0.1); }), // the whole scale, one light at a time
  newstar: () => build(3.6, (w) => { for (const at of [0, 0.01, 0.03]) add(w, at, air('high', 900, 0.7, fade(2.2, 0.012))); add(w, 0, tube(air('band', glide(9000, 200, 0.4), 0.7, fade(2.6, 0.5)), (t) => 0.0004 + 0.005 * t, 0.94, 0.08)); add(w, 0, thump(glide(300, 24, 0.12), fade(1.8, 0.75))); drive(w, 1.3); for (const [d, n] of [[0, -10], [0.02, -5], [0.05, -3], [0.08, 0], [0.12, 2], [0.18, 5]] as const) add(w, d, filtered(saws(PENTA(n), [0, 0.13, -0.12]), glide(6000, 700, 0.9), 1, fade(0.42, 0.9, 0.01))); grains(w, 0.3, 3, 110, () => star(PENTA(Math.floor(rnd(5, 19))), rnd(0.05, 0.2), rnd(0.05, 0.2)), 0.7, 1.3); room(w, 2, 0.34, 0.08); }),

  // ---------- thread, wood and wire ----------

  cable: () => build(0.85, (w) => { add(w, 0, knock(WOOD, 0.0008, 0.3, 1.2, 0.6)); add(w, 0, tube(air('band', 3000, 0.8, swell(0.5, 0.24, 0.3)), (t) => 1 / (150 + 5200 * t), 0.95, 0.08)); add(w, 0.22, sling(420, 380, 0.05, 1)); for (let i = 0; i < 15; i++) add(w, 0.3 + i * 0.027 * (1 - i * 0.012), knock([[1900 + i * 70, 1, 0.003], [3700, 0.5, 0.002]], 0.0002, 0.4, 1, 0.42)); }), // out, a bite, and the winch
  lines: () => build(0.5, (w) => { [523, 587, 659, 784, 880].forEach((f, i) => add(w, i * 0.02, sling(f * 1.5, f, 0.03, 0.6, 0.975))); add(w, 0, air('band', (t) => 2400 + 7000 * t, 5, swell(0.9, 0.2, 0.3))); }),
  tug: () => build(1, (w) => { for (let i = 0; i < 5; i++) add(w, i * 0.007, sling(196 + i * 41, 560 + i * 90, 0.09, 0.7, 0.99)); add(w, 0.12, knock(WOOD, 0.0012, 0.4, 0.6, 1.6)); add(w, 0.16, knock(WOOD, 0.001, 0.4, 0.8, 0.8)); add(w, 0.12, thump(glide(150, 56, 0.04), fade(0.8, 0.1))); }),
  weave: () => build(0.9, (w) => { for (let i = 0; i < 11; i++) add(w, i * 0.036, sling([330, 392, 440, 523, 587, 659, 784, 880, 988, 1047, 1175][i], [330, 392, 440, 523, 587, 659, 784, 880, 988, 1047, 1175][i] * 1.02, 0.1, 0.45, 0.98)); add(w, 0.02, air('band', 4600, 3, (t) => swell(0.6, 0.5, 0.5)(t) * Math.abs(Math.sin(t * 90)))); }), // knot after knot
  stuck: () => build(0.55, (w) => { add(w, 0, sling(120, 84, 0.12, 1, 0.985)); add(w, 0, sling(181, 130, 0.14, 0.7, 0.985)); add(w, 0.01, air('band', 1100, 1.4, (t) => swell(1.1, 0.24, 0.15)(t) * Math.abs(Math.sin(t * 120)))); }), // sticky
  cradle: () => build(1.5, (w) => { [220, 262, 330, 392, 440, 523, 659, 784].forEach((f, i) => add(w, 0.42 * (1 - (1 - i / 8) ** 1.6), sling(f * 0.8, f, 0.03, 0.55, 0.99))); add(w, 0.46, air('high', 2200, 0.8, fade(1.2, 0.006))); for (let i = 0; i < 6; i++) add(w, 0.46, sling(240 + i * 57, 900 + i * 200, 0.07, 0.6, 0.98)); add(w, 0.46, thump(glide(140, 48, 0.05), fade(1, 0.15))); add(w, 0.47, knock(WOOD, 0.001, 0.5, 0.6, 1.4)); room(w, 0.8, 0.16, 0.2); }), // one string at a time, and then all of them
  puppets: () => build(2.3, (w) => { const tune = [880, 1047, 1319, 1245, 1319, 1047, 880, 831]; tune.forEach((f, i) => add(w, i * 0.2 + (i % 2 ? 0.02 : 0), tine(f * (1 - 0.006 * i), 0.5))); add(w, 0, body(squeak(2.1, 38, 74), WOOD, 0.45)); for (const at of [0.4, 0.8, 1.2, 1.6]) add(w, at, knock(WOOD, 0.0014, 0.4, 0.5, 0.6)); room(w, 1.6, 0.3, 0.2); }), // it needs winding, and somebody winds it
  shears: () => build(3, (w) => { add(w, 0, air('band', (t) => 2600 + 9000 * t, 5, swell(1.6, 0.24, 0.8))); add(w, 0.02, body(squeak(0.22, 300, 900), EDGE, 0.8)); add(w, 0.24, knock(EDGE, 0.0004, 0.5, 0.62, 1.2)); add(w, 0.24, thump(glide(150, 40, 0.06), fade(1.3, 0.26))); for (let i = 0; i < 12; i++) add(w, 0.26 + i * 0.014, sling(rnd(300, 900), rnd(60, 160), rnd(0.05, 0.25), 0.5, 0.988)); for (let i = 0; i < 26; i++) add(w, 0.4 + rnd(0, 1) ** 2 * 1.5, knock(WOOD, 0.001, 0.4, rnd(0.4, 1.4), rnd(0.3, 1.2))); [1047, 988, 831, 659].forEach((f, i) => add(w, 1.1 + i * 0.3, tine(f, 0.22))); room(w, 1.6, 0.26, 0.3); }),

  // ---------- between the two of them ----------

  clash: () => build(0.8, (w) => { for (const at of [0, 0.006]) add(w, at, knock([[620, 1, 0.012], [1310, 0.9, 0.008], [2480, 0.7, 0.005]], 0.0006, 0.7, 1, 1.4)); add(w, 0, knock(ANVIL, 0.0008, 0.4, 1.35, 0.34)); add(w, 0.002, thump(glide(210, 62, 0.03), fade(0.9, 0.08))); add(w, 0.02, air('band', glide(3600, 600, 0.1), 1.1, swell(0.9, 0.4, 0.08))); room(w, 0.7, 0.2, 0.25); }), // fist against fist
  parry: () => build(1.6, (w) => { add(w, 0, knock(EDGE, 0.00015, 0.2, 0.92, 0.9)); add(w, 0, knock([[1568, 1, 0.5], [2349, 0.7, 0.4], [3136, 0.5, 0.3]], 0.0002, 0.1, 1, 0.9)); add(w, 0, thump(glide(90, 44, 0.05), fade(0.9, 0.2))); add(w, 0.015, air('band', (t) => 900 + 5200 * t, 3, swell(0.5, 0.5, 0.2))); room(w, 1.3, 0.3, 0.1); }), // it rings, and for a moment nothing else does
  punish: () => build(1, (w) => { for (const at of [0, 0.012]) add(w, at, air('high', 1000, 0.7, fade(1.6, 0.006))); shards(w, 0, 0.4, 26, 0.7); add(w, 0, thump(glide(180, 36, 0.045), fade(1.3, 0.2))); drive(w, 1.4); add(w, 0.03, knock([[1245, 1, 0.3], [1865, 0.6, 0.22]], 0.0002, 0.1, 1, 0.5)); room(w, 0.8, 0.16, 0.2); }), // caught in the middle of something
  breakout: () => build(1.3, (w) => { add(w, 0, air('band', (t) => 300 + 5200 * (t / 0.09) ** 2, 1, (t) => (t < 0.09 ? 1.4 * (t / 0.09) ** 3 : 0))); add(w, 0.09, air('low', glide(6200, 300, 0.12), 0.8, fade(2.4, 0.16))); add(w, 0.09, thump(glide(160, 40, 0.06), fade(1.3, 0.22))); drive(w, 1.6); for (const [f, g] of [[392, 0.4], [587, 0.34], [784, 0.26]]) add(w, 0.1, filtered(saws(f, [0, 0.12, -0.1]), glide(5200, 600, 0.3), 1.2, fade(g, 0.3, 0.006))); room(w, 1, 0.2, 0.3); }), // enough
  windup: () => build(0.62, (w) => { add(w, 0, filtered(saws(98, [0, 0.1, 7, 12]), (t) => 260 + 5200 * (t / 0.5) ** 2, 2.4, (t) => 0.7 * Math.min(1, t / 0.5) ** 1.5 * (t < 0.5 ? 1 : Math.exp(-(t - 0.5) / 0.03)))); for (let i = 0; i < 6; i++) add(w, 0.06 + 0.44 * (1 - (1 - i / 6) ** 1.7), knock([[1800 + i * 260, 1, 0.004]], 0.0003, 0.3, 1, 0.4 + i * 0.1)); add(w, 0, air('band', (t) => 500 + 5200 * t * t, 1.6, swell(0.8, 0.52, 0.95))); }), // get out of the way of it, or don't
  slip: () => build(0.5, (w) => { add(w, 0, air('band', glide(5200, 900, 0.07), 2, swell(1.4, 0.24, 0.2))); add(w, 0.05, air('low', (t) => 300 + 900 * t, 1.6, swell(0.8, 0.3, 0.4))); add(w, 0.06, star(1568, 0.22, 0.14)); }), // it went past his ear
  tech: () => build(0.3, (w) => { for (const at of [0, 0.02]) add(w, at, knock([[420, 0.7, 0.012], [1050, 1, 0.006], [1980, 0.7, 0.004]], 0.0008, 0.9, 1, 1)); add(w, 0.03, air('low', glide(1500, 260, 0.05), 0.9, swell(1, 0.22, 0.15))); }), // hands off
  guts: () => build(0.8, (w) => { add(w, 0, thump(glide(88, 52, 0.03), fade(1, 0.1, 0.003))); [784, 1175].forEach((f, i) => add(w, 0.05 + i * 0.07, star(f, 0.4, 0.2))); add(w, 0.03, filtered(saws(196, [0, 0.1, 7]), (t) => 400 + 4200 * t, 1.8, swell(0.4, 0.5, 0.5))); }),

  // ---------- weapons ----------

  blade: () => build(0.9, (w) => { add(w, 0, air('band', glide(7600, 1500, 0.04), 2, swell(1.7, 0.14, 0.1))); add(w, 0.01, air('band', 800, 1.4, (t) => fade(1.5, 0.03)(t) * (0.5 + Math.random()))); add(w, 0.006, knock(EDGE, 0.0002, 0.3, 1, 0.55)); room(w, 0.6, 0.1, 0.2); }), // through something, and it still rings
  bladeSwing: () => build(0.32, (w) => { const g = swell(1, 0.28, 0.42); add(w, 0, air('band', (t) => 1500 + 4600 * g(t), 5, (t) => 1.5 * g(t))); add(w, 0, body(air('band', 4000, 1, (t) => 0.08 * g(t)), EDGE, 0.9)); }),
  bladePickup: () => build(1.1, (w) => { add(w, 0, body(air('band', (t) => 2600 + 9000 * t, 2, swell(0.8, 0.22, 0.8)), EDGE, 0.86)); add(w, 0.21, knock(EDGE, 0.0002, 0.2, 1, 0.9)); room(w, 0.8, 0.14, 0.15); }), // out of its sheath
  hammer: () => build(1.2, (w) => { add(w, 0, knock(ANVIL, 0.0011, 0.6, 1, 1.2)); add(w, 0, knock([[82, 1, 0.09], [141, 0.8, 0.06]], 0.005, 0.7, 1, 2)); drive(w, 1.3); add(w, 0, thump(glide(110, 36, 0.05), fade(1.1, 0.18))); room(w, 0.8, 0.14, 0.4); }),
  hammerSwing: () => build(0.5, (w) => { const g = swell(1, 0.46, 0.5); add(w, 0, air('low', (t) => 110 + 330 * g(t), 3, (t) => 1.3 * g(t))); add(w, 0, body(air('low', 900, 1, (t) => 0.1 * g(t)), ANVIL, 0.6)); }),
  hammerPickup: () => build(0.6, (w) => { add(w, 0, body(grind(0.16, 180), ANVIL, 0.8)); add(w, 0.15, knock(ANVIL, 0.002, 0.4, 0.8, 1)); add(w, 0.15, thump(glide(90, 50, 0.03), fade(0.7, 0.06))); }),
  gun: () => build(1.2, (w) => { const k = rnd(0.94, 1.06); for (const at of [0, 0.0012]) add(w, at, air('high', 1500, 0.7, fade(3.2, 0.004))); add(w, 0, air('low', glide(9000 * k, 700, 0.035), 0.8, fade(3, 0.036))); add(w, 0, knock([[310, 1, 0.012], [980, 0.8, 0.006]], 0.001, 0.9, k, 1.6)); drive(w, 2.4); add(w, 0, thump(glide(180 * k, 48, 0.03), fade(0.9, 0.07))); echo(w, [[0.061, 0.26], [0.131 * k, 0.2], [0.223, 0.14], [0.36 * k, 0.1]]); for (const [at, p] of [[0.075, 1.2], [0.12, 0.85]]) add(w, at, knock([[1900, 1, 0.006], [3300, 0.8, 0.005], [5200, 0.5, 0.003]], 0.0002, 0.4, p, 0.12)); add(w, 0.42, knock([[4300, 1, 0.03], [6900, 0.7, 0.02]], 0.0001, 0.2, 1, 0.07)); add(w, 0.53, knock([[4500, 1, 0.02], [7100, 0.7, 0.015]], 0.0001, 0.2, 1, 0.04)); }), // and the shell lands somewhere
  bullet: () => build(0.24, (w) => { add(w, 0, knock([[720, 1, 0.008], [1660, 0.8, 0.005], [3400, 0.5, 0.003]], 0.0004, 0.8, 1, 1.2)); add(w, 0.004, air('band', glide(4200, 900, 0.03), 1.4, fade(1, 0.022))); add(w, 0.002, thump(glide(260, 110, 0.015), fade(0.7, 0.025))); }),

  // ---------- the menu ----------

  hover: () => build(0.16, (w) => add(w, 0, bar(1047, 0.7, 0.03))),
  confirm: () => build(0.9, (w) => { [[0, 523], [0.055, 784], [0.11, 1047]].forEach(([at, f]) => add(w, at, bar(f, 1, 0.13))); add(w, 0, knock([[190, 1, 0.03], [420, 0.5, 0.014]], 0.003, 0.5, 1, 1)); room(w, 0.5, 0.12, 0.3); }),
  back: () => build(0.4, (w) => { add(w, 0, bar(659, 0.8, 0.05)); add(w, 0.06, bar(440, 1, 0.07)); }),
} satisfies Record<string, () => Wave>;

/** One bar of a wooden xylophone, `f` high, that rings for `tau` seconds. */
function bar(f: number, gain: number, tau: number): Curve {
  return struck([[f, gain, tau], [f * 3.93, gain * 0.24, tau * 0.22], [f * 9.2, gain * 0.1, 0.006], [f * 0.5, gain * 0.2, tau * 0.4]]);
}
/** Stone against stone under a great weight: `rate` catches a second. */
function grind(len: number, rate: number): Curve {
  const g = swell(0.9, len, 0.3);
  let kick = 0;
  return (t) => { if (Math.random() < rate / 44100) kick = rnd(0.4, 1); const v = kick * (Math.random() * 2 - 1); kick *= 0.988; return v * g(t); };
}
/** Something that has to turn and does not want to. */
function squeak(len: number, from: number, to: number): Curve {
  const g = swell(1, len, 0.5);
  let phase = 0, kick = 0;
  return (t) => { phase += (from + (to - from) * (t / len)) / 44100; if (phase >= 1) { phase -= 1 + rnd(-0.2, 0.2); kick = 1; } const v = kick; kick *= 0.6; return v * g(t); };
}
