// Every sound in the game, computed sample by sample from the recipes below; there are no audio files.
// Each recipe imitates what makes the real thing: blasts, struck objects, sparks, splinters, moving air.

export const RATE = 44100;
type Wave = Float32Array<ArrayBuffer>;
/** Something that changes over time (seconds). Layers are called once per sample, in order. */
type Curve = (t: number) => number;

const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const blank = (seconds: number): Wave => new Float32Array(Math.ceil(seconds * RATE));

/** Dies away: down to a third after `tau` seconds. */
const fade = (gain: number, tau: number, attack = 0): Curve => (t) => gain * (t < attack ? t / attack : 1) * Math.exp(-t / tau);
/** Swells and dies within `len` seconds, loudest at `peak` (0..1 of the length). */
const swell = (gain: number, len: number, peak = 0.5): Curve => (t) => {
  const x = t / len;
  return x >= 1 ? 0 : gain * Math.sin((Math.PI / 2) * (x < peak ? x / peak : (1 - x) / (1 - peak))) ** 2;
};
/** Falls (or rises) from a to b, most of it within `tau` seconds. */
const glide = (a: number, b: number, tau: number): Curve => (t) => b + (a - b) * Math.exp(-t / tau);

/** Noise through a filter whose frequency can move. */
function air(kind: 'low' | 'band' | 'high', freq: number | Curve, q: number, gain: Curve): Curve {
  let s1 = 0, s2 = 0;
  return (t) => {
    const g = Math.tan(Math.PI * Math.min(0.45, (typeof freq === 'number' ? freq : freq(t)) / RATE));
    const x = Math.random() * 2 - 1;
    const band = (s1 + g * (x - s2)) / (1 + g * (g + 1 / q));
    const low = s2 + g * band;
    s1 = 2 * band - s1;
    s2 = 2 * low - s2;
    return gain(t) * (kind === 'low' ? low : kind === 'band' ? band / q : x - band / q - low);
  };
}

/** A tone with a moving pitch: the thump under punches and blasts. */
function thump(freq: Curve, gain: Curve): Curve {
  let phase = 0;
  return (t) => Math.sin((phase += (2 * Math.PI * freq(t)) / RATE)) * gain(t);
}

/** A struck object: [pitch, loudness, ring time] for each way it vibrates. Unrelated pitches sound like metal or wood, not notes. */
function struck(modes: [number, number, number][], pitch = 1): Curve {
  const m = modes.map(([f, g, tau]) => [f * pitch * rnd(0.985, 1.015) * 2 * Math.PI, g, tau]);
  return (t) => m.reduce((sum, [w, g, tau]) => sum + Math.sin(w * t) * g * Math.exp(-t / tau), 0);
}

/** Electric arcing: random sparks, `rate` of them per second, in stuttering bursts. */
function sparks(rate: Curve, gain: Curve): Curve {
  let v = 0, prev = 0, on = true, flip = 0.014;
  return (t) => {
    if (t > flip) {
      on = !on;
      flip = t + (on ? rnd(0.006, 0.022) : rnd(0.005, 0.014));
    }
    if (on && Math.random() < rate(t) / RATE) v = (Math.random() < 0.5 ? -1 : 1) * rnd(0.4, 1);
    v *= 0.93;
    const out = v - prev * 0.6;
    prev = v;
    return out * gain(t);
  };
}

/** Mixes a layer in from `at` seconds on, for `len` seconds. */
function add(w: Wave, at: number, layer: Curve, len = Infinity) {
  for (let i = Math.floor(at * RATE), t = 0; i < w.length && t < len; i++, t += 1 / RATE) w[i] += layer(t);
}

/** Overdrive: squashes peaks, which makes a blast sound violent instead of merely loud. */
function drive(w: Wave, amount: number) {
  for (let i = 0; i < w.length; i++) w[i] = Math.tanh(w[i] * amount);
}

/** The sound coming back from [seconds later, loudness], duller each time. */
function echo(w: Wave, taps: [number, number][]) {
  const dry = w.slice();
  taps.forEach(([delay, gain], k) => {
    const d = Math.floor(delay * RATE);
    const soft = 0.12 / (k + 1);
    let v = 0;
    for (let i = d; i < w.length; i++) w[i] += (v += (dry[i - d] - v) * soft) * gain;
  });
}

function build(seconds: number, make: (w: Wave) => void): Wave {
  const w = blank(seconds);
  make(w);
  // Full scale, and silent at the end so nothing clicks.
  let peak = 1e-6;
  for (const v of w) peak = Math.max(peak, Math.abs(v));
  const tail = Math.min(w.length, RATE * 0.02);
  for (let i = 0; i < w.length; i++) w[i] *= Math.min(1, (w.length - 1 - i) / tail) / peak;
  return w;
}

