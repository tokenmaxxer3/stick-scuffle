// The title: neon tubes in the player colors, like the signs on the rooftops. No font, no image.
import { COLORS } from '@stick/shared';

type Stroke = [number, number][];
const GLYPHS: Record<string, { w: number; s: Stroke[] }> = {
  S: { w: 4, s: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 2], [1, 3], [3, 3], [4, 4], [4, 5], [3, 6], [1, 6], [0, 5]]] },
  T: { w: 4, s: [[[0, 0], [4, 0]], [[2, 0], [2, 6]]] },
  I: { w: 0, s: [[[0, 0], [0, 6]]] },
  C: { w: 4, s: [[[4, 1], [3, 0], [1, 0], [0, 1], [0, 5], [1, 6], [3, 6], [4, 5]]] },
  K: { w: 4, s: [[[0, 0], [0, 6]], [[4, 0], [0, 3.6]], [[1.6, 2.4], [4, 6]]] },
  U: { w: 4, s: [[[0, 0], [0, 5], [1, 6], [3, 6], [4, 5], [4, 0]]] },
  F: { w: 3.5, s: [[[3.5, 0], [0, 0], [0, 6]], [[0, 3], [3, 3]]] },
  L: { w: 3.5, s: [[[0, 0], [0, 6], [3.5, 6]]] },
  E: { w: 3.5, s: [[[3.5, 0], [0, 0], [0, 6], [3.5, 6]], [[0, 3], [3, 3]]] },
};

/** From the outside in, [color or '' for the letter's own, width, alpha]: glow, dark casing, glass, the light inside. */
const TUBE: [string, number, number][] = [['', 4.2, 0.07], ['', 3, 0.1], ['', 2.1, 0.16], ['#070a18', 1.5, 0.9], ['', 0.95, 1], ['#ffffff', 0.32, 0.85]];
const TUBE_OFF: [string, number, number][] = [['#070a18', 1.5, 0.9], ['', 0.95, 0.28]];

export function logoCanvas(width: number): HTMLCanvasElement {
  const c = document.createElement('canvas');
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const height = width * 0.42;
  c.width = width * dpr;
  c.height = height * dpr;
  c.style.width = `${width}px`;
  c.style.height = `${height}px`;
  c.className = 'logo';
  const ctx = c.getContext('2d')!;
  const lines = ['STICK', 'SCUFFLE'];
  const unit = (width * dpr) / 43;
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  let t = 0;
  const draw = () => {
    if (!c.isConnected && t > 0) return;
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    let letter = 0;
    lines.forEach((word, row) => {
      let x = unit * (row === 0 ? 3.4 : 2.2); // room for the glow
      const y0 = unit * (2.2 + row * 8.2);
      for (const ch of word) {
        const g = GLYPHS[ch];
        const color = COLORS[[0, 1, 2, 3][letter % 4]];
        // One tube has a loose contact.
        const beat = (t + 200) % 420;
        const off = !reduce && letter === 8 && (beat < 7 || (beat > 13 && beat < 18) || (beat > 30 && beat < 33));
        for (const [style, width, alpha] of off ? TUBE_OFF : TUBE) {
          ctx.strokeStyle = style || color;
          ctx.lineWidth = unit * width;
          ctx.globalAlpha = alpha;
          for (const s of g.s) {
            ctx.beginPath();
            s.forEach(([px, py], i) => {
              const wob = reduce ? 0 : Math.sin(t * 0.05 + letter * 1.3 + i * 0.9) * unit * 0.12;
              const X = x + px * unit + wob;
              const Y = y0 + py * unit + (reduce ? 0 : Math.cos(t * 0.04 + letter + i) * unit * 0.1);
              if (i) ctx.lineTo(X, Y);
              else ctx.moveTo(X, Y);
            });
            ctx.stroke();
          }
        }
        x += (g.w + 1.6) * unit;
        letter++;
      }
    });
    t++;
    if (!reduce) requestAnimationFrame(draw);
  };
  draw();
  return c;
}
