// Every screen behind the main menu: the sign you pressed, opened up on the same scaffold. Its word is still lit, its
// little picture still moves, and everything you can set is something you would find on such a box: lamps, tubes and caps.
import { box, NEON, tube, word } from '../render/neon';
import { calm, type Ctx } from '../render/paint';
import { h, type NavEl } from './dom';
import { animate, fit } from './pictures';
import { ARTS, neonSign, PAD, paint, scaffold, star, type Art, type Path } from './title';

const { red, teal, amber, violet } = NEON;

/** What moves next to the word: [the pictures, how long each one stays, the box they take up on their own sign, size]. */
const PICTURES: Record<string, [frames: Path[][], each: number, x: number, y: number, w: number, h: number, k: number]> = {
  online: [ARTS.online.frames, 13, 316, 24, 138, 92, 0.82],
  controls: [ARTS.controls.frames, 14, 40, 8, 64, 46, 1.5],
  settings: [ARTS.settings.frames, 12, 40, 8, 68, 48, 1.45],
  sound: [[1, 2, 3, 2].map((n): Path[] => [ // a loudspeaker, and how loud it is
    [violet, (c) => { c.moveTo(4, 18); c.lineTo(14, 18); c.lineTo(28, 5); c.lineTo(28, 47); c.lineTo(14, 34); c.lineTo(4, 34); c.closePath(); }],
    ...[0, 1, 2].filter((i) => i < n).map((i): Path => [i === 2 ? red : amber, (c) => { const r = 14 + i * 11, a = 0.7; c.moveTo(28 + Math.cos(a) * r, 26 - Math.sin(a) * r); c.arc(28, 26, r, -a, a); }, 3]),
  ]), 9, 2, 2, 66, 48, 1.4],
  wait: [[0, 1, 2, 3].map((n): Path[] => { // a plug that is about to find its socket
    const x = [0, 9, 17, 17][n];
    return [
      [amber, (c) => { c.moveTo(0, 26); c.lineTo(8 + x, 26); c.roundRect(8 + x, 15, 20, 22, 4); c.moveTo(28 + x, 21); c.lineTo(38 + x, 21); c.moveTo(28 + x, 31); c.lineTo(38 + x, 31); }],
      [teal, (c) => { c.roundRect(58, 12, 22, 28, 4); c.moveTo(80, 26); c.lineTo(100, 26); }],
      ...(n > 2 ? [[red, star(56, 8, 9), 2] as Path] : []),
    ];
  }), 16, 0, 0, 102, 44, 1.2],
};

export interface Press { label: string; run: () => void; color?: string }
export interface Board {
  picture: keyof typeof PICTURES;
  title: string; // what it is called, for those who can't see the sign
  word?: string; // what the sign says, if that is something else
  color: string;
  wide?: number; // in the menu's own units, 1280 across
  rows: (Node | null)[];
  actions: Press[];
}

/** A small sign that says what it does. */
export function plate(p: Press, n: number, color: string) {
  const text = p.label.toUpperCase(), s = 1.08, dx = 15.2, a: Art = { w: 40 + text.length * dx - 5, h: 46, color: p.color ?? color, text, x: 20, y: 15.5, s, dx, each: 99, frames: [[]] };
  return neonSign(a, `plate ${text} ${a.color}`, p.label, p.run, n);
}

