// Tiny DOM helpers. Text always goes in as text nodes, never as HTML, so player names can't inject markup.
import type { Who } from '../render/cinema';
import { calm } from '../render/paint';
import type { Tide } from '../render/tide';
import { flow } from './tide';

type Child = Node | string | number | null | undefined | false;
type Props = Record<string, unknown> & { class?: string; style?: string };

export function h<K extends keyof HTMLElementTagNameMap>(tag: K, props: Props = {}, ...children: Child[]): HTMLElementTagNameMap[K] {
  const el = document.createElement(tag);
  for (const [k, v] of Object.entries(props)) {
    if (v === undefined || v === null || v === false) continue;
    if (k === 'class') el.className = String(v);
    else if (k === 'style') el.setAttribute('style', String(v));
    else if (k.startsWith('on') && typeof v === 'function') el.addEventListener(k.slice(2), v as EventListener);
    else if (k in el && typeof v !== 'string') (el as unknown as Record<string, unknown>)[k] = v;
    else el.setAttribute(k, String(v));
  }
  for (const c of children) {
    if (c === null || c === undefined || c === false) continue;
    el.append(typeof c === 'string' || typeof c === 'number' ? document.createTextNode(String(c)) : c);
  }
  return el;
}

/** Heavy slanted letters with an ink outline; the outline is a copy behind them. */
export const lettering = (text: string, cls = '') => h('span', { class: `lettering ${cls}`, 'data-t': text }, text);

/** A focusable menu button. */
export function btn(label: string, onClick: () => void, opts: { accent?: string; disabled?: boolean; class?: string } = {}) {
  const b = h('button', { class: `nav ${opts.class ?? ''}`, disabled: !!opts.disabled, onclick: () => onClick() }, label);
  if (opts.accent) b.style.setProperty('--accent', opts.accent);
  return b;
}

/** A left/right value picker: arrows or clicking cycle through options. */
export function stepper<T>(label: string, options: T[], value: T, fmt: (v: T) => string, onChange: (v: T) => void) {
  let i = Math.max(0, options.indexOf(value));
  const out = h('span', { class: 'stepper-value' }, fmt(options[i]));
  const set = (d: number) => {
    i = (i + d + options.length) % options.length;
    out.textContent = fmt(options[i]);
    onChange(options[i]);
  };
  const row = h('div', { class: 'nav stepper', tabindex: 0, onclick: () => set(1) },
    h('span', { class: 'stepper-label' }, label),
    h('span', { class: 'stepper-arrows' }, h('b', { onclick: (e: Event) => { e.stopPropagation(); set(-1); } }, '‹'), out, h('b', { onclick: (e: Event) => { e.stopPropagation(); set(1); } }, '›')),
  );
  (row as HTMLElement & { navLeft?: () => void; navRight?: () => void }).navLeft = () => set(-1);
  (row as HTMLElement & { navLeft?: () => void; navRight?: () => void }).navRight = () => set(1);
  return row;
}

/** A volume from 0 to `max`, where 1 shows as 100%. `onChange` follows the drag; `onDone` comes when it is let go. */
export function slider(label: string, value: number, max: number, onChange: (v: number) => void, onDone: () => void) {
  const out = h('span', { class: 'slider-value' });
  const bar = h('input', { type: 'range', min: '0', max: String(max * 100), step: '5', tabindex: '-1', 'aria-label': label });
  bar.value = String(Math.round(value * 100));
  const show = () => { out.textContent = `${bar.value}%`; bar.style.setProperty('--at', `${Number(bar.value) / max}%`); };
  show();
  bar.addEventListener('input', () => { show(); onChange(Number(bar.value) / 100); });
  const row = h('div', { class: 'nav slider', tabindex: 0 }, h('span', { class: 'stepper-label' }, label), bar, out) as unknown as NavEl;
  bar.addEventListener('change', () => { row.focus(); onDone(); }); // the row takes the keys, like every other row
  const step = (d: number) => () => { bar.valueAsNumber += d; bar.dispatchEvent(new Event('input')); onDone(); };
  row.navLeft = step(-5);
  row.navRight = step(5);
  return row;
}

