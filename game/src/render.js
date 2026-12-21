// CEILINGWARD — the room renderer. Painterly procedural art: dusk through an arched
// window, brick and wallpaper, a clue painting in plain sight, a keypad on the wall,
// the locked EXIT, and every piece of furniture answering gravity. Three parallax
// layers (canyon sky / room wall / falling furniture and dust) keep it alive.

import { GRAVITY, PALETTE, ROOM, ROOM_SCALE, VIEW, seeded } from './config.js';
import { doorRect } from './physics.js';
import { drawCat, drawFurniture, drawKey, drawPadlock, drawShadow, drawWren } from './sprites.js';

export function gravityAngle(direction) {
  const g = GRAVITY[direction];
  return Math.atan2(-g.x, g.y);
}

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawWindow(ctx, time, wing) {
  const x = 56, y = 52, w = 196, h = 292;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 78);
  ctx.quadraticCurveTo(x + w / 2, y - 44, x + w, y + 78);
  ctx.lineTo(x + w, y + h);
  ctx.closePath();
  ctx.clip();
  const sky = ctx.createLinearGradient(0, y, 0, y + h);
  sky.addColorStop(0, '#2c2a5e');
  sky.addColorStop(0.42, '#8a4a7a');
  sky.addColorStop(0.72, '#e87a4d');
  sky.addColorStop(1, '#ffb347');
  ctx.fillStyle = sky;
  ctx.fillRect(x, y - 50, w, h + 50);
  // Early stars and a low sun.
  const rand = seeded(99);
  ctx.fillStyle = 'rgba(255,246,220,0.9)';
  for (let i = 0; i < 36; i++) {
    const sx = x + rand() * w;
    const sy = y + rand() * 120;
    ctx.globalAlpha = 0.35 + rand() * 0.65;
    ctx.fillRect(sx, sy, 2, 2);
  }
  ctx.globalAlpha = 1;
  const sunY = y + h - 86 + wing * 14;
  const sunGlow = ctx.createRadialGradient(x + w * 0.62, sunY, 4, x + w * 0.62, sunY, 86);
  sunGlow.addColorStop(0, 'rgba(255,230,160,0.95)');
  sunGlow.addColorStop(0.25, 'rgba(255,180,90,0.55)');
  sunGlow.addColorStop(1, 'rgba(255,150,80,0)');
  ctx.fillStyle = sunGlow;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#ffe9a8';
  ctx.beginPath(); ctx.arc(x + w * 0.62, sunY, 24, 0, Math.PI * 2); ctx.fill();
  // Drifting clouds.
  ctx.fillStyle = 'rgba(90,50,90,0.55)';
  for (let i = 0; i < 4; i++) {
    const cx = x + ((time * (6 + i * 3) + i * 90) % (w + 90)) - 45;
    const cy = y + 54 + i * 34;
    ctx.beginPath();
    ctx.ellipse(cx, cy, 42, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 24, cy + 4, 30, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  // Canyon layers (parallax) and the tower's own shadowed shoulder.
  const layers = [
    ['#6e3a5e', 0.58, 26], ['#4a2a4e', 0.72, 34], ['#2e1c38', 0.88, 40],
  ];
  layers.forEach(([color, at, amp], li) => {
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.moveTo(x, y + h);
    for (let px = 0; px <= w; px += 16) {
      const py = y + h * at + Math.sin(px * 0.05 + li * 2.4) * amp * 0.4 + Math.sin(px * 0.013 + li) * amp * 0.6;
      ctx.lineTo(x + px, py);
    }
    ctx.lineTo(x + w, y + h);
    ctx.closePath();
    ctx.fill();
  });
  // Birds crossing the dusk.
  ctx.strokeStyle = 'rgba(30,20,44,0.9)';
  ctx.lineWidth = 2.2;
  ctx.lineCap = 'round';
  for (let i = 0; i < 5; i++) {
    const bx = x + ((time * 26 + i * 57) % (w + 60)) - 30;
    const by = y + 66 + i * 17 + Math.sin(time * 2 + i * 2) * 5;
    const flap = Math.sin(time * 9 + i * 1.7) * 4.5;
    ctx.beginPath();
    ctx.moveTo(bx - 8, by + flap);
    ctx.quadraticCurveTo(bx - 2, by - 3, bx, by);
    ctx.quadraticCurveTo(bx + 2, by - 3, bx + 8, by + flap);
    ctx.stroke();
  }
  ctx.restore();
  // Frame, mullions, sill with a plant pot.
  ctx.strokeStyle = '#3a2745';
  ctx.lineWidth = 10;
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.lineTo(x, y + 78);
  ctx.quadraticCurveTo(x + w / 2, y - 44, x + w, y + 78);
  ctx.lineTo(x + w, y + h);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(58,39,69,0.85)';
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x + w / 2, y + 8); ctx.lineTo(x + w / 2, y + h); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 150); ctx.lineTo(x + w - 4, y + 150); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x + 4, y + 238); ctx.lineTo(x + w - 4, y + 238); ctx.stroke();
  ctx.fillStyle = '#54301c';
  rr(ctx, x - 8, y + h, w + 16, 13, 4); ctx.fill();
  // Light shaft into the room.
  const shaft = ctx.createLinearGradient(x + w, y + 80, x + w + 330, y + h + 130);
  shaft.addColorStop(0, 'rgba(255,190,110,0.20)');
  shaft.addColorStop(1, 'rgba(255,190,110,0)');
  ctx.fillStyle = shaft;
  ctx.beginPath();
  ctx.moveTo(x + 20, y + 70);
  ctx.lineTo(x + w - 6, y + 60);
  ctx.lineTo(x + w + 330, y + h + 150);
  ctx.lineTo(x + 130, y + h + 60);
  ctx.closePath();
  ctx.fill();
}