export function board(o: Board): HTMLElement {
  const wide = o.wide ?? 540, HEAD = 92, frame = h('canvas', { class: 'board-frame', 'aria-hidden': 'true' }), back = h('canvas', { class: 'board-back', 'aria-hidden': 'true' }), top = h('canvas', { 'aria-hidden': 'true' });
  const [frames, each, px, py, pw, ph, k] = PICTURES[o.picture], text = (o.word ?? o.title).toUpperCase(), left = wide - 26 - pw * k, s = Math.min(2.3, (left - 60) / text.length / 13.2);
  const placed = frames.map((f) => f.map(([color, path, w = 3.4]): Path => [color, (c: Ctx) => { c.save(); c.translate(left - px * k, (HEAD + 10 - ph * k) / 2 - py * k); c.scale(k, k); path(c); c.restore(); }, w]));
  const art = paint({ w: wide, h: HEAD, color: o.color, text, x: 30, y: (HEAD + 8 - 14 * s) / 2, s, dx: s * 13.2, each, frames: placed, bare: true }, 3);
  const signs = o.actions.map((a, i) => plate(a, i, o.color));
  const el = h('div', { class: 'board', 'data-view': o.title, style: `--accent:${o.color};--wide:${wide};--pad:${PAD}` }, frame,
    h('section', { class: 'board-box', 'aria-label': o.title }, back, h('div', { class: 'board-head' }, top, h('h1', {}, o.title)), h('div', { class: 'board-rows' }, ...o.rows), h('div', { class: 'board-actions' }, ...signs.map((b) => b.el))));
  let size = '', boxed = '', shown = '', start = -1;
  animate(el, (t) => {
    if (start < 0) start = t;
    const now = `${frame.clientWidth} ${frame.clientHeight}`, full = `${back.clientWidth} ${back.clientHeight}`;
    if (now !== size) { const on = fit(frame); if (on) { size = now; const [c, w, hh] = on, z = w / (wide + 176); c.clearRect(0, 0, w, hh); c.setTransform(z, 0, 0, z, 0, 0); scaffold(c, hh / z, wide + 28); } }
    if (full !== boxed) {
      const on = fit(back);
      if (on) { // the whole box, as tall as what is in it
        boxed = full;
        const [c, w, hh] = on, z = w / (wide + PAD * 2), H = hh / z - PAD * 2;
        c.clearRect(0, 0, w, hh); c.setTransform(z, 0, 0, z, PAD * z, PAD * z);
        box(c, 0, 0, wide, H, 31);
        const g = c.createRadialGradient(wide * 0.4, 0, 20, wide * 0.4, 0, wide * 0.8); g.addColorStop(0, `${o.color}30`); g.addColorStop(1, `${o.color}00`); c.fillStyle = g; c.fillRect(3, 3, wide - 6, H - 6);
        tube(c, o.color, () => c.roundRect(6, 6, wide - 12, H - 12, 6), 2.6);
      }
    }
    const age = t - start, dead = !calm && (age < 6 || (age > 11 && age < 15)), n = calm ? 0 : Math.floor(age / each) % frames.length, state = `${dead} ${n} ${top.clientWidth}`;
    if (state !== shown) {
      const on = fit(top);
      if (on) { shown = state; const [c, w, hh] = on; c.clearRect(0, 0, w, hh); c.drawImage(art.off(), 0, 0, w, hh); if (!dead) { c.drawImage(art.text(), 0, 0, w, hh); c.drawImage(art.frames[n](), 0, 0, w, hh); } }
    }
    for (const b of signs) b.draw(t, start);
  });
  return el;
}

/** One lamp for each choice, the chosen one lit: you see what there is before you touch it. */
export function lamps<T>(label: string, options: T[], value: T, fmt: (v: T) => string, onChange: (v: T) => void, note = ''): HTMLElement {
  let i = Math.max(0, options.indexOf(value));
  const set = (to: number) => { i = (to + options.length) % options.length; all.forEach((b, k) => b.classList.toggle('on', k === i)); row.setAttribute('aria-valuetext', fmt(options[i])); onChange(options[i]); };
  const all = options.map((v, k) => h('button', { tabindex: '-1', class: k === i ? 'on' : '', onclick: (e: Event) => { e.stopPropagation(); set(k); row.focus(); } }, fmt(v)));
  const row = h('div', { class: 'nav lamp-row', tabindex: 0, role: 'slider', 'aria-label': label, 'aria-valuetext': fmt(options[i]), onclick: () => set(i + 1) }, h('span', { class: 'stepper-label' }, label), h('span', { class: 'lamps' }, ...all), note ? h('small', {}, note) : null) as unknown as NavEl;
  row.navLeft = () => set(i - 1);
  row.navRight = () => set(i + 1);
  return row;
}
