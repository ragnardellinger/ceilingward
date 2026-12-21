// CEILINGWARD — flip gravity, walk the ceiling: 9 chambers, 3 wings, 3 cats,
// 1 falling tower. Game state, input, lock chaining, decisions, scoring, and the
// deterministic screenshot scenes (?shot=cover|flip|decision|end) that pose the
// real game mid-action for the entry's screenshots.

import { CAMPAIGN, GRAVITY, PALETTE, ROOM, VIEW } from './config.js';
import { CHAMBERS } from './levels.js';
import { flipGravity, makeChamberState, playerOnDoorSurface, stepPhysics } from './physics.js';
import { drawRoom } from './render.js';
import { drawCodeOverlay, drawDecisionPanel, drawHud, drawTitleOverlay, drawWinOverlay } from './hud.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
const ctx = canvas.getContext('2d');
canvas.width = VIEW.width;
canvas.height = VIEW.height;

const game = {
  screen: 'title',
  chamberIndex: 0,
  state: null,
  tools: { anchorBoots: false, magnet: false, slowBell: false },
  hasKey: false,
  codeSolved: false,
  locksOpen: { key: false, code: false, seal: false },
  allLocksOpen: false,
  locksScored: new Set(),
  score: 0,
  bestScore: Number(localStorage.getItem('ceilingward-best') || 0),
  catsRescued: 0,
  totalFlips: 0,
  crushes: 0,
  totalTime: 0,
  wingTimeLeft: CAMPAIGN.wingSeconds,
  wingCrushes: 0,
  wingFlips: 0,
  medalsEarned: new Set(),
  decision: null,
  hoverOption: -1,
  codeOpen: false,
  codeEntered: '',
  message: '',
  messageColor: PALETTE.teal,
  animTime: 0,
  dialAngle: Math.PI,
  dialVelocity: 0,
  particles: [],
  floaters: [],
  motes: [],
  shotMode: false,
};

for (let i = 0; i < 80; i++) {
  game.motes.push({
    x: Math.random() * ROOM.w, y: Math.random() * ROOM.h,
    r: 1 + Math.random() * 2.2, alpha: 0.18 + Math.random() * 0.5,
    drift: 6 + Math.random() * 16,
  });
}

function say(message, color = PALETTE.teal) {
  game.message = message;
  game.messageColor = color;
}

function floater(text, x, y, color = PALETTE.cream, size = 21) {
  game.floaters.push({ text, x, y, color, size, life: 1.6 });
}

function burst(x, y, color, count = 16, speed = 150) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    game.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v,
      r: 2 + Math.random() * 3.4, color, life: 0.7 + Math.random() * 0.6,
    });
  }
}

function awardMedal(index, why) {
  if (game.medalsEarned.has(index)) return;
  game.medalsEarned.add(index);
  game.score += 120;
  say(`🏅 Medal: ${why}`, PALETTE.brass);
}

function loadChamber(index, keepScore = true) {
  game.chamberIndex = index;
  const chamber = CHAMBERS[index];
  if (index >= 3) { game.tools.anchorBoots = true; game.tools.magnet = true; }
  if (index >= 6) game.tools.slowBell = true;
  game.state = makeChamberState(chamber, game.tools);
  game.hasKey = false;
  game.codeSolved = false;
  game.locksScored = new Set();
  game.codeOpen = false;
  game.codeEntered = '';
  game.decision = null;
  if (index % 3 === 0) {
    game.wingTimeLeft = CAMPAIGN.wingSeconds;
    game.wingCrushes = 0;
    game.wingFlips = 0;
  }
  if (!keepScore) {
    game.score = 0;
    game.catsRescued = 0;
    game.totalFlips = 0;
    game.crushes = 0;
    game.totalTime = 0;
    game.medalsEarned = new Set();
    game.tools = { anchorBoots: false, magnet: false, slowBell: false };
    game.state = makeChamberState(chamber, game.tools);
  }
  updateLocks();
  if (chamber.decision && game.screen === 'play') {
    game.decision = { ...chamber.decision, timer: 6 };
  }
  say(chamber.objective, PALETTE.cream);
}

