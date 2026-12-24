import { expect, it } from 'vitest';
import { nearest, tideOf } from './dom';

const box = (left: number, top: number, w = 100, hh = 40) => ({ left, top, right: left + w, bottom: top + hh });

it('moves through a grid of tiles, off its edges and back like you would expect', () => {
  // Two rows of four tiles, a column of settings on the right, three wide seats and a button underneath.
  const grid = [0, 1].flatMap((y) => [0, 1, 2, 3].map((x) => box(x * 110, y * 50)));
  const all = [...grid, box(500, 0, 200), box(500, 50, 200), box(0, 120, 220), box(240, 120, 220), box(480, 120, 220), box(560, 200)];
  const go = (from: number, dx: number, dy: number) => nearest(all[from], all, dx, dy);
  expect(go(0, 1, 0)).toBe(1);
  expect(go(1, 0, 1)).toBe(5);
  expect(go(5, 0, -1)).toBe(1);
  expect(go(3, 1, 0)).toBe(8);
  expect(go(9, -1, 0)).toBe(7);
  expect(go(8, 0, 1)).toBe(9);
  expect(go(4, 0, 1)).toBe(10);
  expect(go(7, 0, 1)).toBe(11);
  expect(go(12, 0, 1)).toBe(13);
  expect(go(13, 0, -1)).toBe(12);
  expect(go(0, -1, 0)).toBe(-1);
  expect(go(2, 0, -1)).toBe(-1);
});

it('the water knows which way it goes', () => {
  const el = (cls: string, view = '') => ({ matches: (q: string) => q.split(', ').includes(cls), dataset: { view } }) as unknown as HTMLElement;
  const menu = el('.title', 'menu'), board = el('.board', 'Settings'), select = el('.cs', 'select');
  expect(tideOf(menu, board, 'Settings', false)).toBe('dive');
  expect(tideOf(menu, select, 'Practice', false)).toBe('surf');
  expect(tideOf(board, menu, 'Back', false)).toBe('back');
  expect(tideOf(select, board, '', true)).toBe('back'); // Escape
  expect(tideOf(select, null, 'Fight!', false)).toBe('dive'); // into the fight
  expect(tideOf(null, el('.ps'), '', false)).toBe('drop'); // out of nowhere: the pause
  expect(tideOf(el('.finish'), el('.rs', 'results'), '', false)).toBe('surf');
});
