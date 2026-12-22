import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { RATE, RECIPES } from '../audio/synth';
import { ROSTER } from '../sim/characters';
import { SCENE } from '../sim/characters/kj';
import { drawCutscene, drawShatter, END } from './cutscene';
import type { Ctx } from './paint';

/** A canvas that draws nothing but refuses numbers a real one would choke on. */
let calls = 0;
const fake = () => {
  const props: Record<string, unknown> = { globalAlpha: 1 };
  const ctx = new Proxy(props, {
    get: (_, name: string) => name in props ? props[name] : (...args: unknown[]) => {
      calls++;
      for (const a of args) if (typeof a === 'number' && !Number.isFinite(a)) throw new Error(`${name}(${args})`);
      if (name === 'createImageData') return { data: new Uint8ClampedArray(4 * (args[0] as number) * (args[1] as number)) };
      if (name === 'measureText') return { width: 10 };
      return { addColorStop: () => {} };
    },
    set: (_, name: string, v) => {
      if (typeof v === 'number' && !Number.isFinite(v)) throw new Error(`${name} = ${v}`);
      props[name] = v;
      return true;
    },
  }) as unknown as Ctx;
  return { width: 1, height: 1, getContext: () => ctx, ctx };
};
beforeAll(() => {
  vi.stubGlobal('document', { createElement: fake });
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} roundRect() {} ellipse() {} quadraticCurveTo() {} bezierCurveTo() {} addPath() {} });
});
afterAll(() => { vi.unstubAllGlobals(); });

it('the cutscene can be drawn from start to end, whoever was caught', () => {
  const { ctx } = fake();
  for (let char = 0; char < ROSTER.length; char++) for (let fr = char ? Math.floor(END * 60) : 1; fr <= SCENE; fr += 2) {
    const before = calls;
    drawCutscene(ctx, 1600, 900, fr, { char, color: char % 4 });
    expect(calls, `frame ${fr}`).toBeGreaterThan(before + 3);
  }
  for (let age = -1; age < 50; age++) drawShatter(ctx, 1600, 900, age, { char: 0, color: 0 });
});

it('its sound ends when it does', () => {
  expect(END + RECIPES.finale().length / RATE).toBeCloseTo((SCENE - 1) / 60, 1);
});
