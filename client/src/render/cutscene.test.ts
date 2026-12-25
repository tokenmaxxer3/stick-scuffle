import { afterAll, beforeAll, expect, it, vi } from 'vitest';
import { RATE, RECIPES } from '../audio/synth';
import { ROSTER } from '../sim/characters';
import { SCENE } from '../sim/characters/kj';
import { IN_MOVES, PHASE, ST } from '../sim/constants';
import { createGame, step } from '../sim/sim';
import { catchOf, closeUpOf, drawCatch, drawEnter } from './catches';
import { drawCutscene, drawLeave, LEAVE, lengthOf, SCENES } from './cutscene';
import { flow } from './cinema';
import type { Ctx } from './paint';
import { END } from './scenes/kj';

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
      if (name === 'getTransform') return { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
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
  vi.stubGlobal('DOMMatrix', class {});
  vi.stubGlobal('Path2D', class { moveTo() {} lineTo() {} closePath() {} arc() {} rect() {} roundRect() {} ellipse() {} quadraticCurveTo() {} bezierCurveTo() {} addPath() {} });
});
afterAll(() => { vi.unstubAllGlobals(); });

/** Everybody but Vesper, whose ultimate stays on the stage. */
const FILMED = ROSTER.map((c, i) => [c.id, i] as const).filter(([id]) => SCENES[id]);

it.each(FILMED)('the cutscene of %s can be drawn from start to end, whoever was caught', (_, char) => {
  const { ctx } = fake(), me = { char, color: 0 };
  for (let foe = 0; foe < ROSTER.length; foe++) for (let fr = foe ? 1 + foe * 4 : 1; fr <= lengthOf(me); fr += foe ? 24 : 2) { // every picture once, and some of them for everybody
    const before = calls;
    drawCutscene(ctx, 1600, 900, fr, me, { char: foe, color: 1 + (foe % 3) });
    expect(calls, `frame ${fr}`).toBeGreaterThan(before + 3);
  }
  for (let age = -1; age <= LEAVE; age++) drawLeave(ctx, 1600, 900, age, me, { char: 0, color: 1 });
  const before = calls;
  drawLeave(ctx, 1600, 900, -1, me, { char: 0, color: 1 }); // the hit is still going on: its last picture must not cover that
  expect(calls - before).toBeLessThan(4);
});

it.each(ROSTER.flatMap((c, char) => ([['on the ground', 1, 0, 0], ['facing left', -1, 0, 0], ['in the air, past the edge', 1, 150, 700]] as const).map(([where, way, up, dx]) => [c.id, where, char, way, up, dx] as const)))('the hit of %s is shown %s before the stage goes, right after the catch', (id, _, char, way, up, dx) => {
  const s = createGame({ stage: 1, stocks: 3, timer: false, weapons: false, seed: 5, players: [{ char, color: 0 }, { char: 0, color: 1 }] }), [a, v] = s.fighters, { lead } = ROSTER[char].moves.ult2, { ctx } = fake();
  s.phase = PHASE.PLAY;
  Object.assign(a, { x: dx - 30 * way, y: -up, facing: way, ult: true });
  for (const f of [a, v]) if (up) Object.assign(f, { grounded: false, ground: -1, state: ST.AIR });
  let seen = 0;
  for (let t = 0; t < 90 + lead! && seen <= lead!; t++) {
    if (v.state !== ST.GRABBED) Object.assign(v, { x: dx + 30 * way, y: a.y, vy: 0 });
    step(s, [t ? 0 : IN_MOVES[4], 0], null);
    const m = catchOf(s);
    if (!m) continue;
    expect(m.fr).toBe(++seen);
    expect([...closeUpOf(m), m.me.x, m.me.y, m.foe.x, m.foe.y].every(Number.isFinite), `${id} ${m.fr}`).toBe(true);
    for (const front of [false, true]) drawCatch(ctx, m, t, front);
    drawEnter(ctx, 1600, 900, m, (x, y) => [800 + x, 450 - y], 2, m.fr % 2 > 0);
  }
  expect(seen).toBe(lead);
});

it('flow runs through its keys without stopping, never past them, and holds a key that is there twice', () => {
  const at = (t: number) => flow(t, [1, 0], [2, 10], [3, 40], [4, 40], [5, 20])[0];
  expect([0, 1, 2, 3, 3.5, 4, 5, 9].map(at)).toEqual([0, 0, 10, 40, 40, 40, 20, 20]);
  expect(at(2.01) - at(1.99)).toBeGreaterThan(0.2);
  for (let t = 0; t < 6; t += 0.01) { expect(at(t)).toBeGreaterThanOrEqual(0); expect(at(t)).toBeLessThanOrEqual(40.000001); }
});

it('no shot starts after its cutscene is over', () => {
  for (const [id, char] of FILMED) for (const [until] of SCENES[id]!.shots.slice(0, -1)) expect(until * 60, `${id} ${until}`).toBeLessThan(lengthOf({ char, color: 0 }) - 20);
});

it("the sound of KJ's ends when it does", () => {
  expect(END + RECIPES.finale().length / RATE).toBeCloseTo((SCENE - 1) / 60, 1);
});
