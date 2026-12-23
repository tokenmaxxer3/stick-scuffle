// Every sound in the game, computed sample by sample from the recipes below; only KJ's cutscene brings its own audio (kj21.mp3).
// Each recipe imitates what makes the real thing: blasts, struck objects, sparks, splinters, moving air.

export const RATE = 44100;
export type Wave = Float32Array<ArrayBuffer>;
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

/** A plucked string: a burst of noise running around a loop as long as the note, duller every time. `damp` near 1 rings on. */
function pluck(freq: number, gain: number, damp = 0.994, bright = 0.5): Curve {
  const loop = Float32Array.from({ length: Math.round(RATE / freq) }, () => Math.random() * 2 - 1);
  let i = 0;
  return () => {
    const j = (i + 1) % loop.length, v = loop[i];
    loop[i] = damp * (v * bright + loop[j] * (1 - bright));
    i = j;
    return v * gain;
  };
}
/** Bowed strings or brass before anything shapes them: sawtooth waves some semitones apart. */
function saws(freq: number, semis: number[]): Curve {
  const steps = semis.map((n) => (freq * 2 ** (n / 12)) / RATE), at = steps.map(() => Math.random());
  return () => {
    let sum = 0;
    for (let i = 0; i < steps.length; i++) sum += (at[i] = (at[i] + steps[i]) % 1) - 0.5;
    return (sum * 2) / steps.length;
  };
}
/** Any layer through a low-pass filter that can open and close. */
function filtered(layer: Curve, freq: Curve, q: number, gain: Curve): Curve {
  let s1 = 0, s2 = 0;
  return (t) => {
    const g = Math.tan(Math.PI * Math.min(0.45, freq(t) / RATE)), band = (s1 + g * (layer(t) - s2)) / (1 + g * (g + 1 / q)), low = s2 + g * band;
    s1 = 2 * band - s1;
    s2 = 2 * low - s2;
    return low * gain(t);
  };
}
/** Two notes bending each other: bells, lasers and light. */
function ring(freq: Curve, ratio: number, depth: Curve, gain: Curve): Curve {
  let a = 0, b = 0;
  return (t) => {
    const f = freq(t);
    b += (2 * Math.PI * f * ratio) / RATE;
    return Math.sin((a += (2 * Math.PI * f) / RATE) + depth(t) * Math.sin(b)) * gain(t);
  };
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

/** Burning: a soft roar with things popping in it. */
const flames = (len: number, gain: number): Curve => {
  const roar = air('low', (t) => 520 + 160 * Math.sin(t * 31) + 90 * Math.sin(t * 77), 0.8, swell(1.3, len, 0.2));
  const pops = sparks(() => 130, swell(0.9, len, 0.3));
  return (t) => gain * (roar(t) + pops(t));
};

const BLADE: [number, number, number][] = [[3150, 0.3, 0.13], [4720, 0.24, 0.1], [6890, 0.16, 0.07], [8210, 0.1, 0.05]];
const bladeOut = (t: number) => 4200 + 14000 * t;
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

  // Comet: a flash of light with weight behind it, and bits of it tinkling away.
  comet: () => build(0.3, (w) => {
    add(w, 0, ring(glide(1900, 320, 0.02), 1.41, fade(4, 0.03), fade(1, 0.035)));
    add(w, 0, air('band', 1300, 0.8, fade(2.4, 0.012)));
    add(w, 0, thump(glide(240, 95, 0.02), fade(0.6, 0.035)));
    drive(w, 1.5);
    for (let k = 0; k < 4; k++) add(w, 0.02 + k * 0.03, struck([[rnd(3200, 6400), 0.13, 0.04]]), 0.4);
  }),
  cometHeavy: () => build(0.7, (w) => {
    add(w, 0, ring(glide(2600, 130, 0.045), 1.41, fade(6, 0.07), fade(1.2, 0.09)));
    add(w, 0, air('low', glide(4200, 420, 0.05), 0.8, fade(2.4, 0.07)));
    drive(w, 2);
    add(w, 0, thump(glide(180, 48, 0.04), fade(0.9, 0.1)));
    for (let k = 0; k < 12; k++) add(w, rnd(0.03, 0.4), struck([[rnd(2600, 7600), rnd(0.06, 0.18), 0.05]]), 0.4);
  }),
  // Twine: a string pulled tight and let go against something.
  twine: () => build(0.3, (w) => {
    add(w, 0, air('high', 2600, 0.7, fade(1.7, 0.004)));
    add(w, 0.004, pluck(rnd(185, 215), 1.1, 0.975));
    add(w, 0.004, pluck(rnd(560, 620), 0.5, 0.96));
    drive(w, 1.7);
  }),
  twineHeavy: () => build(0.75, (w) => {
    add(w, 0, air('high', 1800, 0.7, fade(2.6, 0.006)));
    add(w, 0, thump(glide(230, 70, 0.02), fade(0.8, 0.06)));
    for (const [f, g] of [[82, 1.2], [123, 0.9], [247, 0.6]]) add(w, 0.005, pluck(f * rnd(0.98, 1.02), g, 0.988));
    drive(w, 2.1);
  }),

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

  // Jun: an open hand. Skin first, and a moment later something deeper.
  jun: () => build(0.26, (w) => {
    add(w, 0, air('band', 2300, 0.8, fade(3.2, 0.007)));
    add(w, 0.002, air('band', 1150, 1.1, fade(2.2, 0.016)));
    drive(w, 2);
    add(w, 0.018, thump(glide(210, 74, 0.03), fade(1, 0.05)));
    add(w, 0.018, air('low', 520, 0.9, fade(1, 0.03)));
  }),
  // It goes in quietly. Then ribs.
  junHeavy: () => build(0.9, (w) => {
    add(w, 0, air('band', 2000, 0.8, fade(3.4, 0.008)));
    add(w, 0.045, thump(glide(165, 38, 0.06), fade(1.6, 0.2)));
    add(w, 0.045, air('low', glide(2600, 260, 0.05), 0.8, fade(2.6, 0.07)));
    drive(w, 2.4);
    for (const at of [0.05, 0.068, 0.1, 0.112, 0.16]) add(w, at, struck([[rnd(620, 1500), 0.55, 0.014], [rnd(1900, 3400), 0.3, 0.008]]), 0.1);
    echo(w, [[0.13, 0.16], [0.27, 0.09]]);
  }),

  // Shinji: the snap comes first, then the fist, then the air that was in the way.
  shinji: () => build(0.24, (w) => {
    add(w, 0, sparks(fade(7000, 0.02), fade(1.6, 0.02)), 0.05);
    add(w, 0, air('high', 2600, 0.7, fade(2.6, 0.005)));
    add(w, 0.004, air('band', 1450, 0.9, fade(3.4, 0.014)));
    drive(w, 2.4);
    add(w, 0.006, thump(glide(240, 66, 0.022), fade(1.1, 0.045)));
  }),
  shinjiHeavy: () => build(0.95, (w) => {
    for (const at of [0, 0.009]) add(w, at, air('high', 1700, 0.7, fade(3, 0.008)));
    add(w, 0, sparks(fade(8000, 0.06), fade(2, 0.05)), 0.2);
    add(w, 0.012, air('low', glide(5200, 230, 0.06), 0.8, fade(3.4, 0.1)));
    drive(w, 2.8);
    add(w, 0.012, thump(glide(190, 34, 0.05), fade(1.5, 0.22)));
    for (const at of [0.03, 0.05, 0.09]) add(w, at, struck([[rnd(520, 1100), 0.6, 0.016], [rnd(1700, 2900), 0.3, 0.009]]), 0.1); // something in there gives
    echo(w, [[0.12, 0.2], [0.26, 0.11]]);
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

  // ---------- fire ----------

  // Rising on burning wings: a gust catches light and climbs, with two wingbeats.
  phoenix: () => build(0.7, (w) => {
    add(w, 0, air('low', (t) => 500 + 2600 * t, 1.2, swell(2.4, 0.6, 0.2)));
    for (const at of [0.03, 0.24]) add(w, at, air('band', 330, 0.9, swell(5, 0.17, 0.3)));
    add(w, 0, flames(0.55, 0.9));
    drive(w, 1.4);
  }),
  // A ring of fire flares up around him.
  blaze: () => build(0.55, (w) => {
    add(w, 0, air('band', (t) => 700 + 500 * Math.sin(t * 38), 1.1, swell(4, 0.42, 0.25)));
    add(w, 0, flames(0.5, 1.4));
    add(w, 0, thump(glide(170, 90, 0.05), fade(0.5, 0.09, 0.01)));
  }),
  // Coming down in a ball of fire.
  fireball: () => build(1, (w) => {
    add(w, 0, air('low', glide(5200, 380, 0.09), 0.8, fade(2.8, 0.13)));
    drive(w, 2);
    add(w, 0, thump(glide(150, 42, 0.06), fade(0.9, 0.17)));
    add(w, 0.05, flames(0.8, 0.8));
  }),
  // The beam: a jet engine that opens at once and is shut off.
  beam: () => build(0.85, (w) => {
    const on = (t: number) => (t < 0.02 ? t / 0.02 : t < 0.34 ? 1 : Math.exp(-(t - 0.34) / 0.1));
    let a = 0;
    add(w, 0, (t) => Math.tanh(4 * Math.sin((a += (2 * Math.PI * (74 + 30 * Math.exp(-t / 0.05))) / RATE))) * 0.4 * on(t));
    add(w, 0, air('low', 1900, 1.4, (t) => 1.5 * on(t) * (0.8 + 0.2 * Math.sin(t * 190))));
    add(w, 0, air('high', 4200, 0.8, (t) => 0.3 * on(t)));
    drive(w, 1.5);
  }),
  // Gone in a puff of flame.
  puff: () => build(0.3, (w) => {
    add(w, 0, air('low', glide(300, 1500, 0.07), 1.4, swell(3, 0.26, 0.25)));
    add(w, 0, flames(0.2, 0.8));
  }),

  // ---------- stone and gravity ----------

  // A pillar grinds up out of the ground.
  pillar: () => build(0.75, (w) => {
    add(w, 0, air('low', 260, 1.5, (t) => swell(5, 0.6, 0.15)(t) * (0.45 + 0.55 * Math.abs(Math.sin(t * 95)))));
    add(w, 0, thump(glide(90, 48, 0.1), fade(0.8, 0.14)));
    for (let k = 0; k < 14; k++) add(w, k * 0.03 + rnd(0, 0.02), struck([[rnd(260, 700), 0.4, 0.022], [rnd(900, 1900), 0.2, 0.01]]), 0.15);
    drive(w, 1.5);
  }),
  // The pull of gravity: a deep note that bends down and throbs.
  gravity: () => build(0.8, (w) => {
    add(w, 0, thump((t) => 150 - 95 * Math.min(1, t / 0.5) + 14 * Math.sin(t * 60), swell(1, 0.78, 0.35)));
    add(w, 0, thump((t) => 302 - 190 * Math.min(1, t / 0.5) + 30 * Math.sin(t * 60 + 1), swell(0.45, 0.7, 0.3)));
    add(w, 0, air('band', glide(1400, 200, 0.25), 5, swell(1.6, 0.6, 0.3)));
    drive(w, 1.3);
  }),
  // Rocks burst out one after another.
  quake: () => build(1.1, (w) => {
    for (const [at, g] of [[0, 1], [0.05, 0.8], [0.1, 0.65]]) {
      add(w, at, air('low', glide(1700, 260, 0.05), 0.9, fade(2.6 * g, 0.07)));
      add(w, at, struck([[rnd(140, 180), 0.8 * g, 0.06], [rnd(290, 350), 0.6 * g, 0.04]]));
    }
    drive(w, 1.9);
    add(w, 0, thump((t) => 44 + 9 * Math.sin(t * 70), fade(0.8, 0.33)));
    for (let k = 0; k < 26; k++) add(w, rnd(0.12, 0.85), struck([[rnd(350, 1500), rnd(0.06, 0.24), 0.014]]), 0.1);
  }),
  // A meteor hits: the biggest blast in the game, and the ground answers.
  meteor: () => build(1.7, (w) => {
    add(w, 0, air('high', 900, 0.7, fade(2, 0.02)));
    add(w, 0, air('low', glide(6000, 260, 0.12), 0.8, fade(3.2, 0.24)));
    drive(w, 2.6);
    add(w, 0, thump(glide(100, 28, 0.1), fade(1.1, 0.42)));
    echo(w, [[0.14, 0.26], [0.33, 0.16]]);
    add(w, 0.1, flames(1.1, 0.35));
    for (let k = 0; k < 24; k++) add(w, rnd(0.2, 1.2), struck([[rnd(200, 1200), rnd(0.06, 0.2), 0.022]]), 0.15);
  }),

  // ---------- wind and shadows ----------

  // Whirling around and around, faster and higher.
  cyclone: () => build(0.65, (w) => {
    let a = 0;
    add(w, 0, air('band', (t) => 700 + 1500 * t + 500 * Math.sin((a += (2 * Math.PI * (11 + 14 * t)) / RATE)), 4, swell(4, 0.63, 0.4)));
    add(w, 0, air('low', 420, 0.9, swell(1, 0.6, 0.3)));
  }),
  // Vanishing: the air is sucked in and snaps shut.
  vanish: () => build(0.2, (w) => {
    add(w, 0, air('band', (t) => 900 + 34000 * t, 2.2, (t) => (t < 0.11 ? 2.2 * (t / 0.11) ** 3 : 0)));
    add(w, 0.11, thump(glide(900, 180, 0.012), fade(1, 0.016)));
    add(w, 0.11, air('high', 3000, 0.7, fade(0.7, 0.006)));
  }),
  // One clean cut.
  slice: () => build(0.24, (w) => {
    add(w, 0, air('band', glide(9500, 2600, 0.05), 3.2, swell(3, 0.17, 0.2)));
    add(w, 0.02, struck([[5400, 0.14, 0.05], [7300, 0.1, 0.04]]));
  }),
  // Four nails through cloth: tears that start just after each other.
  claws: () => build(0.4, (w) => {
    [0, 0.018, 0.034, 0.055].forEach((at, k) => {
      add(w, at, air('band', glide(3600 - 420 * k, 900, 0.07), 1.6, (t) => swell(2.6, 0.2, 0.15)(t) * (0.55 + 0.45 * Math.sin(t * (900 + 170 * k)))), 0.7);
      add(w, at, air('high', 5200, 0.8, fade(0.9, 0.012)), 0.6);
    });
    add(w, 0.05, thump(glide(150, 60, 0.03), fade(0.9, 0.05)));
  }),
  // Three shadows go by, each a little higher.
  shadows: () => build(0.6, (w) => {
    [0, 0.09, 0.18].forEach((at, k) => {
      add(w, at, air('band', (t) => (1500 + 700 * k) * (1.5 - 5 * t), 5, swell(3.4, 0.15, 0.4)));
      add(w, at + 0.04, thump(glide(420 + 90 * k, 150, 0.02), fade(0.25, 0.02)));
    });
    add(w, 0.3, air('band', glide(7000, 1800, 0.06), 2.4, swell(3.6, 0.2, 0.2)));
  }),

  // ---------- lightning ----------

  // Shocks everyone close.
  zap: () => build(0.35, (w) => {
    add(w, 0, sparks(fade(5200, 0.12), fade(2, 0.1)));
    add(w, 0, buzz(185, fade(0.4, 0.07)));
    drive(w, 1.8);
  }),
  // A whip of electricity: whoosh, crack, crackle.
  lash: () => build(0.42, (w) => {
    add(w, 0, air('band', (t) => 700 + 30000 * t, 2, (t) => (t < 0.07 ? 1.6 * (t / 0.07) ** 2 : 0)));
    add(w, 0.07, air('high', 2200, 0.7, fade(2.8, 0.007)));
    add(w, 0.075, sparks(fade(3000, 0.12), fade(1.3, 0.14)));
    drive(w, 1.7);
  }),
  // Somewhere else in a blink.
  warp: () => build(0.28, (w) => {
    let a = 0;
    add(w, 0, (t) => Math.sin((a += (2 * Math.PI * (240 + 5200 * t)) / RATE)) * swell(0.8, 0.2, 0.7)(t));
    add(w, 0, sparks(() => 2600, swell(1, 0.26, 0.6)));
  }),
  // Lightning strikes right here: a tearing crack, then it rolls away.
  thunder: () => build(1.9, (w) => {
    for (const at of [0, 0.018, 0.041]) add(w, at, air('high', 1500, 0.7, fade(2.6, 0.011)));
    add(w, 0, sparks(fade(6000, 0.05), fade(2, 0.05)));
    add(w, 0.01, air('low', glide(8000, 500, 0.05), 0.8, fade(2.6, 0.07)));
    drive(w, 2.4);
    add(w, 0.05, air('low', glide(420, 110, 0.5), 0.9, (t) => 3.4 * Math.exp(-t / 0.45) * (0.55 + 0.45 * Math.sin(t * 23 + 3 * Math.sin(t * 7)))));
    add(w, 0.02, thump(glide(95, 38, 0.1), fade(0.7, 0.28)));
  }),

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

  // ---------- starlight ----------

  // Off like a shooting star: a rising streak with glitter in its wake.
  streak: () => build(0.65, (w) => {
    add(w, 0, ring((t) => 380 + 2600 * Math.min(1, t / 0.4) ** 0.6, 0.5, () => 1.4, swell(0.6, 0.45, 0.2)));
    add(w, 0, air('band', (t) => 900 + 6000 * t, 1.6, swell(3, 0.5, 0.2)));
    for (let k = 0; k < 14; k++) add(w, 0.08 + k * 0.035, struck([[2400 + k * 330 + rnd(-200, 200), 0.24, 0.05]]), 0.4);
  }),
  // One small star leaves his palm.
  spark: () => build(0.22, (w) => {
    add(w, 0, ring(glide(2700, 420, 0.045), 2, fade(2.4, 0.05), fade(0.9, 0.055)));
    add(w, 0, air('high', 3600, 0.7, fade(0.8, 0.012)));
  }),
  // Both fists come down with a star between them.
  starfall: () => build(1.1, (w) => {
    add(w, 0, ring(glide(3400, 90, 0.06), 1.5, fade(7, 0.1), fade(1.3, 0.13)));
    add(w, 0, air('low', glide(6500, 340, 0.07), 0.8, fade(2.8, 0.13)));
    drive(w, 2.2);
    add(w, 0, thump(glide(120, 36, 0.07), fade(1, 0.24)));
    for (let k = 0; k < 16; k++) add(w, rnd(0.06, 0.7), struck([[rnd(2200, 7000), rnd(0.05, 0.16), 0.07]]), 0.4);
  }),
  // One more step fuller; it plays faster and higher the more he holds.
  charge: () => build(0.3, (w) => {
    add(w, 0, ring((t) => 300 + 500 * t, 2.01, swell(2.2, 0.28, 0.5), swell(0.9, 0.28, 0.4)));
    add(w, 0, air('band', (t) => 700 + 5000 * t, 3, swell(1.4, 0.28, 0.6)));
  }),
  // It cannot hold any more.
  brim: () => build(0.8, (w) => {
    for (const [at, f] of [[0, 1047], [0.05, 1568], [0.1, 2093]]) add(w, at, struck([[f, 0.7, 0.25], [f * 2.76, 0.3, 0.12], [f * 5.4, 0.14, 0.06]]));
    add(w, 0, air('high', 5000, 0.7, fade(0.6, 0.09)));
  }),
  // The star between his hands goes off.
  nova: () => build(1.5, (w) => {
    add(w, 0, ring(glide(5200, 70, 0.08), 1.41, fade(9, 0.16), fade(1.5, 0.22)));
    add(w, 0, air('low', glide(8000, 300, 0.12), 0.8, fade(3, 0.22)));
    drive(w, 2.4);
    add(w, 0, thump(glide(140, 32, 0.09), fade(1.1, 0.35)));
    add(w, 0.04, air('high', 6000, 0.8, swell(0.7, 1, 0.1)));
    for (let k = 0; k < 24; k++) add(w, rnd(0.08, 1.1), struck([[rnd(1800, 7600), rnd(0.05, 0.17), 0.08]]), 0.4);
    echo(w, [[0.15, 0.2], [0.34, 0.12]]);
  }),

  // ---------- thread ----------

  // A line shoots up, bites, and winds him in.
  cable: () => build(0.65, (w) => {
    add(w, 0, air('band', (t) => 1600 + 5200 * t, 3, swell(2.8, 0.18, 0.4)));
    add(w, 0.12, struck(LATCH), 0.1);
    add(w, 0.12, pluck(110, 0.8, 0.99));
    let a = 0;
    add(w, 0.14, (t) => Math.sign(Math.sin((a += (2 * Math.PI * (46 + 130 * t)) / RATE))) * swell(0.16, 0.45, 0.3)(t)); // the winch
    add(w, 0.14, air('band', (t) => 1500 + 2600 * t, 6, swell(2.4, 0.48, 0.4)));
  }),
  // Lines fly out of his fingers.
  lines: () => build(0.35, (w) => {
    for (let k = 0; k < 5; k++) { const f = rnd(2600, 6200); add(w, k * 0.014, air('band', (t) => f * (0.6 + 5 * t), 7, swell(2.4, 0.16, 0.3)), 0.2); add(w, k * 0.014, pluck(220 * 1.335 ** k, 0.22, 0.98)); }
  }),
  // The last tug: every line goes tight together.
  tug: () => build(0.8, (w) => {
    for (const [k, f] of [98, 147, 196, 294, 392].entries()) add(w, k * 0.007, pluck(f, 0.7, 0.99, 0.45));
    add(w, 0, air('band', glide(5200, 900, 0.04), 1.4, fade(3, 0.035)));
    drive(w, 1.7);
  }),
  // A web opens in the air, sticky and springy.
  weave: () => build(0.6, (w) => {
    for (let k = 0; k < 9; k++) add(w, k * 0.026, pluck(300 * 1.122 ** (k * 2 % 9), 0.34, 0.985, 0.4));
    add(w, 0, air('band', (t) => 2400 - 2600 * t, 2.4, swell(1.6, 0.35, 0.3)));
  }),
  // Somebody is stuck in it.
  stuck: () => build(0.5, (w) => {
    for (const f of [131, 196, 277]) { let a = 0; add(w, 0, (t) => Math.sin((a += (2 * Math.PI * f * (1 + 0.24 * Math.sin(t * 92) * Math.exp(-t / 0.12))) / RATE)) * 0.6 * Math.exp(-t / 0.12)); }
    add(w, 0, air('low', glide(1900, 500, 0.03), 2.2, fade(1.5, 0.035)));
    drive(w, 1.4);
  }),
  // The cat's cradle: strings tighten one by one, then all of it snaps shut.
  cradle: () => build(0.9, (w) => {
    for (let k = 0; k < 11; k++) add(w, k * 0.006, pluck(150 * 1.19 ** (k * 4 % 11), 0.5, 0.988));
    add(w, 0, air('high', 1700, 0.7, fade(3, 0.008)));
    for (let k = 0; k < 3; k++) add(w, 0.018 * k, air('band', glide(8600, 1500, 0.04), 3, swell(3, 0.16, 0.1)));
    drive(w, 1.9);
    add(w, 0, thump(glide(210, 55, 0.03), fade(0.8, 0.09)));
  }),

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
  // ---------- Shinji's lightning and his sun ----------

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
  // His fist lights up, and then the morning is out of his hand.
  daybreak: () => build(2, (w) => {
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
  // The last sunrise: a punch, the ground it was thrown on, and light that takes a long time to go.
  sunup: () => build(3.6, (w) => {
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
  // Light is pulled out of the sky: a choir of glass, and under it something far too big.
  gather: () => build(1.9, (w) => {
    for (const [k, f] of [196, 294, 392, 587, 784].entries()) add(w, 0, ring((t) => f * (1 + 0.5 * (t / 1.7) ** 3), 1.002 + k * 0.001, () => 0.7, swell(0.34, 1.8, 0.85)));
    add(w, 0, thump((t) => 42 + 40 * (t / 1.7) ** 2 + 3 * Math.sin(t * 60), swell(0.9, 1.85, 0.85)));
    add(w, 0, air('band', (t) => 500 + 4200 * (t / 1.7) ** 2, 1.6, swell(2.4, 1.8, 0.85)));
    for (let k = 0; k < 34; k++) { const at = 1.5 * Math.sqrt(k / 34); add(w, at, struck([[1500 + 3800 * (at / 1.6) + rnd(-500, 500), 0.13, 0.05]])); }
    drive(w, 1.3);
  }),
  // The star lands.
  newstar: () => build(3.2, (w) => {
    add(w, 0, air('high', 1200, 0.7, fade(2.2, 0.018)));
    add(w, 0, ring(glide(6400, 46, 0.12), 1.41, fade(12, 0.3), fade(1.5, 0.45)));
    add(w, 0, air('low', glide(9000, 240, 0.22), 0.8, fade(3.2, 0.42)));
    drive(w, 2.6);
    add(w, 0, thump(glide(105, 25, 0.14), fade(1.3, 0.65)));
    for (const f of [392, 587, 784, 1175]) add(w, 0.12, ring(() => f, 1.003, () => 0.8, swell(0.13, 2.8, 0.1)));
    for (let k = 0; k < 46; k++) add(w, rnd(0.2, 2.4), struck([[rnd(1700, 7800), rnd(0.03, 0.12), 0.1]]), 0.4);
    echo(w, [[0.2, 0.24], [0.45, 0.15]]);
  }),
  // The show begins: a music box out of tune, and huge joints creaking over it.
  puppets: () => build(1.7, (w) => {
    [659, 784, 988, 932, 784, 1319, 1245, 988, 1568, 1480].forEach((f, k) => add(w, k * 0.13, struck([[f, 0.6, 0.18], [f * 2.98, 0.24, 0.07], [f * 5.1, 0.1, 0.03]]), 0.6));
    for (const at of [0.05, 0.62, 1.1]) add(w, at, air('band', (t) => 340 + 260 * Math.sin(t * 9), 9, (t) => swell(9, 0.42, 0.4)(t) * (Math.sin(t * (170 + 120 * t)) > 0.2 ? 1 : 0.1)));
    for (let k = 0; k < 9; k++) add(w, 0.08 + k * 0.16, pluck(98 * 1.26 ** (k * 2 % 5), 0.6, 0.99));
  }),
  // The shears close, and every string in the house lets go.
  shears: () => build(2.6, (w) => {
    add(w, 0, air('band', (t) => 3200 + 9000 * t, 3, swell(3, 0.14, 0.7)));
    add(w, 0.1, struck(BLADE.map(([f, g, tau]) => [f * 0.62, g * 1.6, tau * 7])));
    add(w, 0.1, air('low', glide(7000, 260, 0.07), 0.8, fade(2.6, 0.13)));
    drive(w, 2.1);
    add(w, 0.1, thump(glide(150, 34, 0.08), fade(1.1, 0.35)));
    for (let k = 0; k < 40; k++) add(w, 0.1 + 0.9 * (k / 40) ** 2, pluck(rnd(70, 620), rnd(0.15, 0.5), 0.988, 0.45), 0.8);
    echo(w, [[0.17, 0.2], [0.38, 0.12]]);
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
  // The firebird: a scream, and wings the size of sails.
  firebird: () => build(1.5, (w) => {
    let a = 0, b = 0;
    const cry = (t: number) => (1500 + 900 * Math.sin(Math.min(1, t / 0.5) * Math.PI)) * (1 + 0.03 * Math.sin(t * 150));
    add(w, 0, (t) => Math.tanh(2 * Math.sin((a += (2 * Math.PI * cry(t)) / RATE)) + Math.sin((b += (2 * Math.PI * cry(t) * 1.5) / RATE))) * swell(0.32, 0.62, 0.15)(t));
    add(w, 0, air('band', (t) => cry(t) * 1.6, 3, swell(1.2, 0.6, 0.15)));
    for (const at of [0.05, 0.36, 0.67, 0.98]) add(w, at, air('band', 260, 0.8, swell(7, 0.27, 0.3)));
    add(w, 0, air('low', (t) => 900 + 1500 * Math.sin(Math.min(1, t / 1.3) * Math.PI), 1, swell(2, 1.45, 0.3)));
    add(w, 0, flames(1.3, 1));
    drive(w, 1.4);
    echo(w, [[0.13, 0.2], [0.29, 0.12]]);
  }),
  // The sun goes off on the ground.
  sunburst: () => build(2.6, (w) => {
    add(w, 0, air('high', 1000, 0.7, fade(2.4, 0.02)));
    add(w, 0, air('low', glide(7500, 300, 0.2), 0.8, fade(3.2, 0.38)));
    drive(w, 2.6);
    add(w, 0, thump(glide(110, 27, 0.14), fade(1.2, 0.55)));
    add(w, 0.12, air('low', (t) => 900 + 500 * Math.sin(t * 17), 1.2, swell(1.5, 2, 0.12)));
    add(w, 0.1, flames(2.2, 0.7));
    echo(w, [[0.19, 0.24], [0.42, 0.15]]);
  }),
  // The giant gets up: a mountain grinding, and a voice under it.
  colossus: () => build(1.7, (w) => {
    let a = 0;
    add(w, 0, (t) => Math.tanh(5 * Math.sin((a += (2 * Math.PI * (52 + 26 * Math.sin(Math.min(1, t / 1.2) * Math.PI) + 5 * Math.sin(t * 47))) / RATE))) * swell(0.6, 1.4, 0.3)(t));
    add(w, 0, air('band', (t) => 260 + 240 * Math.sin(Math.min(1, t / 1.2) * Math.PI), 2.4, (t) => swell(5, 1.4, 0.3)(t) * (0.5 + 0.5 * Math.abs(Math.sin(t * 61)))));
    drive(w, 1.7);
    for (let k = 0; k < 46; k++) add(w, rnd(0, 1.2), struck([[rnd(120, 420), rnd(0.2, 0.6), 0.035], [rnd(500, 1500), 0.15, 0.012]]), 0.25);
    echo(w, [[0.11, 0.22], [0.23, 0.14]]);
  }),
  // Both fists come down, and the ground takes a while to settle.
  slam: () => build(2.6, (w) => {
    for (const at of [0, 0.02]) add(w, at, air('low', glide(4200, 200, 0.09), 0.9, fade(3, 0.16)));
    add(w, 0, struck([[63, 1, 0.3], [101, 0.8, 0.22], [167, 0.6, 0.14], [277, 0.4, 0.09]]));
    drive(w, 2.4);
    add(w, 0, thump(glide(88, 25, 0.12), fade(1.3, 0.6)));
    for (let k = 0; k < 60; k++) { const at = rnd(0.05, 1.9) ** 1.2; add(w, at, struck([[rnd(160, 1300), rnd(0.1, 0.4) * (1 - at / 2.4), 0.025]]), 0.18); }
    echo(w, [[0.16, 0.26], [0.35, 0.17]]);
  }),
  // Too fast to count: cuts from all sides.
  cuts: () => build(1.35, (w) => {
    for (let k = 0; k < 30; k++) {
      const at = k * 0.034 + rnd(0, 0.012), f = rnd(4200, 10500);
      add(w, at, air('band', glide(f, f * 0.32, 0.035), 3.4, swell(rnd(1.6, 3), 0.11, 0.2)), 0.12);
      if (k % 3 === 0) add(w, at + 0.015, struck([[f * 0.62, 0.16, 0.06], [f * 0.83, 0.1, 0.05]]), 0.3);
    }
  }),
  // Then all of them open at once: a blade clicks home, glass and air.
  bloom: () => build(2.2, (w) => {
    add(w, 0, struck([[2637, 0.5, 0.03], [4186, 0.4, 0.025]]));
    for (let k = 0; k < 14; k++) { const f = rnd(5000, 11000); add(w, rnd(0, 0.09), air('band', glide(f, f * 0.25, 0.07), 2.4, swell(2.6, 0.26, 0.08)), 0.3); }
    add(w, 0, air('low', glide(6000, 260, 0.08), 0.8, fade(2, 0.14)));
    drive(w, 1.8);
    add(w, 0, thump(glide(170, 36, 0.09), fade(1, 0.35)));
    add(w, 0.02, struck(BLADE.map(([f, g, tau]) => [f * 0.8, g * 0.7, tau * 4])));
    for (let k = 0; k < 30; k++) add(w, rnd(0.1, 1.2), struck([[rnd(3000, 9000), rnd(0.05, 0.2), 0.03]]), 0.2);
  }),
  // The dragon: a growl that opens into a roar, made of electricity.
  dragon: () => build(1.6, (w) => {
    let a = 0;
    const open = (t: number) => Math.sin(Math.min(1, t / 1.25) * Math.PI);
    add(w, 0, (t) => Math.tanh(6 * Math.sin((a += (2 * Math.PI * (74 + 96 * open(t)) * (1 + 0.16 * Math.sin(t * 190))) / RATE))) * swell(0.5, 1.35, 0.35)(t));
    add(w, 0, air('band', (t) => 420 + 1500 * open(t), 1.8, (t) => swell(3.4, 1.35, 0.35)(t) * (0.6 + 0.4 * Math.sin(t * 170))));
    drive(w, 1.8);
    add(w, 0, sparks(() => 2400, swell(0.9, 1.45, 0.4)));
    echo(w, [[0.14, 0.25], [0.31, 0.15]]);
  }),
  // The whole sky comes down in one place.
  skybolt: () => build(3, (w) => {
    for (const at of [0, 0.014, 0.03, 0.052, 0.09]) add(w, at, air('high', 1300, 0.7, fade(2.4, 0.013)));
    add(w, 0, sparks(fade(8000, 0.2), fade(2.4, 0.2)));
    add(w, 0.01, air('low', glide(9000, 420, 0.09), 0.8, fade(2.8, 0.16)));
    drive(w, 2.6);
    add(w, 0, buzz(100, fade(0.35, 0.3)));
    add(w, 0.02, thump(glide(105, 31, 0.12), fade(1, 0.45)));
    add(w, 0.1, air('low', glide(460, 90, 0.8), 0.9, (t) => 3.6 * Math.exp(-t / 0.75) * (0.55 + 0.45 * Math.sin(t * 19 + 3 * Math.sin(t * 6)))));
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

  cometSwing: whoosh(0.2, 2300, 2.2, (w) => add(w, 0.02, ring((t) => 1200 + 4200 * t, 2, () => 1.2, swell(0.35, 0.15, 0.4)))),
  twineSwing: whoosh(0.16, 3900, 5),
  junSwing: whoosh(0.12, 1750, 1.5, (w) => add(w, 0.05, air('band', 1300, 1.2, fade(1, 0.008)))), // a sleeve snapping straight
  kjSwing: whoosh(0.13, 620, 1.1, (w) => add(w, 0.03, air('high', 5200, 0.8, swell(0.35, 0.08, 0.3)))),
  aceSwing: whoosh(0.16, 900, 1.3),
  brickSwing: whoosh(0.27, 300, 1),
  zipSwing: whoosh(0.085, 2600, 2.2),
  voltSwing: whoosh(0.2, 1300, 1.4, (w) => add(w, 0, buzz(140, swell(0.12, 0.2, 0.35)))),
  bladeSwing: whoosh(0.2, 3600, 4.5, (w) => add(w, 0.06, struck(BLADE.map(([f, g, tau]) => [f, g * 0.12, tau * 0.6])))),
  hammerSwing: whoosh(0.34, 210, 4),
  // Shinji's: over before it starts, with a spark on it.
  shinjiSwing: whoosh(0.09, 3300, 2.6, (w) => add(w, 0, sparks(fade(2600, 0.03), fade(0.5, 0.03)), 0.06)),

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
  applause: () => build(1.7, (w) => {
    for (let k = 0; k < 330; k++) { const at = rnd(0, 1.45); add(w, at, air('band', rnd(900, 2600), 1.6, fade(rnd(0.3, 1) * Math.min(1, at / 0.25 + 0.2) * Math.min(1, (1.6 - at) / 0.5), 0.007)), 0.05); }
    add(w, 0, air('band', 1500, 0.8, swell(0.5, 1.65, 0.4)));
  }),
} satisfies Record<string, () => Wave>;

export type SoundName = keyof typeof RECIPES;

/** Steady rain on a rooftop: a soft hiss, and drops pattering on stone, tin and puddles. Its end runs on into its start. */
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
  const n = Math.floor(seconds * RATE), fadeIn = w.length - n;
  const out = w.slice(0, n);
  for (let i = 0; i < fadeIn; i++) out[i] = w[i] * Math.sqrt(i / fadeIn) + w[n + i] * Math.sqrt(1 - i / fadeIn);
  const peak = out.reduce((m, v) => Math.max(m, Math.abs(v)), 0);
  return out.map((v) => v / peak);
}

export const TAKES = 3; // recordings of each sound, so repeats aren't identical
const FIRST: SoundName[] = ['click', 'panel', 'versus', 'open', 'ready', 'fight']; // heard in the menu, or right after it

/** Every sound there is, named `ko0`, `ko1`...: the menu, the rain for each ear, one take of all the others, then the spare takes. */
export function* everySound(): Generator<[id: string, wave: Wave]> {
  for (const name of FIRST) yield [`${name}0`, RECIPES[name]()];
  for (const ear of [0, 1]) yield [`rain${ear}`, rainLoop()];
  for (let take = 0; take < TAKES; take++) {
    for (const name of Object.keys(RECIPES) as SoundName[]) if (take || !FIRST.includes(name)) yield [name + take, RECIPES[name]()];
  }
}

/** Mains hum gone wrong: a harsh square-ish wave that stutters. */
function buzz(freq: number, gain: Curve): Curve {
  let on = 1;
  return (t) => {
    if (Math.random() < 90 / RATE) on = rnd(0.2, 1);
    return Math.tanh(6 * Math.sin(2 * Math.PI * freq * t) + 3 * Math.sin(2 * Math.PI * freq * 7.02 * t)) * on * gain(t);
  };
}
