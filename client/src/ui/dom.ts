// Tiny DOM helpers. Text always goes in as text nodes, never as HTML, so player names can't inject markup.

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
}

type NavEl = HTMLElement & { navLeft?: () => void; navRight?: () => void };

/** Screen container with keyboard / gamepad navigation over `.nav` elements. */
export class UI {
  private root = document.getElementById('ui')!;
  current: Screen | null = null;
  private readyAt = 0;

  show(screen: Screen) {
    this.root.replaceChildren(screen.el);
    this.current = screen;
    this.readyAt = screen.sudden ? performance.now() + 700 : 0;
    const first = screen.el.querySelector<HTMLElement>('.nav:not([disabled]), input');
    first?.focus();
  }

  /** Position of the focused element among the screen's controls (to restore it after a re-render). */
  focusIndex() {
    return this.navEls().indexOf(document.activeElement as NavEl);
  }

  focusAt(i: number) {
    const els = this.navEls();
    if (i >= 0 && els.length) els[Math.min(i, els.length - 1)].focus();
  }

  hide() {
    this.root.replaceChildren();
    this.current = null;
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
    const d = dy !== 0 ? dy : dx;
    const next = i < 0 ? 0 : (i + d + els.length) % els.length;
    els[next].focus();
  }

  activate() {
    const a = document.activeElement as HTMLElement | null;
    if (a && this.current?.el.contains(a) && performance.now() >= this.readyAt) a.click();
  }

  back() {
    if (performance.now() >= this.readyAt) this.current?.back?.();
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
