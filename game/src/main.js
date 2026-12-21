// CEILINGWARD — flip gravity, walk the ceiling.
// Vesper Spire is falling. Wren, the keeper's apprentice, escapes nine
// chambers in three wings by turning gravity itself: she, the sofa, the
// brass key and the cat all fall toward whichever wall she chooses, and
// the exit door waits on the surface that used to be "up".
// Every chamber door carries three locks — a brass key, a keypad whose
// code is hidden in plain sight in the portrait, and a gravity seal that
// only opens while you stand on the door's own wall.
// Static files, no network, no assets: all art and sound are code.

const cv = document.getElementById('game');
const ctx = cv.getContext('2d');
const W = 1280, H = 800;
// The room in a single frame, flanked by the keeper's cockpit.
const RX = 286, RY = 98, RW = 708, RH = 526;          // room rect
const DIRS = {
  down:  { x: 0, y: 1,  name: 'SOUTH', label: 'FLOOR IS DOWN',   arrow: '↓' },
  up:    { x: 0, y: -1, name: 'NORTH', label: 'CEILING IS DOWN', arrow: '↑' },
  right: { x: 1, y: 0,  name: 'EAST',  label: 'EAST WALL IS THE FLOOR', arrow: '→' },
  left:  { x: -1, y: 0, name: 'WEST',  label: 'WEST WALL IS THE FLOOR', arrow: '←' },
};
const DIR_ORDER = ['down', 'right', 'up', 'left'];

// 9 chambers, 3 wings, par flips summing to 27, 3 cats, 3 tools.
// Positions are fractions of the room. door: which wall, and where along it.
const CHAMBERS = [
  { name: 'The Reading Nook', wing: 'THE LIBRARY', theme: 'library', par: 2,
    start: [.18, .86], grav: 'down', door: ['up', .62], key: [.80, .80], cat: null,
    code: '314', furn: [['sofa', .52, .82], ['crate', .86, .86]],
    plats: [[.06, .58, .20, .035], [.74, .40, .20, .035]],
    radio: 'Wren? The tower is leaning. Flip UP — the sofa becomes your stair.' },
  { name: 'The Stacks', wing: 'THE LIBRARY', theme: 'library', par: 3,
    start: [.12, .86], grav: 'down', door: ['right', .30], key: [.50, .16], cat: [.90, .12],
    code: '271', furn: [['sofa', .40, .82], ['table', .68, .84], ['crate', .24, .86]],
    plats: [[.30, .55, .22, .035], [.58, .30, .22, .035], [.06, .30, .18, .035]],
    radio: 'A cat in the stacks! And mind the table when gravity turns.' },
  { name: 'The Map Room', wing: 'THE LIBRARY', theme: 'library', par: 3,
    start: [.85, .86], grav: 'down', door: ['left', .35], key: [.16, .82], cat: null,
    code: '828', furn: [['table', .50, .84], ['crate', .34, .86], ['crate', .66, .86]],
    plats: [[.40, .48, .24, .035], [.08, .62, .18, .035], [.76, .62, .18, .035]],
    radio: 'Anchor Boots are yours now — hold Q and one flip will not take you.' },
  { name: 'The Orrery', wing: 'THE OBSERVATORY', theme: 'observatory', par: 3,
    start: [.15, .86], grav: 'down', door: ['up', .30], key: [.86, .50], cat: null,
    code: '159', furn: [['sofa', .62, .82], ['table', .30, .84]],
    plats: [[.10, .45, .20, .035], [.44, .62, .20, .035], [.72, .28, .20, .035]],
    decision: [['up', 'CEILING', 'door in reach, sofa falls on you'],
               ['left', 'WEST WALL', 'safe, but the key slides away']],
    radio: 'The orrery is spinning up, love. Choose your down — quickly!' },
  { name: 'The Telescope Loft', wing: 'THE OBSERVATORY', theme: 'observatory', par: 3,
    start: [.88, .55], grav: 'right', door: ['up', .55], key: [.62, .30], cat: [.10, .14],
    code: '642', furn: [['sofa', .45, .78], ['crate', .82, .84], ['crate', .82, .68]],
    plats: [[.08, .55, .18, .035], [.38, .38, .22, .035], [.70, .58, .18, .035]],
    decision: [['up', 'CEILING', 'door in reach, sofa falls on you'],
               ['left', 'WEST WALL', 'safe, but the key slides away']],
    radio: 'You are walking the east wall. The portrait knows the code.' },
  { name: 'The Star Vault', wing: 'THE OBSERVATORY', theme: 'observatory', par: 3,
    start: [.50, .86], grav: 'down', door: ['right', .62], key: [.14, .18], cat: null,
    code: '927', furn: [['table', .26, .84], ['sofa', .72, .82], ['crate', .50, .86]],
    plats: [[.16, .50, .20, .035], [.46, .30, .20, .035], [.74, .52, .18, .035]],
    decision: [['right', 'EAST WALL', 'door in reach, table falls on you'],
               ['up', 'CEILING', 'safe, but the key slides away']],
    radio: 'Brass Magnet fitted — keys now slide toward you when you flip.' },
  { name: 'The Bell Stair', wing: 'THE BELFRY', theme: 'belfry', par: 3,
    start: [.14, .86], grav: 'down', door: ['up', .78], key: [.50, .50], cat: [.88, .86],
    code: '123', furn: [['crate', .38, .86], ['crate', .62, .86], ['table', .82, .84]],
    plats: [[.24, .60, .20, .035], [.52, .40, .20, .035], [.06, .34, .16, .035]],
    radio: 'The great bell swings free up here. Time your crossing.' },
  { name: 'The Rope Loft', wing: 'THE BELFRY', theme: 'belfry', par: 3,
    start: [.86, .86], grav: 'down', door: ['left', .25], key: [.50, .14], cat: null,
    code: '555', furn: [['sofa', .36, .82], ['crate', .64, .86]],
    plats: [[.12, .58, .20, .035], [.42, .42, .20, .035], [.70, .58, .20, .035]],
    decision: [['left', 'WEST WALL', 'door in reach, sofa falls on you'],
               ['down', 'FLOOR', 'safe, but the key slides away']],
    radio: 'Slow Bell ready — press F and falling furniture drifts like snow.' },
  { name: 'The Crown Window', wing: 'THE BELFRY', theme: 'belfry', par: 4,
    start: [.50, .86], grav: 'down', door: ['up', .50], key: [.12, .50], cat: null,
    code: '999', furn: [['sofa', .28, .82], ['table', .72, .84], ['crate', .50, .86]],
    plats: [[.14, .38, .20, .035], [.66, .38, .20, .035], [.40, .60, .20, .035]],
    radio: 'Last door, Wren. Flip up and fall out of the tower — I will catch you.' },
];
const PAR_TOTAL = CHAMBERS.reduce((s, c) => s + c.par, 0); // 27
const TOOLS = ['ANCHOR BOOTS', 'BRASS MAGNET', 'SLOW BELL'];

const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
let seed = 7;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;

const S = {
  mode: 'title', t: 0, chamber: 0, score: 0, cats: 0, medals: 0,
  towerTime: 12 * 60, flipsTotal: 0, shake: 0, flash: 0, muted: false,
  shot: null, decision: null, keypad: null, message: '', msgT: 0,
  floaters: [], particles: [], keys: {}, best: +(localStorage.getItem('ceilingward-best') || 0),
};
let P = null, furn = [], items = [], chamberState = null;

function roomX(f) { return RX + f * RW; }
function roomY(f) { return RY + f * RH; }

function loadChamber(i, keepScore) {
  const c = CHAMBERS[i];
  S.chamber = i; S.decision = null; S.keypad = null;
  chamberState = { flips: 0, hasKey: false, hasClue: false, codeDone: false,
                   catSaved: false, crushed: 0, started: S.t, decisionDone: !c.decision,
                   goals: [false, false, false, false] };
  const horiz = c.grav === 'left' || c.grav === 'right';
  P = { x: roomX(c.start[0]), y: roomY(c.start[1]), vx: 0, vy: 0,
        w: horiz ? 54 : 34, h: horiz ? 34 : 54, grav: c.grav, grounded: false,
        walk: 0, squash: 0, face: 1, angle: angleFor(c.grav), trail: [] };
  furn = c.furn.map(([type, fx, fy]) => {
    const dims = { sofa: [150, 62], table: [104, 52], crate: [56, 56] }[type];
    return { type, x: roomX(fx), y: roomY(fy), w: dims[0], h: dims[1],
             vx: 0, vy: 0, angle: 0, targetAngle: 0, settled: true, wobble: 0 };
  });
  items = [];
  if (c.key) items.push({ kind: 'key', x: roomX(c.key[0]), y: roomY(c.key[1]), vx: 0, vy: 0, got: false });
  if (c.cat) items.push({ kind: 'cat', x: roomX(c.cat[0]), y: roomY(c.cat[1]), vx: 0, vy: 0, got: false });
  say(c.radio);
  if (!keepScore) { /* score carries across chambers */ }
}
function angleFor(g) { return { down: 0, right: -Math.PI / 2, up: Math.PI, left: Math.PI / 2 }[g]; }
function say(msg) { S.message = msg; S.msgT = 6; }
function floater(x, y, text, color = '#ffd873', big = false) {
  S.floaters.push({ x, y, text, color, big, life: 1.6 });
}
function burst(x, y, n, color, speed = 130) {
  for (let i = 0; i < n; i++) {
    const a = rnd() * Math.PI * 2, v = speed * (0.3 + rnd());
    S.particles.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
                       life: 0.5 + rnd() * 0.7, color, r: 1.5 + rnd() * 3 });
  }
}

// ---------- audio: tiny synth, polite by default ----------
let AC = null;
function tone(f, d = 0.12, type = 'sine', g = 0.05, slide = 0) {
  if (S.muted || S.shot) return;
  try {
    AC = AC || new (window.AudioContext || window.webkitAudioContext)();
    const o = AC.createOscillator(), gn = AC.createGain();
    o.type = type; o.frequency.value = f;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, f + slide), AC.currentTime + d);
    gn.gain.setValueAtTime(g, AC.currentTime);
    gn.gain.exponentialRampToValueAtTime(0.0001, AC.currentTime + d);
    o.connect(gn).connect(AC.destination); o.start(); o.stop(AC.currentTime + d);
  } catch (e) { /* sound is decoration */ }
}
const sfx = {
  flip: () => tone(220, 0.28, 'sawtooth', 0.03, 520),
  thud: () => tone(72, 0.16, 'sine', 0.09, -30),
  key: () => { tone(880, 0.1, 'triangle', 0.05); setTimeout(() => tone(1318, 0.16, 'triangle', 0.05), 70); },
  cat: () => tone(740, 0.22, 'sine', 0.05, 260),
  lock: () => tone(392, 0.12, 'square', 0.025),
  door: () => { tone(523, 0.14, 'triangle', 0.05); setTimeout(() => tone(784, 0.2, 'triangle', 0.05), 110); },
  crush: () => tone(140, 0.25, 'square', 0.05, -80),
};

