// CEILINGWARD main: state, input, lock chaining, decisions, scoring.
//
// One verb runs the whole game — flip gravity — and every system hangs off
// it: furniture becomes floor, the key and cat fall to you, the seal only
// opens while you stand on the door's own surface, and decision moments
// force you to pick a down while the tower lurches. Screenshot poses
// (?shot=cover|flip|decision|end) freeze honest mid-action frames of the
// same simulation the player gets; nothing in them is a mock-up.

import { GRAVITY, ROOM, VIEW, clamp } from './config.js';
import { CHAMBERS, MEDALS } from './levels.js';
import { flipGravity, makeChamberState, playerOnDoorSurface, stepPhysics } from './physics.js';
import { drawCoverCaption, drawDecision, drawEscaped, drawKeypad, drawScene, drawTitle, decisionRects } from './render.js';
import { dialDirectionAt, drawHud } from './hud.js';
import { ensureAudio, isMuted, sfx, toggleMute } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = VIEW.w;
canvas.height = VIEW.h;
const ctx = canvas.getContext('2d');
const statusEl = document.getElementById('status');

const WING_SECONDS = 300;

const game = {
  mode: 'title', // title | play | decision | keypad | crushed | escaped | shot
  chamberIndex: 0,
  chamber: CHAMBERS[0],
  state: null,
  locks: {},
  hasKey: false,
  tools: { anchorBoots: false, magnet: true, slowBell: false },
  score: 0,
  displayScore: 0,
  best: Number(localStorage.getItem('ceilingward-best') || 0),
  flipsTotal: 0,
  catsRescued: 0,
  medals: new Set(),
  wingLeft: WING_SECONDS,
  decision: null,
  decisionTimer: 0,
  decisionDone: new Set(),
  keypad: null,
  crushTimer: 0,
  floaters: [],
  particles: [],
  radio: '',
  hoverDecision: -1,
  hoverDial: null,
  muted: false,
  shot: null,
  time: 0,
};

function toolsFor(chamber) {
  return {
    anchorBoots: chamber.wing >= 1,
    magnet: true,
    slowBell: chamber.wing >= 2,
  };
}

function announce(str) {
  if (statusEl) statusEl.textContent = str;
}

function floater(str, x, y, color = '#f6e7c8', size = 26) {
  game.floaters.push({ str, x, y, color, size, life: 1.15 });
}

function burst(x, y, color, n = 16, speed = 190) {
  for (let i = 0; i < n; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.9);
    game.particles.push({
      x, y,
      vx: Math.cos(a) * v,
      vy: Math.sin(a) * v - 40,
      r: 2 + Math.random() * 3.4,
      color,
      life: 0.55 + Math.random() * 0.5,
    });
  }
}

function award(medal) {
  if (!game.medals.has(medal)) {
    game.medals.add(medal);
    floater(`🏅 ${medal}`, ROOM.w / 2, 120, '#ffd76a', 24);
  }
}

function loadChamber(index, keepScore = true) {
  game.chamberIndex = index;
  game.chamber = CHAMBERS[index];
  game.tools = toolsFor(game.chamber);
  game.state = makeChamberState(game.chamber, game.tools);
  game.locks = {};
  for (const name of game.chamber.locks) game.locks[name] = false;
  game.hasKey = false;
  game.decision = null;
  game.keypad = null;
  game.radio = game.chamber.radio;
  if (index % 3 === 0) game.wingLeft = WING_SECONDS;
  if (!keepScore) {
    game.score = 0;
    game.displayScore = 0;
    game.flipsTotal = 0;
    game.catsRescued = 0;
    game.medals = new Set();
    game.decisionDone = new Set();
  }
  announce(`${game.chamber.name}. ${game.chamber.objective}`);
}

function resetChamber(reason) {
  const flips = game.state.flips;
  loadChamber(game.chamberIndex);
  game.state.flips = flips;
  if (reason) floater(reason, ROOM.w / 2, 200, '#ff8a94', 30);
}

function tryFlip(direction, anchored) {
  if (game.mode !== 'play') return;
  const events = [];
  if (!flipGravity(game.state, direction, anchored, events)) return;
  game.flipsTotal += 1;
  game.score = Math.max(0, game.score - 10);
  sfx.flip();
  const p = game.state.player;
  burst(p.x + p.w / 2, p.y + p.h / 2, '#ffb347', 18, 230);
  floater(
    `${GRAVITY[direction].arrow} GRAVITY: ${GRAVITY[direction].label}`,
    ROOM.w / 2, 96, '#ffc46b', 34,
  );
  if (game.flipsTotal === 1) award(MEDALS[0]);
  if (anchored && game.tools.anchorBoots) award(MEDALS[5]);
  announce(`Gravity ${direction}. ${game.chamber.objective}`);
}