const whoosh = (len: number, freq: number, q: number, extra?: (w: Wave) => void) => () => build(len, (w) => {
  const lift = swell(1, len, 0.35);
  add(w, 0, air('band', (t) => freq * (0.5 + lift(t)), q, lift));
  extra?.(w);
});

const BLADE: [number, number, number][] = [[3150, 0.3, 0.13], [4720, 0.24, 0.1], [6890, 0.16, 0.07], [8210, 0.1, 0.05]];
const LATCH: [number, number, number][] = [[1900, 0.7, 0.014], [3300, 0.6, 0.011], [5200, 0.4, 0.008]];

export const RECIPES = {
  // ---------- punches and kicks ----------

  // Ace: a clean smack.
  ace: () => build(0.2, (w) => {
    add(w, 0, air('band', 1700, 0.8, fade(4, 0.012)));
    add(w, 0, air('low', 900, 0.8, fade(1.2, 0.025)));
    add(w, 0, thump(glide(290, 120, 0.02), fade(0.6, 0.03)));
    drive(w, 1.5);
  }),
  aceHeavy: () => build(0.4, (w) => {
    add(w, 0, air('band', 1100, 0.8, fade(4.5, 0.02)));
    add(w, 0.022, air('band', 520, 1.2, fade(3.5, 0.045)));
    add(w, 0, struck([[262, 0.7, 0.05], [415, 0.4, 0.03]]));
    drive(w, 1.7);
    add(w, 0, thump(glide(210, 65, 0.03), fade(0.9, 0.06)));
  }),
  // Brick: a boulder, with rubble after the big ones.
  brick: () => build(0.35, (w) => {
    add(w, 0, struck([[223, 0.9, 0.05], [391, 0.8, 0.04], [643, 0.6, 0.03], [987, 0.4, 0.018]]));
    add(w, 0, air('low', 700, 0.8, fade(1.4, 0.03)));
    add(w, 0, thump(glide(130, 55, 0.03), fade(0.8, 0.06)));
    drive(w, 1.5);
  }),
  brickHeavy: () => build(0.8, (w) => {
    add(w, 0, air('low', glide(2600, 380, 0.05), 0.8, fade(2.6, 0.08)));
    add(w, 0, struck([[171, 0.9, 0.07], [307, 0.8, 0.055], [523, 0.6, 0.04]]));
    drive(w, 2.2);
    add(w, 0, thump(glide(110, 38, 0.05), fade(0.9, 0.13)));
    for (let k = 0; k < 22; k++) add(w, rnd(0.05, 0.5), struck([[rnd(300, 1100), rnd(0.1, 0.35), 0.018], [rnd(1100, 2600), 0.12, 0.007]]), 0.15);
  }),
  // Zip: a wet-towel snap, almost no body.
  zip: () => build(0.12, (w) => {
    add(w, 0, air('high', 2000, 0.7, fade(1.2, 0.004)));
    add(w, 0.011, air('band', 2900, 0.8, fade(4, 0.008)));
    add(w, 0.011, air('band', 6000, 1.4, fade(1.8, 0.03)));
    drive(w, 2.6);
  }),
  zipHeavy: () => build(0.25, (w) => {
    for (const [at, g] of [[0, 1.6], [0.011, 2.2], [0.023, 4]]) add(w, at, air('band', 2600, 0.7, fade(g, 0.006)));
    add(w, 0.023, air('band', 4600, 1.2, fade(2, 0.045)));
    add(w, 0.023, thump(glide(520, 230, 0.015), fade(0.6, 0.025)));
    drive(w, 1.4);
  }),
  // Volt: touching a live wire.
  volt: () => build(0.28, (w) => {
    add(w, 0, sparks(fade(2600, 0.07), fade(1.6, 0.12)));
    add(w, 0, buzz(120, fade(0.25, 0.08)));
    drive(w, 3);
  }),
  voltHeavy: () => build(0.6, (w) => {
    add(w, 0, sparks(fade(4200, 0.13), fade(2.2, 0.25)));
    add(w, 0, buzz(120, fade(0.35, 0.13)));
    drive(w, 1.6);
    add(w, 0, thump(glide(180, 60, 0.03), fade(0.5, 0.06)));
  }),

  // ---------- weapon hits ----------

  // Sword: a slice, then the blade rings.
  blade: () => build(0.45, (w) => {
    add(w, 0, air('band', glide(7500, 2200, 0.03), 1.6, fade(2.4, 0.035, 0.003)));
    add(w, 0.004, struck(BLADE));
    add(w, 0.01, thump(glide(150, 70, 0.02), fade(0.5, 0.04)));
  }),
  // Hammer: a clang on top of a slam.
  hammer: () => build(0.7, (w) => {
    add(w, 0, struck([[212, 0.9, 0.14], [437, 0.7, 0.18], [792, 0.55, 0.15], [1263, 0.45, 0.11], [1890, 0.35, 0.08], [2710, 0.25, 0.05]]));
    add(w, 0, thump(glide(120, 36, 0.04), fade(1.3, 0.12)));
    add(w, 0, air('low', 2500, 0.7, fade(1, 0.012)));
    drive(w, 1.5);
  }),
  // Bullet: a hard little pock.
  bullet: () => build(0.14, (w) => {
    add(w, 0, air('high', 3500, 0.7, fade(0.8, 0.003)));
    add(w, 0, thump(glide(1500, 260, 0.011), fade(1.4, 0.022)));
    add(w, 0.02, air('band', 1300, 1, fade(1.4, 0.016)));
    drive(w, 1.8);
  }),

  // ---------- swings ----------

  aceSwing: whoosh(0.16, 900, 1.3),
  brickSwing: whoosh(0.27, 300, 1),
  zipSwing: whoosh(0.085, 2600, 2.2),
  voltSwing: whoosh(0.2, 1300, 1.4, (w) => add(w, 0, buzz(140, swell(0.12, 0.2, 0.35)))),
  bladeSwing: whoosh(0.2, 3600, 4.5, (w) => add(w, 0.06, struck(BLADE.map(([f, g, tau]) => [f, g * 0.12, tau * 0.6])))),
  hammerSwing: whoosh(0.34, 210, 4),

  // ---------- the gun ----------

  // A crack of everything at once, a blast that turns dull within a tenth of a second, a boom, then the echo and the slide.
  gun: () => build(0.95, (w) => {
    const k = rnd(0.92, 1.08);
    add(w, 0, air('high', 1800, 0.7, fade(3, 0.006)));
    add(w, 0, air('low', glide(11000 * k, 900, 0.045), 0.8, fade(3.4, 0.042)));
    drive(w, 2.6);
    add(w, 0, thump(glide(210 * k, 60, 0.03), fade(0.75, 0.05)));
    echo(w, [[0.052, 0.3], [0.113 * k, 0.24], [0.19, 0.18], [0.31 * k, 0.12]]);
    add(w, 0.03, air('low', glide(2600, 420, 0.15), 0.7, fade(0.3, 0.17)));
    add(w, 0.09, struck(LATCH.map(([f, g, tau]) => [f, g * 0.12, tau])));
    add(w, 0.135, struck(LATCH.map(([f, g, tau]) => [f, g * 0.16, tau]), 0.8));
  }),
  // Racking the slide: back, then forward.
  gunPickup: () => build(0.32, (w) => {
    add(w, 0, struck(LATCH, 1.1));
    add(w, 0.015, air('band', glide(2200, 3800, 0.05), 2, swell(0.7, 0.08)));
    add(w, 0.12, struck(LATCH, 0.75));
    add(w, 0.12, air('low', 1800, 0.8, fade(1.1, 0.012)));
    add(w, 0.12, struck([[340, 0.5, 0.02]]));
  }),
  // Drawn from a sheath.
  bladePickup: () => build(0.7, (w) => {
    add(w, 0, air('band', (t) => 2400 + 26000 * t, 4, swell(1.6, 0.17, 0.85)));
    add(w, 0.14, struck(BLADE.map(([f, g, tau]) => [f, g, tau * 2.2])));
  }),
  hammerPickup: () => build(0.35, (w) => {
    add(w, 0, struck([[165, 1, 0.05], [288, 0.7, 0.045], [530, 0.45, 0.03], [1120, 0.25, 0.06], [1710, 0.15, 0.05]]));
    add(w, 0, air('low', 700, 0.8, fade(1, 0.02)));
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

  // Volt's ball: a charge let go.
  shoot: () => build(0.4, (w) => {
    let a = 0, b = 0;
    const f = glide(1500, 130, 0.07), depth = glide(7, 0.6, 0.08), amp = fade(1, 0.11, 0.003);
    add(w, 0, (t) => Math.sin((a += (2 * Math.PI * f(t)) / RATE) + depth(t) * Math.sin((b += (2 * Math.PI * f(t) * 1.51) / RATE))) * amp(t));
    add(w, 0, sparks(fade(1500, 0.1), fade(0.5, 0.15)));
  }),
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
  // Menu buttons.
  click: () => build(0.035, (w) => add(w, 0, struck([[1450, 1, 0.005], [2620, 0.5, 0.0035]]))),
} satisfies Record<string, () => Wave>;

export type SoundName = keyof typeof RECIPES;

/** Mains hum gone wrong: a harsh square-ish wave that stutters. */
function buzz(freq: number, gain: Curve): Curve {
  let on = 1;
  return (t) => {
    if (Math.random() < 90 / RATE) on = rnd(0.2, 1);
    return Math.tanh(6 * Math.sin(2 * Math.PI * freq * t) + 3 * Math.sin(2 * Math.PI * freq * 7.02 * t)) * on * gain(t);
  };
}
