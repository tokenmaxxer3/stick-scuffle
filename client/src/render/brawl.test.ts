import { expect, it } from 'vitest';
import { ROSTER } from '../sim/characters';
import { RETURNED, ST, WEB } from '../sim/constants';
import { STAGES } from '../sim/stages';
import { Brawl } from './brawl';
import { Figure } from './figure';
import { STANCE } from './poses';

it('the menu brawl never runs out of fighters, and the pile grows up to its limit and no further', () => {
  let seed = 7;
  const random = () => ((seed = (Math.imul(seed, 1103515245) + 12345) & 0x7fffffff) / 0x7fffffff);
  const b = new Brawl(random);
  const roof = STAGES.find((s) => s.id === 'downpour')!.platforms[0];
  const high = () => Math.max(...b.pile.h);
  const [start, deaths] = [high(), [] as number[]];
  const r = {
    shake: 0,
    takeFigure: (slot: number) => {
      const f = b.state.fighters[slot], ch = ROSTER[f.char], fig = new Figure(ch.body);
      fig.update(f.x, f.y, f.facing, { pose: STANCE[ch.id], rot: 0, turn: 0, limp: 1, strike: -1 }, false);
      return fig;
    },
  };
  const fx = { dim: 0, handle: () => {}, bleed: (x: number, y: number) => { expect(Number.isFinite(x + y)).toBe(true); } };
  for (let i = 0; i < 60 * 600; i++) {
    b.update(r, fx);
    if (i % 3600 === 3599) deaths.push(b.dead);
    if (i === 3600) expect(high()).toBeGreaterThan(start);
    expect(b.state.fighters).toHaveLength(5);
    // Whatever still flies belongs to whoever is there now: drawing it looks up their move.
    expect(b.state.projectiles.every((p) => (p.kind !== 0 && p.kind !== WEB) || (p.kind === 0 && p.move === RETURNED) || ROSTER[b.state.fighters[p.owner].char].moveList[p.move]?.projectile)).toBe(true);
    expect(b.state.fighters.every((f) => f.state !== ST.DEAD && f.state !== ST.OUT)).toBe(true);
  }
  // Somebody dies at least every four seconds, to the end.
  deaths.reduce((was, now) => { expect(now - was).toBeGreaterThan(15); return now; }, 0);
  expect(high()).toBeGreaterThan(150);
  expect(high()).toBeLessThan(240);
  expect(b.pile.floor(roof.x - 5)).toBe(Infinity);
});
