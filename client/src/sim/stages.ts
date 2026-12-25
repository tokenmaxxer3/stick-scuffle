export interface Platform {
  x: number; // left edge
  y: number; // top
  w: number;
  h: number;
  soft: boolean; // one-way: land from above, drop through with down
  move?: { ax: number; period: number }; // side-to-side motion driven by the frame counter
}

export interface StageDef {
  id: string;
  name: string;
  platforms: Platform[];
  blast: { l: number; r: number; t: number; b: number };
  spawns: [number, number][];
  crateMin: number;
  crateMax: number;
}

export const STAGES: StageDef[] = [
  {
    id: 'plateau',
    name: 'Plateau',
    platforms: [
      { x: -380, y: 0, w: 760, h: 120, soft: false },
      { x: -265, y: -135, w: 170, h: 12, soft: true },
      { x: 95, y: -135, w: 170, h: 12, soft: true },
    ],
    blast: { l: -1200, r: 1200, t: -780, b: 750 },
    spawns: [[-240, 0], [240, 0], [-90, 0], [90, 0]],
    crateMin: -340,
    crateMax: 340,
  },
  {
    id: 'flatline',
    name: 'Flatline',
    platforms: [{ x: -560, y: 0, w: 1120, h: 520, soft: false }],
    blast: { l: -1350, r: 1350, t: -780, b: 750 },
    spawns: [[-300, 0], [300, 0], [-110, 0], [110, 0]],
    crateMin: -520,
    crateMax: 520,
  },
  {
    id: 'drift',
    name: 'Drift',
    platforms: [
      { x: -330, y: 0, w: 660, h: 110, soft: false },
      { x: -85, y: -150, w: 170, h: 12, soft: true, move: { ax: 250, period: 480 } },
    ],
    blast: { l: -1150, r: 1150, t: -780, b: 750 },
    spawns: [[-220, 0], [220, 0], [-80, 0], [80, 0]],
    crateMin: -300,
    crateMax: 300,
  },
  {
    id: 'downpour',
    name: 'Downpour',
    platforms: [
      { x: -470, y: 0, w: 940, h: 520, soft: false },
      { x: -365, y: -125, w: 150, h: 12, soft: true },
      { x: 215, y: -125, w: 150, h: 12, soft: true },
      { x: -75, y: -235, w: 150, h: 12, soft: true, move: { ax: 165, period: 600 } },
    ],
    blast: { l: -1290, r: 1290, t: -800, b: 750 },
    spawns: [[-280, 0], [280, 0], [-100, 0], [100, 0]],
    crateMin: -430,
    crateMax: 430,
  },
  {
    id: 'undertow',
    name: 'Undertow',
    // One wide yard across the middle and a crow's nest above it.
    platforms: [
      { x: -430, y: 0, w: 860, h: 230, soft: false },
      { x: -165, y: -130, w: 330, h: 12, soft: true },
      { x: -65, y: -250, w: 130, h: 12, soft: true },
    ],
    blast: { l: -1250, r: 1250, t: -800, b: 750 },
    spawns: [[-280, 0], [280, 0], [-100, 0], [100, 0]],
    crateMin: -390,
    crateMax: 390,
  },
  {
    id: 'singularity',
    name: 'Singularity',
    // A short stage, with a rock floating off either end.
    platforms: [
      { x: -320, y: 0, w: 640, h: 130, soft: false },
      { x: -575, y: -90, w: 160, h: 14, soft: true, move: { ax: 75, period: 540 } },
      { x: 415, y: -90, w: 160, h: 14, soft: true, move: { ax: -75, period: 540 } },
    ],
    blast: { l: -1290, r: 1290, t: -800, b: 750 },
    spawns: [[-220, 0], [220, 0], [-80, 0], [80, 0]],
    crateMin: -290,
    crateMax: 290,
  },
  {
    id: 'lagoon',
    name: 'Lagoon',
    // Not the same on both sides: the roof of a beach bar on the left, a lookout with two floors on the right.
    platforms: [
      { x: -450, y: 0, w: 900, h: 230, soft: false },
      { x: -365, y: -125, w: 225, h: 12, soft: true },
      { x: 150, y: -108, w: 190, h: 12, soft: true },
      { x: 195, y: -232, w: 124, h: 12, soft: true },
    ],
    blast: { l: -1270, r: 1270, t: -800, b: 750 },
    spawns: [[-270, 0], [270, 0], [-95, 0], [95, 0]],
    crateMin: -410,
    crateMax: 410,
  },
  {
    id: 'blossom',
    name: 'Blossom',
    // A garden terrace, and the top of a pergola in the middle of it.
    platforms: [
      { x: -480, y: 0, w: 960, h: 520, soft: false },
      { x: -110, y: -128, w: 220, h: 12, soft: true },
    ],
    blast: { l: -1300, r: 1300, t: -800, b: 750 },
    spawns: [[-280, 0], [280, 0], [-100, 0], [100, 0]],
    crateMin: -440,
    crateMax: 440,
  },
  {
    id: 'catnap',
    name: 'Catnap',
    // The top of a dresser: a pile of books at the left, a biscuit tin at the right.
    platforms: [
      { x: -540, y: 0, w: 1080, h: 520, soft: false },
      { x: -392, y: -112, w: 170, h: 12, soft: true },
      { x: 222, y: -112, w: 170, h: 12, soft: true },
    ],
    blast: { l: -1350, r: 1350, t: -800, b: 750 },
    spawns: [[-300, 0], [300, 0], [-105, 0], [105, 0]],
    crateMin: -500,
    crateMax: 500,
  },
];

/** Horizontal offset of a moving platform at a frame: eased back-and-forth, no trig. */
export function platformOffset(p: Platform, frame: number): number {
  if (!p.move) return 0;
  const t = (frame % p.move.period) / p.move.period;
  const tri = t < 0.5 ? t * 2 : 2 - t * 2;
  const s = tri * tri * (3 - 2 * tri);
  return (s * 2 - 1) * p.move.ax;
}

export function platformX(p: Platform, frame: number): number {
  return p.x + platformOffset(p, frame);
}