export interface Screen {
  el: HTMLElement;
  back?: () => void;
  /** Appears in the middle of a fight, so the first moment of button mashing must not press anything. */
  sudden?: boolean;
  /** Who the water brings along, if not the fighter you picked last. */
  who?: Who;
}

export type NavEl = HTMLElement & { navLeft?: () => void; navRight?: () => void };

type Box = Pick<DOMRect, 'left' | 'right' | 'top' | 'bottom'>;
/** Which of `all` you get to from `from` going (dx, dy): close by, and preferably straight ahead. -1 if there is none. */
export function nearest(from: Box, all: Box[], dx: number, dy: number): number {
  let best = -1, least = Infinity;
  all.forEach((b, i) => {
    const mid = (p: Box) => [(p.left + p.right) / 2, (p.top + p.bottom) / 2], [[ax, ay], [bx, by]] = [mid(from), mid(b)];
    const ahead = (bx - ax) * dx + (by - ay) * dy;
    if (ahead <= 1 || (dx ? Math.min(from.bottom, b.bottom) - Math.max(from.top, b.top) <= 0 : dy > 0 ? b.top < from.bottom - 8 : b.bottom > from.top + 8)) return;
    const aside = dx ? Math.abs(by - ay) : Math.max(0, Math.max(from.left, b.left) - Math.min(from.right, b.right)) * 2 + Math.abs(bx - ax) * 0.2;
    const cost = ahead + aside;
    if (cost < least) { least = cost; best = i; }
  });
  return best;
}

/** Screen container with keyboard / gamepad navigation over `.nav` elements. */
/** Words on a button that lead back instead of on. */
const BACK = /^(back|main menu|back to lobby|quit|leave|cancel)/i;
/** Which way the water runs: `from` and `to` are the screens (null: the game itself), `label` is what was pressed. */
export function tideOf(from: HTMLElement | null, to: HTMLElement | null, label: string, back: boolean): Tide {
  if (!from) return 'drop';
  if (from.matches('.finish')) return 'surf';
  if (back || BACK.test(label) || to?.dataset.view === 'menu') return 'back';
  return to?.matches('.cs, .fx') ? 'surf' : 'dive';
}

export class UI {
  private root = document.getElementById('ui')!;
  current: Screen | null = null;
  private readyAt = 0;
  shownAt = 0;
  onBack: () => void = () => {};
  private view: string | null = null;
  private returning = false;
  /** Ends the water that is still running. */
  private settle: (() => void) | null = null;
  rider: () => Who = () => ({ char: 0, color: 0 });
  onTide: (kind: Tide) => void = () => {};

  show(screen: Screen) {
    // Flies in when it is a new screen, not when the same one is drawn again.
    const view = screen.el.dataset.view ?? screen.el.querySelector('h1')?.textContent ?? 'menu', fresh = view !== this.view;
    if (fresh && this.shownAt && !calm && !screen.el.matches('.finish')) this.change(screen.el, screen.who);
    else {
      this.settle?.();
      if (fresh) screen.el.classList.add('enter');
      this.root.replaceChildren(screen.el);
    }
    this.view = view;
    this.current = screen;
    this.shownAt = performance.now();
    this.readyAt = screen.sudden ? performance.now() + 700 : 0;
    const first = screen.el.matches('.nav') ? screen.el : screen.el.querySelector<HTMLElement>('[data-first]') ?? screen.el.querySelector<HTMLElement>('.nav:not([disabled]), input');
    first?.focus({ preventScroll: true }); // start at the top, even if the first button is at the bottom
  }