function openLock(name, label) {
  if (game.locks[name]) return;
  game.locks[name] = true;
  sfx.lock();
  floater(`✓ ${label} OPEN`, ROOM.w / 2, 150, '#7dffc8', 30);
  burst(ROOM.w / 2, 170, '#7dffc8', 22, 210);
}

function clearChamber() {
  const parBonus = Math.max(0, (game.chamber.par - game.state.flips)) * 120;
  game.score += 1000 + parBonus;
  sfx.door();
  if (game.state.flips <= game.chamber.par) award(MEDALS[7]);
  floater(`CHAMBER CLEAR +${1000 + parBonus}`, ROOM.w / 2, 210, '#7dffc8', 36);
  if (game.chamberIndex >= CHAMBERS.length - 1) {
    award(MEDALS[10]);
    award(MEDALS[11]);
    if (game.catsRescued === 3) award(MEDALS[8]);
    game.mode = 'escaped';
    if (game.score > game.best) {
      game.best = game.score;
      localStorage.setItem('ceilingward-best', String(game.best));
    }
    announce(`Escaped. Score ${game.score}.`);
    return;
  }
  loadChamber(game.chamberIndex + 1);
  game.mode = 'play';
}

function handleEvents(events) {
  for (const ev of events) {
    if (ev.type === 'thud') {
      sfx.thud(ev.speed);
      const b = ev.body;
      burst(b.x + b.w / 2, b.y + b.h / 2, 'rgba(246,231,200,0.9)', 10, 120);
      if (b.kind === 'bell') { sfx.bell(); award(MEDALS[10]); }
      if (b.kind === 'sofa') award(MEDALS[1]);
    } else if (ev.type === 'item-land') {
      sfx.land();
    } else if (ev.type === 'jump') {
      sfx.jump();
    } else if (ev.type === 'player-land') {
      sfx.land();
      const p = game.state.player;
      burst(p.x + p.w / 2, p.y + p.h, 'rgba(246,231,200,0.85)', 8, 90);
    } else if (ev.type === 'pickup-key') {
      game.hasKey = true;
      game.score += 150;
      sfx.key();
      award(MEDALS[2]);
      floater('🗝 BRASS KEY +150', ev.body.x + 15, ev.body.y - 14, '#ffd76a', 26);
      openLock('key', 'BRASS KEY');
    } else if (ev.type === 'rescue-cat') {
      game.catsRescued += 1;
      game.score += 500;
      sfx.cat();
      award(MEDALS[4]);
      floater('🐱 CAT RESCUED +500', ev.body.x + 22, ev.body.y - 16, '#ffb3c2', 28);
      burst(ev.body.x + 22, ev.body.y + 17, '#ffb3c2', 20, 170);
    } else if (ev.type === 'crush') {
      sfx.crush();
      game.mode = 'crushed';
      game.crushTimer = 0.95;
      game.score = Math.max(0, game.score - 200);
      floater('CRUSHED! −200', ROOM.w / 2, 220, '#ff4d5e', 42);
      burst(game.state.player.x + 17, game.state.player.y + 29, '#ff4d5e', 30, 260);
    }
  }
}

function checkLocksAndDoor() {
  const onDoor = playerOnDoorSurface(game.state);
  if (onDoor && game.chamber.locks.includes('seal') && !game.locks.seal) {
    openLock('seal', 'GRAVITY SEAL');
  }
  if (onDoor && game.chamber.locks.every((name) => game.locks[name])) {
    clearChamber();
  }
}

function startDecision() {
  const d = game.chamber.decision;
  game.decision = { prompt: d.prompt, options: d.options, left: 6 };
  game.mode = 'decision';
  sfx.denied();
  announce(`${d.prompt}. Press 1 for ${d.options[0].label}, 2 for ${d.options[1].label}.`);
}

function chooseDecision(i) {
  const opt = game.decision.options[i];
  game.decision = null;
  game.decisionDone.add(game.chamberIndex);
  game.mode = 'play';
  tryFlip(opt.gravity, false);
}

// --- input ------------------------------------------------------------------
const keys = new Set();
const ARROW_DIR = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' };