function updateLocks() {
  const chamber = game.state.chamber;
  game.locksOpen = {
    key: !chamber.locks.includes('key') || game.hasKey,
    code: !chamber.locks.includes('code') || game.codeSolved,
    seal: !chamber.locks.includes('seal') || playerOnDoorSurface(game.state),
  };
  game.allLocksOpen = game.locksOpen.key && game.locksOpen.code && game.locksOpen.seal;
  for (const key of ['key', 'code', 'seal']) {
    if (game.locksOpen[key] && chamber.locks.includes(key) && !game.locksScored.has(key)) {
      game.locksScored.add(key);
      game.score += 150;
      sfx.lock();
      floater(`${key.toUpperCase()} LOCK OPEN`, ROOM.w / 2, 120, PALETTE.teal, 24);
      burst(ROOM.w / 2, 110, PALETTE.teal, 18, 170);
    }
  }
}

function clearChamber() {
  const chamber = game.state.chamber;
  const parBonus = Math.max(0, (chamber.par - game.state.flips + 1)) * 90;
  game.score += 500 + parBonus;
  sfx.door();
  if (game.state.flips <= chamber.par) awardMedal(7, 'Under par wing');
  if (game.chamberIndex === 2 || game.chamberIndex === 5) {
    if (game.wingCrushes === 0) awardMedal(6, 'No crush wing');
    if (game.wingTimeLeft > 90) awardMedal(9, 'Speed wing');
  }
  if (game.chamberIndex >= CHAMBERS.length - 1) {
    game.screen = 'win';
    awardMedal(11, 'Tower escaped');
    if (game.catsRescued >= 3) awardMedal(8, 'All three cats');
    if (game.score > game.bestScore) {
      game.bestScore = game.score;
      localStorage.setItem('ceilingward-best', String(game.bestScore));
    }
    say('You escaped Vesper Spire!', PALETTE.brass);
    return;
  }
  const next = game.chamberIndex + 1;
  loadChamber(next);
  if (next === 3) say('🥾 Anchor Boots + 🧲 Brass Magnet unlocked!', PALETTE.brass);
  if (next === 6) say('🔔 Slow Bell: furniture falls gently now', PALETTE.brass);
  floater(`CHAMBER ${next + 1}`, ROOM.w / 2, 150, PALETTE.cream, 30);
}

function resetChamber(reason) {
  const index = game.chamberIndex;
  const flips = game.state.flips;
  loadChamber(index);
  game.state.flips = flips;
  if (reason === 'crush') {
    game.crushes += 1;
    game.wingCrushes += 1;
    game.score = Math.max(0, game.score - 120);
    say('💥 Crushed! The sofa sends its regards.', PALETTE.danger);
  } else say('Chamber reset — gravity restored to floor.', PALETTE.amber);
}

function handleEvents(events) {
  for (const event of events) {
    const p = game.state.player;
    if (event.type === 'flip') {
      game.totalFlips += 1;
      game.wingFlips += 1;
      sfx.flip();
      awardMedal(0, 'First flip');
      if (event.anchored) awardMedal(5, 'Anchor ace');
      floater(`GRAVITY ${GRAVITY[event.direction].arrow} ${GRAVITY[event.direction].label}`,
        p.x + p.w / 2, Math.max(46, p.y - 26), PALETTE.teal, 23);
      burst(p.x + p.w / 2, p.y + p.h / 2, PALETTE.teal, 14, 130);
    } else if (event.type === 'thud') {
      sfx.thud(event.speed);
      const f = event.body;
      burst(f.x + f.w / 2, f.y + f.h / 2, '#d8c8a8', 12, 110);
      floater('THUD!', f.x + f.w / 2, f.y - 12, PALETTE.amber, 19);
      if (f.kind === 'sofa') awardMedal(1, 'Sofa surfer');
      if (f.kind === 'bell') { sfx.bell(); awardMedal(10, 'Bell rider'); }
    } else if (event.type === 'jump') sfx.jump();
    else if (event.type === 'player-land') {
      sfx.land();
      burst(p.x + p.w / 2, p.y + p.h, '#d8c8a8', 8, 80);
    } else if (event.type === 'pickup-key') {
      game.hasKey = true;
      game.score += 200;
      sfx.key();
      awardMedal(2, 'Key catcher');
      floater('+ BRASS KEY', p.x + p.w / 2, p.y - 30, PALETTE.brass, 24);
      burst(p.x + p.w / 2, p.y, PALETTE.brass, 20, 160);
      say('🔑 Brass key in inventory — one lock down.', PALETTE.brass);
    } else if (event.type === 'rescue-cat') {
      game.catsRescued += 1;
      game.score += 400;
      sfx.cat();
      awardMedal(4, 'Cat rescuer');
      floater('CAT RESCUED ♥', p.x + p.w / 2, p.y - 34, '#ffb3c2', 25);
      burst(p.x + p.w / 2, p.y, '#ffb3c2', 22, 170);
      say(`🐱 Cat ${game.catsRescued}/3 rescued!`, '#ffb3c2');
    } else if (event.type === 'crush') {
      sfx.crush();
      burst(p.x + p.w / 2, p.y + p.h / 2, PALETTE.danger, 26, 220);
      resetChamber('crush');
    }
  }
}

