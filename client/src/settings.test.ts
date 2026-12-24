import { afterEach, expect, it, vi } from 'vitest';
import { loadSettings } from './settings';

afterEach(() => vi.unstubAllGlobals());
const load = (saved: string | null) => { vi.stubGlobal('localStorage', { getItem: () => saved }); return loadSettings(); };

it('settings saved before the volume groups keep their volume and get normal groups', () => {
  const s = load('{"volume":0.3}');
  expect(s.volume).toBe(0.3);
  expect(Object.values(s.mix).every((v) => v === 1)).toBe(true);
});

it('volumes keep what was saved, silence included, and ignore nonsense', () => {
  const { mix } = load('{"mix":{"ambience":0,"attacks":1.5,"hits":"loud","menu":9,"other":1}}');
  expect(mix).toEqual({ attacks: 1.5, hits: 1, movement: 1, items: 1, ambience: 0, menu: 1 });
  expect(load('{"mix":null}').mix.hits).toBe(1);
  expect(load('not json').mix.hits).toBe(1);
});

it('combos are counted at the side unless something else was chosen', () => {
  expect(load(null).combos).toBe('side');
  expect(load('{"volume":0.3}').combos).toBe('side');
  expect(load('{"combos":"off"}').combos).toBe('off');
  expect(load('{"combos":"left"}').combos).toBe('side');
});
