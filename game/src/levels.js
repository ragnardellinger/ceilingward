// CEILINGWARD — the nine chambers of Vesper Spire, three wings of three.
// Every chamber is one room in a single frame. Its exit carries three locks —
// a brass key, a keypad code whose clue hangs in plain sight, and a gravity seal
// that only opens while you stand on the door's own surface. Early chambers leave
// some locks already open; later ones chain all three. Par flips sum to 27.

export const WINGS = [
  { name: 'THE LIBRARY', tool: null },
  { name: 'THE OBSERVATORY', tool: 'Anchor Boots' },
  { name: 'THE BELFRY', tool: 'Slow Bell' },
];

export const LOCK_NAMES = {
  key: 'BRASS KEY',
  code: 'KEYPAD CODE',
  seal: 'GRAVITY SEAL',
};

// Furniture footprints (room-local pixels). Everything here falls when gravity flips
// and becomes a platform where it lands — the sofa is not a floor, until it is.
export const FURNITURE_SIZE = {
  sofa: { w: 156, h: 76 },
  table: { w: 134, h: 72 },
  crate: { w: 66, h: 66 },
  armchair: { w: 88, h: 92 },
  clock: { w: 72, h: 176 },
  plant: { w: 56, h: 88 },
  bell: { w: 128, h: 138 },
  desk: { w: 148, h: 78 },
};

const F = (kind, x) => ({ kind, x }); // rests on the floor at room-local x

