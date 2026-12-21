// Simple parallax backgrounds, all drawn in code. Purely visual.

interface Theme {
  sky: [string, string];
  far: string;
  mid: string;
  kind: 'hills' | 'city' | 'sea';
  sun?: string;
}

const THEMES: Theme[] = [
  { sky: ['#1d2547', '#e98a6b'], far: '#3a2f5c', mid: '#2a2447', kind: 'hills', sun: '#ffd38a' },
  { sky: ['#070b1f', '#28305e'], far: '#1a1f42', mid: '#11152e', kind: 'city' },
  { sky: ['#14406f', '#86cdf5'], far: '#5f9fcf', mid: '#2d6c9e', kind: 'sea', sun: '#fff6d6' },
];

/** Tiny deterministic generator so backgrounds look the same every visit. */
function lcg(seed: number) {
  let x = seed;
  return () => ((x = (x * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff);
}

const cache = new Map<number, { far: number[]; mid: number[]; stars: number[] }>();
function shapes(stage: number) {
  let c = cache.get(stage);
  if (c) return c;
  const r = lcg(stage * 97 + 11);
  c = {
    far: Array.from({ length: 40 }, () => r()),
    mid: Array.from({ length: 40 }, () => r()),
    stars: Array.from({ length: 120 }, () => r()),
  };
  cache.set(stage, c);
  return c;
}

export function drawBackground(
  ctx: CanvasRenderingContext2D, stage: number, W: number, H: number,
  cam: { x: number; y: number; zoom: number }, scale: number, time: number,
) {
  const t = THEMES[stage % THEMES.length];
  const sh = shapes(stage);
  const g = ctx.createLinearGradient(0, 0, 0, H);
  g.addColorStop(0, t.sky[0]);
  g.addColorStop(1, t.sky[1]);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, W, H);

  // Stars (night themes) / sun
  if (t.kind !== 'sea') {
    ctx.fillStyle = 'rgba(255,255,255,0.7)';
    for (let i = 0; i < sh.stars.length; i += 3) {
      const x = ((sh.stars[i] * W * 1.5 - cam.x * 0.02 * scale) % W + W) % W;
      const y = sh.stars[i + 1] * H * 0.55;
      const tw = 0.6 + 0.4 * Math.sin(time * 0.05 + i);
      ctx.globalAlpha = tw * (t.kind === 'city' ? 0.9 : 0.4);
      ctx.fillRect(x, y, 2 * scale, 2 * scale);
    }
    ctx.globalAlpha = 1;
  }
  if (t.sun) {
    ctx.fillStyle = t.sun;
    ctx.globalAlpha = 0.85;
    ctx.beginPath();
    ctx.arc(W * 0.72 - cam.x * 0.03 * scale, H * 0.34 - cam.y * 0.03 * scale, 70 * scale, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  }

  const layer = (vals: number[], factor: number, color: string, baseY: number, amp: number, kind: Theme['kind']) => {
    const off = -cam.x * factor * scale;
    const yOff = -cam.y * factor * 0.5 * scale;
    ctx.fillStyle = color;
    const seg = W / 8;
    ctx.beginPath();
    ctx.moveTo(-seg, H);
    for (let i = -2; i < 14; i++) {
      const v = vals[((i % 20) + 20) % 20];
      const x = i * seg + (((off % (seg * 20)) + seg * 20) % (seg * 20)) - seg * 10;
      const top = H * baseY + yOff - v * amp * scale;
      if (kind === 'city') {
        ctx.lineTo(x, top);
        ctx.lineTo(x + seg * 0.8, top);
        ctx.lineTo(x + seg * 0.8, H * baseY + yOff);
        ctx.lineTo(x + seg, H * baseY + yOff);
      } else {
        ctx.quadraticCurveTo(x - seg / 2, top - amp * 0.3 * scale, x, top);
      }
    }
    ctx.lineTo(W + seg * 4, H);
    ctx.closePath();
    ctx.fill();
    if (kind === 'city') {
      ctx.fillStyle = 'rgba(255,220,140,0.35)';
      for (let i = -2; i < 14; i++) {
        const v = vals[((i % 20) + 20) % 20];
        const x = i * seg + (((off % (seg * 20)) + seg * 20) % (seg * 20)) - seg * 10;
        const top = H * baseY + yOff - v * amp * scale;
        for (let wy = top + 10 * scale; wy < H * baseY + yOff - 6 * scale; wy += 14 * scale) {
          for (let wx = x + 6 * scale; wx < x + seg * 0.8 - 6 * scale; wx += 12 * scale) {
            if ((Math.floor(wx + wy) + i) % 3 === 0) ctx.fillRect(wx, wy, 4 * scale, 6 * scale);
          }
        }
      }
    }
  };

  if (t.kind === 'sea') {
    // Clouds drifting
    ctx.fillStyle = 'rgba(255,255,255,0.55)';
    for (let i = 0; i < 8; i++) {
      const x = (((sh.far[i] * W * 2 + time * 0.2 * (1 + i % 3) - cam.x * 0.06 * scale) % (W * 1.4)) + W * 1.4) % (W * 1.4) - W * 0.2;
      const y = H * (0.12 + sh.mid[i] * 0.3);
      for (let k = 0; k < 4; k++) {
        ctx.beginPath();
        ctx.ellipse(x + k * 30 * scale, y + (k % 2) * 8 * scale, 40 * scale, 18 * scale, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    layer(sh.far, 0.08, t.far, 0.66, 40, 'hills');
    ctx.fillStyle = t.mid;
    ctx.fillRect(0, H * 0.7 - cam.y * 0.05 * scale, W, H);
    ctx.strokeStyle = 'rgba(255,255,255,0.25)';
    ctx.lineWidth = 2 * scale;
    for (let i = 0; i < 12; i++) {
      const y = H * 0.72 + i * 18 * scale - cam.y * 0.05 * scale;
      const x = ((sh.mid[i] * W + time * 0.3 - cam.x * 0.12 * scale) % W + W) % W;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + 50 * scale, y);
      ctx.stroke();
    }
  } else {
    layer(sh.far, 0.08, t.far, 0.62, t.kind === 'city' ? 160 : 120, t.kind);
    layer(sh.mid, 0.2, t.mid, 0.8, t.kind === 'city' ? 120 : 80, t.kind);
  }
  // Darken the bottom a little so the stage pops.
  const v = ctx.createLinearGradient(0, H * 0.6, 0, H);
  v.addColorStop(0, 'rgba(0,0,0,0)');
  v.addColorStop(1, 'rgba(0,0,0,0.35)');
  ctx.fillStyle = v;
  ctx.fillRect(0, H * 0.6, W, H * 0.4);
}