function drawWall(ctx, chamber, time) {
  const wall = ctx.createLinearGradient(0, 0, 0, ROOM.h);
  wall.addColorStop(0, '#6e4a72');
  wall.addColorStop(0.55, '#583d66');
  wall.addColorStop(1, PALETTE.wallBottom);
  ctx.fillStyle = wall;
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  // Wallpaper diamonds, faint.
  ctx.strokeStyle = 'rgba(246,231,200,0.055)';
  ctx.lineWidth = 1.4;
  for (let x = -ROOM.h; x < ROOM.w; x += 46) {
    ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x + ROOM.h, ROOM.h); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(x + ROOM.h, 0); ctx.lineTo(x, ROOM.h); ctx.stroke();
  }
  // Brick courses showing through worn plaster at the edges.
  const rand = seeded(chamber.wing * 31 + 7);
  ctx.fillStyle = 'rgba(20,12,28,0.16)';
  for (let row = 0; row < 15; row++) {
    const y = row * 38 + 8;
    for (let col = 0; col < 12; col++) {
      if (rand() > 0.24) continue;
      const x = col * 68 + (row % 2) * 34;
      rr(ctx, x, y, 60, 30, 4); ctx.fill();
    }
  }
  // Cracks that grow with the wing — the tower is falling.
  ctx.strokeStyle = 'rgba(18,10,24,0.55)';
  ctx.lineWidth = 1.8;
  const crackRand = seeded(1234 + chamber.wing * 17);
  for (let i = 0; i < 2 + chamber.wing * 2; i++) {
    let cx = crackRand() * ROOM.w;
    let cy = 0;
    ctx.beginPath(); ctx.moveTo(cx, cy);
    while (cy < 90 + crackRand() * 150) {
      cx += crackRand() * 22 - 11;
      cy += 16 + crackRand() * 18;
      ctx.lineTo(cx, cy);
    }
    ctx.stroke();
  }
  // One-direction sunset light raking in from the west window.
  const sun = ctx.createLinearGradient(0, 0, ROOM.w, ROOM.h * 0.7);
  sun.addColorStop(0, 'rgba(255,150,70,0.34)');
  sun.addColorStop(0.45, 'rgba(255,110,90,0.12)');
  sun.addColorStop(1, 'rgba(40,20,70,0.18)');
  ctx.fillStyle = sun;
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  // Wainscot, skirting, ceiling beams, side pilasters.
  ctx.fillStyle = '#3d2742';
  ctx.fillRect(0, ROOM.h - 118, ROOM.w, 118);
  ctx.fillStyle = '#54364f';
  ctx.fillRect(0, ROOM.h - 126, ROOM.w, 10);
  ctx.strokeStyle = 'rgba(246,231,200,0.10)';
  ctx.lineWidth = 2;
  for (let x = 26; x < ROOM.w - 60; x += 92) ctx.strokeRect(x, ROOM.h - 104, 68, 82);
  ctx.fillStyle = '#452a16';
  for (let x = 30; x < ROOM.w; x += 118) ctx.fillRect(x, 0, 26, 40);
  ctx.fillRect(0, 36, ROOM.w, 9);
  ctx.fillStyle = '#3d2742';
  ctx.fillRect(0, 0, 22, ROOM.h);
  ctx.fillRect(ROOM.w - 22, 0, 22, ROOM.h);
  ctx.fillStyle = PALETTE.brassDim;
  ctx.fillRect(22, 0, 3, ROOM.h);
  ctx.fillRect(ROOM.w - 25, 0, 3, ROOM.h);
  // Floorboards and a worn rug.
  const floor = ctx.createLinearGradient(0, ROOM.h - 44, 0, ROOM.h);
  floor.addColorStop(0, '#8a5a30');
  floor.addColorStop(1, '#54301c');
  ctx.fillStyle = floor;
  ctx.fillRect(0, ROOM.h - 44, ROOM.w, 44);
  ctx.strokeStyle = 'rgba(40,20,10,0.5)';
  ctx.lineWidth = 2;
  for (let x = 0; x < ROOM.w; x += 64) {
    ctx.beginPath(); ctx.moveTo(x, ROOM.h - 44); ctx.lineTo(x - 12, ROOM.h); ctx.stroke();
  }
  ctx.fillStyle = '#7c2a49';
  rr(ctx, ROOM.w * 0.3, ROOM.h - 40, ROOM.w * 0.42, 34, 6); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  rr(ctx, ROOM.w * 0.3 + 7, ROOM.h - 35, ROOM.w * 0.42 - 14, 24, 5); ctx.stroke();
  ctx.fillStyle = 'rgba(246,231,200,0.8)';
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('✦ ✦ ✦', ROOM.w * 0.51, ROOM.h - 16);
  void time;
}

