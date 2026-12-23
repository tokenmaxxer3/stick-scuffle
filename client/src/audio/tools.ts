// What every sound in the game is built from: noise, tones, struck bodies, strings, sparks, tubes and rooms, computed sample by sample.

export const RATE = 44100;
export type Wave = Float32Array<ArrayBuffer>;
/** Something that changes over time (seconds). Layers are called once per sample, in order. */
export type Curve = (t: number) => number;

export const rnd = (a: number, b: number) => a + Math.random() * (b - a);
export const blank = (seconds: number): Wave => new Float32Array(Math.ceil(seconds * RATE));

/** Dies away: down to a third after `tau` seconds. */
export const fade = (gain: number, tau: number, attack = 0): Curve => (t) => gain * (t < attack ? t / attack : 1) * Math.exp(-t / tau);
/** Swells and dies within `len` seconds, loudest at `peak` (0..1 of the length). */
export const swell = (gain: number, len: number, peak = 0.5): Curve => (t) => {
  const x = t / len;
  return x >= 1 ? 0 : gain * Math.sin((Math.PI / 2) * (x < peak ? x / peak : (1 - x) / (1 - peak))) ** 2;
};
/** Falls (or rises) from a to b, most of it within `tau` seconds. */
export const glide = (a: number, b: number, tau: number): Curve => (t) => b + (a - b) * Math.exp(-t / tau);

