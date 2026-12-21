// CEILINGWARD — four-way gravity physics. One system drives every chamber:
// flip gravity and the keeper, the sofa, the key and the cat all fall together;
// whatever lands becomes the new floor. Furniture is honest AABB, rotation is visual.

import { GRAVITY, PHYSICS, ROOM, clamp } from './config.js';
import { FURNITURE_SIZE } from './levels.js';

export function makeChamberState(chamber, tools) {
  const furniture = chamber.furniture.map((f, i) => {
    const size = FURNITURE_SIZE[f.kind];
    return {
      kind: f.kind, x: f.x, y: ROOM.h - size.h, w: size.w, h: size.h,
      vx: 0, vy: 0, rot: 0, rotV: 0, seed: i * 7 + 3, resting: true, fallSpeed: 0,
    };
  });
  const item = (pos, w, h) => pos ? {
    x: pos.x, y: pos.y, w, h, vx: 0, vy: 0, taken: false, resting: false, phase: Math.random() * 6,
  } : null;
  return {
    chamber,
    gravity: chamber.start.gravity,
    player: {
      x: chamber.start.x, y: ROOM.h - PHYSICS.playerH,
      w: PHYSICS.playerW, h: PHYSICS.playerH,
      vx: 0, vy: 0, grounded: true, face: 1, walkPhase: 0, squash: 0,
      anchored: false, trail: [],
    },
    furniture,
    key: item(chamber.key, 30, 30),
    cat: item(chamber.cat, 44, 34),
    tools,
    flips: 0,
    shake: 0,
    flash: 0,
    time: 0,
  };
}

export function doorRect(chamber) {
  const along = chamber.door.at;
  switch (chamber.door.surface) {
    case 'up': return { x: along * ROOM.w - 42, y: 0, w: 84, h: 118 };
    case 'down': return { x: along * ROOM.w - 42, y: ROOM.h - 118, w: 84, h: 118 };
    case 'left': return { x: 0, y: along * ROOM.h - 42, w: 118, h: 84 };
    default: return { x: ROOM.w - 118, y: along * ROOM.h - 42, w: 118, h: 84 };
  }
}

function overlaps(a, b) {
  return a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
}

// Move one body along one axis, resolving against room bounds and solid furniture.
function moveAxis(state, body, axis, amount, solids) {
  if (amount === 0) return false;
  body[axis] += amount;
  let hit = false;
  const limit = axis === 'x' ? ROOM.w - body.w : ROOM.h - body.h;
  if (body[axis] < 0) { body[axis] = 0; hit = true; }
  if (body[axis] > limit) { body[axis] = limit; hit = true; }
  for (const solid of solids) {
    if (solid === body || !overlaps(body, solid)) continue;
    if (amount > 0) body[axis] = solid[axis] - body[axis === 'x' ? 'w' : 'h'];
    else body[axis] = solid[axis] + solid[axis === 'x' ? 'w' : 'h'];
    hit = true;
  }
  return hit;
}

function fallCap(state) {
  return state.tools.slowBell ? PHYSICS.slowBellCap : PHYSICS.furnitureFallCap;
}

// Furniture and loose items: accelerate along gravity, land with weight.
function stepLoose(state, body, dt, events, isFurniture) {
  const g = GRAVITY[state.gravity];
  body.vx += g.x * PHYSICS.gravityAccel * dt;
  body.vy += g.y * PHYSICS.gravityAccel * dt;
  const cap = fallCap(state);
  body.vx = clamp(body.vx, -cap, cap);
  body.vy = clamp(body.vy, -cap, cap);
  const speedAlong = Math.abs(g.x ? body.vx : body.vy);
  const solids = state.furniture.filter((f) => f !== body);
  const hitX = moveAxis(state, body, 'x', body.vx * dt, solids);
  const hitY = moveAxis(state, body, 'y', body.vy * dt, solids);
  const landed = (g.x !== 0 && hitX) || (g.y !== 0 && hitY);
  if (landed) {
    if (speedAlong > 240 && !body.resting) {
      events.push({ type: isFurniture ? 'thud' : 'item-land', body, speed: speedAlong });
      if (isFurniture) state.shake = Math.max(state.shake, Math.min(9, speedAlong / 90));
    }
    if (g.x) body.vx = 0; else body.vy = 0;
    body.resting = true;
    body.rotV = 0;
  } else if (speedAlong > 30) {
    body.resting = false;
    if (isFurniture) body.rotV = clamp(body.rotV + dt * 0.4, -0.5, 0.5);
  }
  body.fallSpeed = speedAlong;
  if (isFurniture) {
    body.rot += body.rotV * dt;
    if (body.resting) body.rot *= Math.max(0, 1 - dt * 9);
  }
  return landed;
}

export function flipGravity(state, direction, anchored, events) {
  if (direction === state.gravity) return false;
  state.gravity = direction;
  state.flips += 1;
  state.flash = 1;
  state.shake = Math.max(state.shake, 5);
  const p = state.player;
  p.anchored = anchored && state.tools.anchorBoots;
  // The keeper's body turns with the room: tall on floor/ceiling, long on walls.
  const horizontal = direction === 'left' || direction === 'right';
  const cx = p.x + p.w / 2;
  const cy = p.y + p.h / 2;
  p.w = horizontal ? PHYSICS.playerH : PHYSICS.playerW;
  p.h = horizontal ? PHYSICS.playerW : PHYSICS.playerH;
  p.x = clamp(cx - p.w / 2, 0, ROOM.w - p.w);
  p.y = clamp(cy - p.h / 2, 0, ROOM.h - p.h);
  if (!p.anchored) { p.vx *= 0.25; p.vy *= 0.25; p.grounded = false; }
  for (const f of state.furniture) { f.resting = false; f.rotV = (f.seed % 5 - 2) * 0.14; }
  if (state.key && !state.key.taken) state.key.resting = false;
  if (state.cat && !state.cat.taken) state.cat.resting = false;
  events.push({ type: 'flip', direction, anchored: p.anchored });
  return true;
}

