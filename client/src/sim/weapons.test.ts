import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { PHASE, ST, IN_GRAB, IN_ATTACK, IN_AIM, IN_BLOCK, CRATE_EVERY, MAX_CRATES, GUN, AMMO, BULLET } from './constants';
import type { SimEvent } from './types';

function game(weapons: boolean) {
  const s = createGame({ stage: 1, stocks: 0, timer: false, weapons, seed: 5, players: [{ char: 0, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  return s;
}

describe('weapons', () => {
  it('drops crates about every 15 s, and none with weapons off', () => {
    for (const on of [true, false]) {
      const s = game(on);
      let seen = 0, most = 0;
      const ids = new Set<number>();
      for (let f = 0; f < CRATE_EVERY * 4; f++) {
        // Out of reach, so nobody picks anything up.
        for (const p of s.fighters) { p.y = -300; p.vy = 0; }
        step(s, [0, 0], null);
        for (const c of s.crates) if (!ids.has(c.id)) { ids.add(c.id); seen++; }
        most = Math.max(most, s.crates.length);
      }
      if (on) expect(seen).toBeGreaterThanOrEqual(3);
      else expect(seen).toBe(0);
      expect(most).toBeLessThanOrEqual(MAX_CRATES);
    }
  });

  it('Grab picks up a crate you touch; touching alone does not', () => {
    const s = game(true);
    const [a] = s.fighters;
    s.crates.push({ id: 99, x: a.x, y: a.y, vy: 0, kind: 2, grounded: true, plat: 0, life: 600 });
    step(s, [0, 0], null);
    expect(a.weapon).toBe(0);
    step(s, [IN_GRAB, 0], null);
    expect(a.weapon).toBe(2);
    expect(s.projectiles.length).toBe(0); // the press is spent on the pickup, not on a throw
    expect(s.crates.length).toBe(0);
  });

  it('Grab with a weapon in hand throws it for 8%', () => {
    const s = game(true);
    const [a, v] = s.fighters;
    a.x = -100; v.x = 60; a.facing = 1; a.weapon = 1;
    const ev: SimEvent[] = [];
    for (let f = 0; f < 60; f++) step(s, [f ? 0 : IN_GRAB, 0], ev);
    expect(a.weapon).toBe(0);
    expect(ev.filter((e) => e.kind === 'throw').length).toBe(1);
    expect(v.percent).toBeCloseTo(8);
  });

  it('all three weapons come out of crates', () => {
    const s = game(true);
    const kinds = new Set<number>();
    for (let f = 0; f < CRATE_EVERY * 40; f++) {
      for (const p of s.fighters) { p.y = -300; p.vy = 0; }
      step(s, [0, 0], null);
      for (const c of s.crates) kinds.add(c.kind);
    }
    expect([...kinds].sort()).toEqual([1, 2, GUN]);
  });
});

describe('gun', () => {
  const [LEFT, RIGHT, UP, DOWN] = IN_AIM;

  it('fires where the aim keys point, and straight ahead without them', () => {
    const cases: [number, number, number][] = [
      [0, 1, 0], [RIGHT, 1, 0], [LEFT, -1, 0], [UP, 0, -1], [DOWN, 0, 1],
      [RIGHT | UP, 1, -1], [LEFT | UP, -1, -1], [RIGHT | DOWN, 1, 1], [LEFT | DOWN, -1, 1],
    ];
    for (const [aim, x, y] of cases) {
      const s = game(false);
      const [a, v] = s.fighters;
      a.x = 0; a.y = -250; a.grounded = false; a.state = ST.AIR; a.facing = 1; a.weapon = GUN; v.x = 600;
      step(s, [aim | IN_ATTACK, 0], null);
      const b = s.projectiles.find((p) => p.kind === BULLET)!;
      expect([Math.sign(Math.round(b.vx)) + 0, Math.sign(Math.round(b.vy)) + 0]).toEqual([x, y]); // + 0 turns -0 into 0
      expect(Math.hypot(b.vx, b.vy)).toBeCloseTo(20, 2);
      if (x) expect(a.facing).toBe(x);
    }
  });

  it('holds six bullets, then the attack key punches again; a new crate refills it', () => {
    const s = game(true);
    const [a, v] = s.fighters;
    a.weapon = GUN; v.x = 600;
    const ev: SimEvent[] = [];
    for (let f = 0; f < 300; f++) step(s, [f % 10 < 4 ? IN_ATTACK : 0, 0], ev);
    expect(ev.filter((e) => e.kind === 'gun').length).toBe(AMMO);
    expect(ev.some((e) => e.kind === 'attack')).toBe(true);
    expect(a.weapon).toBe(GUN);
    a.weapon = 0;
    s.crates.push({ id: 99, x: a.x, y: a.y, vy: 0, kind: GUN, grounded: true, plat: 0, life: 600 });
    for (let f = 0; f < 60 && !a.weapon; f++) step(s, [f % 10 ? 0 : IN_GRAB, 0], null);
    expect([a.weapon, a.ammo]).toEqual([GUN, AMMO]);
  });

  it('hits point-blank and from afar, pushes along its path and wears down a block', () => {
    for (const gap of [4, 30, 400]) {
      const s = game(false);
      const [a, v] = s.fighters;
      a.x = -200; v.x = a.x + gap; a.facing = 1; a.weapon = GUN;
      const ev: SimEvent[] = [];
      for (let f = 0; f < 40; f++) step(s, [f < 3 ? IN_ATTACK | RIGHT : 0, 0], ev);
      expect(ev.find((e) => e.kind === 'hit')!.weapon).toBe(BULLET); // for its own sound
      expect(v.percent).toBeCloseTo(5);
      expect(v.x).toBeGreaterThan(-200 + gap);
      expect(a.x).toBe(-200);
    }
    const s = game(false);
    const [a, v] = s.fighters;
    a.x = -100; v.x = 0; a.facing = 1; a.weapon = GUN;
    const before = v.posture;
    for (let f = 0; f < 20; f++) step(s, [f > 5 && f < 9 ? IN_ATTACK : 0, IN_BLOCK], null);
    expect(v.percent).toBe(0);
    expect(v.posture).toBeLessThan(before - 5);
  });

  it('the aim keys alone never move or turn anyone', () => {
    for (const weapon of [0, GUN]) for (const aim of [...IN_AIM, LEFT | UP]) {
      const s = game(false);
      const [a] = s.fighters;
      a.weapon = weapon;
      const { x, y, facing } = a;
      for (let f = 0; f < 60; f++) step(s, [aim, 0], null);
      expect([a.x, a.y, a.facing, a.state]).toEqual([x, y, facing, ST.IDLE]);
    }
  });
});