// ---------- physics: one gravity, four downs ----------
function solids() {
  const c = CHAMBERS[S.chamber];
  const list = c.plats.map(([fx, fy, fw, fh]) => ({
    x: roomX(fx), y: roomY(fy), w: fw * RW, h: Math.max(14, fh * RH), plat: true }));
  for (const f of furn) if (f.settled) list.push(f);
  return list;
}
function overlap(a, b) {
  return Math.abs(a.x - b.x) * 2 < a.w + b.w && Math.abs(a.y - b.y) * 2 < a.h + b.h;
}
function flipGravity(dir, fromDecision) {
  if (!P || P.grav === dir || S.mode !== 'play') return;
  const oldAxis = (P.grav === 'left' || P.grav === 'right') ? 'h' : 'v';
  const newAxis = (dir === 'left' || dir === 'right') ? 'h' : 'v';
  P.grav = dir; chamberState.flips++; S.flipsTotal++;
  const anchored = S.keys['q'] && S.chamber >= 2;      // Anchor Boots
  if (oldAxis !== newAxis) { const t = P.w; P.w = P.h; P.h = t; }
  if (!anchored) { P.vx = DIRS[dir].x * 60; P.vy = DIRS[dir].y * 60; }
  P.grounded = false; P.squash = -0.35;
  for (const f of furn) {
    if (oldAxis !== newAxis) { const t = f.w; f.w = f.h; f.h = t; }
    f.settled = false; f.vx = DIRS[dir].x * 40; f.vy = DIRS[dir].y * 40;
    f.targetAngle = angleFor(dir) === Math.PI ? Math.PI : -angleFor(dir);
    f.x = clamp(f.x, RX + f.w / 2, RX + RW - f.w / 2);
    f.y = clamp(f.y, RY + f.h / 2, RY + RH - f.h / 2);
  }
  for (const it of items) if (!it.got) {
    it.vx = DIRS[dir].x * 90; it.vy = DIRS[dir].y * 90;
    if (it.kind === 'key' && S.chamber >= 5) {          // Brass Magnet
      it.vx += clamp(P.x - it.x, -160, 160); it.vy += clamp(P.y - it.y, -160, 160);
    }
  }
  S.shake = Math.max(S.shake, 7); S.flash = 0.5; sfx.flip();
  floater(RX + RW / 2, RY + 44, 'GRAVITY ' + DIRS[dir].arrow + '  ' + DIRS[dir].label, '#7df0d4', true);
  burst(P.x, P.y, 16, '#ffd873', 90);
  if (anchored) floater(P.x, P.y - 46, 'ANCHORED!', '#9fd8ff');
  if (fromDecision) chamberState.decisionDone = true;
}
function doorRect() {
  const c = CHAMBERS[S.chamber], [wall, along] = c.door;
  const dw = 74, dh = 108;
  if (wall === 'up') return { x: roomX(along), y: RY + dh / 2 - 6, w: dw, h: dh, wall };
  if (wall === 'down') return { x: roomX(along), y: RY + RH - dh / 2 + 6, w: dw, h: dh, wall };
  if (wall === 'left') return { x: RX + dh / 2 - 6, y: roomY(along), w: dh, h: dw, wall };
  return { x: RX + RW - dh / 2 + 6, y: roomY(along), w: dh, h: dw, wall };
}
function locks() {
  const c = CHAMBERS[S.chamber];
  return [
    { name: 'BRASS KEY', open: !c.key || chamberState.hasKey },
    { name: 'KEYPAD ' + (chamberState.hasClue ? c.code.split('').join('·') : '?·?·?'),
      open: chamberState.codeDone },
    { name: 'GRAVITY SEAL', open: P && P.grav === c.door[0] },
  ];
}
function tryDoor() {
  const d = doorRect();
  if (Math.abs(P.x - d.x) > 86 || Math.abs(P.y - d.y) > 86) return;
  const lk = locks();
  if (!lk[1].open) { S.keypad = { entry: '' }; say('A brass keypad. The portrait hides the code in plain sight.'); return; }
  if (!lk[0].open) { say('Locked. The brass key is still in this room somewhere.'); sfx.lock(); return; }
  if (!lk[2].open) { say('The gravity seal only opens while you stand on the door wall. Flip!'); sfx.lock(); return; }
  chamberCleared();
}
function chamberCleared() {
  const c = CHAMBERS[S.chamber];
  const underPar = chamberState.flips <= c.par;
  let gained = 4000 + Math.max(0, (c.par + 3 - chamberState.flips)) * 700;
  if (underPar) { gained += 1500; S.medals++; }
  if (chamberState.crushed === 0) { gained += 800; S.medals++; }
  if (chamberState.catSaved) gained += 1200;
  S.score += gained; sfx.door();
  burst(P.x, P.y, 42, '#7df0d4', 200);
  floater(P.x, P.y - 60, '+' + gained.toLocaleString() + '  CHAMBER CLEAR!', '#7df0d4', true);
  if (S.chamber >= 8) { S.mode = 'win'; S.score += Math.floor(S.towerTime) * 10;
    if (S.score > S.best) { S.best = S.score; localStorage.setItem('ceilingward-best', S.best); } return; }
  const next = S.chamber + 1;
  loadChamber(next, true);
  if (next === 2 || next === 5 || next === 7)
    say('New tool: ' + TOOLS[next === 2 ? 0 : next === 5 ? 1 : 2] + '! ' + S.message);
}
function crushReset() {
  chamberState.crushed++; S.shake = 12; sfx.crush();
  floater(P.x, P.y - 50, 'CRUSHED! The sofa is not a floor, love.', '#ff9a7a', true);
  burst(P.x, P.y, 26, '#ff9a7a', 160);
  const c = CHAMBERS[S.chamber];
  P.x = roomX(c.start[0]); P.y = roomY(c.start[1]); P.vx = 0; P.vy = 0;
  if (P.grav !== c.grav) { const horiz = c.grav === 'left' || c.grav === 'right';
    P.grav = c.grav; P.w = horiz ? 54 : 34; P.h = horiz ? 34 : 54; }
}
function update(dt) {
  S.t += dt;
  if (S.msgT > 0) S.msgT -= dt;
  S.shake = Math.max(0, S.shake - dt * 26);
  S.flash = Math.max(0, S.flash - dt * 1.8);
  for (const f of S.floaters) { f.life -= dt; f.y -= dt * 34; }
  S.floaters = S.floaters.filter(f => f.life > 0);
  for (const p of S.particles) { p.life -= dt; p.x += p.vx * dt; p.y += p.vy * dt;
    p.vx *= 0.96; p.vy *= 0.96; }
  S.particles = S.particles.filter(p => p.life > 0);
  if (S.mode !== 'play' || S.shot) return;
  S.towerTime -= dt;
  if (S.towerTime <= 0) { S.towerTime = 0; S.mode = 'lose'; return; }
  const c = CHAMBERS[S.chamber], g = DIRS[P.grav];
  // decision moment: the tower chooses if you do not
  if (c.decision && !chamberState.decisionDone && !S.decision &&
      chamberState.hasKey && !S.keypad)
    S.decision = { t: 6, opts: c.decision };
  if (S.decision) {
    S.decision.t -= dt;
    if (S.decision.t <= 0) { const d = S.decision.opts[0][0]; S.decision = null;
      say('Too slow — the tower flipped for you!'); flipGravity(d, true); }
  }
  // player movement: A/D along the surface, Space against gravity
  const horiz = P.grav === 'left' || P.grav === 'right';
  let move = 0;
  if (S.keys['a']) move -= 1;
  if (S.keys['d']) move += 1;
  if (move) P.face = move * (P.grav === 'up' || P.grav === 'left' ? -1 : 1);
  const SPEED = 272, GRAV = 1850;
  if (horiz) { P.vy = move * SPEED * (P.grav === 'right' ? 1 : -1) * (move ? 1 : 0) || P.vy * 0.8;
               if (!move) P.vy *= 0.75; }
  else { P.vx = move ? move * SPEED * (P.grav === 'up' ? -1 : 1) : P.vx * 0.75; }
  P.vx += g.x * GRAV * dt; P.vy += g.y * GRAV * dt;
  P.vx = clamp(P.vx, -980, 980); P.vy = clamp(P.vy, -980, 980);
  if (S.keys[' '] && P.grounded) {
    P.vx += -g.x * 760; P.vy += -g.y * 760; P.grounded = false; P.squash = -0.3;
    burst(P.x - g.x * 20, P.y - g.y * 20, 8, '#e8dcc0', 70);
  }
  P.walk += (move && P.grounded) ? dt * 11 : 0;
  P.squash = lerp(P.squash, 0, dt * 9);
  P.angle += (angleFor(P.grav) - P.angle) * Math.min(1, dt * 7);
  // integrate + collide, axis by axis
  const wasGrounded = P.grounded, fallSpeed = Math.abs(P.vx * g.x + P.vy * g.y);
  P.x += P.vx * dt; P.y += P.vy * dt; P.grounded = false;
  if (P.x < RX + P.w / 2) { P.x = RX + P.w / 2; if (g.x < 0) land(); P.vx = Math.max(0, P.vx); }
  if (P.x > RX + RW - P.w / 2) { P.x = RX + RW - P.w / 2; if (g.x > 0) land(); P.vx = Math.min(0, P.vx); }
  if (P.y < RY + P.h / 2) { P.y = RY + P.h / 2; if (g.y < 0) land(); P.vy = Math.max(0, P.vy); }
  if (P.y > RY + RH - P.h / 2) { P.y = RY + RH - P.h / 2; if (g.y > 0) land(); P.vy = Math.min(0, P.vy); }
  function land() { if (!wasGrounded && fallSpeed > 260) { P.squash = 0.38;
      burst(P.x, P.y + g.y * 24, 10, '#e8dcc0', 80); sfx.thud(); } P.grounded = true; }
  for (const s of solids()) if (overlap(P, s)) {
    const dx = P.x - s.x, dy = P.y - s.y;
    const px = (P.w + s.w) / 2 - Math.abs(dx), py = (P.h + s.h) / 2 - Math.abs(dy);
    if (px < py) { P.x += dx > 0 ? px : -px; if (Math.sign(dx) === -g.x) land(); P.vx = 0; }
    else { P.y += dy > 0 ? py : -py; if (Math.sign(dy) === -g.y) land(); P.vy = 0; }
  }
  P.trail.unshift({ x: P.x, y: P.y, a: P.angle });
  if (P.trail.length > 9) P.trail.pop();
  // furniture falls, lands, becomes floor — or a hazard
  const slow = S.keys['f'] && S.chamber >= 7 ? 0.32 : 1;   // Slow Bell
  for (const f of furn) {
    f.angle += (f.targetAngle - f.angle) * Math.min(1, dt * 3.2);
    f.wobble = Math.max(0, f.wobble - dt * 3);
    if (f.settled) continue;
    f.vx += g.x * 1500 * slow * dt; f.vy += g.y * 1500 * slow * dt;
    f.x += f.vx * dt; f.y += f.vy * dt;
    let hit = false;
    if (f.x < RX + f.w / 2) { f.x = RX + f.w / 2; hit = g.x < 0; }
    if (f.x > RX + RW - f.w / 2) { f.x = RX + RW - f.w / 2; hit = g.x > 0; }
    if (f.y < RY + f.h / 2) { f.y = RY + f.h / 2; hit = g.y < 0; }
    if (f.y > RY + RH - f.h / 2) { f.y = RY + RH - f.h / 2; hit = g.y > 0; }
    for (const s of solids()) if (s !== f && overlap(f, s)) {
      const dx = f.x - s.x, dy = f.y - s.y;
      const px = (f.w + s.w) / 2 - Math.abs(dx), py = (f.h + s.h) / 2 - Math.abs(dy);
      if (px < py) f.x += dx > 0 ? px : -px; else f.y += dy > 0 ? py : -py;
      if ((g.x && Math.sign(dx) === -g.x) || (g.y && Math.sign(dy) === -g.y)) hit = true;
    }
    if (overlap(f, P) && Math.abs(f.vx * g.x + f.vy * g.y) > 330) { crushReset(); return; }
    if (hit) { f.settled = true; f.vx = 0; f.vy = 0; f.wobble = 1; S.shake = Math.max(S.shake, 4);
      sfx.thud(); burst(f.x + g.x * f.w / 2, f.y + g.y * f.h / 2, 14, '#d8c8a8', 100);
      floater(f.x, f.y - f.h / 2 - 14, 'THUD!', '#e8dcc0'); }
  }
  // items slide and settle on surfaces
  for (const it of items) {
    if (it.got) continue;
    it.vx += g.x * 900 * dt; it.vy += g.y * 900 * dt;
    it.vx *= 0.94; it.vy *= 0.94;
    it.x = clamp(it.x + it.vx * dt, RX + 24, RX + RW - 24);
    it.y = clamp(it.y + it.vy * dt, RY + 24, RY + RH - 24);
    if (Math.hypot(P.x - it.x, P.y - it.y) < 52) {
      it.got = true;
      if (it.kind === 'key') { chamberState.hasKey = true; S.score += 600; sfx.key();
        floater(it.x, it.y - 34, '+ BRASS KEY', '#ffd873', true); burst(it.x, it.y, 18, '#ffd873', 120); }
      else { chamberState.catSaved = true; S.cats++; S.medals++; S.score += 900; sfx.cat();
        floater(it.x, it.y - 34, 'CAT SAVED! ' + S.cats + '/3  “Mrrp.”', '#ffb3d9', true);
        burst(it.x, it.y, 18, '#ffb3d9', 110); }
    }
  }
  // the clue: read the portrait up close
  const clue = { x: roomX(0.405), y: roomY(0.335) };
  if (!chamberState.hasClue && Math.hypot(P.x - clue.x, P.y - clue.y) < 150) {
    chamberState.hasClue = true; S.score += 300; sfx.lock();
    floater(clue.x, clue.y - 66, 'CLUE IN PLAIN SIGHT: ' + c.code.split('').join(' · '), '#9fd8ff', true);
  }
  chamberState.goals = [chamberState.hasKey, chamberState.hasClue,
                        chamberState.codeDone, P.grav === c.door[0]];
}

// ---------- painting helpers ----------
function rr(x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r); ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
}
function grad(x, y, w, h, stops, vertical = true) {
  const g = vertical ? ctx.createLinearGradient(x, y, x, y + h)
                     : ctx.createLinearGradient(x, y, x + w, y);
  for (const [o, c] of stops) g.addColorStop(o, c);
  return g;
}
function text(str, x, y, size, color, align = 'left', weight = 700, font = 'Georgia, serif') {
  ctx.font = weight + ' ' + size + 'px ' + font;
  ctx.textAlign = align; ctx.textBaseline = 'middle'; ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}
// pre-rendered grain so every surface feels painted, not flat
const grain = document.createElement('canvas'); grain.width = grain.height = 256;
{
  const gc = grain.getContext('2d'), img = gc.createImageData(256, 256);
  for (let i = 0; i < img.data.length; i += 4) {
    const v = 118 + Math.floor(rnd() * 90);
    img.data[i] = img.data[i + 1] = img.data[i + 2] = v; img.data[i + 3] = 255;
  }
  gc.putImageData(img, 0, 0);
}
function paintGrain(x, y, w, h, alpha) {
  ctx.save(); ctx.globalAlpha = alpha; ctx.globalCompositeOperation = 'overlay';
  const pat = ctx.createPattern(grain, 'repeat');
  ctx.fillStyle = pat; ctx.fillRect(x, y, w, h); ctx.restore();
}
const BOOK_COLORS = ['#c94f3d', '#e08a3c', '#3f7d6b', '#3a5a8c', '#7a4a8c', '#c9a13d', '#8c3a4a', '#4a8c5a'];