// One simulation step. input: {walk:-1|0|1 along the surface, jump:boolean}
export function stepPhysics(state, input, dt, events) {
  const g = GRAVITY[state.gravity];
  const p = state.player;
  state.time += dt;
  state.shake = Math.max(0, state.shake - dt * 26);
  state.flash = Math.max(0, state.flash - dt * 3.2);

  for (const f of state.furniture) stepLoose(state, f, dt, events, true);
  if (state.key && !state.key.taken) {
    stepLoose(state, state.key, dt, events, false);
    if (state.tools.magnet && !state.key.resting) {
      // Brass Magnet: the key drifts toward the keeper while it falls.
      state.key.x += clamp((p.x + p.w / 2) - (state.key.x + 15), -1, 1) * 90 * dt;
    }
  }
  if (state.cat && !state.cat.taken) stepLoose(state, state.cat, dt, events, false);

  // Crush: fast furniture arriving where the keeper stands resets the chamber.
  for (const f of state.furniture) {
    if (f.fallSpeed > 330 && overlaps(p, f)) {
      events.push({ type: 'crush', body: f });
      return;
    }
  }

  // Walk along the surface you stand on; jump against gravity.
  const walkAxis = g.y !== 0 ? 'x' : 'y';
  const fallAxis = g.y !== 0 ? 'y' : 'x';
  const walkVel = walkAxis === 'x' ? 'vx' : 'vy';
  const fallVel = fallAxis === 'x' ? 'vx' : 'vy';
  const target = input.walk * PHYSICS.walkSpeed;
  p[walkVel] += clamp(target - p[walkVel], -2600 * dt, 2600 * dt);
  if (input.walk !== 0) {
    p.face = input.walk;
    p.walkPhase += dt * 11;
  }
  if (!p.anchored) {
    p[fallVel] += (g.x || g.y) * PHYSICS.gravityAccel * dt;
    p[fallVel] = clamp(p[fallVel], -900, 900);
  } else {
    p[fallVel] = 0;
  }
  if (input.jump && (p.grounded || p.anchored)) {
    p.anchored = false;
    p[fallVel] = -(g.x || g.y) * PHYSICS.jumpSpeed;
    p.grounded = false;
    p.squash = -0.35;
    events.push({ type: 'jump' });
  }

  const wasGrounded = p.grounded;
  const fallSpeedBefore = Math.abs(p[fallVel]);
  // Furniture is a one-way platform relative to gravity: the keeper walks in front
  // of a sofa that shares her surface, jumps through it from below, and lands on
  // top of it when falling. Without this, a ceiling sofa walls off the EXIT.
  moveAxis(state, p, walkAxis, p[walkVel] * dt, []);
  let hitFall = moveAxis(state, p, fallAxis, p[fallVel] * dt, []);
  const gravitySign = g.x || g.y;
  if (Math.sign(p[fallVel]) === gravitySign || p[fallVel] === 0) {
    for (const f of state.furniture) {
      if (!overlaps(p, f)) continue;
      const sizeKey = fallAxis === 'x' ? 'w' : 'h';
      p[fallAxis] = gravitySign > 0 ? f[fallAxis] - p[sizeKey] : f[fallAxis] + f[sizeKey];
      hitFall = true;
    }
  }
  p.grounded = p.anchored || (hitFall && Math.sign(p[fallVel] || (g.x || g.y)) === (g.x || g.y));
  if (hitFall) {
    if (!wasGrounded && fallSpeedBefore > 300) {
      p.squash = 0.4;
      events.push({ type: 'player-land', speed: fallSpeedBefore });
    }
    p[fallVel] = 0;
  }
  p.squash *= Math.max(0, 1 - dt * 10);

  // Motion trail while falling fast — the screenshot must feel the drop.
  p.trail.unshift({ x: p.x + p.w / 2, y: p.y + p.h / 2, life: 1 });
  if (p.trail.length > 14) p.trail.pop();
  for (const t of p.trail) t.life -= dt * 3.4;
  p.trail = p.trail.filter((t) => t.life > 0);

  if (state.key && !state.key.taken && overlaps(p, state.key)) {
    state.key.taken = true;
    events.push({ type: 'pickup-key', body: state.key });
  }
  if (state.cat && !state.cat.taken && overlaps(p, state.cat)) {
    state.cat.taken = true;
    events.push({ type: 'rescue-cat', body: state.cat });
  }
}

export function playerOnDoorSurface(state) {
  const p = state.player;
  const surface = state.chamber.door.surface;
  if (state.gravity !== surface || !p.grounded) return false;
  const door = doorRect(state.chamber);
  const pad = 26;
  return p.x + p.w > door.x - pad && p.x < door.x + door.w + pad &&
    p.y + p.h > door.y - pad && p.y < door.y + door.h + pad;
}