  /** Water runs over the old screen, and the new one is there when it is gone. Null is the game itself. The new one can be used at once. */
  private change(to: HTMLElement | null, who = this.rider()) {
    this.settle?.();
    const from = this.current?.el ?? null, on = document.activeElement as HTMLElement | null, sign = on && from?.contains(on) && !on.matches('.finish') ? on : null;
    const said = (sign?.getAttribute('aria-label') ?? sign?.textContent ?? '').trim(), kind = tideOf(from, to, said, this.returning), box = sign?.getBoundingClientRect();
    if (to) this.root.prepend(to); else if (!from) return;
    const colorOf = (el: HTMLElement | null) => { const v = el && getComputedStyle(el).getPropertyValue('--accent').trim(); return v && /^#[0-9a-f]{6}$/i.test(v) ? v : undefined; };
    const color = (kind === 'back' ? from?.matches('.board') && colorOf(from) || undefined : sign?.matches('.plank') ? colorOf(sign) : undefined) ?? (from?.matches('.finish') ? colorOf(to) : undefined);
    if (from) from.inert = true;
    to?.classList.add('under');
    this.onTide(kind);
    this.settle = flow(this.root, { kind, color, who, label: sign?.dataset.sign ?? (said.length <= 14 ? said.toUpperCase() : undefined), x: box ? (box.left + box.width / 2) / innerWidth : 0.5, y: box ? (box.top + box.height / 2) / innerHeight : 0.5 }, () => {
      this.settle = null;
      from?.remove();
      to?.classList.replace('under', 'enter');
    });
  }

  /** Position of the focused element among the screen's controls (to restore it after a re-render). */
  focusIndex() {
    return this.navEls().indexOf(document.activeElement as NavEl);
  }

  focusAt(i: number) {
    const els = this.navEls();
    if (i >= 0 && els.length) els[Math.min(i, els.length - 1)].focus();
  }

  /** Back to the game: through the water, or at once. */
  hide(water = false) {
    if (water && !calm) this.change(null);
    else { this.settle?.(); this.root.replaceChildren(); }
    this.current = this.view = null;
  }

  get open() {
    return this.current !== null;
  }

  private navEls(): NavEl[] {
    return this.current ? [...this.current.el.querySelectorAll<NavEl>('.nav:not([disabled]), input:not([disabled]):not([tabindex="-1"])')].filter((e) => e.offsetParent !== null) : [];
  }

  move(dx: number, dy: number) {
    const els = this.navEls();
    if (!els.length) return;
    const active = document.activeElement as NavEl | null;
    const i = active ? els.indexOf(active) : -1;
    if (dx !== 0 && active && i >= 0) {
      if (dx < 0 && active.navLeft) return active.navLeft();
      if (dx > 0 && active.navRight) return active.navRight();
    }
    if (i >= 0) {
      const near = nearest(els[i].getBoundingClientRect(), els.map((e) => e.getBoundingClientRect()), dx, dy);
      if (near >= 0) return els[near].focus();
      const page = this.current!.el, was = page.scrollTop;
      page.scrollTop += dy * 160; // nothing to press there, but maybe something to read
      if (page.scrollTop !== was) return;
    }
    const d = dy !== 0 ? dy : dx; // nothing further that way: around to the other end
    const next = i < 0 ? 0 : (i + d + els.length) % els.length;
    els[next].focus();
  }

  activate() {
    const a = document.activeElement as HTMLElement | null;
    if (a && this.current?.el.contains(a) && performance.now() >= this.readyAt) a.click();
  }

  back() {
    if (performance.now() < this.readyAt || !this.current?.back) return;
    this.onBack();
    this.returning = true;
    this.current.back();
    this.returning = false;
  }

  /** Keyboard navigation; returns true if the key was used by the menu. */
  handleKey(e: KeyboardEvent): boolean {
    if (!this.current) return false;
    const typing = (e.target as HTMLElement)?.tagName === 'INPUT';
    const k = e.code;
    if (k === 'ArrowUp' || (!typing && k === 'KeyW')) this.move(0, -1);
    else if (k === 'ArrowDown' || (!typing && k === 'KeyS')) this.move(0, 1);
    else if ((k === 'ArrowLeft' && !typing) || (!typing && k === 'KeyA')) this.move(-1, 0);
    else if ((k === 'ArrowRight' && !typing) || (!typing && k === 'KeyD')) this.move(1, 0);
    else if (k === 'Enter' || (!typing && (k === 'Space' || k === 'KeyJ'))) {
      if (typing) (e.target as HTMLInputElement).blur();
      else if (!e.repeat) this.activate();
    } else if (k === 'Escape' || (!typing && (k === 'KeyK' || k === 'Backspace'))) this.back();
    else return false;
    e.preventDefault();
    return true;
  }
}
