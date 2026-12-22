import { describe, expect, it } from 'vitest';
import { createGame, step } from './sim';
import { ROSTER } from './characters';
import { STAGES } from './stages';
import { IN_ATTACK, IN_BLOCK, IN_GRAB, IN_MOVES, ORB, PHASE, ST, ULT_FREEZE } from './constants';
import type { SimEvent } from './types';

function game(char = 0, weapons = false) {
  const s = createGame({ stage: 1, stocks: 3, timer: false, weapons, seed: 5, players: [{ char, color: 0 }, { char: 0, color: 1 }] });
  s.phase = PHASE.PLAY;
  const [a, v] = s.fighters;
  a.x = -60; v.x = 60; a.facing = 1;
  return { s, a, v };
}
const orbAt = (x: number, y: number) => ({ id: 99, x, y, vx: 0, vy: 0, tx: x, ty: y, life: 600 });

describe('the orb', () => {
  it('appears, stays over the stage where fighters can reach it, and leaves if nobody wants it', () => {
    const { s } = game(0, true);
    const { crateMin, crateMax } = STAGES[1];
    const ev: SimEvent[] = [];
    let low = 0, frames = 0;
    for (let f = 0; f < ORB.first + ORB.life + 600; f++) {
      step(s, [0, 0], ev);
      if (!s.orb) continue;
      frames++;
      if (s.orb.y > -200) low++;
      expect(s.orb.x).toBeGreaterThan(crateMin - 200);
      expect(s.orb.x).toBeLessThan(crateMax + 200);
      expect(s.orb.y).toBeLessThan(20);
    }
    expect(ev.filter((e) => e.kind === 'orb').length).toBe(1);
    expect(low / frames).toBeGreaterThan(0.25);
    expect(s.orb).toBeNull();
    expect(game().s.orb).toBeNull();
  });

  it('is caught with Grab or by hitting it, not by touching it', () => {
    for (const [press, at] of [[IN_GRAB, 0], [IN_ATTACK, 40]] as const) {
      const { s, a, v } = game();
      v.x = 500;
      s.orb = orbAt(a.x + at, a.y - 40);
      for (let f = 0; f < 5; f++) step(s, [0, 0], null);
      expect(a.ult).toBe(false);
      for (let f = 0; f < 20; f++) step(s, [f ? 0 : press, 0], null);
      expect(a.ult).toBe(true);
      expect(s.orb).toBeNull();
    }
  });

  it('5 does nothing without it, and the charge is gone once used or once its owner is out', () => {
    const { s, a } = game();
    step(s, [IN_MOVES[4], 0], null);
    expect(a.state).not.toBe(ST.ATTACK);
    step(s, [0, 0], null);
    a.ult = true;
    step(s, [IN_MOVES[4], 0], null);
    expect(ROSTER[a.char].moveKeys[a.move]).toBe('ult');
    expect(a.ult).toBe(false);
    const b = game();
    b.a.ult = true;
    b.a.x = 5000;
    step(b.s, [0, 0], null);
    expect(b.a.ult).toBe(false);
  });
});

describe.each(ROSTER.map((c, i) => [c.moves.ult.name, i] as const).filter(([, i]) => !ROSTER[i].moves.ult.grab))('%s', (_, char) => {
  it('stops time, goes through a block, hits hard once and leaves its user where they were', () => {
    const { s, a, v } = game(char);
    a.ult = true;
    a.weapon = 1; // doesn't get in the way
    v.percent = 100;
    const ev: SimEvent[] = [];
    const [x, y] = [a.x, a.y];
    step(s, [IN_MOVES[4], IN_BLOCK], ev);
    const still = [v.x, v.y, v.stateFrame];
    for (let f = 1; f < ULT_FREEZE; f++) step(s, [0, IN_BLOCK], ev);
    expect([v.x, v.y, v.stateFrame]).toEqual(still);
    let out = false;
    for (let f = 0; f < 240; f++) {
      step(s, [0, IN_BLOCK], ev);
      expect(a.percent).toBe(0);
      out ||= ev.some((e) => e.kind === 'ko' && e.slot === 1);
    }
    expect(out).toBe(true);
    const hits = ev.filter((e) => e.kind === 'hit');
    expect(hits.length).toBeGreaterThan(6);
    const total = hits.reduce((n, e) => n + (e.kind === 'hit' ? e.dmg! : 0), 0);
    expect(total).toBeGreaterThan(30);
    expect(total).toBeLessThan(42);
    expect(ev.filter((e) => e.kind === 'ult').length).toBe(1);
    expect(ev.filter((e) => e.kind === 'blast').length).toBe(1);
    expect(Math.abs(a.x - x)).toBeLessThan(30);
    expect(Math.abs(a.y - y)).toBeLessThan(5);
  });
});

