// Evenfall: a day that has gone on for long enough.
import { fill, type Scene, type Shot } from '../cinema';
import { NOON, EVENING, NIGHT, ECLIPSE } from '../noon';
import { view } from '../lake';
const stub: Shot = (c, t) => { fill(c, '#000'); view(c, [NOON, EVENING, ECLIPSE, NIGHT][Math.min(3, Math.floor(t / 5.5))], 700, 1, 206); };
export const EVENFALL: Scene = { shots: [[22, stub]], parts: [NOON, EVENING, NIGHT, ECLIPSE], leave: (ctx, _w, _h, _age, last, k) => { ctx.globalAlpha = 1 - k; ctx.drawImage(last, 0, 0); } };