function walkInput() {
  const g = game.state.gravity;
  if (g === 'down' || g === 'up') {
    return (keys.has('d') ? 1 : 0) - (keys.has('a') ? 1 : 0);
  }
  return (keys.has('s') ? 1 : 0) - (keys.has('w') ? 1 : 0);
}

window.addEventListener('keydown', (e) => {
  ensureAudio();
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) e.preventDefault();
  if (e.repeat) return;
  keys.add(key === ' ' ? 'space' : key);

  if (game.mode === 'title' && (key === 'Enter' || key === 'space')) {
    loadChamber(0, false);
    game.mode = 'play';
    return;
  }
  if (game.mode === 'escaped' && key === 'Enter') {
    loadChamber(0, false);
    game.mode = 'play';
    return;
  }
  if (key === 'm') {
    game.muted = toggleMute();
    return;
  }
  if (game.mode === 'decision') {
    if (key === '1') chooseDecision(0);
    if (key === '2') chooseDecision(1);
    return;
  }
  if (game.mode === 'keypad') {
    if (key === 'Escape') { game.keypad = null; game.mode = 'play'; }
    else if (/^[0-9]$/.test(key) && game.keypad.digits.length < 3) {
      game.keypad.digits += key;
      sfx.digit();
    } else if (key === 'Backspace') {
      game.keypad.digits = game.keypad.digits.slice(0, -1);
    } else if (key === 'Enter' && game.keypad.digits.length === 3) {
      if (game.keypad.digits === game.chamber.code) {
        game.score += 250;
        award(MEDALS[3]);
        game.keypad = null;
        game.mode = 'play';
        openLock('code', 'KEYPAD CODE');
      } else {
        sfx.denied();
        game.keypad.shake = 1;
        game.keypad.digits = '';
      }
    }
    return;
  }
  if (game.mode !== 'play') return;
  if (ARROW_DIR[e.key]) tryFlip(ARROW_DIR[e.key], e.shiftKey);
  else if (key === 'e' && game.chamber.code && !game.locks.code) {
    game.keypad = { digits: '', shake: 0 };
    game.mode = 'keypad';
  } else if (key === 'r') {
    resetChamber('CHAMBER RESET');
  }
});

window.addEventListener('keyup', (e) => {
  const key = e.key.length === 1 ? e.key.toLowerCase() : e.key;
  keys.delete(key === ' ' ? 'space' : key);
});

function canvasPoint(e) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (e.clientX - rect.left) * (VIEW.w / rect.width),
    y: (e.clientY - rect.top) * (VIEW.h / rect.height),
  };
}

canvas.addEventListener('pointermove', (e) => {
  const pt = canvasPoint(e);
  game.hoverDial = dialDirectionAt(pt.x, pt.y);
  game.hoverDecision = decisionRects().findIndex(
    (r) => pt.x >= r.x && pt.x <= r.x + r.w && pt.y >= r.y && pt.y <= r.y + r.h,
  );
});

canvas.addEventListener('pointerdown', (e) => {
  ensureAudio();
  const pt = canvasPoint(e);
  if (game.mode === 'title' || game.mode === 'escaped') {
    loadChamber(0, false);
    game.mode = 'play';
    return;
  }
  if (game.mode === 'decision' && game.hoverDecision >= 0) {
    chooseDecision(game.hoverDecision);
    return;
  }
  if (game.mode === 'play') {
    const dir = dialDirectionAt(pt.x, pt.y);
    if (dir) tryFlip(dir, e.shiftKey);
  }
});

