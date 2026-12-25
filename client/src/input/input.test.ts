import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { IN_ATTACK, IN_JUMP, IN_MOVES, IN_RIGHT, IN_UP } from '../sim/constants';
import { InputReader } from './input';

let input: InputReader, page: EventTarget;
const key = (type: 'keydown' | 'keyup', code: string, repeat = false) => page.dispatchEvent(Object.assign(new Event(type), { code, repeat }));
const tap = (code: string) => { key('keydown', code); key('keyup', code); };

beforeEach(() => {
  vi.useFakeTimers({ toFake: ['performance'] });
  page = new EventTarget();
  vi.stubGlobal('window', page);
  vi.stubGlobal('localStorage', { getItem: () => null, setItem: () => {} });
  input = new InputReader();
});
afterEach(() => { vi.unstubAllGlobals(); vi.useRealTimers(); });

it('a tap that is over before the next picture still counts, once', () => {
  tap('Digit2');
  expect(input.read()).toBe(IN_MOVES[1]);
  expect(input.read()).toBe(0);
});

it('a held key counts for as long as it is down', () => {
  key('keydown', 'KeyJ');
  expect([input.read(), input.read()]).toEqual([IN_ATTACK, IN_ATTACK]);
  key('keyup', 'KeyJ');
  expect(input.read()).toBe(0);
});

it('keys tapped together stay together', () => {
  key('keydown', 'KeyW');
  tap('KeyJ');
  key('keyup', 'KeyW');
  expect(input.read()).toBe(IN_UP | IN_ATTACK);
});

it('an old tap, one from a menu and one from before the window lost focus are forgotten', () => {
  tap('Space');
  vi.advanceTimersByTime(400);
  expect(input.read()).toBe(0);
  input.enabled = false;
  tap('Space');
  input.enabled = true;
  expect(input.read()).toBe(0);
  tap('Space');
  page.dispatchEvent(new Event('blur'));
  expect(input.read()).toBe(0);
  tap('Space');
  expect(input.read()).toBe(IN_JUMP);
});

it('a key held since it confirmed something in a menu counts from its next press on, a direction at once', () => {
  input.enabled = false;
  key('keydown', 'KeyD');
  key('keydown', 'Space');
  input.read();
  input.enabled = true;
  expect([input.read(true), input.read()]).toEqual([IN_RIGHT, IN_RIGHT]);
  key('keyup', 'Space');
  input.read();
  key('keydown', 'Space');
  expect(input.read(true)).toBe(IN_RIGHT | IN_JUMP);
});

it('in a cutscene Space is the vote, whatever Jump is on', () => {
  input.bindings.keys.jump = ['KeyK'];
  tap('Space');
  expect(input.read(true)).toBe(IN_JUMP);
  tap('KeyK');
  expect(input.read(true)).toBe(0);
  tap('KeyK');
  expect(input.read()).toBe(IN_JUMP);
  tap('Space');
  expect(input.read()).toBe(0);
});