/** Noise through a filter whose frequency can move. */
export function air(kind: 'low' | 'band' | 'high', freq: number | Curve, q: number, gain: Curve): Curve {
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
export function thump(freq: Curve, gain: Curve): Curve {
  let phase = 0;
  return (t) => Math.sin((phase += (2 * Math.PI * freq(t)) / RATE)) * gain(t);
}

/** A struck object: [pitch, loudness, ring time] for each way it vibrates. Unrelated pitches sound like metal or wood, not notes. */
export function struck(modes: [number, number, number][], pitch = 1): Curve {
  const m = modes.map(([f, g, tau]) => [f * pitch * rnd(0.985, 1.015) * 2 * Math.PI, g, tau]);
  return (t) => m.reduce((sum, [w, g, tau]) => sum + Math.sin(w * t) * g * Math.exp(-t / tau), 0);
}

/** A plucked string: a burst of noise running around a loop as long as the note, duller every time. `damp` near 1 rings on. */
export function pluck(freq: number, gain: number, damp = 0.994, bright = 0.5): Curve {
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
export function saws(freq: number, semis: number[]): Curve {
  const steps = semis.map((n) => (freq * 2 ** (n / 12)) / RATE), at = steps.map(() => Math.random());
  return () => {
    let sum = 0;
    for (let i = 0; i < steps.length; i++) sum += (at[i] = (at[i] + steps[i]) % 1) - 0.5;
    return (sum * 2) / steps.length;
  };
}
/** Any layer through a low-pass filter that can open and close. */
export function filtered(layer: Curve, freq: Curve, q: number, gain: Curve): Curve {
  let s1 = 0, s2 = 0;
  return (t) => {
    const g = Math.tan(Math.PI * Math.min(0.45, freq(t) / RATE)), band = (s1 + g * (layer(t) - s2)) / (1 + g * (g + 1 / q)), low = s2 + g * band;
    s1 = 2 * band - s1;
    s2 = 2 * low - s2;
    return low * gain(t);
  };
}
/** Two notes bending each other: bells, lasers and light. */
export function ring(freq: Curve, ratio: number, depth: Curve, gain: Curve): Curve {
  let a = 0, b = 0;
  return (t) => {
    const f = freq(t);
    b += (2 * Math.PI * f * ratio) / RATE;
    return Math.sin((a += (2 * Math.PI * f) / RATE) + depth(t) * Math.sin(b)) * gain(t);
  };
}

/** Electric arcing: random sparks, `rate` of them per second, in stuttering bursts. */
export function sparks(rate: Curve, gain: Curve): Curve {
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
export function add(w: Wave, at: number, layer: Curve, len = Infinity) {
  for (let i = Math.floor(at * RATE), t = 0; i < w.length && t < len; i++, t += 1 / RATE) w[i] += layer(t);
}

/** Overdrive: squashes peaks, which makes a blast sound violent instead of merely loud. */
export function drive(w: Wave, amount: number) {
  for (let i = 0; i < w.length; i++) w[i] = Math.tanh(w[i] * amount);
}

/** The sound coming back from [seconds later, loudness], duller each time. */
export function echo(w: Wave, taps: [number, number][]) {
  const dry = w.slice();
  taps.forEach(([delay, gain], k) => {
    const d = Math.floor(delay * RATE);
    const soft = 0.12 / (k + 1);
    let v = 0;
    for (let i = d; i < w.length; i++) w[i] += (v += (dry[i - d] - v) * soft) * gain;
  });
}

export function build(seconds: number, make: (w: Wave) => void): Wave {
  const w = blank(seconds);
  make(w);
  // Full scale, and silent at the end so nothing clicks.
  let peak = 1e-6;
  for (const v of w) peak = Math.max(peak, Math.abs(v));
  const tail = Math.min(w.length, RATE * 0.02);
  for (let i = 0; i < w.length; i++) w[i] *= Math.min(1, (w.length - 1 - i) / tail) / peak;
  return w;
}

/** Mains hum gone wrong: a harsh square-ish wave that stutters. */
export function buzz(freq: number, gain: Curve): Curve {
  let on = 1;
  return (t) => {
    if (Math.random() < 90 / RATE) on = rnd(0.2, 1);
    return Math.tanh(6 * Math.sin(2 * Math.PI * freq * t) + 3 * Math.sin(2 * Math.PI * freq * 7.02 * t)) * on * gain(t);
  };
}

// ---------- bodies, tubes and rooms ----------

export type Modes = [pitch: number, loudness: number, ring: number][];
/** Anything sent through a body that rings with it: what turns a tick of noise into wood, bone, stone or steel. */
export function body(exciter: Curve, modes: Modes, pitch = 1): Curve {
  const m = modes.map(([f, g, tau]) => { const w = (2 * Math.PI * f * pitch * rnd(0.975, 1.025)) / RATE, r = Math.exp(-1 / (tau * RATE)); return { a: 2 * r * Math.cos(w), b: r * r, g: g * Math.sin(w), p: 0, q: 0 }; });
  return (t) => {
    const x = exciter(t);
    let sum = 0;
    for (const k of m) { const y = x * k.g + k.a * k.p - k.b * k.q; k.q = k.p; k.p = y; sum += y; }
    return sum;
  };
}
/** Two things meet for `len` seconds: the shorter, the harder and brighter. `rough` is how much of it is noise. */
export const contact = (len: number, rough = 0.4, gain = 1): Curve => { const k = gain / Math.sqrt(len * RATE); return (t) => (t > len ? 0 : k * Math.sin((Math.PI * t) / len) * (1.6 + rough * 5 * (Math.random() * 2 - 1))); };
export const knock = (modes: Modes, len = 0.0016, rough = 0.4, pitch = 1, gain = 1) => body(contact(len, rough, gain * 3), modes, pitch);
/** Wanders between 1 and 1 - depth, `rate` times a second: turbulence, a shaky hand, cloth in the wind. */
export function wobble(rate: number, depth: number): Curve {
  let v = 1, goal = 1, left = 0;
  const k = (rate * 5) / RATE;
  return () => { if (left-- <= 0) { goal = 1 - depth * Math.random(); left = (RATE / rate) * rnd(0.5, 1.5); } return (v += (goal - v) * k); };
}
/** A layer that hears itself again after `delay` seconds, over and over: a tube, a flanger, or a string whose length can change. `dull` 0..1 eats the highs. */
export function tube(layer: Curve, delay: Curve, back: number, dull = 0.3): Curve {
  const buf = new Float32Array(8192);
  let i = 0, low = 0;
  return (t) => {
    const at = i - Math.max(2, Math.min(8000, delay(t) * RATE)) + 8192 * 4, j = Math.floor(at), k = at - j, heard = buf[j & 8191] * (1 - k) + buf[(j + 1) & 8191] * k;
    low += (heard - low) * (1 - dull);
    return (buf[i++ & 8191] = layer(t) + low * back);
  };
}
/** A string that is plucked at `freq` and bends while it rings. */
export const twang = (freq: Curve, gain: number, back = 0.992, dull = 0.25, snap = 0.004): Curve => { const s = tube((t) => (t < snap ? (Math.random() * 2 - 1) * gain : 0), (t) => 1 / freq(t), back, dull); return s; };
/** An electric arc: a spark `hz` times a second, never quite on time. This is what a Tesla coil sings with. */
export function arc(hz: Curve, gain: Curve, dirt = 0.12): Curve {
  let phase = 1, v = 0, amp = 0, next = 1;
  return (t) => {
    phase += hz(t) / RATE;
    if (phase >= next) { phase -= next; next = 1 + (Math.random() - 0.5) * dirt; amp = rnd(0.55, 1); }
    v = amp * (Math.random() * 2 - 1) + amp * 0.8;
    amp *= 0.93;
    return v * gain(t);
  };
}
/** `n` grains of something between `from` and `from + len`, thinning out toward the end when `tail` is above 1. */
export function grains(w: Wave, from: number, len: number, n: number, make: (k: number) => Curve, long: number, tail = 1) { for (let i = 0; i < n; i++) { const k = Math.random() ** tail; add(w, from + k * len, make(k), long); } }
/** Bits of rock, small ones high and short. */
export const gravel = (w: Wave, from: number, len: number, n: number, gain: number, lo = 500, hi = 3200, tail = 1.7) => grains(w, from, len, n, (k) => { const f = lo * (hi / lo) ** Math.random(); return knock([[f, 1, 6 / f], [f * 1.62, 0.6, 4 / f], [f * 2.7, 0.3, 2 / f]], 0.0006, 0.5, 1, gain * rnd(0.3, 1) * (1 - k * 0.6)); }, 0.08, tail);
/** Resin popping in a fire. */
export const pops = (w: Wave, from: number, len: number, n: number, gain: number) => grains(w, from, len, n, () => { const f = rnd(1100, 5200); return knock([[f, 1, rnd(0.001, 0.004)], [f * 0.37, 0.7, 0.003]], 0.0003, 0.6, 1, gain * rnd(0.2, 1) ** 2); }, 0.04, 1.4);
/** Gas catching light: the air is pushed away, and what burns flutters. */
export function whoomp(len: number, gain: number, bright = 1): Curve {
  const turb = wobble(24, 0.75), roar = air('low', (t) => bright * (160 + 1500 * Math.min(1, t / 0.03) * Math.exp(-t / (len * 0.3)) + 240 * turb(t)), 0.9, swell(gain * 2.4, len, 0.14)), chest = thump((t) => 92 - 34 * Math.min(1, t / len), swell(gain * 0.8, len * 0.6, 0.1));
  return (t) => roar(t) + chest(t);
}
/** The room it happens in: `wet` of it comes back for `seconds`, and gets darker as it does. */
export function room(w: Wave, seconds: number, wet: number, dark = 0.45) {
  const dry = w.slice(), sum = new Float32Array(w.length);
  for (const d of [1187, 1433, 1601, 1867, 2053, 2251]) { const back = 10 ** ((-3 * d) / (seconds * RATE)), buf = new Float32Array(d); let low = 0; for (let i = 0, j = 0; i < w.length; i++, j = j + 1 === d ? 0 : j + 1) { const v = buf[j]; low += (v - low) * (1 - dark); buf[j] = dry[i] + low * back; sum[i] += v; } }
  for (const d of [389, 127]) { const buf = new Float32Array(d); for (let i = 0, j = 0; i < w.length; i++, j = j + 1 === d ? 0 : j + 1) { const v = buf[j], x = sum[i]; buf[j] = x + v * 0.6; sum[i] = v - x * 0.6; } }
  for (let i = 0; i < w.length; i++) w[i] += sum[i] * wet * 0.4;
}
/** Everything that is already there, turned around: it is sucked in instead of thrown out. */
export function backwards(w: Wave, from: number, to: number) { w.subarray(Math.floor(from * RATE), Math.floor(to * RATE)).reverse(); }

// ---------- how loud it is ----------

type Biquad = [b0: number, b1: number, b2: number, a1: number, a2: number];
const over = (a0: number, ...k: number[]) => k.map((v) => v / a0) as Biquad;
const EAR: Biquad[] = (() => { // what the ear makes of it (ITU-R BS.1770): less below 40 Hz, more above 1500
  const A = 10 ** (4 / 40), w = (2 * Math.PI * 1500) / RATE, c = Math.cos(w), q = Math.sqrt(2 * A) * Math.sin(w), v = (2 * Math.PI * 38) / RATE, d = Math.cos(v), s = Math.sin(v);
  return [over(A + 1 - (A - 1) * c + q, A * (A + 1 + (A - 1) * c + q), -2 * A * (A - 1 + (A + 1) * c), A * (A + 1 + (A - 1) * c - q), 2 * (A - 1 - (A + 1) * c), A + 1 - (A - 1) * c - q), over(1 + s, (1 + d) / 2, -(1 + d), (1 + d) / 2, -2 * d, 1 - s)];
})();
/** Its loudest eighth of a second in dB; a full-scale sine is about -3. */
export function loudness(w: Wave): number {
  const k = 1 / (0.125 * RATE), z = [0, 0, 0, 0];
  let e = 0, most = 1e-9;
  for (let x of w) {
    for (let i = 0; i < 2; i++) { const [b0, b1, b2, a1, a2] = EAR[i], y = b0 * x + z[i * 2]; z[i * 2] = b1 * x - a1 * y + z[i * 2 + 1]; z[i * 2 + 1] = b2 * x - a2 * y; x = y; }
    e += (x * x - e) * k;
    if (e > most) most = e;
  }
  return 10 * Math.log10(most);
}
/** Brings a sound to `goal` dB. What is too quiet for its peaks gets the peaks held down for a moment, which keeps it clean where `drive` would make it fuzzy. */
export function level(w: Wave, goal: number): Wave {
  for (let round = 0; round < 4; round++) {
    const short = goal - loudness(w);
    if (short < 0.5) { const k = 10 ** (Math.min(0, short) / 20); for (let i = 0; i < w.length; i++) w[i] *= k; break; }
    const top = 10 ** (-Math.min(9, short) / 20), env = new Float32Array(w.length);
    let v = 0;
    for (let i = 0; i < w.length; i++) env[i] = v = Math.max(Math.abs(w[i]), v * 0.9993);
    v = 0;
    for (let i = w.length - 1; i >= 0; i--) { v = Math.max(env[i], v * 0.955); w[i] *= Math.min(1, top / v) / top; }
  }
  return w;
}