function drawWindow(x, y, w, h, t, flip) {
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0);
  ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.clip();
  ctx.fillStyle = grad(x, y, w, h, [[0, '#f7c873'], [.42, '#f0915a'], [.72, '#c65d63'], [1, '#6b4468']]);
  ctx.fillRect(x, y, w, h);
  // sun + halo, drifting cloud bands (parallax layer 1)
  const sx = x + w * (flip ? .62 : .42), sy = y + h * .40;
  const halo = ctx.createRadialGradient(sx, sy, 4, sx, sy, w * .62);
  halo.addColorStop(0, 'rgba(255,236,170,.95)'); halo.addColorStop(.35, 'rgba(255,190,110,.45)');
  halo.addColorStop(1, 'rgba(255,170,90,0)');
  ctx.fillStyle = halo; ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#fff0bc'; ctx.beginPath(); ctx.arc(sx, sy, w * .17, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,170,.55)';
  for (let i = 0; i < 3; i++) {
    const cy = y + h * (.16 + i * .17), cx = x + ((t * (6 + i * 4) + i * 90) % (w + 130)) - 65;
    ctx.beginPath(); ctx.ellipse(cx, cy, 52, 10, 0, 0, 7);
    ctx.ellipse(cx + 34, cy + 5, 38, 8, 0, 0, 7); ctx.fill();
  }
  // birds
  ctx.strokeStyle = 'rgba(60,32,52,.8)'; ctx.lineWidth = 2.2; ctx.lineCap = 'round';
  for (let i = 0; i < 4; i++) {
    const bx = x + w * (.2 + i * .18) + Math.sin(t * .7 + i * 2) * 7;
    const by = y + h * (.14 + (i % 2) * .09) + Math.cos(t * 1.3 + i) * 4;
    const flap = Math.sin(t * 6 + i * 1.7) * 4;
    ctx.beginPath(); ctx.moveTo(bx - 9, by + flap); ctx.quadraticCurveTo(bx - 3, by - 4, bx, by);
    ctx.quadraticCurveTo(bx + 3, by - 4, bx + 9, by + flap); ctx.stroke();
  }
  // canyon strata (parallax layer 2)
  const layers = [['#8c4a5e', .62], ['#6e3a52', .74], ['#4e2c46', .87]];
  layers.forEach(([col, base], li) => {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(x, y + h);
    for (let i = 0; i <= 6; i++)
      ctx.lineTo(x + w * i / 6, y + h * base - Math.abs(Math.sin(i * 1.9 + li * 2.4)) * h * .13);
    ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill();
  });
  ctx.restore();
  // frame + mullions + warm rim
  ctx.strokeStyle = '#2c1c26'; ctx.lineWidth = 9;
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + w / 2);
  ctx.arc(x + w / 2, y + w / 2, w / 2, Math.PI, 0); ctx.lineTo(x + w, y + h); ctx.stroke();
  ctx.strokeStyle = 'rgba(44,28,38,.85)'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 4); ctx.lineTo(x + w / 2, y + h);
  ctx.moveTo(x + 3, y + h * .46); ctx.lineTo(x + w - 3, y + h * .46);
  ctx.moveTo(x + 3, y + h * .74); ctx.lineTo(x + w - 3, y + h * .74); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,196,120,.5)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.arc(x + w / 2, y + w / 2, w / 2 + 6, Math.PI * 1.05, Math.PI * 1.75); ctx.stroke();
}
function drawBookshelf(x, y, w, h, t) {
  ctx.fillStyle = grad(x, y, w, h, [[0, '#4a2e22'], [1, '#2e1c16']]);
  rr(x, y, w, h, 6); ctx.fill();
  ctx.strokeStyle = '#1c110c'; ctx.lineWidth = 3; ctx.stroke();
  const rows = 4;
  for (let r = 0; r < rows; r++) {
    const sy = y + 12 + r * (h - 20) / rows, sh = (h - 20) / rows;
    let bx = x + 8;
    seed = 100 + r * 37;
    while (bx < x + w - 16) {
      const bw = 8 + rnd() * 9, bh = sh - 14 - rnd() * 12;
      ctx.fillStyle = BOOK_COLORS[Math.floor(rnd() * BOOK_COLORS.length)];
      const lean = rnd() > .88 ? .16 : 0;
      ctx.save(); ctx.translate(bx + bw / 2, sy + sh - 8); ctx.rotate(lean);
      rr(-bw / 2, -bh, bw, bh, 2); ctx.fill();
      ctx.fillStyle = 'rgba(255,230,180,.55)'; ctx.fillRect(-bw / 2 + 2, -bh + 6, bw - 4, 2.4);
      ctx.fillRect(-bw / 2 + 2, -12, bw - 4, 2.4); ctx.restore();
      bx += bw + 2.5;
    }
    ctx.fillStyle = '#5d3a28'; ctx.fillRect(x + 4, sy + sh - 8, w - 8, 6);
    ctx.fillStyle = 'rgba(255,200,140,.28)'; ctx.fillRect(x + 4, sy + sh - 8, w - 8, 2);
  }
}
function drawPortrait(x, y, w, h, code, tilt) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(tilt);
  ctx.fillStyle = grad(-w / 2, -h / 2, w, h, [[0, '#a87c2e'], [.5, '#d9b45c'], [1, '#8a6424']]);
  rr(-w / 2, -h / 2, w, h, 5); ctx.fill();
  ctx.fillStyle = grad(-w / 2, -h / 2, w, h, [[0, '#39506e'], [1, '#1d2c44']]);
  rr(-w / 2 + 9, -h / 2 + 9, w - 18, h - 18, 3); ctx.fill();
  // the old keeper, painted simply but with intent
  ctx.fillStyle = '#7a2e35'; ctx.beginPath();
  ctx.moveTo(-w * .30, h / 2 - 9); ctx.quadraticCurveTo(0, -h * .02, w * .30, h / 2 - 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#e8b48c'; ctx.beginPath(); ctx.arc(0, -h * .16, w * .20, 0, 7); ctx.fill();
  ctx.fillStyle = '#2c2c34'; ctx.beginPath(); ctx.arc(0, -h * .23, w * .205, Math.PI, 0); ctx.fill();
  ctx.fillRect(-w * .205, -h * .23, w * .41, 7);
  ctx.fillStyle = '#f2e3c2'; ctx.beginPath();
  ctx.moveTo(-9, h * .10); ctx.lineTo(9, h * .10); ctx.lineTo(0, h * .30); ctx.closePath(); ctx.fill();
  // the clue, hidden in plain sight: three brass stars over the frame
  ctx.fillStyle = '#ffd873'; ctx.strokeStyle = 'rgba(60,40,10,.6)'; ctx.lineWidth = 1;
  code.split('').forEach((d, i) => {
    const sx = (i - 1) * w * .30, sy = -h / 2 + 24;
    ctx.beginPath();
    for (let k = 0; k < 10; k++) {
      const a = -Math.PI / 2 + k * Math.PI / 5, rad = k % 2 ? 6 : 13;
      ctx[k ? 'lineTo' : 'moveTo'](sx + Math.cos(a) * rad, sy + Math.sin(a) * rad);
    }
    ctx.closePath(); ctx.fill(); ctx.stroke();
    text(d, sx, sy + 1, 13, '#4a2e10', 'center', 900);
  });
  ctx.restore();
}
function drawChandelier(x, y, t) {
  const sway = Math.sin(t * 1.15) * .14 + (P ? angleFor(P.grav) * .12 : 0);
  ctx.save(); ctx.translate(x, RY); ctx.rotate(sway);
  ctx.strokeStyle = '#241820'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, y - RY); ctx.stroke();
  ctx.strokeStyle = '#8a6424'; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(0, y - RY + 8, 54, .15 * Math.PI, .85 * Math.PI); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    const cx = i * 27, cy = y - RY + 26 - Math.abs(i) * -6 + (Math.abs(i) === 2 ? -16 : Math.abs(i) === 1 ? -6 : 0);
    ctx.fillStyle = '#f2e3c2'; rr(cx - 4, cy - 22, 8, 24, 3); ctx.fill();
    const fl = 1 + Math.sin(t * 9 + i * 2.3) * .22;
    const fg = ctx.createRadialGradient(cx, cy - 30, 1, cx, cy - 30, 17 * fl);
    fg.addColorStop(0, 'rgba(255,240,190,.98)'); fg.addColorStop(.4, 'rgba(255,180,90,.55)');
    fg.addColorStop(1, 'rgba(255,150,70,0)');
    ctx.fillStyle = fg; ctx.beginPath(); ctx.arc(cx, cy - 30, 17 * fl, 0, 7); ctx.fill();
    ctx.fillStyle = '#ffdf9a'; ctx.beginPath();
    ctx.ellipse(cx, cy - 29, 3.4, 6.5 * fl, 0, 0, 7); ctx.fill();
  }
  ctx.restore();
}
function drawPlant(x, y, s, t) {
  ctx.save(); ctx.translate(x, y); ctx.scale(s, s);
  ctx.fillStyle = '#a8542e'; ctx.beginPath();
  ctx.moveTo(-17, 0); ctx.lineTo(17, 0); ctx.lineTo(12, 30); ctx.lineTo(-12, 30); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c96a3a'; ctx.fillRect(-19, -7, 38, 9);
  for (let i = 0; i < 9; i++) {
    const a = -Math.PI / 2 + (i - 4) * .34 + Math.sin(t * 1.6 + i) * .05;
    const len = 34 + (i % 3) * 12;
    ctx.strokeStyle = i % 2 ? '#2e7d5b' : '#3fa06e'; ctx.lineWidth = 5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(0, -6);
    ctx.quadraticCurveTo(Math.cos(a) * len * .6, -6 + Math.sin(a) * len * .7,
                         Math.cos(a) * len, -6 + Math.sin(a) * len); ctx.stroke();
    ctx.fillStyle = i % 2 ? '#35a06e' : '#4cbb82';
    ctx.beginPath(); ctx.ellipse(Math.cos(a) * len, -6 + Math.sin(a) * len, 9, 5, a, 0, 7); ctx.fill();
  }
  ctx.restore();
}

