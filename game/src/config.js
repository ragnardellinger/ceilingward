// CEILINGWARD shared constants.
//
// The simulation lives in "room pixels": one chamber is an 800x520 box and
// every level coordinate, furniture footprint and physics step is expressed
// in that space. The renderer then blows the room up by ROOM.scale so a
// single chamber fills almost the whole 1280x720 frame — the flip has to
// read at thumbnail size, so the room is the picture, not a diorama inside
// cockpit panels. Only a thin HUD strip rides above it.

export const VIEW = { w: 1280, h: 720 };

export const ROOM = {
  w: 800,
  h: 520,
  scale: 1.25,
  // Screen-space origin of the scaled room (centred, under the HUD strip).
  x: 140,
  y: 62,
};

export const HUD_STRIP_H = 54;

// Gravity is named by the surface things fall TOWARD: gravity 'up' means the
// ceiling is the floor. The arrow always points at that surface.
export const GRAVITY = {
  down: { x: 0, y: 1, label: 'FLOOR', arrow: '▼' },
  up: { x: 0, y: -1, label: 'CEILING', arrow: '▲' },
  left: { x: -1, y: 0, label: 'WEST WALL', arrow: '◀' },
  right: { x: 1, y: 0, label: 'EAST WALL', arrow: '▶' },
};

export const PHYSICS = {
  playerW: 34,
  playerH: 58,
  gravityAccel: 1950,
  walkSpeed: 282,
  jumpSpeed: 655,
  furnitureFallCap: 640,
  slowBellCap: 305,
};

// One sunset lights the whole tower: violet shadow, magenta mid, ember rim.
export const PALETTE = {
  ink: '#1d1428',
  plum: '#3a2745',
  violet: '#5b3a6e',
  magenta: '#b84a6e',
  ember: '#ff7a2f',
  amber: '#ffb347',
  brass: '#e8b34b',
  cream: '#f6e7c8',
  teal: '#1d9e8f',
  danger: '#ff4d5e',
  wallTop: '#6e4460',
  wallBottom: '#402a44',
  wood: '#7a4a2c',
  woodDark: '#4c2c1a',
};

export const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
export const lerp = (a, b, t) => a + (b - a) * t;

// Deterministic little PRNG so wallpaper, grain and dust are stable per seed
// instead of shimmering between frames.
export function seeded(seed) {
  let s = (seed * 2654435761) >>> 0 || 1;
  return () => {
    s ^= s << 13; s >>>= 0;
    s ^= s >> 17;
    s ^= s << 5; s >>>= 0;
    return s / 4294967296;
  };
}

export function fmtClock(totalSeconds) {
  const s = Math.max(0, Math.ceil(totalSeconds));
  return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
}