const keys = new Set();
let jumpQueued = false;

function currentWalk() {
  // Screen-relative, always: A is screen-left and W is screen-up on every surface,
  // so flipping gravity never flips the player's mental map of the controls.
  const gravity = game.state.gravity;
  if (gravity === 'down' || gravity === 'up') {
    return (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
  }
  return (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0);
}

function tryFlip(direction, anchored) {
  if (game.screen !== 'play' || game.codeOpen) return;
  const events = [];
  if (flipGravity(game.state, direction, anchored, events)) handleEvents(events);
  else if (direction === game.state.gravity) say(`Gravity already ${GRAVITY[direction].label}.`, PALETTE.muted);
}

function chooseDecision(index) {
  if (!game.decision) return;
  const option = game.decision.options[index];
  game.decision = null;
  game.score += 80;
  say(`Decision made: ${option.label}. ${option.note}.`, PALETTE.amber);
  tryFlip(option.gravity, false);
}

function submitCode() {
  const chamber = game.state.chamber;
  if (game.codeEntered === chamber.code) {
    game.codeSolved = true;
    game.codeOpen = false;
    game.score += 250;
    sfx.lock();
    awardMedal(3, 'Code reader');
    floater('CODE ACCEPTED ✓', ROOM.w / 2, 170, PALETTE.teal, 26);
    say('✓ Keypad code accepted — count the sky, indeed.', PALETTE.teal);
  } else {
    sfx.denied();
    game.codeEntered = '';
    say('✗ Wrong code. The painting counts: stars, moon, comets.', PALETTE.danger);
  }
}

window.addEventListener('keydown', (event) => {
  ensureAudio();
  const key = event.key.toLowerCase();
  if (['arrowup', 'arrowdown', 'arrowleft', 'arrowright', ' '].includes(key)) event.preventDefault();
  if (game.codeOpen) {
    if (/^[0-9]$/.test(key) && game.codeEntered.length < 3) {
      game.codeEntered += key;
      sfx.digit();
    } else if (key === 'backspace') game.codeEntered = game.codeEntered.slice(0, -1);
    else if (key === 'enter') submitCode();
    else if (key === 'escape') game.codeOpen = false;
    return;
  }
  if (key === 'enter' && game.screen !== 'play') {
    game.screen = 'play';
    loadChamber(0, false);
    return;
  }
  if (game.decision && (key === '1' || key === '2')) {
    chooseDecision(Number(key) - 1);
    return;
  }
  keys.add(key);
  if (key === ' ') jumpQueued = true;
  const flips = { arrowup: 'up', arrowdown: 'down', arrowleft: 'left', arrowright: 'right' };
  if (flips[key]) tryFlip(flips[key], event.shiftKey);
  if (key === 'e' && game.screen === 'play') {
    const chamber = game.state.chamber;
    if (!chamber.code) say('This chamber has no keypad code — check the locks.', PALETTE.muted);
    else if (game.codeSolved) say('Keypad already open ✓', PALETTE.teal);
    else {
      const p = game.state.player;
      const dist = Math.hypot(p.x + p.w / 2 - 77, p.y + p.h / 2 - 498);
      if (dist < 380) {
        game.codeOpen = true;
        game.codeEntered = '';
        say('Count the painting: stars · moon · comets.', PALETTE.cream);
      } else say('The keypad panel is low on the west wall — get closer.', PALETTE.amber);
    }
  }
  if (key === 'r' && game.screen === 'play') resetChamber('manual');
  if (key === 'm') say(toggleMute() ? '🔇 Sound off' : '🔊 Sound on', PALETTE.muted);
});

window.addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));

function canvasPoint(event) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - rect.left) * VIEW.width / rect.width,
    y: (event.clientY - rect.top) * VIEW.height / rect.height,
  };
}