function drawSofa(f, t) {
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.angle);
  const wob = 1 + Math.sin(f.wobble * 18) * .05 * f.wobble;
  ctx.scale(wob, 2 - wob > 1.1 ? 1 : 1 / wob);
  const w = 150, h = 62;
  ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.beginPath();
  ctx.ellipse(0, h / 2 + 8, w * .52, 10, 0, 0, 7); ctx.fill();
  // back with tufted buttons
  ctx.fillStyle = grad(-w / 2, -h / 2, w, h, [[0, '#2a7d8c'], [.55, '#1f6474'], [1, '#174e5c']]);
  rr(-w / 2, -h / 2, w, h * .78, 17); ctx.fill();
  ctx.fillStyle = 'rgba(255,220,170,.20)'; rr(-w / 2 + 5, -h / 2 + 4, w - 10, 13, 8); ctx.fill();
  ctx.fillStyle = 'rgba(10,40,50,.55)';
  for (let i = 0; i < 5; i++) for (let j = 0; j < 2; j++) {
    ctx.beginPath(); ctx.arc(-w / 2 + 26 + i * 25, -h / 2 + 19 + j * 17, 3.2, 0, 7); ctx.fill();
  }
  // seat cushions, one amber throw pillow
  ctx.fillStyle = grad(-w / 2, 0, w, h / 2, [[0, '#35919f'], [1, '#226b7a']]);
  rr(-w / 2 + 13, 2, w / 2 - 17, h / 2 - 8, 10); ctx.fill();
  rr(4, 2, w / 2 - 17, h / 2 - 8, 10); ctx.fill();
  ctx.save(); ctx.translate(34, -8); ctx.rotate(-.22 + Math.sin(t * 2) * .02);
  ctx.fillStyle = grad(-19, -19, 38, 38, [[0, '#f2a541'], [1, '#d97e26']]);
  rr(-19, -19, 38, 38, 9); ctx.fill();
  ctx.fillStyle = 'rgba(255,240,210,.5)'; ctx.beginPath(); ctx.arc(0, 0, 4, 0, 7); ctx.fill();
  ctx.restore();
  // rolled arms + wooden feet
  for (const s of [-1, 1]) {
    ctx.fillStyle = grad(s * w / 2 - 15, -h / 2, 30, h, [[0, '#2f8a99'], [1, '#1a5a6a']]);
    rr(s * w / 2 - (s > 0 ? 27 : 3), -h / 2 + 8, 30, h - 12, 14); ctx.fill();
    ctx.fillStyle = '#4a2e1c'; ctx.fillRect(s * (w / 2 - 17) - 4, h / 2 - 4, 8, 10);
  }
  ctx.restore();
}
function drawTable(f, t) {
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.angle);
  ctx.fillStyle = 'rgba(0,0,0,.30)'; ctx.beginPath();
  ctx.ellipse(0, 34, 58, 9, 0, 0, 7); ctx.fill();
  ctx.fillStyle = grad(-52, -26, 104, 16, [[0, '#8a5a34'], [1, '#6b4226']]);
  rr(-52, -26, 104, 15, 5); ctx.fill();
  ctx.fillStyle = 'rgba(255,214,160,.35)'; ctx.fillRect(-50, -26, 100, 3.4);
  ctx.strokeStyle = 'rgba(60,36,18,.5)'; ctx.lineWidth = 1.6;
  for (let i = 0; i < 3; i++) { ctx.beginPath();
    ctx.moveTo(-48, -20 + i * 4.6); ctx.bezierCurveTo(-16, -23 + i * 4.6, 18, -17 + i * 4.6, 48, -20 + i * 4.6); ctx.stroke(); }
  ctx.fillStyle = '#54341e';
  for (const s of [-1, 1]) { ctx.fillRect(s * 44 - 5, -11, 10, 38);
    ctx.fillRect(s * 44 - 8, 23, 16, 6); }
  ctx.fillRect(-44, 8, 88, 6);
  // a teacup and an open book ride the table through every flip
  ctx.fillStyle = '#f2e3c2'; ctx.beginPath(); ctx.ellipse(28, -30, 11, 6, 0, 0, Math.PI); ctx.fill();
  ctx.strokeStyle = '#f2e3c2'; ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(40, -31, 5, -1.2, 1.2); ctx.stroke();
  ctx.save(); ctx.translate(-24, -29); ctx.rotate(-.06);
  ctx.fillStyle = '#8c3a4a'; rr(-17, -4, 34, 8, 2); ctx.fill();
  ctx.fillStyle = '#f7ecd2'; rr(-15, -6, 14, 7, 2); ctx.fill(); rr(1, -6, 14, 7, 2); ctx.fill();
  ctx.strokeStyle = 'rgba(90,70,50,.6)'; ctx.lineWidth = 1;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.moveTo(-13, -4 + i * 2.4); ctx.lineTo(-3, -4 + i * 2.4);
    ctx.moveTo(3, -4 + i * 2.4); ctx.lineTo(13, -4 + i * 2.4); ctx.stroke(); }
  ctx.restore(); ctx.restore();
}
function drawCrate(f) {
  ctx.save(); ctx.translate(f.x, f.y); ctx.rotate(f.angle);
  ctx.fillStyle = grad(-28, -28, 56, 56, [[0, '#9a6c3c'], [1, '#75502a']]);
  rr(-28, -28, 56, 56, 4); ctx.fill();
  ctx.strokeStyle = '#54381c'; ctx.lineWidth = 5; rr(-28, -28, 56, 56, 4); ctx.stroke();
  ctx.lineWidth = 4; ctx.beginPath();
  ctx.moveTo(-28, -28); ctx.lineTo(28, 28); ctx.moveTo(28, -28); ctx.lineTo(-28, 28); ctx.stroke();
  ctx.fillStyle = 'rgba(255,220,170,.25)'; ctx.fillRect(-28, -28, 56, 5);
  ctx.fillStyle = '#3c2812';
  for (const [cx, cy] of [[-22, -22], [22, -22], [-22, 22], [22, 22]]) {
    ctx.beginPath(); ctx.arc(cx, cy, 2.6, 0, 7); ctx.fill(); }
  ctx.restore();
}
function drawKey(x, y, t, scale = 1) {
  ctx.save(); ctx.translate(x, y + Math.sin(t * 2.6) * 4); ctx.rotate(-.6 + Math.sin(t * 1.8) * .14);
  ctx.scale(scale, scale);
  const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 42);
  glow.addColorStop(0, 'rgba(255,216,115,.75)'); glow.addColorStop(1, 'rgba(255,216,115,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 42, 0, 7); ctx.fill();
  ctx.strokeStyle = '#e8b83c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.arc(-15, 0, 11, 0, 7); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-5, 0); ctx.lineTo(30, 0); ctx.stroke();
  ctx.lineWidth = 6; ctx.beginPath();
  ctx.moveTo(20, 0); ctx.lineTo(20, 12); ctx.moveTo(30, 0); ctx.lineTo(30, 15); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,246,200,.85)'; ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(-4, -2.4); ctx.lineTo(29, -2.4); ctx.stroke();
  for (let i = 0; i < 3; i++) {                       // sparkles
    const a = t * 2.4 + i * 2.1, sx = Math.cos(a) * 30, sy = Math.sin(a) * 20;
    ctx.fillStyle = 'rgba(255,240,190,.95)'; ctx.beginPath();
    ctx.moveTo(sx, sy - 6); ctx.lineTo(sx + 2, sy - 2); ctx.lineTo(sx + 6, sy);
    ctx.lineTo(sx + 2, sy + 2); ctx.lineTo(sx, sy + 6); ctx.lineTo(sx - 2, sy + 2);
    ctx.lineTo(sx - 6, sy); ctx.lineTo(sx - 2, sy - 2); ctx.closePath(); ctx.fill();
  }
  ctx.restore();
}
function drawCat(x, y, t, scale = 1) {
  ctx.save(); ctx.translate(x, y); ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(0,0,0,.3)'; ctx.beginPath(); ctx.ellipse(0, 17, 24, 6, 0, 0, 7); ctx.fill();
  // tail, tense and waving
  ctx.strokeStyle = '#23202c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(16, 10);
  ctx.quadraticCurveTo(34, 2 + Math.sin(t * 3.2) * 5, 30, -18 + Math.sin(t * 3.2 + 1) * 6); ctx.stroke();
  ctx.fillStyle = grad(-22, -20, 46, 40, [[0, '#353144'], [1, '#1d1a28']]);
  ctx.beginPath(); ctx.ellipse(0, 4, 23, 16, 0, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-15, -9, 13.5, 0, 7); ctx.fill();          // head
  for (const s of [-1, 1]) {                                          // ears
    ctx.beginPath(); ctx.moveTo(-15 + s * 11, -17); ctx.lineTo(-15 + s * 5, -29);
    ctx.lineTo(-15 + s * 1, -16); ctx.closePath(); ctx.fill();
    ctx.fillStyle = '#c97a8c'; ctx.beginPath();
    ctx.moveTo(-15 + s * 8.4, -18); ctx.lineTo(-15 + s * 5.2, -25); ctx.lineTo(-15 + s * 2.6, -17);
    ctx.closePath(); ctx.fill(); ctx.fillStyle = '#2b2738';
  }
  const blink = (t % 3.4) > 3.22 ? .12 : 1;
  ctx.fillStyle = '#ffd873';
  for (const s of [-1, 1]) { ctx.beginPath();
    ctx.ellipse(-15 + s * 5.6, -10, 3.1, 3.6 * blink, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#14121c';
  for (const s of [-1, 1]) { ctx.beginPath();
    ctx.ellipse(-15 + s * 5.6, -10, 1.1, 2.8 * blink, 0, 0, 7); ctx.fill(); }
  ctx.fillStyle = '#e88ca0'; ctx.beginPath();
  ctx.moveTo(-17.4, -4.6); ctx.lineTo(-12.6, -4.6); ctx.lineTo(-15, -1.6); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,230,220,.75)'; ctx.lineWidth = 1.3;
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { ctx.beginPath();
    ctx.moveTo(-15 + s * 8, -4 + i * 2.6); ctx.lineTo(-15 + s * 20, -6 + i * 3.4); ctx.stroke(); }
  ctx.fillStyle = '#23202c';
  rr(-20, 13, 13, 7, 3.4); ctx.fill(); rr(4, 13, 13, 7, 3.4); ctx.fill();   // paws
  ctx.restore();
}
function drawWren(x, y, angle, t, opts = {}) {
  const face = opts.face || 1, walk = opts.walk || 0, squash = opts.squash || 0;
  const ghost = opts.ghost || 0;
  ctx.save(); ctx.translate(x, y); ctx.rotate(angle);
  if (ghost) ctx.globalAlpha = ghost;
  const sc = opts.scale || 1.16;
  ctx.scale(face * sc * (1 + squash * .45), sc * (1 - squash * .5));
  const bob = Math.abs(Math.sin(walk)) * 3 + Math.sin(t * 2.2) * 1.1;
  ctx.translate(0, -bob);
  // scarf streaming against gravity — drawn first, behind the body
  const g = P ? DIRS[P.grav] : DIRS.down;
  const sway = Math.sin(t * 5.2) * 5;
  ctx.fillStyle = '#e8722a';
  ctx.beginPath(); ctx.moveTo(-4, -34);
  ctx.quadraticCurveTo(-26 - g.x * 8, -30 + sway, -40 - g.x * 14, -16 + sway * 1.6 - g.y * 8);
  ctx.quadraticCurveTo(-24, -18 + sway, -6, -24); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#f28c3c';
  ctx.beginPath(); ctx.moveTo(-4, -32);
  ctx.quadraticCurveTo(-20, -28 + sway * .7, -30, -18 + sway);
  ctx.quadraticCurveTo(-18, -20 + sway * .5, -6, -25); ctx.closePath(); ctx.fill();
  // legs with walking swing + keeper boots
  const swing = Math.sin(walk) * 13;
  for (const [s, ph] of [[-1, swing], [1, -swing]]) {
    ctx.strokeStyle = '#33415e'; ctx.lineWidth = 8.5; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(s * 6, 8); ctx.lineTo(s * 6 + ph * .55, 24); ctx.stroke();
    ctx.fillStyle = '#4a2e1c';
    rr(s * 6 + ph * .55 - 4, 22, 15, 7.5, 3); ctx.fill();
    ctx.fillStyle = '#c9a13d'; ctx.fillRect(s * 6 + ph * .55 - 4, 22, 15, 2.4);
  }
  // coat: deep red with brass buttons and a belt of keys
  ctx.fillStyle = grad(-17, -36, 36, 50, [[0, '#c0392f'], [.6, '#a02c26'], [1, '#7e211e']]);
  ctx.beginPath(); ctx.moveTo(-15, 14); ctx.quadraticCurveTo(-18, -22, -9, -35);
  ctx.lineTo(11, -35); ctx.quadraticCurveTo(18, -20, 15, 14);
  ctx.quadraticCurveTo(0, 19, -15, 14); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(255,205,160,.30)';
  ctx.beginPath(); ctx.moveTo(-9, -35); ctx.lineTo(-2, -35); ctx.lineTo(-6, 14); ctx.lineTo(-13, 13);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#5d3a1c'; ctx.fillRect(-15.5, 2, 31, 7);
  ctx.fillStyle = '#e8b83c'; rr(-5, 3, 10, 5, 2); ctx.fill();
  for (let i = 0; i < 3; i++) { ctx.fillStyle = '#ffd873';
    ctx.beginPath(); ctx.arc(5.5, -27 + i * 10, 2.5, 0, 7); ctx.fill(); }
  // arm reaching toward the flip
  const reach = opts.reach ? -14 : Math.sin(walk) * 7;
  ctx.strokeStyle = '#a02c26'; ctx.lineWidth = 8; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(9, -28); ctx.quadraticCurveTo(20, -20 + reach * .4, 23, -8 + reach); ctx.stroke();
  ctx.strokeStyle = '#8c2622';
  ctx.beginPath(); ctx.moveTo(-10, -28); ctx.quadraticCurveTo(-19, -16, -17, -4 - reach * .5); ctx.stroke();
  ctx.fillStyle = '#e8b48c';
  ctx.beginPath(); ctx.arc(23, -8 + reach, 4.6, 0, 7); ctx.fill();
  ctx.beginPath(); ctx.arc(-17, -4 - reach * .5, 4.6, 0, 7); ctx.fill();
  // head: hair bun, goggles pushed up, determined face
  ctx.fillStyle = '#eebd94'; ctx.beginPath(); ctx.arc(1, -46, 13.5, 0, 7); ctx.fill();
  ctx.fillStyle = 'rgba(220,140,100,.45)';
  ctx.beginPath(); ctx.arc(9, -41, 4, 0, 7); ctx.fill();                    // cheek
  ctx.fillStyle = '#3a2430';
  ctx.beginPath(); ctx.arc(-2, -52, 13, Math.PI * .92, Math.PI * 2.02); ctx.fill();
  ctx.beginPath(); ctx.arc(-13, -58, 7, 0, 7); ctx.fill();                 // bun
  ctx.fillStyle = '#e8722a'; ctx.beginPath(); ctx.arc(-13, -58, 3, 0, 7); ctx.fill();
  // goggles on the forehead
  ctx.strokeStyle = '#6b4226'; ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(-12, -52); ctx.lineTo(14, -54); ctx.stroke();
  for (const gx of [-4, 8]) {
    ctx.fillStyle = '#2c4a5e'; ctx.beginPath(); ctx.arc(gx, -54, 6.4, 0, 7); ctx.fill();
    ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.fillStyle = 'rgba(160,225,240,.85)';
    ctx.beginPath(); ctx.ellipse(gx - 2, -56.4, 2.6, 1.6, -.6, 0, 7); ctx.fill();
  }
  const blink = (t % 3.1) > 2.95 ? .15 : 1;
  ctx.fillStyle = '#241820';
  ctx.beginPath(); ctx.ellipse(8.5, -45, 2.1, 2.7 * blink, 0, 0, 7); ctx.fill();
  ctx.strokeStyle = '#241820'; ctx.lineWidth = 2; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(4.5, -50.5); ctx.lineTo(12, -49); ctx.stroke();  // brow
  ctx.beginPath(); ctx.arc(8, -38.5, 3.6, .25, Math.PI * .72); ctx.stroke();  // grin
  // scarf knot
  ctx.fillStyle = '#f28c3c'; rr(-9, -38, 19, 8, 4); ctx.fill();
  ctx.fillStyle = '#d9621e'; rr(-9, -33.5, 19, 3, 1.5); ctx.fill();
  ctx.restore();
}

function drawDoor(t) {
  const d = doorRect(), c = CHAMBERS[S.chamber], lk = locks();
  const open = lk.every(l => l.open);
  ctx.save(); ctx.translate(d.x, d.y);
  const rot = { up: Math.PI, down: 0, left: Math.PI / 2, right: -Math.PI / 2 }[d.wall];
  ctx.rotate(rot);
  // breathing teal glow: the way out, always findable
  const pulse = .65 + Math.sin(t * 2.6) * .35;
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 128);
  glow.addColorStop(0, 'rgba(64,224,196,' + (.34 * pulse) + ')');
  glow.addColorStop(1, 'rgba(64,224,196,0)');
  ctx.fillStyle = glow; ctx.beginPath(); ctx.arc(0, 0, 128, 0, 7); ctx.fill();
  for (let i = 0; i < 6; i++) {                       // rising motes
    const mx = Math.sin(i * 2.4 + t * .8) * 34, my = 44 - ((t * 26 + i * 23) % 96);
    ctx.fillStyle = 'rgba(140,245,220,.8)';
    ctx.beginPath(); ctx.arc(mx, my, 2.2, 0, 7); ctx.fill();
  }
  // stone arch + teal door with planks and brass bands
  ctx.fillStyle = grad(-52, -66, 104, 132, [[0, '#5a4a63'], [1, '#3c3049']]);
  ctx.beginPath(); ctx.moveTo(-52, 62); ctx.lineTo(-52, -22);
  ctx.arc(0, -22, 52, Math.PI, 0); ctx.lineTo(52, 62); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(255,214,160,.35)'; ctx.lineWidth = 2.4; ctx.stroke();
  ctx.fillStyle = grad(-40, -58, 80, 120, [[0, open ? '#2fae9c' : '#1f7d74'], [1, '#14524e']]);
  ctx.beginPath(); ctx.moveTo(-40, 62); ctx.lineTo(-40, -20);
  ctx.arc(0, -20, 40, Math.PI, 0); ctx.lineTo(40, 62); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(8,40,38,.65)'; ctx.lineWidth = 2.4;
  for (const px of [-20, 0, 20]) { ctx.beginPath(); ctx.moveTo(px, -52); ctx.lineTo(px, 62); ctx.stroke(); }
  ctx.fillStyle = '#8a6424';
  for (const by of [-34, 6, 44]) { ctx.fillRect(-40, by, 80, 8);
    ctx.fillStyle = '#e8c86a';
    for (const bx of [-32, -11, 11, 32]) { ctx.beginPath(); ctx.arc(bx, by + 4, 2.6, 0, 7); ctx.fill(); }
    ctx.fillStyle = '#8a6424'; }
  // three locks in a row — key, keypad, gravity seal
  lk.forEach((l, i) => {
    const lx = (i - 1) * 27, ly = -12;
    ctx.fillStyle = l.open ? '#2fae6e' : '#c0392f';
    ctx.beginPath(); ctx.arc(lx, ly, 11.5, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8c86a'; ctx.lineWidth = 2.6; ctx.stroke();
    ctx.strokeStyle = '#fff4dc'; ctx.lineWidth = 2.8; ctx.lineCap = 'round';
    if (l.open) { ctx.beginPath(); ctx.moveTo(lx - 5.5, ly); ctx.lineTo(lx - 1.5, ly + 4.5);
      ctx.lineTo(lx + 6, ly - 4.5); ctx.stroke(); }
    else { ctx.strokeRect(lx - 4.6, ly - 1, 9.2, 7.4);
      ctx.beginPath(); ctx.arc(lx, ly - 1, 4.2, Math.PI, 0); ctx.stroke(); }
  });
  // brass keypad beside the locks
  ctx.fillStyle = '#2c2434'; rr(16, 16, 30, 40, 4); ctx.fill();
  ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 2; ctx.stroke();
  for (let r = 0; r < 3; r++) for (let col = 0; col < 3; col++) {
    const lit = chamberState.codeDone && (r * 3 + col) < 3;
    ctx.fillStyle = lit ? '#7df0d4' : '#574a68';
    ctx.beginPath(); ctx.arc(23.5 + col * 8, 25 + r * 9, 3, 0, 7); ctx.fill();
  }
  text(chamberState.codeDone ? 'OPEN' : (chamberState.hasClue ? c.code : '···'),
       31, 51, 9.5, chamberState.codeDone ? '#7df0d4' : '#ffd873', 'center', 900, 'monospace');
  ctx.restore();
  // EXIT sign always upright, just inside the room from the door
  const sx = clamp(d.x + (d.wall === 'left' ? 96 : d.wall === 'right' ? -96 : 0), RX + 52, RX + RW - 52);
  const sy = clamp(d.y + (d.wall === 'up' ? 92 : d.wall === 'down' ? -92 : 0), RY + 24, RY + RH - 24);
  ctx.fillStyle = '#0f2e2a'; rr(sx - 52, sy - 17, 104, 34, 8); ctx.fill();
  ctx.strokeStyle = '#40e0c4'; ctx.lineWidth = 2.8; ctx.stroke();
  text('EXIT ' + DIRS[d.wall].arrow, sx, sy + 1, 20, '#7df0d4', 'center', 900);
  return d;
}
function drawRoom(t) {
  const c = CHAMBERS[S.chamber];
  const tilt = (S.chamber + 1) * 0.0016;              // the tower leans more each chamber
  ctx.save();
  ctx.translate(RX + RW / 2, RY + RH / 2); ctx.rotate(tilt);
  ctx.translate(-(RX + RW / 2), -(RY + RH / 2));
  ctx.beginPath(); rr(RX - 6, RY - 6, RW + 12, RH + 12, 10); ctx.clip();
  // painted brick wall, sunset-warm on the window side
  ctx.fillStyle = grad(RX, RY, RW, RH, [[0, '#6e4459'], [.5, '#5a3750'], [1, '#412a44']]);
  ctx.fillRect(RX - 8, RY - 8, RW + 16, RH + 16);
  seed = 41;
  for (let row = 0; row < 15; row++) {
    const by = RY + row * 36, off = row % 2 ? 34 : 0;
    for (let col = -1; col < 11; col++) {
      const bx = RX + off + col * 68, v = rnd();
      ctx.fillStyle = 'rgba(' + (140 + v * 60 | 0) + ',' + (80 + v * 34 | 0) + ',' +
                      (96 + v * 30 | 0) + ',' + (.16 + v * .16) + ')';
      rr(bx + 2, by + 2, 64, 32, 4); ctx.fill();
    }
  }
  const warm = ctx.createRadialGradient(RX + RW * .72, RY + RH * .34, 40, RX + RW * .72, RY + RH * .34, 520);
  warm.addColorStop(0, 'rgba(255,170,100,.30)'); warm.addColorStop(1, 'rgba(255,170,100,0)');
  ctx.fillStyle = warm; ctx.fillRect(RX, RY, RW, RH);
  // windows (parallax sunset) + light shafts
  drawWindow(RX + 92, RY + 44, 148, 300, t, false);
  drawWindow(RX + RW - 240, RY + 44, 148, 300, t, true);
  ctx.fillStyle = 'rgba(255,196,120,.10)';
  for (const wx of [RX + 120, RX + RW - 212]) {
    ctx.beginPath(); ctx.moveTo(wx, RY + 70); ctx.lineTo(wx + 92, RY + 70);
    ctx.lineTo(wx - 66, RY + RH); ctx.lineTo(wx - 196, RY + RH); ctx.closePath(); ctx.fill();
  }
  // wing dressing
  if (c.theme === 'library') {
    drawBookshelf(RX + 14, RY + 92, 66, 300, t);
    drawBookshelf(RX + RW - 80, RY + 92, 66, 300, t);
  } else if (c.theme === 'observatory') {
    // brass telescope aimed at the window, star chart on the wall
    ctx.save(); ctx.translate(RX + 128, RY + RH - 96); ctx.rotate(-.62);
    ctx.fillStyle = grad(-70, -17, 150, 34, [[0, '#c9a13d'], [.5, '#a87c2e'], [1, '#7a5a20']]);
    rr(-70, -16, 148, 32, 15); ctx.fill();
    ctx.fillStyle = '#2c4a5e'; ctx.beginPath(); ctx.ellipse(76, 0, 9, 15, 0, 0, 7); ctx.fill();
    ctx.strokeStyle = '#e8c86a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.ellipse(76, 0, 9, 15, 0, 0, 7); ctx.stroke();
    ctx.fillStyle = '#54381c'; rr(-84, -8, 18, 16, 5); ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#3c2c1c'; ctx.lineWidth = 7; ctx.lineCap = 'round';
    for (const s of [-1, 0, 1]) { ctx.beginPath();
      ctx.moveTo(RX + 128, RY + RH - 108); ctx.lineTo(RX + 128 + s * 44, RY + RH - 6); ctx.stroke(); }
    ctx.fillStyle = '#22314e'; rr(RX + RW - 196, RY + 356, 128, 92, 5); ctx.fill();
    ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 2.4; ctx.stroke();
    seed = 99; ctx.fillStyle = '#ffe9b0';
    const pts = [];
    for (let i = 0; i < 16; i++) { const px = RX + RW - 186 + rnd() * 108, py = RY + 366 + rnd() * 72;
      pts.push([px, py]); ctx.beginPath(); ctx.arc(px, py, 1.8 + rnd() * 1.6, 0, 7); ctx.fill(); }
    ctx.strokeStyle = 'rgba(255,233,176,.55)'; ctx.lineWidth = 1.4; ctx.beginPath();
    pts.slice(0, 7).forEach(([px, py], i) => ctx[i ? 'lineTo' : 'moveTo'](px, py)); ctx.stroke();
    text('VESPER CHART', RX + RW - 132, RY + 438, 11, '#c9d8f2', 'center', 700);
  } else {
    // belfry: the great bell swings over the room
    const swing = Math.sin(t * 1.05) * .30;
    ctx.save(); ctx.translate(RX + RW / 2, RY - 6); ctx.rotate(swing);
    ctx.strokeStyle = '#2c2018'; ctx.lineWidth = 9;
    ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 66); ctx.stroke();
    ctx.fillStyle = grad(-58, 60, 116, 96, [[0, '#d9b45c'], [.45, '#b08a34'], [1, '#7a5a20']]);
    ctx.beginPath(); ctx.moveTo(-30, 66); ctx.quadraticCurveTo(-52, 118, -60, 148);
    ctx.lineTo(60, 148); ctx.quadraticCurveTo(52, 118, 30, 66);
    ctx.quadraticCurveTo(0, 52, -30, 66); ctx.closePath(); ctx.fill();
    ctx.fillStyle = 'rgba(255,240,200,.4)'; ctx.fillRect(-34, 78, 12, 58);
    ctx.fillStyle = '#8a6424'; ctx.fillRect(-60, 140, 120, 12);
    ctx.fillStyle = '#54381c'; ctx.beginPath(); ctx.arc(0, 160, 11, 0, 7); ctx.fill();
    ctx.restore();
    // ropes
    ctx.strokeStyle = 'rgba(190,160,110,.8)'; ctx.lineWidth = 4;
    for (const fx of [.16, .84]) { ctx.beginPath();
      ctx.moveTo(roomX(fx), RY); ctx.quadraticCurveTo(roomX(fx) + Math.sin(t * 1.4 + fx * 9) * 9,
        RY + 150, roomX(fx) + Math.sin(t * 1.4 + fx * 9 + .6) * 13, RY + 268); ctx.stroke(); }
  }
  drawPortrait(roomX(.405), roomY(.335), 104, 132, c.code,
               .07 + Math.sin(t * .9) * .018 + (P && P.grav !== 'down' ? .05 : 0));
  drawChandelier(RX + RW * .36, RY + 104, t);
  drawPlant(RX + RW - 52, RY + RH - 128, 1.05, t);
  // wooden floor with planks + patterned rug (every wall is a floor)
  ctx.fillStyle = grad(RX, RY + RH - 46, RW, 46, [[0, '#7a4c2a'], [1, '#54341e']]);
  ctx.fillRect(RX, RY + RH - 46, RW, 46);
  ctx.strokeStyle = 'rgba(40,24,12,.55)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { ctx.beginPath();
    ctx.moveTo(RX + i * 64, RY + RH - 46); ctx.lineTo(RX + i * 64 - 18, RY + RH); ctx.stroke(); }
  ctx.fillStyle = 'rgba(255,205,150,.16)'; ctx.fillRect(RX, RY + RH - 46, RW, 4);
  ctx.save(); ctx.translate(RX + RW / 2, RY + RH - 24);
  ctx.fillStyle = '#8c2e35'; rr(-196, -17, 392, 34, 6); ctx.fill();
  ctx.strokeStyle = '#d9b45c'; ctx.lineWidth = 2.4; rr(-186, -11, 372, 22, 4); ctx.stroke();
  ctx.fillStyle = '#e8b83c';
  for (let i = -4; i <= 4; i++) { ctx.save(); ctx.translate(i * 42, 0); ctx.rotate(Math.PI / 4);
    ctx.fillRect(-6, -6, 12, 12); ctx.restore(); }
  ctx.restore();
  // platforms: keeper's ledges with brackets
  for (const [fx, fy, fw] of c.plats) {
    const px = roomX(fx), py = roomY(fy), pw = fw * RW;
    ctx.fillStyle = 'rgba(0,0,0,.28)'; rr(px + 4, py + 12, pw, 12, 5); ctx.fill();
    ctx.fillStyle = grad(px, py, pw, 15, [[0, '#9a6c3c'], [1, '#6b4226']]);
    rr(px, py, pw, 15, 5); ctx.fill();
    ctx.fillStyle = 'rgba(255,220,170,.4)'; ctx.fillRect(px + 3, py, pw - 6, 3.4);
    ctx.fillStyle = '#3c2812';
    for (const bx of [px + 12, px + pw - 12]) { ctx.beginPath();
      ctx.moveTo(bx - 7, py + 15); ctx.lineTo(bx + 7, py + 15); ctx.lineTo(bx, py + 30);
      ctx.closePath(); ctx.fill(); }
  }
  // gravity arrow sweeping the room
  const g = DIRS[P.grav];
  ctx.save(); ctx.globalAlpha = .16 + S.flash * .5;
  ctx.translate(RX + RW / 2, RY + RH * .72); ctx.rotate(Math.atan2(g.y, g.x));
  ctx.fillStyle = '#ffd873';
  ctx.beginPath(); ctx.moveTo(-150, -13); ctx.lineTo(96, -13); ctx.lineTo(96, -34);
  ctx.lineTo(168, 0); ctx.lineTo(96, 34); ctx.lineTo(96, 13); ctx.lineTo(-150, 13);
  ctx.closePath(); ctx.fill(); ctx.restore();
  // dust motes drifting with gravity (atmosphere layer)
  seed = 1234;
  ctx.fillStyle = 'rgba(255,236,200,.5)';
  for (let i = 0; i < 46; i++) {
    const dx = RX + ((rnd() * RW + g.x * t * 22) % RW + RW) % RW;
    const dy = RY + ((rnd() * RH + g.y * t * 22 + Math.sin(t + i) * 6) % RH + RH) % RH;
    ctx.globalAlpha = .18 + (i % 5) * .09;
    ctx.beginPath(); ctx.arc(dx, dy, 1.4 + (i % 3), 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  paintGrain(RX, RY, RW, RH, .16);
  ctx.restore();
  // room frame
  ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 3; rr(RX - 6, RY - 6, RW + 12, RH + 12, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,14,28,.9)'; ctx.lineWidth = 7; rr(RX - 11, RY - 11, RW + 22, RH + 22, 12); ctx.stroke();
}

// ---------- cockpit HUD ----------
function panel(x, y, w, h, fill = '#f2e3c2') {
  ctx.fillStyle = 'rgba(0,0,0,.35)'; rr(x + 3, y + 4, w, h, 12); ctx.fill();
  ctx.fillStyle = fill; rr(x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = 'rgba(120,84,30,.55)'; ctx.lineWidth = 2; ctx.stroke();
}
function fmtTime(s) { s = Math.max(0, Math.ceil(s));
  return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); }
function drawHUD(t) {
  const c = CHAMBERS[S.chamber];
  // top bar
  ctx.fillStyle = grad(0, 0, W, 84, [[0, '#1b2438'], [1, '#121826']]);
  ctx.fillRect(0, 0, W, 84);
  ctx.fillStyle = '#c9a13d'; ctx.fillRect(0, 82, W, 3);
  text('CEILINGWARD', 22, 30, 37, '#ffd873', 'left', 900);
  text('VESPER SPIRE · CHAMBER ' + (S.chamber + 1) + '/9 · ' + c.name.toUpperCase(),
       23, 62, 14.5, '#9fd8ff', 'left', 700, 'Verdana, sans-serif');
  const urgent = S.towerTime < 90;
  text('TOWER FALLS IN', W / 2, 20, 14, '#e8dcc0', 'center', 800, 'Verdana, sans-serif');
  text(fmtTime(S.towerTime), W / 2, 54, 40,
       urgent && Math.sin(t * 7) > 0 ? '#ff6a4a' : '#ff9a5c', 'center', 900, 'Verdana, sans-serif');
  const flipsLeft = c.par + 3 - chamberState.flips;
  text('FLIPS LEFT  ' + flipsLeft, 838, 30, 25, flipsLeft < 0 ? '#ff6a4a' : '#7df0d4',
       'left', 900, 'Verdana, sans-serif');
  text('SCORE ' + S.score.toLocaleString(), 838, 62, 16, '#e8dcc0', 'left', 700, 'Verdana, sans-serif');
  text('WING ' + (Math.floor(S.chamber / 3) + 1) + '/3', 1256, 28, 22, '#ffd873', 'right', 900);
  text('KEYS ' + (chamberState.hasKey ? 1 : 0) + '/1 · MEDALS ' + S.medals + '/12',
       1256, 60, 14.5, '#e8dcc0', 'right', 700, 'Verdana, sans-serif');
  // left: goals + inventory + radio + tower map
  panel(12, 98, 262, 264);
  text('CHAMBER ' + (S.chamber + 1) + ' — THREE LOCKS', 28, 122, 16.5, '#7a2e35', 'left', 900);
  const lk = locks();
  const goalRows = [
    [lk[0].open, 'Find the brass key'],
    [chamberState.hasClue, 'Read the portrait clue'],
    [lk[1].open, 'Enter the keypad code'],
    [lk[2].open, 'Stand on the door wall'],
    [chamberState.catSaved || !c.cat, c.cat ? 'Save the cat (' + S.cats + '/3)' : 'No cat in this chamber'],
    [chamberState.flips <= c.par, 'Escape in par ' + c.par + ' flips (' + chamberState.flips + ' used)'],
  ];
  goalRows.forEach(([done, label], i) => {
    const gy = 150 + i * 27;
    ctx.fillStyle = done ? '#2fae6e' : '#fff8e8';
    rr(28, gy - 9, 18, 18, 5); ctx.fill();
    ctx.strokeStyle = '#a87c2e'; ctx.lineWidth = 1.8; ctx.stroke();
    if (done) { ctx.strokeStyle = '#fff'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(32, gy); ctx.lineTo(36.5, gy + 5); ctx.lineTo(43, gy - 5); ctx.stroke(); }
    text(label, 56, gy + 1, 14.5, done ? '#5a7a5e' : '#3c3049', 'left', 600, 'Verdana, sans-serif');
  });
  // inventory strip: what you have found, always visible
  text('INVENTORY', 28, 316, 13, '#7a2e35', 'left', 900, 'Verdana, sans-serif');
  const inv = [
    ['key', chamberState.hasKey, 'KEY'], ['clue', chamberState.hasClue, 'CLUE'],
    ['cat', chamberState.catSaved, 'CAT'],
    ['tool', S.chamber >= 2, S.chamber >= 7 ? 'BELL' : S.chamber >= 5 ? 'MAGNET' : 'BOOTS'],
  ];
  inv.forEach(([kind, has, label], i) => {
    const ix = 28 + i * 60;
    ctx.fillStyle = has ? '#fff3d0' : 'rgba(120,100,80,.20)';
    rr(ix, 324, 52, 28, 8); ctx.fill();
    ctx.strokeStyle = has ? '#c9a13d' : 'rgba(120,100,80,.4)'; ctx.lineWidth = 2; ctx.stroke();
    ctx.save(); if (!has) ctx.globalAlpha = .28;
    if (kind === 'key') drawKey(ix + 26, 338, t, .55);
    else if (kind === 'cat') drawCat(ix + 26, 336, t, .62);
    else if (kind === 'clue') { ctx.fillStyle = '#39506e'; rr(ix + 13, 326, 26, 24, 3); ctx.fill();
      text(c.code, ix + 26, 338, 11, '#ffd873', 'center', 900, 'monospace'); }
    else { ctx.fillStyle = '#4a2e1c'; rr(ix + 12, 338, 28, 11, 4); ctx.fill();
      ctx.fillStyle = '#c9a13d'; ctx.fillRect(ix + 12, 338, 28, 3.4);
      ctx.fillStyle = '#33415e'; rr(ix + 14, 327, 11, 12, 3); ctx.fill(); }
    ctx.restore();
    text(label, ix + 26, 362 - 4, 9.5, has ? '#7a5410' : '#9a8a74', 'center', 800, 'Verdana, sans-serif');
  });
  // Mira's radio
  panel(12, 368, 262, 82, '#22314e');
  text('◉ MIRA · KEEPER RADIO', 28, 389, 13.5, '#7df0d4', 'left', 900, 'Verdana, sans-serif');
  ctx.font = 'italic 600 14.5px Georgia, serif'; ctx.fillStyle = '#e8f2ff'; ctx.textAlign = 'left';
  wrapText('“' + (S.msgT > 0 ? S.message : c.radio) + '”', 28, 411, 232, 19, 2);
  // tower map
  panel(12, 456, 262, 168, '#1b2438');
  text('VESPER SPIRE', 143, 478, 15, '#ffd873', 'center', 900);
  ctx.save(); ctx.translate(143, 566); ctx.rotate(.045 + S.chamber * .004);
  ctx.fillStyle = grad(-34, -76, 68, 96, [[0, '#4a5a7e'], [1, '#2c3a58']]);
  ctx.beginPath(); ctx.moveTo(-30, 42); ctx.lineTo(-7, -58); ctx.lineTo(0, -80);
  ctx.lineTo(7, -58); ctx.lineTo(30, 42); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c0392f'; ctx.beginPath();
  ctx.moveTo(0, -80); ctx.lineTo(20, -70); ctx.lineTo(0, -62); ctx.closePath(); ctx.fill();
  for (let i = 0; i < 9; i++) {
    const cy = 34 - i * 10.5;
    ctx.fillStyle = i === S.chamber ? '#ffb13c' : i < S.chamber ? '#2fae6e' : '#7a8aa8';
    ctx.beginPath(); ctx.arc(0, cy, i === S.chamber ? 5.4 + Math.sin(t * 5) * 1.2 : 3.6, 0, 7); ctx.fill();
  }
  ctx.restore();
  text('YOU · CH.' + (S.chamber + 1) + ' ↑ EXIT', 143, 610, 12.5, '#9fd8ff', 'center', 800, 'Verdana, sans-serif');
  // right: decision / objective + gravity dial
  panel(1006, 98, 262, 252);
  if (S.decision) {
    text('⚠ DECISION — FLIP GRAVITY:', 1022, 122, 16, '#c0392f', 'left', 900);
    S.decision.opts.forEach(([dir, name, note], i) => {
      const oy = 146 + i * 76;
      ctx.fillStyle = i === 0 ? '#22314e' : '#fff8e8'; rr(1022, oy, 230, 66, 10); ctx.fill();
      ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 2; ctx.stroke();
      ctx.fillStyle = '#c0392f'; ctx.beginPath(); ctx.arc(1046, oy + 24, 15, 0, 7); ctx.fill();
      text(String(i + 1), 1046, oy + 25, 17, '#fff', 'center', 900, 'Verdana, sans-serif');
      text(name + ' ' + DIRS[dir].arrow, 1072, oy + 22, 18,
           i === 0 ? '#ffd873' : '#3c3049', 'left', 900);
      text(note, 1068, oy + 46, 12, i === 0 ? '#c9d8f2' : '#6a5a74', 'left', 600, 'Verdana, sans-serif');
    });
    const frac = clamp(S.decision.t / 6, 0, 1);
    ctx.fillStyle = 'rgba(120,80,40,.25)'; rr(1022, 306, 230, 14, 7); ctx.fill();
    ctx.fillStyle = frac < .3 ? '#ff6a4a' : '#e8722a'; rr(1022, 306, 230 * frac, 14, 7); ctx.fill();
    text('AUTO-FLIP IN ' + Math.ceil(S.decision.t) + 's — PRESS 1 OR 2', 1137, 336, 13,
         '#c0392f', 'center', 900, 'Verdana, sans-serif');
  } else {
    text('THE WAY OUT', 1022, 122, 17, '#7a2e35', 'left', 900);
    text('Door: ' + DIRS[c.door[0]].name + ' wall ' + DIRS[c.door[0]].arrow, 1022, 150, 16,
         '#3c3049', 'left', 700, 'Verdana, sans-serif');
    lk.forEach((l, i) => {
      const ly = 184 + i * 40;
      ctx.fillStyle = l.open ? '#2fae6e' : '#c0392f';
      ctx.beginPath(); ctx.arc(1040, ly, 13, 0, 7); ctx.fill();
      ctx.strokeStyle = '#e8c86a'; ctx.lineWidth = 2.4; ctx.stroke();
      text(l.open ? '✓' : '🔒'.length ? '✕' : '', 1040, ly + 1, 14, '#fff', 'center', 900);
      text(l.name, 1064, ly + 1, 16.5, l.open ? '#2e7d4e' : '#7a2e35', 'left', 800, 'Verdana, sans-serif');
    });
    text('Walk to the door, press E.', 1022, 306, 14.5, '#6a5a74', 'left', 600, 'Verdana, sans-serif');
    text('Arrows flip gravity · A/D walk', 1022, 330, 14, '#6a5a74', 'left', 600, 'Verdana, sans-serif');
  }
  // gravity dial — the keypad's twin: a brass compass of downs
  panel(1006, 360, 262, 264, '#1b2438');
  text('GRAVITY DIAL', 1137, 386, 16, '#ffd873', 'center', 900);
  const dcx = 1137, dcy = 478, dr = 66;
  ctx.fillStyle = grad(dcx - dr, dcy - dr, dr * 2, dr * 2, [[0, '#2c3a58'], [1, '#16203a']]);
  ctx.beginPath(); ctx.arc(dcx, dcy, dr, 0, 7); ctx.fill();
  ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 4; ctx.stroke();
  ctx.strokeStyle = 'rgba(232,220,192,.35)'; ctx.lineWidth = 2;
  for (let i = 0; i < 12; i++) { const a = i * Math.PI / 6;
    ctx.beginPath(); ctx.moveTo(dcx + Math.cos(a) * (dr - 9), dcy + Math.sin(a) * (dr - 9));
    ctx.lineTo(dcx + Math.cos(a) * (dr - 3), dcy + Math.sin(a) * (dr - 3)); ctx.stroke(); }
  for (const [dir, letter] of [['up', 'N'], ['down', 'S'], ['left', 'W'], ['right', 'E']]) {
    const g = DIRS[dir], active = P.grav === dir;
    text(letter, dcx + g.x * (dr - 20), dcy + g.y * (dr - 20) + 1, 17,
         active ? '#7df0d4' : '#9aa8c4', 'center', 900, 'Verdana, sans-serif');
  }
  const needleA = Math.atan2(DIRS[P.grav].y, DIRS[P.grav].x);
  S._dial = S._dial === undefined ? needleA : S._dial +
    (((needleA - S._dial + Math.PI * 3) % (Math.PI * 2)) - Math.PI) * Math.min(1, .16);
  ctx.save(); ctx.translate(dcx, dcy); ctx.rotate(S._dial);
  ctx.fillStyle = '#ff9a3c'; ctx.beginPath();
  ctx.moveTo(dr - 14, 0); ctx.lineTo(-12, -9); ctx.lineTo(-20, 0); ctx.lineTo(-12, 9);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(0, 0, 7, 0, 7); ctx.fill();
  ctx.restore();
  text(DIRS[P.grav].name + ' = DOWN', dcx, 572, 17, '#7df0d4', 'center', 900, 'Verdana, sans-serif');
  text('click a letter to flip', dcx, 598, 12.5, '#9aa8c4', 'center', 600, 'Verdana, sans-serif');
  // bottom instrument strip
  ctx.fillStyle = grad(0, 638, W, 162, [[0, '#1b2438'], [1, '#101623']]);
  ctx.fillRect(0, 638, W, 162);
  ctx.fillStyle = '#c9a13d'; ctx.fillRect(0, 638, W, 3);
  const tiltDeg = 8 + S.chamber * 1.6;
  const gauges = [
    ['TOWER TILT', tiltDeg / 26, tiltDeg.toFixed(0) + '°', '#ffb13c'],
    ['FLIP CHARGE', clamp(flipsLeft / (c.par + 3), 0, 1), flipsLeft + '/' + (c.par + 3), '#7df0d4'],
    ['AIR / DUST', clamp(S.towerTime / 720, 0, 1), Math.round(S.towerTime / 7.2) + '%', '#9fd8ff'],
    ['CATS SAVED', S.cats / 3, S.cats + '/3', '#ffb3d9'],
  ];
  gauges.forEach(([label, frac, val, col], i) => {
    const gx = 92 + i * 148, gy = 716;
    text(label, gx, 664, 13.5, '#e8dcc0', 'center', 800, 'Verdana, sans-serif');
    ctx.fillStyle = '#0d1322'; ctx.beginPath(); ctx.arc(gx, gy, 40, 0, 7); ctx.fill();
    ctx.strokeStyle = col; ctx.lineWidth = 3.4; ctx.stroke();
    ctx.strokeStyle = 'rgba(232,220,192,.4)'; ctx.lineWidth = 2;
    for (let k = 0; k <= 6; k++) { const a = Math.PI * .75 + k * Math.PI * 1.5 / 6;
      ctx.beginPath(); ctx.moveTo(gx + Math.cos(a) * 31, gy + Math.sin(a) * 31);
      ctx.lineTo(gx + Math.cos(a) * 36, gy + Math.sin(a) * 36); ctx.stroke(); }
    const na = Math.PI * .75 + clamp(frac, 0, 1) * Math.PI * 1.5;
    S['_g' + i] = lerp(S['_g' + i] ?? na, na, .12);
    ctx.strokeStyle = col; ctx.lineWidth = 4.4; ctx.lineCap = 'round';
    ctx.beginPath(); ctx.moveTo(gx, gy);
    ctx.lineTo(gx + Math.cos(S['_g' + i]) * 29, gy + Math.sin(S['_g' + i]) * 29); ctx.stroke();
    ctx.fillStyle = '#ffd873'; ctx.beginPath(); ctx.arc(gx, gy, 5, 0, 7); ctx.fill();
    text(val, gx, gy + 24, 14, '#fff', 'center', 800, 'Verdana, sans-serif');
  });
  text('CAMPAIGN', 700, 664, 13.5, '#9aa8c4', 'left', 800, 'Verdana, sans-serif');
  text('9 CHAMBERS · 3 WINGS · ' + PAR_TOTAL + ' PAR FLIPS', 700, 696, 27, '#ffd873', 'left', 900);
  text('3 TOOLS · 3 CATS · 12 MEDALS · 1 FALLING TOWER', 700, 728, 18, '#e8dcc0', 'left', 800, 'Verdana, sans-serif');
  text('ARROWS FLIP · A/D WALK · SPACE JUMP · E DOOR · 1/2 DECIDE',
       700, 762, 13.5, '#9aa8c4', 'left', 700, 'Verdana, sans-serif');
}
function wrapText(str, x, y, maxW, lh, maxLines) {
  const words = str.split(' '); let line = '', lines = 0;
  for (const w of words) {
    if (ctx.measureText(line + w).width > maxW && line) {
      ctx.fillText(line, x, y + lines * lh); line = ''; lines++;
      if (lines >= maxLines) return;
    }
    line += w + ' ';
  }
  if (line && lines < maxLines) ctx.fillText(line, x, y + lines * lh);
}

// ---------- scenes ----------
function drawActors(t) {
  for (const f of furn) {
    if (!f.settled) {   // falling furniture gets motion streaks
      const g = DIRS[P.grav];
      ctx.strokeStyle = 'rgba(255,240,210,.4)'; ctx.lineWidth = 3; ctx.lineCap = 'round';
      for (let i = -1; i <= 1; i++) { ctx.beginPath();
        ctx.moveTo(f.x - g.x * 60 + (g.y ? i * 34 : 0), f.y - g.y * 60 + (g.x ? i * 34 : 0));
        ctx.lineTo(f.x - g.x * 26 + (g.y ? i * 34 : 0), f.y - g.y * 26 + (g.x ? i * 34 : 0));
        ctx.stroke(); }
      text('FALLING ' + g.arrow, f.x, f.y - f.h / 2 - 20, 15, '#ffd873', 'center', 900,
           'Verdana, sans-serif');
    }
    if (f.type === 'sofa') drawSofa(f, t);
    else if (f.type === 'table') drawTable(f, t);
    else drawCrate(f);
  }
  for (const it of items) {
    if (it.got) continue;
    if (it.kind === 'key') { drawKey(it.x, it.y, t, 1.05);
      text('+ BRASS KEY', it.x, it.y - 40, 14, '#ffd873', 'center', 900, 'Verdana, sans-serif'); }
    else { drawCat(it.x, it.y, t, 1.1);
      if (Math.sin(t * 1.4) > .55) text('mrrp?', it.x + 30, it.y - 34, 14, '#ffb3d9',
                                          'left', 700); }
  }
  // Wren's motion trail, then Wren
  P.trail.forEach((tr, i) => {
    if (i % 2) drawWren(tr.x, tr.y, tr.a, t, { face: P.face, ghost: .10 - i * .009 });
  });
  const horiz = P.grav === 'left' || P.grav === 'right';
  if (horiz) text('WALKING THE WALL!', clamp(P.x, RX + 110, RX + RW - 110), P.y - 58, 16, '#7df0d4', 'center', 900, 'Verdana, sans-serif');
  if (P.grav === 'up') text('WALKING THE CEILING!', P.x, P.y + 62, 16, '#7df0d4', 'center', 900, 'Verdana, sans-serif');
  drawWren(P.x, P.y, P.angle, t, { face: P.face, walk: P.walk, squash: P.squash,
                                   reach: !P.grounded });
  // particles + floaters
  for (const p of S.particles) {
    ctx.globalAlpha = clamp(p.life, 0, 1); ctx.fillStyle = p.color;
    ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of S.floaters) {
    ctx.globalAlpha = clamp(f.life, 0, 1);
    ctx.font = '900 ' + (f.big ? 21 : 16) + 'px Verdana, sans-serif';
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.lineWidth = 5; ctx.strokeStyle = 'rgba(16,10,24,.85)';
    ctx.strokeText(f.text, f.x, f.y);
    ctx.fillStyle = f.color; ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}
function drawKeypad(t) {
  ctx.fillStyle = 'rgba(10,8,20,.55)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2 - 170, y = 190;
  panel(x, y, 340, 400, '#22314e');
  text('BRASS KEYPAD', W / 2, y + 42, 26, '#ffd873', 'center', 900);
  text(chamberState.hasClue ? 'The portrait stars read: ' + CHAMBERS[S.chamber].code.split('').join(' · ')
                            : 'No clue yet — the portrait knows.',
       W / 2, y + 76, 15, '#c9d8f2', 'center', 600, 'Verdana, sans-serif');
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#0d1322'; rr(W / 2 - 78 + i * 56, y + 96, 44, 56, 8); ctx.fill();
    ctx.strokeStyle = '#c9a13d'; ctx.lineWidth = 2.4; ctx.stroke();
    text(S.keypad.entry[i] || '·', W / 2 - 56 + i * 56, y + 125, 34, '#7df0d4',
         'center', 900, 'monospace');
  }
  for (let n = 1; n <= 9; n++) {
    const bx = W / 2 - 96 + ((n - 1) % 3) * 66, by = y + 172 + Math.floor((n - 1) / 3) * 58;
    ctx.fillStyle = '#2c3a58'; rr(bx, by, 54, 46, 9); ctx.fill();
    ctx.strokeStyle = 'rgba(201,161,61,.6)'; ctx.lineWidth = 2; ctx.stroke();
    text(String(n), bx + 27, by + 24, 22, '#e8dcc0', 'center', 900, 'Verdana, sans-serif');
  }
  text('type the code · ESC to step back', W / 2, y + 372, 14, '#9aa8c4', 'center', 600,
       'Verdana, sans-serif');
}
function drawTitle(t) {
  drawRoom(t); drawDoor(t); drawActors(t); drawHUD(t);
  ctx.fillStyle = 'rgba(12,9,24,.58)'; ctx.fillRect(0, 0, W, H);
  const x = W / 2;
  text('CEILINGWARD', x, 196, 86, '#ffd873', 'center', 900);
  text('Flip gravity. Walk the ceiling. Escape the falling tower.', x, 252, 25, '#e8f2ff', 'center', 700);
  panel(x - 330, 292, 660, 218, 'rgba(242,227,194,.97)');
  const lines = [
    'Vesper Spire leans 11° and counting. Nine chambers, three wings,',
    'three cats, one falling tower — and every door has three locks:',
    'a brass key, a keypad code hidden in the portrait, and a gravity',
    'seal that opens only while you stand on the door’s own wall.',
    '',
    'ARROWS flip gravity — sofa, key and cat fall with you.',
    'A/D walk · SPACE jump · E open the door · 1/2 decide',
  ];
  lines.forEach((l, i) => text(l, x, 326 + i * 27, 18.5, '#3c3049', 'center', 600, 'Verdana, sans-serif'));
  const pulse = 1 + Math.sin(t * 4) * .03;
  ctx.save(); ctx.translate(x, 572); ctx.scale(pulse, pulse);
  ctx.fillStyle = '#c0392f'; rr(-190, -32, 380, 64, 14); ctx.fill();
  ctx.strokeStyle = '#ffd873'; ctx.lineWidth = 3; ctx.stroke();
  text('▶  ENTER THE TOWER', 0, 2, 27, '#fff4dc', 'center', 900, 'Verdana, sans-serif');
  ctx.restore();
  if (S.best) text('BEST SCORE ' + S.best.toLocaleString(), x, 640, 17, '#9fd8ff',
                   'center', 800, 'Verdana, sans-serif');
}
function drawEnd(t, won) {
  // sunset sky, canyon, Mira's balloon
  ctx.fillStyle = grad(0, 0, W, H, [[0, '#f7c873'], [.45, '#e87a5a'], [.75, '#8c4a63'], [1, '#4e2c46']]);
  ctx.fillRect(0, 0, W, H);
  const halo = ctx.createRadialGradient(950, 240, 10, 950, 240, 420);
  halo.addColorStop(0, 'rgba(255,240,190,.95)'); halo.addColorStop(1, 'rgba(255,180,100,0)');
  ctx.fillStyle = halo; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#fff0bc'; ctx.beginPath(); ctx.arc(950, 240, 62, 0, 7); ctx.fill();
  for (const [col, base] of [['#7a4258', 560], ['#5a3049', 640], ['#3c2238', 730]]) {
    ctx.fillStyle = col; ctx.beginPath(); ctx.moveTo(0, H);
    for (let i = 0; i <= 8; i++) ctx.lineTo(W * i / 8, base - Math.abs(Math.sin(i * 1.7 + base)) * 90);
    ctx.lineTo(W, H); ctx.closePath(); ctx.fill();
  }
  // the tower, finally fallen, leaning out of frame
  ctx.save(); ctx.translate(196, 800); ctx.rotate(.30);
  ctx.fillStyle = '#2c2438'; ctx.beginPath();
  ctx.moveTo(-72, 0); ctx.lineTo(-22, -560); ctx.lineTo(0, -640); ctx.lineTo(22, -560);
  ctx.lineTo(72, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd873';
  for (let i = 0; i < 9; i++) ctx.fillRect(-9, -520 + i * 56, 18, 24);
  ctx.restore();
  if (won) {
    const bx = 640 + Math.sin(t * .5) * 26, by = 330 + Math.sin(t * .9) * 14;
    // balloon envelope with stripes
    ctx.save(); ctx.translate(bx, by);
    for (let i = 0; i < 7; i++) {
      ctx.fillStyle = ['#c0392f', '#f2a541', '#1f7d74'][i % 3];
      ctx.beginPath(); ctx.ellipse(0, 0, 118 * Math.abs(Math.cos((i - 3) * .42)) + 8, 128, 0, 0, 7);
      ctx.globalAlpha = i === 3 ? 1 : .88; ctx.fill(); ctx.globalAlpha = 1;
    }
    ctx.strokeStyle = 'rgba(60,32,20,.7)'; ctx.lineWidth = 3;
    ctx.beginPath(); ctx.ellipse(0, 0, 118, 128, 0, 0, 7); ctx.stroke();
    ctx.strokeStyle = '#54381c'; ctx.lineWidth = 4;
    for (const s of [-1, 1]) { ctx.beginPath(); ctx.moveTo(s * 74, 96); ctx.lineTo(s * 42, 168); ctx.stroke(); }
    ctx.fillStyle = '#8a5a34'; rr(-48, 166, 96, 54, 8); ctx.fill();
    ctx.strokeStyle = '#54381c'; ctx.lineWidth = 3; ctx.stroke();
    ctx.restore();
    drawWren(bx - 22, by + 150, 0, t, { face: 1 });
    drawCat(bx + 30, by + 168, t, .95);
    text('YOU FELL OUT OF THE TOWER — AND MIRA CAUGHT YOU', W / 2, 92, 34, '#fff4dc', 'center', 900);
  } else {
    text('THE TOWER FELL WITH YOU INSIDE', W / 2, 120, 40, '#fff4dc', 'center', 900);
    text('Mira is digging. Flip faster next time, love.', W / 2, 168, 22, '#ffe9d0', 'center', 700);
  }
  panel(W / 2 - 300, 566, 600, 150, 'rgba(27,36,56,.94)');
  text('SCORE ' + S.score.toLocaleString() + '   ·   CATS ' + S.cats + '/3   ·   MEDALS ' + S.medals + '/12',
       W / 2, 606, 24, '#ffd873', 'center', 900, 'Verdana, sans-serif');
  text('flips used ' + S.flipsTotal + ' (par ' + PAR_TOTAL + ') · time to spare ' + fmtTime(S.towerTime) +
       ' · best ' + Math.max(S.best, S.score).toLocaleString(),
       W / 2, 642, 17, '#c9d8f2', 'center', 700, 'Verdana, sans-serif');
  text('ENTER — climb again', W / 2, 682, 19, '#7df0d4', 'center', 900, 'Verdana, sans-serif');
  paintGrain(0, 0, W, H, .12);
}
function render() {
  const t = S.t;
  ctx.clearRect(0, 0, W, H);
  ctx.fillStyle = '#171126'; ctx.fillRect(0, 0, W, H);
  if (S.mode === 'win' || S.mode === 'lose') { drawEnd(t, S.mode === 'win'); return; }
  ctx.save();
  if (S.shake > 0) ctx.translate((rnd() - .5) * S.shake, (rnd() - .5) * S.shake);
  if (S.mode === 'title') drawTitle(t);
  else {
    drawRoom(t); drawDoor(t); drawActors(t); drawHUD(t);
    if (S.flash > 0) { ctx.fillStyle = 'rgba(125,240,212,' + S.flash * .16 + ')';
      ctx.fillRect(0, 0, W, H); }
    if (S.keypad) drawKeypad(t);
  }
  ctx.restore();
  // vignette
  const vg = ctx.createRadialGradient(W / 2, H / 2, H * .42, W / 2, H / 2, H * .86);
  vg.addColorStop(0, 'rgba(0,0,0,0)'); vg.addColorStop(1, 'rgba(8,5,16,.42)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
}

// ---------- input ----------
function startGame() {
  S.score = 0; S.cats = 0; S.medals = 0; S.flipsTotal = 0;
  S.towerTime = 12 * 60; S.mode = 'play';
  loadChamber(0, false);
  floater(RX + RW / 2, RY + 120, '↑ FLIP GRAVITY — THE DOOR IS ON THE CEILING', '#7df0d4', true);
}
addEventListener('keydown', e => {
  const k = e.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(k)) e.preventDefault();
  S.keys[k] = true;
  if (S.mode === 'title' && (k === 'enter' || k === ' ')) { startGame(); return; }
  if ((S.mode === 'win' || S.mode === 'lose') && k === 'enter') { S.mode = 'title'; loadChamber(4, true); return; }
  if (S.mode !== 'play') return;
  if (k === 'm') { S.muted = !S.muted; say(S.muted ? 'Sound off.' : 'Sound on.'); return; }
  if (S.keypad) {
    if (k === 'escape') S.keypad = null;
    else if (/^[1-9]$/.test(k)) {
      S.keypad.entry += k;
      if (S.keypad.entry.length === 3) {
        if (S.keypad.entry === CHAMBERS[S.chamber].code) {
          chamberState.codeDone = true; S.score += 500; sfx.door();
          floater(P.x, P.y - 56, 'KEYPAD OPEN ✓', '#7df0d4', true);
          S.keypad = null; tryDoor();
        } else { say('Wrong code. The portrait stars do not lie.'); sfx.lock();
                 S.keypad.entry = ''; }
      }
    }
    return;
  }
  if (S.decision && (k === '1' || k === '2')) {
    const dir = S.decision.opts[+k - 1][0]; S.decision = null;
    flipGravity(dir, true); return;
  }
  const arrow = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' }[k];
  if (arrow) flipGravity(arrow);
  if (k === 'e') tryDoor();
  if (k === 'r') loadChamber(S.chamber, true);
});
addEventListener('keyup', e => { S.keys[e.key.toLowerCase()] = false; });
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect();
  const x = (e.clientX - r.left) * W / r.width, y = (e.clientY - r.top) * H / r.height;
  if (S.mode === 'title') { startGame(); return; }
  if (S.mode === 'win' || S.mode === 'lose') { S.mode = 'title'; loadChamber(4, true); return; }
  if (S.keypad) {
    for (let n = 1; n <= 9; n++) {
      const bx = W / 2 - 96 + ((n - 1) % 3) * 66, by = 190 + 172 + Math.floor((n - 1) / 3) * 58;
      if (x > bx && x < bx + 54 && y > by && y < by + 46)
        dispatchEvent(new KeyboardEvent('keydown', { key: String(n) }));
    }
    return;
  }
  if (S.decision) {
    S.decision.opts.forEach(([dir], i) => {
      const oy = 146 + i * 76;
      if (x > 1022 && x < 1252 && y > oy && y < oy + 66) {
        S.decision = null; flipGravity(dir, true);
      }
    });
    return;
  }
  // click the gravity dial letters, or click a room wall to flip toward it
  const dcx = 1137, dcy = 478;
  if (Math.hypot(x - dcx, y - dcy) < 78) {
    const a = Math.atan2(y - dcy, x - dcx);
    flipGravity(Math.abs(Math.cos(a)) > Math.abs(Math.sin(a))
      ? (Math.cos(a) > 0 ? 'right' : 'left') : (Math.sin(a) > 0 ? 'down' : 'up'));
    return;
  }
  if (x > RX && x < RX + RW && y > RY && y < RY + RH) {
    const d = doorRect();
    if (Math.hypot(x - d.x, y - d.y) < 80) { tryDoor(); return; }
    const relX = (x - (RX + RW / 2)) / RW, relY = (y - (RY + RH / 2)) / RH;
    flipGravity(Math.abs(relX) > Math.abs(relY)
      ? (relX > 0 ? 'right' : 'left') : (relY > 0 ? 'down' : 'up'));
  }
});

