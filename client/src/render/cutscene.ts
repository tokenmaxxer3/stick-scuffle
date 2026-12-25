// Plays the cutscenes of the ultimates: whose it is decides which. The scenes are in scenes/, what they share is in cinema.ts.
import { ROSTER } from '../sim/characters';
import { clamp, fill, H, say, W, type Scene, type Who } from './cinema';
import { calm, canvas, type Ctx } from './paint';
import { ACE } from './scenes/ace';
import { ARSEN } from './scenes/arsen';
import { BRICK } from './scenes/brick';
import { COMET } from './scenes/comet';
import { JUN } from './scenes/jun';
import { ONE_BREATH } from './scenes/sen';
import { KJ } from './scenes/kj';
import { SHINJI } from './scenes/shinji';
import { TWINE } from './scenes/twine';
import { VOLT } from './scenes/volt';
import { ZIP } from './scenes/zip';

/** Vesper has none: his ultimate is over before one could begin (catches.ts). */
export const SCENES: Partial<Record<string, Scene>> = { kj: KJ, ace: ACE, brick: BRICK, zip: ZIP, volt: VOLT, comet: COMET, twine: TWINE, jun: JUN, shinji: SHINJI, arsen: ARSEN, sen: ONE_BREATH };
const sceneOf = (me: Who) => SCENES[ROSTER[me.char].id]!;
/** How many frames the one of this fighter takes. */
export const lengthOf = ({ char }: Who) => ROSTER[char].moves.ult2.cutscene! - ROSTER[char].moves.ult2.lead!;

let reel: { cv: HTMLCanvasElement; c: Ctx; shown: string } | null = null;
/** One frame of it, over the whole screen. It has 30 pictures a second, so each is drawn once, at a sensible size, and shown twice. */
export function drawCutscene(ctx: Ctx, w: number, h: number, fr: number, me: Who, foe: Who, low = false) {
  const k = Math.min(w / W, h / H), size = Math.min(k, low ? 1.6 : 2.4), t = Math.floor((fr - 1) / 2) / 30, want = `${t} ${size} ${me.char} ${me.color} ${foe.char} ${foe.color}`;
  if (!reel) { const [cv, c] = canvas(1, 1); reel = { cv, c, shown: '' }; }
  if (reel.shown !== want) {
    const { cv, c } = reel, { shots, lines } = sceneOf(me);
    if (cv.width !== Math.round(W * size)) { cv.width = Math.round(W * size); cv.height = Math.round(H * size); }
    c.setTransform(size, 0, 0, size, 0, 0);
    c.globalAlpha = 1;
    c.save();
    const i = shots.findIndex(([until]) => t < until);
    shots[i][1](c, t, { ...foe, blood: clamp(0.15 + (t * 60) / lengthOf(me)) }, me, i ? shots[i - 1][0] : 0); // and it gets worse for them
    c.restore();
    c.globalAlpha = 1;
    if (calm) fill(c, 'rgba(0,0,0,0.45)'); // softer flashes for those who asked for less motion
    const line = lines?.find(([a, b]) => t >= a && t < b);
    if (line) say(c, line[2]);
    reel.shown = want;
  }
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, w, h);
  ctx.drawImage(reel.cv, (w - W * k) / 2, (h - H * k) / 2, W * k, H * k);
}

/** Pictures to draw once before the fight, small and out of sight, one at a time: whatever has to be painted for them is there when it counts. */
export function rehearsal(me: Who, foe: Who): (() => void)[] {
  if (!lengthOf(me)) return [];
  const [, c] = canvas(1, 1), end = lengthOf(me);
  return [1, end, ...(sceneOf(me).ahead ?? []).map((t) => Math.round(t * 60) + 1)].map((fr) => () => drawCutscene(c, W, H, fr, me, foe));
}

/** One picture of it, as big as the screen, kept until somebody else's is needed. */
const keep = () => {
  let kept: { key: string; cv: HTMLCanvasElement } | null = null;
  return (w: number, h: number, fr: number, me: Who, foe: Who, low: boolean) => {
    const key = `${w} ${h} ${me.char} ${me.color} ${foe.char} ${foe.color}`;
    if (kept?.key !== key) {
      const [cv, c] = canvas(w, h);
      drawCutscene(c, w, h, fr, me, foe, low);
      kept = { key, cv };
    }
    return kept.cv;
  };
};
const [first, last] = [keep(), keep()];
/** The picture it opens with, for whatever leads into it. */
export const opening = (w: number, h: number, me: Who, foe: Who, low = false) => first(w, h, 1, me, foe, low);

/** How long the last picture takes to go, in frames. */
export const LEAVE = 46;
/** The last picture leaves, each in its own way, and the fight goes on behind it. `age` counts from the blow; below 0 it only gets ready. */
export function drawLeave(ctx: Ctx, w: number, h: number, age: number, me: Who, foe: Who, low = false) {
  if (age > LEAVE || !lengthOf(me)) return;
  const cv = last(w, h, lengthOf(me), me, foe, low);
  ctx.save();
  sceneOf(me).leave(ctx, w, h, age < 0 ? -1 : age, cv, clamp(age / LEAVE));
  ctx.restore();
}
