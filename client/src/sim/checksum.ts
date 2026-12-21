// FNV-1a over every value in the state, numbers hashed by their exact float bits.
const f64 = new Float64Array(1);
const u32 = new Uint32Array(f64.buffer);

export function checksum(state: unknown): number {
  let h = 0x811c9dc5;
  const mix = (x: number) => {
    h = Math.imul(h ^ x, 0x01000193) >>> 0;
  };
  const walk = (v: unknown) => {
    if (typeof v === 'number') {
      f64[0] = v;
      mix(u32[0]);
      mix(u32[1]);
    } else if (typeof v === 'boolean') mix(v ? 1 : 2);
    else if (Array.isArray(v)) {
      mix(v.length);
      for (const x of v) walk(x);
    } else if (v && typeof v === 'object') {
      for (const k of Object.keys(v)) walk((v as Record<string, unknown>)[k]);
    } else mix(0);
  };
  walk(state);
  return h;
}