canvas.addEventListener('pointermove', (event) => {
  if (!game.decision) { game.hoverOption = -1; return; }
  const point = canvasPoint(event);
  const w = 620;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - 196 - 70;
  game.hoverOption = -1;
  for (let i = 0; i < 2; i++) {
    const ox = x + 24 + i * (w / 2 - 12);
    if (point.x > ox && point.x < ox + w / 2 - 36 && point.y > y + 82 && point.y < y + 160) {
      game.hoverOption = i;
    }
  }
});

canvas.addEventListener('pointerdown', (event) => {
  ensureAudio();
  const point = canvasPoint(event);
  if (game.screen !== 'play') {
    game.screen = 'play';
    loadChamber(0, false);
    return;
  }
  if (game.decision && game.hoverOption >= 0) {
    chooseDecision(game.hoverOption);
    return;
  }
  // Click the gravity chip (top-right) to flip toward the clicked side.
  if (point.x > VIEW.width - 238 && point.x < VIEW.width - 18 && point.y > VIEW.height - 112 && point.y < VIEW.height - 68) {
    const dx = point.x - (VIEW.width - 128);
    const direction = Math.abs(dx) > 55 ? (dx > 0 ? 'right' : 'left') : (point.y > VIEW.height - 90 ? 'down' : 'up');
    tryFlip(direction, event.shiftKey);
    return;
  }
  // Click the keypad panel in the room.
  if (point.x > ROOM.x + 25 && point.x < ROOM.x + 175 && point.y > ROOM.y + 538 && game.state.chamber.code && !game.codeSolved) {
    game.codeOpen = true;
    game.codeEntered = '';
  }
});

function update(dt) {
  game.animTime += dt;
  const g = GRAVITY[game.state.gravity];
  for (const mote of game.motes) {
    mote.x += (g.x * mote.drift + Math.sin(game.animTime + mote.y * 0.02) * 5) * dt;
    mote.y += (g.y * mote.drift + 3) * dt;
    if (mote.x < 0) mote.x += ROOM.w;
    if (mote.x > ROOM.w) mote.x -= ROOM.w;
    if (mote.y < 0) mote.y += ROOM.h;
    if (mote.y > ROOM.h) mote.y -= ROOM.h;
  }
  for (const particle of game.particles) {
    particle.x += particle.vx * dt;
    particle.y += particle.vy * dt;
    particle.vx *= 1 - dt * 2.4;
    particle.vy = particle.vy * (1 - dt * 2.4) + g.y * 160 * dt;
    particle.life -= dt;
  }
  game.particles = game.particles.filter((p) => p.life > 0);
  for (const floaterItem of game.floaters) {
    floaterItem.y -= 34 * dt;
    floaterItem.life -= dt;
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);

  if (game.screen !== 'play' || game.shotMode) return;

  if (game.decision) {
    game.decision.timer -= dt;
    if (game.decision.timer <= 0) {
      say('⏰ Too slow — the tower chose for you!', PALETTE.danger);
      chooseDecision(Math.random() > 0.5 ? 0 : 1);
    }
    return;
  }
  if (game.codeOpen) return;

  game.totalTime += dt;
  game.wingTimeLeft -= dt;
  if (game.wingTimeLeft <= 0) {
    game.wingTimeLeft = 120;
    say('⏰ The wing lurches — chamber reset, +2:00 on the tower!', PALETTE.danger);
    resetChamber('time');
    return;
  }

  const events = [];
  stepPhysics(game.state, { walk: currentWalk(), jump: jumpQueued }, dt, events);
  jumpQueued = false;
  handleEvents(events);
  updateLocks();

  if (game.allLocksOpen && playerOnDoorSurface(game.state)) {
    clearChamber();
  }
}

function draw() {
  ctx.fillStyle = '#17102a';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const backdrop = ctx.createRadialGradient(640, 330, 120, 640, 360, 760);
  backdrop.addColorStop(0, 'rgba(90,60,120,0.5)');
  backdrop.addColorStop(1, 'rgba(10,6,20,0)');
  ctx.fillStyle = backdrop;
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  drawRoom(ctx, game);
  drawHud(ctx, game);
  if (game.screen === 'title') drawTitleOverlay(ctx, game);
  if (game.screen === 'win') drawWinOverlay(ctx, game);
  drawDecisionPanel(ctx, game);
  drawCodeOverlay(ctx, game);
}

