// CEILINGWARD renderer: one painterly chamber filling the frame.
//
// Composition rules learned the hard way: the room is scaled 1.25x so it
// owns the screenshot, Wren is drawn ~1.95x her sprite size and the cat
// 1.8x so the keeper reads at thumbnail size, the EXIT sign is oversized
// and glowing, and a single sunset rakes in from the right-hand window so
// every surface shares one light. The gravity arrow is drawn pointing at
// the surface gravity pulls toward — never away from it.

import { GRAVITY, PALETTE, ROOM, VIEW, clamp, seeded } from './config.js';
import { doorRect } from './physics.js';
import { drawCat, drawFurniture, drawKey, drawPadlock, drawShadow, drawWren } from './sprites.js';

const WREN_SCALE = 1.56; // x ROOM.scale = 1.95 on screen
const CAT_SCALE = 1.44; //  x ROOM.scale = 1.80 on screen

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function vgrad(ctx, y0, y1, stops) {
  const g = ctx.createLinearGradient(0, y0, 0, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

// --- backdrop outside the room: dusk canyon, the tower leaning over it -----
function drawBackdrop(ctx, time) {
  ctx.fillStyle = vgrad(ctx, 0, VIEW.h, [[0, '#2a1a3e'], [0.55, '#4a2547'], [1, '#170f26']]);
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  // Low sun, right side — the one light source for the whole scene.
  const sunX = 1090;
  const sunY = 470;
  const halo = ctx.createRadialGradient(sunX, sunY, 10, sunX, sunY, 420);
  halo.addColorStop(0, 'rgba(255,160,70,0.55)');
  halo.addColorStop(0.4, 'rgba(255,110,60,0.18)');
  halo.addColorStop(1, 'rgba(255,110,60,0)');
  ctx.fillStyle = halo;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.fillStyle = '#ffd9a0';
  ctx.beginPath(); ctx.arc(sunX, sunY, 34, 0, Math.PI * 2); ctx.fill();
  // Canyon strata silhouettes, nearer = darker.
  const ridge = (baseY, amp, color, seed) => {
    const rand = seeded(seed);
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(0, VIEW.h);
    for (let x = 0; x <= VIEW.w; x += 64) {
      ctx.lineTo(x, baseY + Math.sin(x * 0.004 + seed) * amp + rand() * 14);
    }
    ctx.lineTo(VIEW.w, VIEW.h);
    ctx.closePath();
    ctx.fill();
  };
  ridge(560, 26, '#3c2140', 11);
  ridge(630, 20, '#2a1733', 23);
  // Mira's balloon, bobbing far below the tower.
  const bx = 150 + Math.sin(time * 0.22) * 14;
  const by = 596 + Math.sin(time * 0.5) * 6;
  ctx.save();
  ctx.translate(bx, by);
  ctx.fillStyle = '#b84a6e';
  ctx.beginPath(); ctx.ellipse(0, 0, 30, 36, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#8e3355';
  ctx.beginPath(); ctx.ellipse(-11, 0, 9, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(11, 0, 9, 34, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(246,231,200,0.7)';
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  ctx.moveTo(-16, 30); ctx.lineTo(-9, 52);
  ctx.moveTo(16, 30); ctx.lineTo(9, 52);
  ctx.stroke();
  ctx.fillStyle = '#7a4a2c';
  rr(ctx, -12, 52, 24, 16, 3); ctx.fill();
  ctx.restore();
}

// --- the room shell ---------------------------------------------------------
function drawRoomShell(ctx, game, time) {
  const { chamber } = game;
  // Wall: warm plaster gradient with a seeded damask dot pattern.
  ctx.fillStyle = vgrad(ctx, 0, ROOM.h, [[0, PALETTE.wallTop], [0.6, '#57354f'], [1, PALETTE.wallBottom]]);
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  const rand = seeded(100 + game.chamberIndex * 17);
  ctx.fillStyle = 'rgba(246,231,200,0.055)';
  for (let y = 26; y < ROOM.h - 60; y += 44) {
    for (let x = 24 + ((y / 44) % 2) * 22; x < ROOM.w - 16; x += 44) {
      ctx.beginPath();
      ctx.moveTo(x, y - 6); ctx.lineTo(x + 5, y); ctx.lineTo(x, y + 6); ctx.lineTo(x - 5, y);
      ctx.closePath(); ctx.fill();
    }
  }
  // Sunset window on the east wall, light shaft raking left across the room.
  const wx = ROOM.w - 168;
  const wy = 66;
  const ww = 118;
  const wh = 196;
  const shaft = ctx.createLinearGradient(wx, wy, wx - 520, wy + 300);
  shaft.addColorStop(0, 'rgba(255,170,80,0.30)');
  shaft.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(wx, wy + 8);
  ctx.lineTo(wx + ww, wy + 8);
  ctx.lineTo(wx - 300, ROOM.h - 30);
  ctx.lineTo(wx - 560, ROOM.h - 110);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = vgrad(ctx, wy, wy + wh, [[0, '#ffd9a0'], [0.5, '#ff9a52'], [1, '#c44a63']]);
  rr(ctx, wx, wy, ww, wh, 52); ctx.fill();
  ctx.fillStyle = 'rgba(90,40,70,0.85)';
  ctx.beginPath();
  ctx.moveTo(wx, wy + wh);
  ctx.lineTo(wx + 34, wy + wh - 58);
  ctx.lineTo(wx + 70, wy + wh - 30);
  ctx.lineTo(wx + ww, wy + wh - 66);
  ctx.lineTo(wx + ww, wy + wh);
  ctx.closePath(); ctx.fill();
  ctx.strokeStyle = PALETTE.woodDark;
  ctx.lineWidth = 7;
  rr(ctx, wx, wy, ww, wh, 52); ctx.stroke();
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(wx + ww / 2, wy + 4); ctx.lineTo(wx + ww / 2, wy + wh - 4);
  ctx.moveTo(wx + 4, wy + wh / 2); ctx.lineTo(wx + ww - 4, wy + wh / 2);
  ctx.stroke();
  // Bookshelf hint on the west wall for the Library wing, gears above.
  if (chamber.wing === 0) {
    const shelfRand = seeded(41 + game.chamberIndex);
    for (let row = 0; row < 3; row++) {
      const sy = 120 + row * 92;
      ctx.fillStyle = PALETTE.woodDark;
      ctx.fillRect(18, sy + 62, 150, 8);
      let bx = 24;
      while (bx < 152) {
        const bw = 10 + shelfRand() * 9;
        const bh = 40 + shelfRand() * 20;
        const hues = ['#7a3b4f', '#2c5f5a', '#8a5a30', '#4a3a6e', '#93502e'];
        ctx.fillStyle = hues[Math.floor(shelfRand() * hues.length)];
        ctx.fillRect(bx, sy + 62 - bh, bw, bh);
        bx += bw + 2.5;
      }
    }
  }
  // Clockwork gears turning slowly behind the plaster, top-left corner.
  const gear = (cx, cy, r, teeth, speed) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(time * speed);
    ctx.fillStyle = 'rgba(232,179,75,0.20)';
    for (let i = 0; i < teeth; i++) {
      ctx.save();
      ctx.rotate((i / teeth) * Math.PI * 2);
      ctx.fillRect(r - 4, -5, 12, 10);
      ctx.restore();
    }
    ctx.beginPath(); ctx.arc(0, 0, r, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(58,39,69,0.9)';
    ctx.beginPath(); ctx.arc(0, 0, r * 0.38, 0, Math.PI * 2); ctx.fill();
    ctx.restore();
  };
  gear(66, 58, 40, 10, 0.16);
  gear(132, 40, 26, 8, -0.24);
  // Wainscot + skirting on every surface: any of them can become the floor.
  ctx.fillStyle = 'rgba(44,26,38,0.55)';
  ctx.fillRect(0, ROOM.h - 46, ROOM.w, 46);
  ctx.fillRect(0, 0, ROOM.w, 30);
  ctx.fillRect(0, 0, 26, ROOM.h);
  ctx.fillRect(ROOM.w - 26, 0, 26, ROOM.h);
  ctx.strokeStyle = 'rgba(255,170,90,0.35)';
  ctx.lineWidth = 2;
  ctx.strokeRect(26, 30, ROOM.w - 52, ROOM.h - 76);
  // Floorboards catching the sunset.
  ctx.strokeStyle = 'rgba(20,10,18,0.35)';
  ctx.lineWidth = 1.4;
  for (let x = 40; x < ROOM.w; x += 52) {
    ctx.beginPath(); ctx.moveTo(x, ROOM.h - 46); ctx.lineTo(x - 14, ROOM.h); ctx.stroke();
  }
  void rand;
}

// Clue painting: the keypad code drawn as counted icons, in plain sight.
function drawPainting(ctx, game, time) {
  const { chamber } = game;
  if (!chamber.code) return;
  const px = 300;
  const py = 74;
  const pw = 196;
  const ph = 128;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = PALETTE.woodDark;
  rr(ctx, px - 9, py - 9, pw + 18, ph + 18, 8); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.5;
  rr(ctx, px - 9, py - 9, pw + 18, ph + 18, 8); ctx.stroke();
  ctx.fillStyle = vgrad(ctx, py, py + ph, [[0, '#241a3e'], [1, '#4a2547']]);
  ctx.fillRect(px, py, pw, ph);
  const digits = chamber.code.split('').map(Number);
  const kinds = ['star', 'moon', 'comet'];
  digits.forEach((count, col) => {
    const cx = px + 34 + col * 64;
    for (let i = 0; i < count; i++) {
      const ix = cx + (i % 3 - 1) * 17;
      const iy = py + 30 + Math.floor(i / 3) * 30 + Math.sin(time * 2 + i + col) * 1.6;
      if (kinds[col] === 'star') {
        ctx.fillStyle = '#ffd76a';
        ctx.beginPath();
        for (let p = 0; p < 10; p++) {
          const a = -Math.PI / 2 + p * Math.PI / 5;
          const rad = p % 2 === 0 ? 8 : 3.4;
          const vx = ix + Math.cos(a) * rad;
          const vy = iy + Math.sin(a) * rad;
          if (p === 0) ctx.moveTo(vx, vy); else ctx.lineTo(vx, vy);
        }
        ctx.closePath(); ctx.fill();
      } else if (kinds[col] === 'moon') {
        ctx.fillStyle = '#f6e7c8';
        ctx.beginPath(); ctx.arc(ix, iy, 8, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#33204a';
        ctx.beginPath(); ctx.arc(ix + 4, iy - 2, 6.6, 0, Math.PI * 2); ctx.fill();
      } else {
        ctx.strokeStyle = '#9adbe8';
        ctx.lineWidth = 2.6;
        ctx.beginPath(); ctx.moveTo(ix + 8, iy - 8); ctx.lineTo(ix - 8, iy + 7); ctx.stroke();
        ctx.fillStyle = '#dff6ff';
        ctx.beginPath(); ctx.arc(ix + 8, iy - 8, 4.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    if (count === 0) text(ctx, '—', cx, py + 42, 20, 'rgba(246,231,200,0.6)', 'center');
  });
  text(ctx, 'count the painting', px + pw / 2, py + ph - 14, 13, 'rgba(246,231,200,0.75)', 'center', 'italic');
  ctx.restore();
}

// The EXIT: oversized glowing sign, door slab, one padlock per lock.
function drawDoor(ctx, game, time) {
  const { chamber, locks } = game;
  const door = doorRect(chamber);
  const surface = chamber.door.surface;
  const allOpen = chamber.locks.every((l) => locks[l]);
  ctx.save();
  const cx = door.x + door.w / 2;
  const cy = door.y + door.h / 2;
  ctx.translate(cx, cy);
  const rot = { down: 0, up: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[surface];
  ctx.rotate(rot);
  const dw = 92;
  const dh = 128;
  // Glow spills from the crack, stronger once every lock is open.
  const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 150);
  glow.addColorStop(0, allOpen ? 'rgba(80,255,190,0.5)' : 'rgba(255,190,90,0.34)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(-150, -150, 300, 300);
  ctx.fillStyle = vgrad(ctx, -dh / 2, dh / 2, [[0, '#5d3a24'], [1, '#38220f']]);
  rr(ctx, -dw / 2, -dh / 2, dw, dh, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3.4;
  rr(ctx, -dw / 2, -dh / 2, dw, dh, 10); ctx.stroke();
  ctx.strokeStyle = 'rgba(20,10,6,0.5)';
  ctx.lineWidth = 1.6;
  for (const px of [-dw / 6, dw / 6]) {
    ctx.beginPath(); ctx.moveTo(px, -dh / 2 + 8); ctx.lineTo(px, dh / 2 - 8); ctx.stroke();
  }
  // EXIT sign: the biggest word in the room, readable across the thumbnail.
  // Counter-rotate it: a ceiling door must not turn the sign into "LIXE".
  const pulse = 0.85 + Math.sin(time * 3.2) * 0.15;
  ctx.save();
  ctx.translate(0, -dh / 2 - 25);
  ctx.rotate(-rot);
  ctx.shadowColor = allOpen ? 'rgba(80,255,190,0.95)' : 'rgba(255,150,60,0.95)';
  ctx.shadowBlur = 22 * pulse;
  ctx.fillStyle = allOpen ? '#7dffc8' : '#ffc46b';
  rr(ctx, -52, -19, 104, 38, 8); ctx.fill();
  ctx.shadowBlur = 0;
  text(ctx, 'EXIT', 0, 1, 30, '#2a1408', 'center');
  ctx.restore();
  // Padlocks in a row across the slab.
  const names = chamber.locks;
  names.forEach((name, i) => {
    const lx = (i - (names.length - 1) / 2) * 34;
    drawPadlock(ctx, lx, 6, 30, Boolean(locks[name]), time);
  });
  // Seal hint: stand on this surface.
  if (chamber.locks.includes('seal') && !locks.seal) {
    ctx.save();
    ctx.translate(0, dh / 2 - 16);
    ctx.rotate(-rot);
    text(ctx, `${GRAVITY[surface].arrow} stand here`, 0, 0, 14, 'rgba(246,231,200,0.9)', 'center', 'italic');
    ctx.restore();
  }
  ctx.restore();
}

function shadowFor(ctx, body, gravity) {
  // Contact shadow projected onto the surface gravity pulls toward.
  const g = GRAVITY[gravity];
  let sx = body.x + body.w / 2;
  let sy = body.y + body.h / 2;
  if (g.y === 1) sy = ROOM.h - 8;
  if (g.y === -1) sy = 8;
  if (g.x === -1) sx = 8;
  if (g.x === 1) sx = ROOM.w - 8;
  const dist = Math.abs(g.y ? sy - (body.y + body.h / 2) : sx - (body.x + body.w / 2));
  const alpha = clamp(0.4 - dist / 1400, 0.08, 0.4);
  drawShadow(ctx, sx, sy, body.w * 0.92, alpha);
}

function drawEntities(ctx, game, time) {
  const { state } = game;
  for (const f of state.furniture) shadowFor(ctx, f, state.gravity);
  for (const f of state.furniture) {
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.rotate(f.rot);
    ctx.translate(-f.w / 2, -f.h / 2);
    drawFurniture(ctx, f, time);
    ctx.restore();
  }
  if (state.key && !state.key.taken) {
    ctx.save();
    ctx.translate(state.key.x + 15, state.key.y + 15 + Math.sin(time * 2.6) * 3);
    ctx.scale(1.35, 1.35);
    drawKey(ctx, time);
    ctx.restore();
  }
  if (state.cat && !state.cat.taken) {
    const cat = state.cat;
    shadowFor(ctx, cat, state.gravity);
    ctx.save();
    ctx.translate(cat.x + cat.w / 2, cat.y + cat.h);
    ctx.rotate({ down: 0, up: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[state.gravity]);
    ctx.scale(CAT_SCALE, CAT_SCALE);
    drawCat(ctx, time, false);
    ctx.restore();
  }
  // Wren's motion trail ghosts, then Wren herself, big and rim-lit.
  const p = state.player;
  for (const t of p.trail) {
    ctx.fillStyle = `rgba(29,158,143,${0.16 * t.life})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 15 * t.life + 5, 0, Math.PI * 2);
    ctx.fill();
  }
  shadowFor(ctx, p, state.gravity);
  const falling = !p.grounded && !p.anchored;
  ctx.save();
  // Feet anchor depends on which surface is "down" for her.
  const anchors = {
    down: [p.x + p.w / 2, p.y + p.h],
    up: [p.x + p.w / 2, p.y],
    left: [p.x, p.y + p.h / 2],
    right: [p.x + p.w, p.y + p.h / 2],
  };
  const [ax, ay] = anchors[state.gravity];
  ctx.translate(ax, ay);
  ctx.rotate({ down: 0, up: Math.PI, left: Math.PI / 2, right: -Math.PI / 2 }[state.gravity]);
  ctx.scale(WREN_SCALE, WREN_SCALE);
  drawWren(ctx, time, p.walkPhase, p.face, p.squash, falling);
  ctx.restore();
  if (p.anchored) {
    text(ctx, '⚓ ANCHORED', p.x + p.w / 2, p.y - 16, 15, PALETTE.amber, 'center');
  }
}

function drawParticles(ctx, game) {
  for (const pt of game.particles) {
    ctx.fillStyle = pt.color;
    ctx.globalAlpha = clamp(pt.life, 0, 1);
    ctx.beginPath();
    ctx.arc(pt.x, pt.y, pt.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function drawFloaters(ctx, game) {
  for (const f of game.floaters) {
    const scale = 1 + Math.max(0, Math.min(f.life, 1.15) - 0.75) * 1.6;
    ctx.save();
    ctx.translate(f.x, f.y);
    ctx.scale(scale, scale);
    ctx.globalAlpha = clamp(f.life * 1.4, 0, 1);
    ctx.shadowColor = 'rgba(0,0,0,0.65)';
    ctx.shadowBlur = 6;
    text(ctx, f.str, 0, 0, f.size, f.color, 'center');
    ctx.restore();
  }
  ctx.globalAlpha = 1;
}

// Dust motes drifting in the sunset shaft — the room breathes even idle.
function drawMotes(ctx, time) {
  const rand = seeded(777);
  ctx.fillStyle = 'rgba(255,205,140,0.5)';
  for (let i = 0; i < 42; i++) {
    const mx = (rand() * ROOM.w + time * (6 + rand() * 10)) % ROOM.w;
    const my = (rand() * ROOM.h + Math.sin(time * 0.7 + i) * 12 + ROOM.h) % ROOM.h;
    ctx.globalAlpha = 0.12 + rand() * 0.3;
    ctx.beginPath();
    ctx.arc(mx, my, 1 + rand() * 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

export function drawScene(ctx, game, time) {
  drawBackdrop(ctx, time);
  const { state } = game;
  ctx.save();
  if (state.shake > 0.2) {
    ctx.translate((Math.random() - 0.5) * state.shake, (Math.random() - 0.5) * state.shake);
  }
  ctx.translate(ROOM.x, ROOM.y);
  ctx.scale(ROOM.scale, ROOM.scale);
  // Room drop shadow + brass frame.
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.7)';
  ctx.shadowBlur = 34;
  ctx.fillStyle = PALETTE.plum;
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  ctx.restore();
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, ROOM.w, ROOM.h);
  ctx.clip();
  drawRoomShell(ctx, game, time);
  drawPainting(ctx, game, time);
  drawDoor(ctx, game, time);
  drawEntities(ctx, game, time);
  drawParticles(ctx, game);
  drawMotes(ctx, time);
  drawFloaters(ctx, game);
  if (state.flash > 0.02) {
    ctx.fillStyle = `rgba(255,230,190,${state.flash * 0.22})`;
    ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  }
  ctx.restore();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.strokeRect(0, 0, ROOM.w, ROOM.h);
  ctx.restore();
  // Vignette to seat the frame.
  const vig = ctx.createRadialGradient(VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.42, VIEW.w / 2, VIEW.h / 2, VIEW.h * 0.95);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(8,4,16,0.5)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
}

// --- overlays (screen space) ------------------------------------------------
export function decisionRects() {
  return [
    { x: 250, y: 452, w: 360, h: 118 },
    { x: 670, y: 452, w: 360, h: 118 },
  ];
}

export function drawDecision(ctx, game, time) {
  const d = game.decision;
  if (!d) return;
  ctx.fillStyle = 'rgba(16,8,26,0.55)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const urgency = d.left < 2 ? PALETTE.danger : PALETTE.amber;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.8)';
  ctx.shadowBlur = 16;
  text(ctx, d.prompt, VIEW.w / 2, 372, 40, PALETTE.cream, 'center');
  ctx.restore();
  text(ctx, `CHOOSE YOUR DOWN — ${Math.ceil(d.left)}`, VIEW.w / 2, 416, 24, urgency, 'center');
  decisionRects().forEach((r, i) => {
    const opt = d.options[i];
    const hover = game.hoverDecision === i;
    const bob = Math.sin(time * 3 + i * 2) * 3;
    ctx.save();
    ctx.translate(0, bob);
    ctx.fillStyle = hover ? 'rgba(90,50,80,0.96)' : 'rgba(42,26,52,0.94)';
    rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.fill();
    ctx.strokeStyle = hover ? PALETTE.amber : PALETTE.brass;
    ctx.lineWidth = hover ? 4 : 2.5;
    rr(ctx, r.x, r.y, r.w, r.h, 16); ctx.stroke();
    text(ctx, `${i + 1}`, r.x + 34, r.y + 40, 34, PALETTE.amber, 'center');
    text(ctx, `${GRAVITY[opt.gravity].arrow} ${opt.label}`, r.x + r.w / 2 + 14, r.y + 40, 32, PALETTE.cream, 'center');
    text(ctx, opt.note, r.x + r.w / 2, r.y + 84, 17, 'rgba(246,231,200,0.85)', 'center', 'italic');
    ctx.restore();
  });
}

export function drawKeypad(ctx, game) {
  if (!game.keypad) return;
  ctx.fillStyle = 'rgba(16,8,26,0.6)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  const w = 340;
  const h = 300;
  const x = (VIEW.w - w) / 2;
  const y = (VIEW.h - h) / 2;
  const shakeX = game.keypad.shake > 0 ? Math.sin(game.keypad.shake * 40) * 6 * game.keypad.shake : 0;
  ctx.save();
  ctx.translate(shakeX, 0);
  ctx.fillStyle = 'rgba(38,24,50,0.97)';
  rr(ctx, x, y, w, h, 18); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  rr(ctx, x, y, w, h, 18); ctx.stroke();
  text(ctx, 'KEYPAD', VIEW.w / 2, y + 42, 30, PALETTE.cream, 'center');
  text(ctx, game.chamber.clue, VIEW.w / 2, y + 76, 15, 'rgba(246,231,200,0.8)', 'center', 'italic');
  const entered = game.keypad.digits.padEnd(3, '·');
  text(ctx, entered.split('').join('  '), VIEW.w / 2, y + 138, 58, PALETTE.amber, 'center');
  text(ctx, 'type 3 digits · ENTER to try · ESC to step back', VIEW.w / 2, y + h - 42, 15, 'rgba(246,231,200,0.75)', 'center');
  ctx.restore();
}

export function drawTitle(ctx, game, time) {
  ctx.fillStyle = 'rgba(14,7,24,0.42)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 22;
  text(ctx, 'CEILINGWARD', VIEW.w / 2, 196, 96, PALETTE.cream, 'center');
  ctx.restore();
  text(ctx, 'Flip gravity. Walk the ceiling. Escape the falling tower.', VIEW.w / 2, 258, 27, PALETTE.amber, 'center', 'italic');
  text(ctx, '9 chambers · 3 wings · 3 locks on every door · 3 cats · par 27 flips', VIEW.w / 2, 306, 21, 'rgba(246,231,200,0.92)', 'center');
  const lines = [
    '← ↑ ↓ →   flip gravity to that surface',
    'A / D walk · SPACE jump · SHIFT+arrow anchor flip',
    'E keypad (count the painting) · 1 / 2 choose your down · R reset · M mute',
  ];
  lines.forEach((line, i) => {
    text(ctx, line, VIEW.w / 2, 372 + i * 36, 20, 'rgba(246,231,200,0.88)', 'center');
  });
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER — OR CLICK — TO CLIMB', VIEW.w / 2, 540, 28, '#7dffc8', 'center');
  ctx.globalAlpha = 1;
  if (game.best > 0) {
    text(ctx, `best score ${game.best}`, VIEW.w / 2, 588, 18, 'rgba(246,231,200,0.7)', 'center');
  }
}

export function drawEscaped(ctx, game, time) {
  ctx.fillStyle = 'rgba(14,7,24,0.5)';
  ctx.fillRect(0, 0, VIEW.w, VIEW.h);
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.85)';
  ctx.shadowBlur = 22;
  text(ctx, 'YOU FELL OUT OF THE TOWER', VIEW.w / 2, 210, 58, PALETTE.cream, 'center');
  ctx.restore();
  text(ctx, 'Mira catches you in the balloon. The sofa was, briefly, a floor.', VIEW.w / 2, 268, 23, PALETTE.amber, 'center', 'italic');
  const rows = [
    `score ${game.score}   ·   best ${Math.max(game.best, game.score)}`,
    `flips ${game.flipsTotal} (par 27)   ·   cats rescued ${game.catsRescued}/3`,
    `medals ${game.medals.size}/12 — ${[...game.medals].slice(0, 4).join(' · ')}`,
  ];
  rows.forEach((row, i) => {
    text(ctx, row, VIEW.w / 2, 336 + i * 40, 22, 'rgba(246,231,200,0.94)', 'center');
  });
  const pulse = 0.72 + Math.sin(time * 3.4) * 0.28;
  ctx.globalAlpha = pulse;
  text(ctx, 'PRESS ENTER TO CLIMB AGAIN', VIEW.w / 2, 520, 26, '#7dffc8', 'center');
  ctx.globalAlpha = 1;
}

export function drawCoverCaption(ctx) {
  // Screenshot cover only: name the hook under the room, big and plain.
  ctx.fillStyle = 'rgba(16,8,26,0.72)';
  ctx.fillRect(0, VIEW.h - 58, VIEW.w, 58);
  text(ctx, 'CEILINGWARD — flip gravity, walk the ceiling', VIEW.w / 2, VIEW.h - 29, 30, PALETTE.cream, 'center');
}