describe("KJ's 21 Series", () => {
  const kj = ROSTER.findIndex((c) => c.id === 'kj');
  const { cutscene } = ROSTER[kj].moves.ult2;
  const start = (stage: number, x: number, gap: number, y = 0, others = 0) => {
    const s = createGame({ stage, stocks: 3, timer: true, weapons: true, seed: 5, players: [{ char: kj, color: 0 }, ...Array(1 + others).fill({ char: 1, color: 1 })] });
    s.phase = PHASE.PLAY;
    const [a, v] = s.fighters;
    Object.assign(a, { x, y, facing: Math.sign(gap), ult: true });
    Object.assign(v, { x: x + gap, y });
    if (y) for (const f of [a, v]) Object.assign(f, { grounded: false, ground: -1, state: ST.AIR });
    return { s, a, v };
  };

  it('is gone if it catches nobody', () => {
    const { s, a, v } = start(1, -300, 900);
    const ev: SimEvent[] = [];
    for (let t = 0; t < 200; t++) step(s, [t ? 0 : IN_MOVES[4], 0], ev);
    expect(ev.some((e) => e.kind === 'scene' || e.kind === 'grab')).toBe(false);
    expect([a.ult, v.percent, a.state]).toEqual([false, 0, ST.IDLE]);
    expect(a.x).toBeGreaterThan(-100);
  });

  it('stops the whole match for the cutscene once it catches someone, through a block', () => {
    const { s, v } = start(1, -200, 300, 0, 2);
    const [, , c, d] = s.fighters;
    c.x = 400;
    d.state = ST.DEAD; d.timer = 200;
    s.projectiles.push({ id: 7, owner: 2, kind: 0, x: 300, y: -200, vx: 3, vy: 0, r: 5, dmg: 1, base: 1, growth: 0, angle: 0, life: 90, move: 0 });
    const ev: SimEvent[] = [];
    let t = 0;
    while (!ev.some((e) => e.kind === 'scene') && t < 120) step(s, [t++ ? 0 : IN_MOVES[4], IN_BLOCK, 0, 0], ev);
    expect(v.state).toBe(ST.GRABBED);
    const still = () => [s.timeLeft, s.projectiles[0].x, s.nextOrb - s.frame, c.x, c.y, d.timer, v.percent];
    const before = still();
    for (let f = 0; f < cutscene! - 2; f++) step(s, [0, IN_BLOCK, IN_ATTACK, 0], ev);
    expect(still()).toEqual(before);
    expect(ev.filter((e) => e.kind === 'hit' || e.kind === 'ko').length).toBe(0);
    for (let f = 0; f < 120; f++) step(s, [0, 0, 0, 0], ev);
    expect(ev.filter((e) => e.kind === 'ko').map((e) => e.slot)).toEqual([1]);
    expect(ev.filter((e) => e.kind === 'blast').length).toBe(1);
    expect([s.fighters[0].kos, v.stocks, c.stocks, d.stocks]).toEqual([1, 2, 3, 3]);
    expect(s.timeLeft).toBeLessThan(before[0]);
  });

  it('knocks out a heavyweight at 0% from anywhere on any stage, either way', () => {
    STAGES.forEach((st, stage) => {
      const main = st.platforms[0];
      for (const x of [main.x + 40, main.x + main.w / 2, main.x + main.w - 40, main.x - 90, main.x + main.w + 90]) for (const side of [-1, 1]) for (const y of [0, -200, 60]) {
        if (y >= 0 && (y > 0) === (x > main.x && x < main.x + main.w)) continue; // inside the ground, or standing on nothing
        const { s, a, v } = start(stage, x, side * 40, y);
        const ev: SimEvent[] = [];
        // Straight to the punch: what comes before it is the same everywhere.
        for (let t = 0; t < 110 && v.state !== ST.GRABBED; t++) step(s, [t ? 0 : IN_MOVES[4], 0], ev);
        if (v.state !== ST.GRABBED) continue; // the ground was in the way
        a.moveFrame = cutscene! - 30;
        for (let t = 0; t < 130; t++) step(s, [0, 0], ev);
        expect(ev.filter((e) => e.kind === 'ko' && e.slot === 1).length, `${st.id} ${x} ${side} ${y}`).toBe(1);
      }
    });
  });
});