// Screenshot scenes: pose the real game mid-action, physics frozen, art alive.
function setupShot(name) {
  game.shotMode = true;
  game.screen = 'play';
  game.dialVelocity = 0;
  if (name === 'cover') {
    loadChamber(4);
    game.score = 1480;
    game.catsRescued = 1;
    game.hasKey = true;
    game.medalsEarned = new Set([0, 1, 2, 4]);
    game.wingTimeLeft = 227;
    const s = game.state;
    // THE HOOK, huge: gravity points at the ceiling, Wren walks it beside the
    // glowing EXIT while the sofa and cat fall UP past her. One glance, no prose.
    s.gravity = 'up';
    game.dialAngle = 0;
    s.flips = 2;
    s.flash = 0.85;
    s.player.x = 196;
    s.player.y = 0;
    s.player.w = 34;
    s.player.h = 54;
    s.player.grounded = true;
    s.player.face = 1;
    s.player.walkPhase = 2.2;
    const sofa = s.furniture[0];
    sofa.x = 300; sofa.y = 268; sofa.resting = false; sofa.fallSpeed = 520; sofa.rot = 0.13;
    const desk = s.furniture[1];
    desk.x = 96; desk.y = 0; desk.resting = true; desk.rot = 0;
    const crate = s.furniture[2];
    crate.x = 596; crate.y = 330; crate.resting = false; crate.fallSpeed = 380; crate.rot = -0.18;
    const clock = s.furniture[3];
    clock.x = ROOM.w - clock.w; clock.y = 0; clock.resting = true; clock.rot = 0;
    if (s.key) { s.key.taken = true; }
    if (s.cat) { s.cat.x = 486; s.cat.y = 288; }
    floater('GRAVITY \u25b2 CEILING', 392, 452, PALETTE.teal, 34);
    say('Key held \u2014 code and seal remain.', PALETTE.brass);
  } else if (name === 'flip') {
    loadChamber(0);
    game.score = 320;
    game.wingTimeLeft = 231;
    const s = game.state;
    s.gravity = 'up';
    game.dialAngle = 0;
    s.flips = 1;
    s.player.x = 300; s.player.y = 300; s.player.grounded = false;
    const sofa = s.furniture[0];
    sofa.x = 430; sofa.y = 250; sofa.resting = false; sofa.fallSpeed = 460; sofa.rot = 0.08;
    // The rest of the room has already answered the flip: table and plant on the ceiling.
    const table = s.furniture[1];
    table.x = 120; table.y = 0; table.resting = true;
    const plant = s.furniture[2];
    plant.x = 676; plant.y = 0; plant.resting = true;
    floater('GRAVITY ▲ CEILING', 392, 250, PALETTE.teal, 26);
    say('The sofa is not a floor, love. Until it lands.', PALETTE.cream);
  } else if (name === 'decision') {
    loadChamber(5);
    game.score = 2210;
    game.catsRescued = 2;
    game.medalsEarned = new Set([0, 1, 2, 3, 4, 5]);
    game.wingTimeLeft = 142;
    game.state.flips = 2;
    game.decision = { ...CHAMBERS[5].decision, timer: 4.2 };
    game.hoverOption = 0;
    say('⚠ Choose your down — 4 seconds!', PALETTE.danger);
  } else if (name === 'end') {
    loadChamber(8);
    game.screen = 'win';
    game.score = 4860;
    game.catsRescued = 3;
    game.totalFlips = 24;
    game.crushes = 1;
    game.totalTime = 402;
    game.medalsEarned = new Set([0, 1, 2, 3, 4, 5, 6, 7, 8, 11]);
    game.wingTimeLeft = 96;
    say('You escaped Vesper Spire!', PALETTE.brass);
  }
  game.locksScored = new Set(['key', 'code', 'seal']);
  updateLocks();
  if (name === 'end') {
    game.locksOpen = { key: true, code: true, seal: true };
    game.allLocksOpen = true;
    game.hasKey = true;
    game.codeSolved = true;
  }
}

loadChamber(0, false);
const shot = new URLSearchParams(location.search).get('shot');
if (shot) setupShot(shot);
else game.screen = 'title';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.033, (now - last) / 1000);
  last = now;
  update(dt);
  draw();
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

document.getElementById('status').textContent =
  'CEILINGWARD: flip gravity with the arrow keys, walk with A and D, jump with Space, ' +
  'open the keypad with E. Open all three locks and stand on the exit surface.';