export const CHAMBERS = [
  {
    name: 'The Reading Room', wing: 0, par: 1,
    start: { x: 90, gravity: 'down' },
    door: { surface: 'up', at: 0.74 },
    furniture: [F('sofa', 430), F('table', 150), F('plant', 660)],
    key: null, cat: null, code: null, locks: ['seal'],
    clue: 'The exit is on the ceiling. So is your way out.',
    radio: 'Mira: "Flip gravity, love. The sofa will follow."',
    objective: 'Flip gravity ▲ and walk the ceiling to the EXIT',
  },
  {
    name: 'The Stacks', wing: 0, par: 2,
    start: { x: 80, gravity: 'down' },
    door: { surface: 'right', at: 0.30 },
    furniture: [F('crate', 300), F('crate', 372), F('armchair', 560), F('table', 120)],
    key: { x: 620, y: 120 }, cat: null, code: null, locks: ['key', 'seal'],
    clue: 'A brass key glints above the stacks. Gravity delivers.',
    radio: 'Mira: "Keys fall too. Catch it on the east wall."',
    objective: 'Take the brass key, then stand on the east wall',
  },
  {
    name: 'The Catalogue', wing: 0, par: 2,
    start: { x: 100, gravity: 'down' },
    door: { surface: 'up', at: 0.22 },
    furniture: [F('desk', 470), F('sofa', 180), F('clock', 680)],
    key: null, cat: { x: 700, y: 470 }, code: '314', locks: ['code', 'seal'],
    clue: 'Painting: three stars, one moon, four comets.',
    radio: 'Mira: "The painting counts for you. Read it."',
    objective: 'Read the painting, key the code, flip to the ceiling',
    decision: {
      prompt: 'THE TOWER LURCHES — CHOOSE YOUR DOWN',
      options: [
        { gravity: 'up', label: 'CEILING', note: 'Door in reach — the clock falls past you' },
        { gravity: 'left', label: 'WEST WALL', note: 'Safe footing — the cat slides away' },
      ],
    },
  },
  {
    name: 'The Star Chart', wing: 1, par: 3,
    start: { x: 90, gravity: 'down' },
    door: { surface: 'left', at: 0.26 },
    furniture: [F('table', 260), F('crate', 470), F('armchair', 600), F('plant', 120)],
    key: { x: 140, y: 110 }, cat: null, code: null, locks: ['key', 'seal'],
    clue: 'Anchor Boots: hold SHIFT while flipping to stay put.',
    radio: 'Mira: "Boots on. Let the room fall without you."',
    objective: 'Anchor through one flip, take the key, west wall out',
  },
  {
    name: 'The Orrery', wing: 1, par: 3,
    start: { x: 640, gravity: 'down' },
    door: { surface: 'up', at: 0.50 },
    furniture: [F('sofa', 300), F('desk', 90), F('crate', 560), F('clock', 690)],
    key: { x: 400, y: 100 }, cat: { x: 120, y: 460 }, code: '271', locks: ['key', 'code', 'seal'],
    clue: 'Orrery painting: two rings, seven moons, one sun.',
    radio: 'Mira: "All three locks, Wren. Chain them."',
    objective: 'Key + code + ceiling: open all three locks',
  },
  {
    name: 'The Telescope Loft', wing: 1, par: 3,
    start: { x: 110, gravity: 'down' },
    door: { surface: 'right', at: 0.72 },
    furniture: [F('armchair', 240), F('table', 430), F('crate', 610), F('plant', 680)],
    key: null, cat: null, code: '806', locks: ['code', 'seal'],
    clue: 'Painting: eight stars, no moon, six comets.',
    radio: 'Mira: "East wall, low door. Mind the furniture rain."',
    objective: 'Key the code, then walk the east wall down to the EXIT',
    decision: {
      prompt: 'AUTO-FLIP ARMED — PICK A SURFACE',
      options: [
        { gravity: 'right', label: 'EAST WALL', note: 'Door in reach — table falls on your line' },
        { gravity: 'up', label: 'CEILING', note: 'Calm up there — code panel far below' },
      ],
    },
  },
  {
    name: 'The Rope Store', wing: 2, par: 4,
    start: { x: 90, gravity: 'down' },
    door: { surface: 'up', at: 0.82 },
    furniture: [F('crate', 220), F('crate', 292), F('sofa', 470), F('bell', 620)],
    key: { x: 660, y: 110 }, cat: null, code: null, locks: ['key', 'seal'],
    clue: 'The Slow Bell: furniture falls gently now. Use the time.',
    radio: 'Mira: "Belfry rules: everything falls, slowly."',
    objective: 'Ride the slow fall, take the key, ceiling out',
  },
  {
    name: 'The Bell Chamber', wing: 2, par: 4,
    start: { x: 660, gravity: 'down' },
    door: { surface: 'left', at: 0.62 },
    furniture: [F('bell', 320), F('table', 90), F('armchair', 540), F('crate', 200)],
    key: { x: 110, y: 120 }, cat: { x: 640, y: 450 }, code: '529', locks: ['key', 'code', 'seal'],
    clue: 'Painting: five bells, two ropes, nine pigeons.',
    radio: 'Mira: "The great bell is a platform. And a hazard."',
    objective: 'All three locks, then the west wall — bell permitting',
    decision: {
      prompt: 'THE BELL SWINGS — CHOOSE YOUR DOWN',
      options: [
        { gravity: 'left', label: 'WEST WALL', note: 'Door in reach — the bell falls your way' },
        { gravity: 'down', label: 'FLOOR', note: 'Steady — key and code still to chain' },
      ],
    },
  },
  {
    name: 'The Spire Crown', wing: 2, par: 5,
    start: { x: 370, gravity: 'down' },
    door: { surface: 'up', at: 0.50 },
    furniture: [F('sofa', 120), F('bell', 330), F('desk', 560), F('crate', 250), F('plant', 680)],
    key: { x: 392, y: 90 }, cat: null, code: '111', locks: ['key', 'code', 'seal'],
    clue: 'Painting: one tower, one moon, one way out.',
    radio: 'Mira: "Last flip, love. I am right below with the balloon."',
    objective: 'Every lock, one last ceiling — then fall out of the tower',
  },
];

export const MEDALS = [
  'First flip', 'Sofa surfer', 'Key catcher', 'Code reader',
  'Cat rescuer', 'Anchor ace', 'No crush wing', 'Under par wing',
  'All three cats', 'Speed wing', 'Bell rider', 'Tower escaped',
];