function drawBookshelf(ctx, time) {
  const x = ROOM.w - 172, y = 118, w = 128, h = 300;
  ctx.fillStyle = '#452a16';
  rr(ctx, x - 6, y - 8, w + 12, h + 16, 6); ctx.fill();
  const rand = seeded(555);
  const colors = ['#b8433f', '#2e7d8f', '#e8b34b', '#5e8f4d', '#7a4a9e', '#c24d70', '#3a97ab'];
  for (let shelf = 0; shelf < 4; shelf++) {
    const sy = y + shelf * 74;
    ctx.fillStyle = '#2e1c10';
    ctx.fillRect(x, sy, w, 62);
    let bx = x + 6;
    while (bx < x + w - 16) {
      const bw = 9 + rand() * 8;
      const bh = 40 + rand() * 18;
      const lean = rand() > 0.88 ? 0.16 : 0;
      ctx.save();
      ctx.translate(bx + bw / 2, sy + 62);
      ctx.rotate(lean);
      ctx.fillStyle = colors[Math.floor(rand() * colors.length)];
      rr(ctx, -bw / 2, -bh, bw, bh, 2); ctx.fill();
      ctx.fillStyle = 'rgba(246,231,200,0.75)';
      ctx.fillRect(-bw / 2 + 2, -bh + 7, bw - 4, 2.4);
      ctx.fillRect(-bw / 2 + 2, -12, bw - 4, 2.4);
      ctx.restore();
      bx += bw + 2.5;
      if (rand() > 0.93) bx += 16;
    }
    ctx.fillStyle = '#6e4525';
    ctx.fillRect(x - 3, sy + 62, w + 6, 8);
  }
  // A globe and an hourglass on top.
  ctx.fillStyle = '#2e7d8f';
  ctx.beginPath(); ctx.arc(x + 34, y - 30, 21, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#5e8f4d';
  ctx.beginPath(); ctx.ellipse(x + 27, y - 36, 10, 6, 0.5, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(x + 42, y - 22, 8, 5, -0.4, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(x + 34, y - 30, 24, 0.3, Math.PI * 1.25); ctx.stroke();
  const sand = (time * 0.05) % 1;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  ctx.beginPath();
  ctx.moveTo(x + 112, y - 52); ctx.lineTo(x + 134, y - 52); ctx.lineTo(x + 116, y - 28);
  ctx.lineTo(x + 134, y - 6); ctx.lineTo(x + 112, y - 6); ctx.lineTo(x + 130, y - 28);
  ctx.closePath(); ctx.stroke();
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath();
  ctx.moveTo(x + 117, y - 50); ctx.lineTo(x + 129, y - 50); ctx.lineTo(x + 123, y - 34 + sand * 4);
  ctx.closePath(); ctx.fill();
}

// The clue painting: groups of stars / moon / comets spell the keypad code in plain sight.
function drawCluePainting(ctx, chamber, time) {
  const x = 300, y = 66, w = 218, h = 132;
  ctx.fillStyle = '#8a6420';
  rr(ctx, x - 9, y - 9, w + 18, h + 18, 6); ctx.fill();
  ctx.fillStyle = '#f0c35c';
  rr(ctx, x - 4, y - 4, w + 8, h + 8, 4); ctx.fill();
  const night = ctx.createLinearGradient(0, y, 0, y + h);
  night.addColorStop(0, '#1d1b4a');
  night.addColorStop(1, '#3a2a6e');
  ctx.fillStyle = night;
  ctx.fillRect(x, y, w, h);
  ctx.fillStyle = '#241a3e';
  ctx.beginPath();
  ctx.moveTo(x, y + h);
  ctx.quadraticCurveTo(x + w * 0.3, y + h - 44, x + w * 0.52, y + h - 26);
  ctx.quadraticCurveTo(x + w * 0.78, y + h - 52, x + w, y + h - 18);
  ctx.lineTo(x + w, y + h);
  ctx.closePath(); ctx.fill();
  // A tiny painted tower with one lit window.
  ctx.fillStyle = '#171233';
  ctx.fillRect(x + w * 0.44, y + h - 78, 26, 62);
  ctx.beginPath();
  ctx.moveTo(x + w * 0.44 - 5, y + h - 78);
  ctx.lineTo(x + w * 0.44 + 13, y + h - 98);
  ctx.lineTo(x + w * 0.44 + 31, y + h - 78);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#ffd76a';
  ctx.fillRect(x + w * 0.44 + 9, y + h - 62, 8, 11);
  const digits = chamber.code ? chamber.code.split('').map(Number) : [3, 1, 4];
  const rand = seeded(2024);
  const groupX = [x + 26, x + w * 0.42, x + w - 62];
  digits.forEach((count, gi) => {
    for (let i = 0; i < count; i++) {
      const sx = groupX[gi] + (i % 3) * 17 + rand() * 5;
      const sy = y + 20 + Math.floor(i / 3) * 19 + rand() * 5;
      const twinkle = 0.65 + Math.sin(time * 3 + i * 1.7 + gi) * 0.35;
      ctx.fillStyle = `rgba(255,243,196,${twinkle})`;
      ctx.save();
      ctx.translate(sx, sy);
      ctx.beginPath();
      for (let p = 0; p < 8; p++) {
        const a = p * Math.PI / 4 + Math.PI / 4;
        const rad = p % 2 ? 1.7 : 5.2;
        ctx.lineTo(Math.cos(a) * rad, Math.sin(a) * rad);
      }
      ctx.closePath(); ctx.fill();
      ctx.restore();
    }
    if (gi === 1 && count <= 2) {
      ctx.fillStyle = '#f6e7c8';
      ctx.beginPath(); ctx.arc(groupX[gi] + 34, y + 26, 11, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#2a2560';
      ctx.beginPath(); ctx.arc(groupX[gi] + 40, y + 22, 9.5, 0, Math.PI * 2); ctx.fill();
    }
  });
  ctx.fillStyle = 'rgba(246,231,200,0.92)';
  ctx.font = 'italic bold 13px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(chamber.code ? '“count the sky”' : '“the sky, counted”', x + w / 2, y + h + 28);
}

function drawChandelier(ctx, time, gravity) {
  const cx = ROOM.w * 0.73;
  const swing = Math.sin(time * 1.25) * 0.13 + (gravity === 'left' ? 0.3 : gravity === 'right' ? -0.3 : 0);
  ctx.save();
  ctx.translate(cx, 40);
  ctx.rotate(swing);
  ctx.strokeStyle = '#2c2438';
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 74); ctx.stroke();
  // Brass ring with five candles standing on it, flames leaning with the swing.
  ctx.strokeStyle = PALETTE.brassDim;
  ctx.lineWidth = 4;
  for (const px of [-52, -26, 0, 26, 52]) {
    ctx.beginPath(); ctx.moveTo(0, 66); ctx.lineTo(px, 96); ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.ellipse(0, 98, 58, 13, 0, 0, Math.PI * 2); ctx.stroke();
  for (let i = -2; i <= 2; i++) {
    const px = i * 26;
    const py = 94 - Math.abs(i) * 2;
    ctx.fillStyle = '#f6e7c8';
    ctx.fillRect(px - 3.5, py - 24, 7, 24);
    ctx.fillStyle = PALETTE.brass;
    ctx.fillRect(px - 6, py - 3, 12, 4);
    const flame = Math.sin(time * 8 + i * 2.1) * 2;
    ctx.fillStyle = 'rgba(255,180,80,0.95)';
    ctx.beginPath(); ctx.ellipse(px + flame * 0.3, py - 31, 3.6, 6.8, flame * 0.05, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(255,200,110,0.20)';
    ctx.beginPath(); ctx.arc(px, py - 31, 19, 0, Math.PI * 2); ctx.fill();
  }
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(0, 74, 8, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(0, 104); ctx.lineTo(-6, 124); ctx.lineTo(6, 124); ctx.closePath(); ctx.fill();
  ctx.restore();
}

function drawKeypad(ctx, game, time) {
  const x = 34, y = 446, w = 86, h = 104;
  ctx.fillStyle = 'rgba(10,6,16,0.45)';
  rr(ctx, x + 4, y + 6, w, h, 10); ctx.fill();
  ctx.fillStyle = '#2c2438';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.6;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
  ctx.fillStyle = '#123b36';
  rr(ctx, x + 9, y + 8, w - 18, 24, 5); ctx.fill();
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 17px "Courier New", monospace';
  ctx.textAlign = 'center';
  const shown = game.codeOpen ? game.codeEntered.padEnd(3, '·') : (game.locksOpen.code ? 'OPEN' : '···');
  ctx.fillText(shown.split('').join(' '), x + w / 2, y + 26);
  ctx.font = 'bold 12px Georgia, serif';
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) {
      const digit = row * 3 + col + 1;
      const bx = x + 12 + col * 24;
      const by = y + 42 + row * 20;
      const pressed = game.codeOpen && game.codeEntered.endsWith(String(digit));
      ctx.fillStyle = pressed ? PALETTE.tealDeep : '#453257';
      rr(ctx, bx - 9, by - 8, 18, 16, 4); ctx.fill();
      ctx.fillStyle = PALETTE.cream;
      ctx.fillText(String(digit), bx, by + 4);
    }
  }
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'bold 11px Georgia, serif';
  ctx.fillText('KEYPAD · E', x + w / 2, y - 8 + Math.sin(time * 3) * 1.2);
}

function drawDoor(ctx, game, time) {
  const chamber = game.state.chamber;
  const door = doorRect(chamber);
  const angle = gravityAngle(chamber.door.surface);
  const baseX = chamber.door.surface === 'left' ? 0
    : chamber.door.surface === 'right' ? ROOM.w : door.x + door.w / 2;
  const baseY = chamber.door.surface === 'up' ? 0
    : chamber.door.surface === 'down' ? ROOM.h : door.y + door.h / 2;
  const allOpen = game.allLocksOpen;
  ctx.save();
  ctx.translate(baseX, baseY);
  ctx.rotate(angle);
  // Light spilling from the exit, breathing.
  const spill = ctx.createRadialGradient(0, -60, 6, 0, -60, 150);
  spill.addColorStop(0, allOpen ? 'rgba(90,255,220,0.5)' : 'rgba(46,230,200,0.26)');
  spill.addColorStop(1, 'rgba(46,230,200,0)');
  ctx.fillStyle = spill;
  ctx.fillRect(-150, -210, 300, 220);
  ctx.fillStyle = '#123b36';
  ctx.beginPath();
  ctx.moveTo(-46, 0); ctx.lineTo(-46, -84);
  ctx.quadraticCurveTo(0, -132, 46, -84);
  ctx.lineTo(46, 0); ctx.closePath(); ctx.fill();
  const doorGrad = ctx.createLinearGradient(-40, 0, 40, 0);
  doorGrad.addColorStop(0, '#0e6b66');
  doorGrad.addColorStop(0.5, '#149e8f');
  doorGrad.addColorStop(1, '#0a4f52');
  ctx.fillStyle = doorGrad;
  ctx.beginPath();
  ctx.moveTo(-38, 0); ctx.lineTo(-38, -80);
  ctx.quadraticCurveTo(0, -122, 38, -80);
  ctx.lineTo(38, 0); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(10,40,38,0.7)';
  ctx.lineWidth = 3;
  for (const px of [-19, 0, 19]) {
    ctx.beginPath(); ctx.moveTo(px, 0); ctx.lineTo(px, -96 + Math.abs(px)); ctx.stroke();
  }
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  ctx.beginPath();
  ctx.moveTo(-42, 0); ctx.lineTo(-42, -82);
  ctx.quadraticCurveTo(0, -128, 42, -82);
  ctx.lineTo(42, 0); ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(28, -34, 5, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
  // EXIT sign and the three locks stay screen-upright on every surface, hung just
  // inside the room from the door — readable in a thumbnail, never mirrored.
  const inward = { up: [0, 1], down: [0, -1], left: [1, 0], right: [-1, 0] }[chamber.door.surface];
  const signX = baseX + inward[0] * 138;
  const signY = baseY + inward[1] * 138;
  ctx.strokeStyle = 'rgba(232,179,75,0.7)';
  ctx.lineWidth = 2.6;
  ctx.beginPath();
  ctx.moveTo(baseX + inward[0] * 60, baseY + inward[1] * 60);
  ctx.lineTo(signX, signY - 16);
  ctx.stroke();
  ctx.fillStyle = '#1b1420';
  rr(ctx, signX - 58, signY - 23, 116, 44, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 2.4;
  rr(ctx, signX - 58, signY - 23, 116, 44, 9); ctx.stroke();
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.textAlign = 'center';
  const arrow = { up: '↑', down: '↓', left: '←', right: '→' }[chamber.door.surface];
  ctx.fillText(`EXIT ${arrow}`, signX, signY + 10);
  const lockKeys = ['key', 'code', 'seal'];
  lockKeys.forEach((key, i) => {
    const lx = baseX + inward[0] * 72 + (inward[1] !== 0 ? (i - 1) * 34 : 0);
    const ly = baseY + inward[1] * 72 + (inward[0] !== 0 ? (i - 1) * 34 : 0);
    drawPadlock(ctx, lx, ly + Math.sin(time * 2.4 + i) * 1.6, 34, game.locksOpen[key], time + i);
  });
}

function drawGravityArrows(ctx, game, time) {
  const g = GRAVITY[game.state.gravity];
  ctx.save();
  ctx.fillStyle = `rgba(46,230,200,${0.34 + game.state.flash * 0.4})`;
  ctx.font = 'bold 54px Georgia, serif';
  ctx.textAlign = 'center';
  const drift = (time * 46) % 92;
  for (let i = 0; i < 6; i++) {
    const lane = 90 + i * 122;
    const along = ((drift + i * 37) % 460) + 50;
    const x = g.y !== 0 ? lane : (g.x > 0 ? along + 130 : ROOM.w - along - 130);
    const y = g.x !== 0 ? 70 + i * 84 : (g.y > 0 ? along : ROOM.h - along);
    ctx.save();
    ctx.translate(x, y);
    ctx.rotate(gravityAngle(game.state.gravity)); // arrow points along gravity
    ctx.fillText('▼', 0, 0);
    ctx.restore();
  }
  ctx.restore();
}

export function drawRoom(ctx, game) {
  const { state } = game;
  const time = game.animTime;
  ctx.save();
  ctx.translate(ROOM.x + state.shake * (Math.random() - 0.5), ROOM.y + state.shake * (Math.random() - 0.5));
  ctx.scale(ROOM_SCALE, ROOM_SCALE);
  // The whole room leans as the tower falls — more each wing.
  ctx.translate(ROOM.w / 2, ROOM.h / 2);
  ctx.rotate((0.35 + state.chamber.wing * 0.4) * Math.PI / 180);
  ctx.translate(-ROOM.w / 2, -ROOM.h / 2);
  ctx.beginPath();
  ctx.rect(-8, -8, ROOM.w + 16, ROOM.h + 16);
  ctx.clip();

  drawWall(ctx, state.chamber, time);
  drawWindow(ctx, time, state.chamber.wing);
  drawBookshelf(ctx, time);
  drawCluePainting(ctx, state.chamber, time);
  drawChandelier(ctx, time, state.gravity);
  drawGravityArrows(ctx, game, time);
  drawDoor(ctx, game, time);
  drawKeypad(ctx, game, time);

  const angle = gravityAngle(state.gravity);
  // Furniture shadows on the surface gravity chose, then the furniture itself.
  for (const f of state.furniture) {
    const g = GRAVITY[state.gravity];
    drawShadow(ctx, f.x + f.w / 2 + g.x * 10, f.y + f.h / 2 + g.y * (f.h / 2) + (g.y ? 4 : 0), f.w * 0.92, f.resting ? 0.4 : 0.22);
  }
  const sorted = [...state.furniture].sort((a, b) => a.y - b.y);
  for (const f of sorted) {
    ctx.save();
    ctx.translate(f.x + f.w / 2, f.y + f.h / 2);
    ctx.rotate(angle + f.rot);
    ctx.translate(-f.w / 2, f.h / 2);
    ctx.scale(1.16, 1.16);
    ctx.translate(-f.w * 0.08, -f.h * 0.16);
    drawFurniture(ctx, f, time);
    ctx.restore();
    if (!f.resting && f.fallSpeed > 200) {
      ctx.strokeStyle = 'rgba(246,231,200,0.35)';
      ctx.lineWidth = 2.4;
      const g = GRAVITY[state.gravity];
      for (let i = 0; i < 3; i++) {
        const off = (i - 1) * f.w * 0.3;
        ctx.beginPath();
        ctx.moveTo(f.x + f.w / 2 + (g.y ? off : -g.x * f.w / 2), f.y + f.h / 2 + (g.x ? off : -g.y * f.h / 2));
        ctx.lineTo(f.x + f.w / 2 + (g.y ? off : -g.x * (f.w / 2 + 34)), f.y + f.h / 2 + (g.x ? off : -g.y * (f.h / 2 + 34)));
        ctx.stroke();
      }
    }
  }

  if (state.key && !state.key.taken) {
    ctx.save();
    ctx.translate(state.key.x + 15, state.key.y + 15 + Math.sin(time * 3.4) * 3);
    drawKey(ctx, time);
    ctx.restore();
    ctx.fillStyle = PALETTE.brass;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('BRASS KEY', state.key.x + 15, state.key.y - 10 + Math.sin(time * 3.4) * 3);
  }
  if (state.cat && !state.cat.taken) {
    ctx.save();
    const g = GRAVITY[state.gravity];
    ctx.translate(state.cat.x + 22, state.cat.y + 34);
    ctx.rotate(angle);
    ctx.scale(1.8, 1.8);
    drawCat(ctx, time, false);
    ctx.restore();
    ctx.fillStyle = '#ffb3c2';
    ctx.font = 'bold 19px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('CAT!', state.cat.x + 22, state.cat.y - 8 - g.y * 4);
  }

  // Wren's motion trail, then Wren standing on whatever "down" currently is.
  const p = state.player;
  for (const t of p.trail) {
    ctx.fillStyle = `rgba(46,230,200,${t.life * 0.16})`;
    ctx.beginPath();
    ctx.arc(t.x, t.y, 15 * t.life + 4, 0, Math.PI * 2);
    ctx.fill();
  }
  const g = GRAVITY[state.gravity];
  // Warm rim glow so the keeper reads first in every frame, on every surface.
  const glow = ctx.createRadialGradient(p.x + p.w / 2, p.y + p.h / 2, 4, p.x + p.w / 2, p.y + p.h / 2, 62);
  glow.addColorStop(0, 'rgba(255,205,120,0.34)');
  glow.addColorStop(1, 'rgba(255,205,120,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(p.x + p.w / 2 - 62, p.y + p.h / 2 - 62, 124, 124);
  ctx.save();
  ctx.translate(p.x + p.w / 2 + g.x * (p.w / 2 - 4), p.y + p.h / 2 + g.y * (p.h / 2 - 2));
  ctx.rotate(angle);
  ctx.scale(1.95, 1.95);
  const falling = !p.grounded && !p.anchored;
  drawWren(ctx, time, p.grounded ? p.walkPhase : 0, p.face, p.squash, falling);
  ctx.restore();
  if (p.anchored) {
    ctx.strokeStyle = PALETTE.brass;
    ctx.lineWidth = 3;
    ctx.setLineDash([6, 5]);
    ctx.beginPath();
    ctx.arc(p.x + p.w / 2, p.y + p.h / 2, 40 + Math.sin(time * 5) * 3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.fillStyle = PALETTE.brass;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.textAlign = 'center';
    ctx.fillText('ANCHORED', p.x + p.w / 2, p.y - 14);
  }

  // Dust motes drifting toward the current down.
  ctx.fillStyle = 'rgba(255,230,190,0.5)';
  for (const mote of game.motes) {
    ctx.globalAlpha = mote.alpha;
    ctx.beginPath();
    ctx.arc(mote.x, mote.y, mote.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  for (const particle of game.particles) {
    ctx.globalAlpha = Math.max(0, particle.life);
    ctx.fillStyle = particle.color;
    ctx.beginPath();
    ctx.arc(particle.x, particle.y, particle.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.textAlign = 'center';
  for (const floater of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, floater.life));
    ctx.font = `bold ${floater.size}px Georgia, serif`;
    ctx.fillStyle = floater.color;
    ctx.strokeStyle = 'rgba(27,20,32,0.85)';
    ctx.lineWidth = 4;
    ctx.strokeText(floater.text, floater.x, floater.y);
    ctx.fillText(floater.text, floater.x, floater.y);
  }
  ctx.globalAlpha = 1;

  // Warm vignette inside the room; flip flash kisses the edges teal.
  const vig = ctx.createRadialGradient(ROOM.w / 2, ROOM.h / 2, ROOM.h * 0.42, ROOM.w / 2, ROOM.h / 2, ROOM.w * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(12,6,20,0.42)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, ROOM.w, ROOM.h);
  if (state.flash > 0.02) {
    ctx.strokeStyle = `rgba(46,230,200,${state.flash * 0.55})`;
    ctx.lineWidth = 10;
    ctx.strokeRect(5, 5, ROOM.w - 10, ROOM.h - 10);
  }
  ctx.restore();

  // Room frame.
  ctx.strokeStyle = '#120c1a';
  ctx.lineWidth = 6;
  ctx.strokeRect(ROOM.x - 3, ROOM.y - 3, ROOM.w * ROOM_SCALE + 6, ROOM.h * ROOM_SCALE + 6);
  ctx.strokeStyle = PALETTE.brassDim;
  ctx.lineWidth = 2;
  ctx.strokeRect(ROOM.x - 7, ROOM.y - 7, ROOM.w * ROOM_SCALE + 14, ROOM.h * ROOM_SCALE + 14);
  void VIEW;
}