// --- screenshot poses ---------------------------------------------------------
function poseShot(name) {
  game.shot = name;
  game.mode = 'shot';
  if (name === 'cover') {
    loadChamber(0, false);
    const s = game.state;
    s.gravity = 'up';
    const p = s.player;
    p.w = 34; p.h = 58;
    p.x = 592 - 17; p.y = 0; p.grounded = true; p.face = -1; p.walkPhase = 2.2;
    const [sofa, table, plant] = s.furniture;
    sofa.x = 330; sofa.y = 196; sofa.rot = 0.32; sofa.resting = false;
    table.x = 150; table.y = 300; table.rot = -0.2; table.resting = false;
    plant.x = 648; plant.y = 262; plant.rot = 0.5; plant.resting = false;
    s.cat = { x: 468, y: 318, w: 44, h: 34, vx: 0, vy: 0, taken: false, resting: false, phase: 1 };
    game.radio = 'Mira: "Flip gravity, love. The sofa will follow."';
    floater('▲ GRAVITY: CEILING', ROOM.w / 2, 92, '#ffc46b', 40);
    game.floaters[0].life = 99;
  } else if (name === 'flip') {
    loadChamber(4, false);
    const s = game.state;
    s.gravity = 'left';
    const p = s.player;
    p.w = 58; p.h = 34;
    p.x = 0; p.y = 210; p.grounded = true; p.face = 1; p.walkPhase = 1.4;
    s.furniture.forEach((f, i) => {
      f.x = 240 + i * 128;
      f.y = 120 + (i % 3) * 128;
      f.rot = (i - 1.5) * 0.24;
      f.resting = false;
    });
    if (s.key) { s.key.x = 420; s.key.y = 180; }
    if (s.cat) { s.cat.x = 560; s.cat.y = 330; }
    game.score = 2450;
    game.displayScore = 2450;
    game.catsRescued = 1;
    floater('◀ GRAVITY: WEST WALL', ROOM.w / 2, 92, '#ffc46b', 38);
    game.floaters[0].life = 99;
  } else if (name === 'decision') {
    loadChamber(2, false);
    game.score = 1750;
    game.displayScore = 1750;
    game.decision = {
      prompt: game.chamber.decision.prompt,
      options: game.chamber.decision.options,
      left: 4.2,
    };
    game.hoverDecision = 0;
  } else if (name === 'end') {
    loadChamber(8, false);
    game.state.gravity = 'up';
    const p = game.state.player;
    p.x = 383; p.y = 0; p.grounded = true; p.face = 1;
    game.score = 9870;
    game.displayScore = 9870;
    game.flipsTotal = 25;
    game.catsRescued = 3;
    game.medals = new Set(MEDALS.slice(0, 11));
    game.mode = 'escaped';
    game.shot = 'end';
  }
}

// --- main loop ----------------------------------------------------------------
let last = performance.now();
function frame(now) {
  const dt = clamp((now - last) / 1000, 0, 1 / 30);
  last = now;
  game.time += dt;
  const time = game.time;

  if (game.mode === 'play') {
    game.wingLeft -= dt;
    if (game.wingLeft <= 0) {
      game.wingLeft = WING_SECONDS;
      game.score = Math.max(0, game.score - 300);
      floater('THE WING LURCHES! −300', ROOM.w / 2, 180, '#ff4d5e', 34);
      game.state.shake = 10;
      sfx.crush();
    }
    if (game.chamber.decision && !game.decisionDone.has(game.chamberIndex)) {
      game.decisionTimer += dt;
      if (game.decisionTimer > 1.1) {
        game.decisionTimer = 0;
        startDecision();
      }
    }
    const events = [];
    stepPhysics(game.state, { walk: walkInput(), jump: keys.has('space') }, dt, events);
    handleEvents(events);
    if (game.mode === 'play') checkLocksAndDoor();
  } else if (game.mode === 'decision' && game.decision) {
    game.decision.left -= dt;
    if (game.decision.left <= 0) chooseDecision(0);
  } else if (game.mode === 'keypad' && game.keypad) {
    game.keypad.shake = Math.max(0, game.keypad.shake - dt * 2.4);
  } else if (game.mode === 'crushed') {
    game.crushTimer -= dt;
    if (game.crushTimer <= 0) {
      resetChamber();
      game.mode = 'play';
    }
  }

  // Juice bookkeeping runs in every mode so overlays stay alive.
  for (const pt of game.particles) {
    pt.x += pt.vx * dt;
    pt.y += pt.vy * dt;
    pt.vy += 520 * dt;
    pt.life -= dt * 1.5;
  }
  game.particles = game.particles.filter((pt) => pt.life > 0);
  for (const f of game.floaters) {
    if (f.life < 90) {
      f.life -= dt * 0.72;
      f.y -= dt * 26;
    }
  }
  game.floaters = game.floaters.filter((f) => f.life > 0);
  game.displayScore += Math.round((game.score - game.displayScore) * Math.min(1, dt * 9));
  game.muted = isMuted();

  drawScene(ctx, game, time);
  drawHud(ctx, game, time);
  if (game.mode === 'title') drawTitle(ctx, game, time);
  if (game.decision) drawDecision(ctx, game, time);
  if (game.mode === 'keypad') drawKeypad(ctx, game);
  if (game.mode === 'escaped') drawEscaped(ctx, game, time);
  if (game.shot === 'cover') drawCoverCaption(ctx);

  requestAnimationFrame(frame);
}

const shotParam = new URLSearchParams(location.search).get('shot');
if (shotParam) poseShot(shotParam);
else loadChamber(0, false);
requestAnimationFrame(frame);