// ---------- deterministic screenshot states (real renders, set-up play) ----------
function setupShot(n) {
  S.shot = n; S.mode = 'play';
  if (n === 1) {            // cover: Observatory, walking the east wall
    loadChamber(4, true);
    S.score = 84250; S.cats = 1; S.medals = 7; S.towerTime = 227; S.t = 12.4;
    chamberState.flips = 2; chamberState.hasClue = true; chamberState.hasKey = false;
    P.x = RX + RW - 44; P.y = roomY(.52); P.grav = 'right'; P.w = 54; P.h = 34;
    P.angle = angleFor('right'); P.face = 1; P.walk = 2.2;
    const sofa = furn[0]; sofa.x = roomX(.46); sofa.y = roomY(.66);
    sofa.w = 62; sofa.h = 150; sofa.angle = -.92; sofa.settled = false;
    furn[1].x = RX + RW - 40; furn[1].y = roomY(.82); furn[1].settled = true;
    furn[2].x = RX + RW - 40; furn[2].y = roomY(.68); furn[2].settled = true;
    items[0].x = roomX(.70); items[0].y = roomY(.44);
    items[1].x = RX + RW - 52; items[1].y = roomY(.575);
    S.decision = { t: 4.6, opts: CHAMBERS[4].decision };
    S.floaters = [];
    S.message = 'You are walking the east wall. The portrait knows the code.'; S.msgT = 9;
  } else if (n === 2) {     // the first flip: sofa falls to the ceiling
    loadChamber(0, true);
    S.score = 1200; S.cats = 0; S.medals = 0; S.towerTime = 694; S.t = 3.1;
    chamberState.flips = 1; chamberState.hasKey = true; chamberState.hasClue = true;
    P.x = roomX(.30); P.y = roomY(.42); P.grav = 'up'; P.angle = Math.PI * .92; P.face = 1;
    const sofa = furn[0]; sofa.x = roomX(.56); sofa.y = roomY(.40);
    sofa.angle = .5; sofa.settled = false;
    items[0].got = true;
    S.floaters = [{ x: RX + RW / 2, y: RY + 46, text: 'GRAVITY ↑  CEILING IS DOWN',
                    color: '#7df0d4', big: true, life: 1.5 }];
    S.message = 'Wren? The tower is leaning. Flip UP — the sofa becomes your stair.'; S.msgT = 9;
  } else if (n === 3) {     // the brass keypad, clue in plain sight
    loadChamber(4, true);
    S.score = 85100; S.cats = 1; S.medals = 7; S.towerTime = 204; S.t = 15.2;
    chamberState.flips = 3; chamberState.hasKey = true; chamberState.hasClue = true;
    chamberState.decisionDone = true;
    P.x = roomX(.55); P.y = RY + 66; P.grav = 'up'; P.angle = Math.PI; P.face = 1;
    furn[0].x = roomX(.40); furn[0].y = RY + 40; furn[0].angle = Math.PI; furn[0].settled = true;
    items.forEach(i => i.got = i.kind === 'key');
    S.keypad = { entry: '64' };
    S.message = 'The portrait stars: 6 · 4 · 2. Nearly there, love.'; S.msgT = 9;
  } else {                  // the escape: Mira's balloon
    loadChamber(8, true);
    S.mode = 'win'; S.score = 128400; S.best = 128400; S.cats = 3; S.medals = 11;
    S.flipsTotal = 25; S.towerTime = 168; S.t = 21.7;
  }
  chamberState.goals = [chamberState.hasKey, chamberState.hasClue,
                        chamberState.codeDone, P.grav === CHAMBERS[S.chamber].door[0]];
}

// ---------- boot + loop ----------
const params = new URLSearchParams(location.search);
const shotParam = params.get('shot');
loadChamber(4, true);                       // title backdrop: the Observatory
if (shotParam) setupShot(Math.max(1, Math.min(4, +shotParam || 1)));
let last = performance.now();
function frame(now) {
  const dt = Math.min(.033, (now - last) / 1000); last = now;
  if (!S.shot) update(dt);
  render();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
// exposed for headless QA (solve-path checks), harmless in play
window.__ceilingward = { S, CHAMBERS, PAR_TOTAL, loadChamber, flipGravity, locks,
                         doorRect, startGame, get P() { return P; },
                         get chamberState() { return chamberState; } };
