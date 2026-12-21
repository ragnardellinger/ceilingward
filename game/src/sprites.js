// CEILINGWARD — procedural painterly sprites. No image files: Wren, the cats,
// the falling furniture and the locks are all drawn in code, textured with
// gradients, stitching, wood grain and warm rim light so a still frame feels alive.

import { PALETTE, seeded } from './config.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function grad(ctx, x0, y0, x1, y1, stops) {
  const g = ctx.createLinearGradient(x0, y0, x1, y1);
  for (const [at, color] of stops) g.addColorStop(at, color);
  return g;
}

export function drawShadow(ctx, cx, cy, w, alpha = 0.35) {
  ctx.save();
  ctx.fillStyle = `rgba(10,6,16,${alpha})`;
  ctx.beginPath();
  ctx.ellipse(cx, cy, w / 2, w / 7, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

// Wren, the apprentice keeper: teal coat, orange scarf that streams against gravity,
// brass goggles, walk swing and squash. Drawn feet-at-origin, up = -y; caller rotates.
export function drawWren(ctx, time, walkPhase, face, squash, falling) {
  const bob = Math.sin(time * 2.4) * 1.4;
  const swing = Math.sin(walkPhase) * 9;
  ctx.save();
  ctx.scale(face * (1 + squash * 0.5), 1 - squash * 0.45);
  ctx.translate(0, bob);
  // Scarf: three streaming segments, always trailing away from "down".
  ctx.strokeStyle = '#ff7a2f';
  ctx.lineCap = 'round';
  for (let i = 0; i < 3; i++) {
    ctx.lineWidth = 7 - i * 1.6;
    ctx.beginPath();
    const sway = Math.sin(time * 6 + i * 1.3) * (4 + i * 3);
    ctx.moveTo(-4, -40 + i * 2);
    ctx.quadraticCurveTo(-20 - i * 8, -36 + sway, -34 - i * 10, -28 + sway * 1.6 + (falling ? -12 : 4));
    ctx.stroke();
  }
  // Legs and boots.
  ctx.strokeStyle = '#2c2438';
  ctx.lineWidth = 8;
  ctx.beginPath(); ctx.moveTo(-3, -18); ctx.lineTo(-3 + swing, -2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(4, -18); ctx.lineTo(4 - swing, -2); ctx.stroke();
  ctx.fillStyle = '#5a3a22';
  rr(ctx, -9 + swing, -6, 14, 6, 3); ctx.fill();
  rr(ctx, -2 - swing, -6, 14, 6, 3); ctx.fill();
  // Coat with brass buttons and a satchel.
  ctx.fillStyle = grad(ctx, -14, -46, 14, -14, [[0, '#17857c'], [0.6, '#0e6b66'], [1, '#0a4f52']]);
  ctx.beginPath();
  ctx.moveTo(-13, -16); ctx.quadraticCurveTo(-16, -42, -8, -47);
  ctx.lineTo(10, -47); ctx.quadraticCurveTo(16, -40, 13, -16);
  ctx.quadraticCurveTo(0, -11, -13, -16); ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 3; i++) { ctx.beginPath(); ctx.arc(1, -40 + i * 8, 2.1, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = '#8a5a30';
  rr(ctx, -17, -30, 13, 15, 3); ctx.fill();
  ctx.fillStyle = '#6e4525';
  rr(ctx, -17, -30, 13, 6, 3); ctx.fill();
  // Arms: one reaching, one braced.
  ctx.strokeStyle = '#0e6b66';
  ctx.lineWidth = 7.5;
  ctx.beginPath(); ctx.moveTo(9, -42); ctx.quadraticCurveTo(19, -34 + swing * 0.4, 21, -24); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(-9, -42); ctx.quadraticCurveTo(-18, -36 - swing * 0.4, -16, -26); ctx.stroke();
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(21, -23, 4, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(-16, -25, 4, 0, Math.PI * 2); ctx.fill();
  // Head, hair bun, goggles pushed up, determined face.
  ctx.fillStyle = '#f2c49b';
  ctx.beginPath(); ctx.arc(1, -56, 11.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#4a2c1e';
  ctx.beginPath(); ctx.arc(-2, -65, 11, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.beginPath(); ctx.arc(-11, -68, 5.5, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#8a5a30';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-9, -63); ctx.lineTo(12, -63); ctx.stroke();
  ctx.fillStyle = 'rgba(120,220,230,0.85)';
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.4;
  for (const gx of [-3, 7]) {
    ctx.beginPath(); ctx.arc(gx, -63, 4.6, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
  }
  const blink = Math.sin(time * 0.9) > 0.985 ? 0.2 : 1;
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.ellipse(3, -55, 1.7, 2.2 * blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(10, -55, 1.7, 2.2 * blink, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = '#9a5a44';
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.arc(7, -49, 3.4, 0.15 * Math.PI, 0.75 * Math.PI); ctx.stroke();
  ctx.fillStyle = 'rgba(255,140,110,0.5)';
  ctx.beginPath(); ctx.ellipse(12, -51, 3, 2, 0, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawCat(ctx, time, rescued) {
  const tail = Math.sin(time * 3.2) * 0.5;
  ctx.save();
  ctx.strokeStyle = '#3a3348';
  ctx.lineWidth = 6;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-16, -8);
  ctx.quadraticCurveTo(-30, -14 + tail * 8, -28, -30 + tail * 12);
  ctx.stroke();
  ctx.fillStyle = grad(ctx, -18, -26, 18, 0, [[0, '#55496b'], [1, '#332b45']]);
  ctx.beginPath(); ctx.ellipse(0, -13, 19, 13, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(15, -24, 10.5, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#55496b';
  for (const ex of [8, 21]) {
    ctx.beginPath();
    ctx.moveTo(ex - 4, -31); ctx.lineTo(ex, -42); ctx.lineTo(ex + 5, -31); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ff9db0';
  for (const ex of [8, 21]) {
    ctx.beginPath();
    ctx.moveTo(ex - 1.5, -32); ctx.lineTo(ex, -38); ctx.lineTo(ex + 2.5, -32); ctx.closePath(); ctx.fill();
  }
  ctx.fillStyle = '#ffd76a';
  ctx.beginPath(); ctx.ellipse(12, -25, 2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(20, -25, 2, 2.8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a2e';
  ctx.fillRect(11.4, -27.5, 1.2, 5);
  ctx.fillRect(19.4, -27.5, 1.2, 5);
  ctx.strokeStyle = 'rgba(246,231,200,0.75)';
  ctx.lineWidth = 1.1;
  for (const wy of [-20, -17]) {
    ctx.beginPath(); ctx.moveTo(22, wy); ctx.lineTo(33, wy - 2); ctx.stroke();
  }
  ctx.fillStyle = '#f6e7c8';
  ctx.beginPath(); ctx.ellipse(4, -6, 8, 5, 0, 0, Math.PI * 2); ctx.fill();
  if (rescued) {
    ctx.fillStyle = PALETTE.danger;
    ctx.font = 'bold 13px Georgia, serif';
    ctx.fillText('♥', 24, -40 + Math.sin(time * 4) * 2);
  }
  ctx.restore();
}

export function drawKey(ctx, time) {
  const pulse = 1 + Math.sin(time * 5) * 0.08;
  ctx.save();
  ctx.scale(pulse, pulse);
  ctx.rotate(Math.sin(time * 2.2) * 0.25);
  ctx.shadowColor = 'rgba(255,200,80,0.95)';
  ctx.shadowBlur = 16;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 5;
  ctx.beginPath(); ctx.arc(-8, 0, 8, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(20, 0); ctx.stroke();
  ctx.lineWidth = 4.5;
  ctx.beginPath(); ctx.moveTo(14, 0); ctx.lineTo(14, 8); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(20, 0); ctx.lineTo(20, 10); ctx.stroke();
  ctx.shadowBlur = 0;
  ctx.fillStyle = '#fff3c4';
  ctx.beginPath(); ctx.arc(-8, -8, 2.4, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

export function drawPadlock(ctx, x, y, size, open, time) {
  ctx.save();
  ctx.translate(x, y);
  const s = size / 24;
  ctx.scale(s, s);
  ctx.strokeStyle = open ? PALETTE.teal : PALETTE.brass;
  ctx.lineWidth = 4.5;
  ctx.beginPath();
  if (open) ctx.arc(3, -6, 7, Math.PI * 0.95, Math.PI * 2.15);
  else ctx.arc(0, -6, 7, Math.PI, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = grad(ctx, -11, -6, 11, 14, open
    ? [[0, '#1d8f7d'], [1, '#0e5f56']]
    : [[0, '#f0c35c'], [1, '#b9832e']]);
  rr(ctx, -11, -6, 22, 20, 4); ctx.fill();
  ctx.strokeStyle = 'rgba(27,20,32,0.55)';
  ctx.lineWidth = 1.6;
  rr(ctx, -11, -6, 22, 20, 4); ctx.stroke();
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.arc(0, 2, 3.4, 0, Math.PI * 2); ctx.fill();
  ctx.fillRect(-1.6, 2, 3.2, 6);
  if (!open) {
    ctx.fillStyle = `rgba(255,243,196,${0.5 + Math.sin(time * 4) * 0.3})`;
    ctx.beginPath(); ctx.arc(-6, -2, 2, 0, Math.PI * 2); ctx.fill();
  }
  ctx.restore();
}

function woodPanel(ctx, x, y, w, h, base, dark, seed) {
  ctx.fillStyle = grad(ctx, x, y, x, y + h, [[0, base], [1, dark]]);
  rr(ctx, x, y, w, h, 5); ctx.fill();
  const rand = seeded(seed);
  ctx.strokeStyle = 'rgba(40,20,10,0.35)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 5; i++) {
    const gy = y + 6 + rand() * (h - 12);
    ctx.beginPath();
    ctx.moveTo(x + 4, gy);
    ctx.bezierCurveTo(x + w * 0.3, gy + rand() * 5 - 2.5, x + w * 0.7, gy + rand() * 5 - 2.5, x + w - 4, gy);
    ctx.stroke();
  }
}

function drawSofa(ctx, w, h, time) {
  ctx.fillStyle = grad(ctx, 0, -h, 0, 0, [[0, '#a63d5e'], [1, '#6e2542']]);
  rr(ctx, 4, -h, w - 8, h * 0.62, 14); ctx.fill();
  ctx.fillStyle = grad(ctx, 0, -h * 0.52, 0, 0, [[0, '#c24d70'], [1, '#8a2f50']]);
  rr(ctx, 0, -h * 0.52, w, h * 0.52, 12); ctx.fill();
  ctx.fillStyle = '#d96a88';
  rr(ctx, 16, -h * 0.48, w / 2 - 22, h * 0.34, 9); ctx.fill();
  rr(ctx, w / 2 + 6, -h * 0.48, w / 2 - 22, h * 0.34, 9); ctx.fill();
  // Stitching, back-cushion seams and a striped throw — upholstery, not a slab.
  ctx.strokeStyle = 'rgba(80,20,44,0.65)';
  ctx.lineWidth = 2.2;
  ctx.beginPath(); ctx.moveTo(w / 2, -h + 8); ctx.lineTo(w / 2, -h * 0.4); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(18, -h * 0.82); ctx.lineTo(w - 18, -h * 0.82); ctx.stroke();
  ctx.strokeStyle = 'rgba(255,220,230,0.5)';
  ctx.lineWidth = 1.4;
  ctx.setLineDash([5, 4]);
  rr(ctx, 20, -h * 0.45, w / 2 - 30, h * 0.28, 7); ctx.stroke();
  rr(ctx, w / 2 + 10, -h * 0.45, w / 2 - 30, h * 0.28, 7); ctx.stroke();
  ctx.setLineDash([]);
  ctx.fillStyle = '#2e8f86';
  ctx.beginPath();
  ctx.moveTo(24, -h * 0.96); ctx.lineTo(58, -h * 0.96);
  ctx.lineTo(50, -h * 0.42); ctx.lineTo(30, -h * 0.42);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(27, -h * 0.62, 28, 4);
  ctx.fillRect(29, -h * 0.5, 25, 4);
  ctx.fillStyle = '#7c2a49';
  rr(ctx, -2, -h * 0.78, 24, h * 0.78, 11); ctx.fill();
  rr(ctx, w - 22, -h * 0.78, 24, h * 0.78, 11); ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 4; i++) {
    ctx.beginPath(); ctx.arc(30 + i * (w - 60) / 3, -h * 0.78, 2.6, 0, Math.PI * 2); ctx.fill();
  }
  // A cushion slipping off, and a book left open — lived-in, not a box.
  ctx.save();
  ctx.translate(w * 0.72, -h * 0.55);
  ctx.rotate(0.5 + Math.sin(time * 2) * 0.04);
  ctx.fillStyle = '#2e8f86';
  rr(ctx, -17, -17, 34, 34, 8); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2;
  rr(ctx, -13, -13, 26, 26, 6); ctx.stroke();
  ctx.restore();
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(10, -6, 7, 6);
  ctx.fillRect(w - 17, -6, 7, 6);
}

function drawTable(ctx, w, h, time, seed) {
  woodPanel(ctx, 0, -h, w, 13, '#96603a', '#6e4525', seed);
  ctx.fillStyle = '#54301c';
  ctx.fillRect(9, -h + 13, 10, h - 13);
  ctx.fillRect(w - 19, -h + 13, 10, h - 13);
  ctx.fillRect(9, -18, w - 18, 6);
  // Books, a teapot and a candle whose flame leans with the room's mood.
  const rand = seeded(seed + 11);
  const colors = ['#b8433f', '#2e7d8f', '#e8b34b', '#5e8f4d', '#7a4a9e'];
  let bx = 14;
  for (let i = 0; i < 4; i++) {
    const bw = 9 + rand() * 5;
    ctx.fillStyle = colors[i % colors.length];
    rr(ctx, bx, -h - 24 + rand() * 5, bw, 24, 2); ctx.fill();
    bx += bw + 2;
  }
  ctx.fillStyle = '#c8ccd8';
  ctx.beginPath(); ctx.ellipse(w * 0.62, -h - 9, 15, 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.arc(w * 0.62 + 15, -h - 12, 6, -0.6, 1.8); ctx.strokeStyle = '#c8ccd8'; ctx.lineWidth = 3.4; ctx.stroke();
  ctx.fillStyle = '#f6e7c8';
  ctx.fillRect(w - 30, -h - 20, 7, 20);
  const flame = Math.sin(time * 9 + seed) * 2.4;
  ctx.fillStyle = 'rgba(255,170,60,0.95)';
  ctx.beginPath();
  ctx.ellipse(w - 26.5 + flame * 0.4, -h - 26, 3.6, 7, flame * 0.06, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(255,220,140,0.35)';
  ctx.beginPath(); ctx.arc(w - 26, -h - 26, 17, 0, Math.PI * 2); ctx.fill();
}

function drawCrate(ctx, w, h, seed) {
  woodPanel(ctx, 0, -h, w, h, '#9a6a3d', '#6e4525', seed);
  ctx.strokeStyle = '#54301c';
  ctx.lineWidth = 6;
  ctx.strokeRect(3, -h + 3, w - 6, h - 6);
  ctx.beginPath();
  ctx.moveTo(4, -h + 4); ctx.lineTo(w - 4, -4);
  ctx.moveTo(w - 4, -h + 4); ctx.lineTo(4, -4);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  for (const [nx, ny] of [[8, -h + 8], [w - 8, -h + 8], [8, -8], [w - 8, -8]]) {
    ctx.beginPath(); ctx.arc(nx, ny, 2.4, 0, Math.PI * 2); ctx.fill();
  }
}

function drawArmchair(ctx, w, h) {
  ctx.fillStyle = grad(ctx, 0, -h, 0, 0, [[0, '#2e7d8f'], [1, '#1d5468']]);
  rr(ctx, 8, -h, w - 16, h * 0.72, 16); ctx.fill();
  ctx.fillStyle = '#3a97ab';
  rr(ctx, 18, -h + 12, w - 36, h * 0.42, 12); ctx.fill();
  ctx.fillStyle = '#256b7d';
  rr(ctx, 0, -h * 0.55, 22, h * 0.55, 10); ctx.fill();
  rr(ctx, w - 22, -h * 0.55, 22, h * 0.55, 10); ctx.fill();
  ctx.fillStyle = '#e8b34b';
  rr(ctx, w / 2 - 15, -h * 0.52, 30, 30, 8); ctx.fill();
  ctx.fillStyle = '#3a2c1e';
  ctx.fillRect(10, -6, 7, 6);
  ctx.fillRect(w - 17, -6, 7, 6);
}

function drawClock(ctx, w, h, time) {
  woodPanel(ctx, 4, -h, w - 8, h, '#6e4525', '#452a16', 41);
  ctx.fillStyle = '#f6e7c8';
  ctx.beginPath(); ctx.arc(w / 2, -h + 34, 25, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 4;
  ctx.beginPath(); ctx.arc(w / 2, -h + 34, 25, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = '#241a2e';
  ctx.lineWidth = 2.6;
  for (let i = 0; i < 12; i++) {
    const a = i * Math.PI / 6;
    ctx.beginPath();
    ctx.moveTo(w / 2 + Math.cos(a) * 19, -h + 34 + Math.sin(a) * 19);
    ctx.lineTo(w / 2 + Math.cos(a) * 23, -h + 34 + Math.sin(a) * 23);
    ctx.stroke();
  }
  const swing = Math.sin(time * 2.1) * 0.42;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(w / 2, -h + 70);
  ctx.lineTo(w / 2 + Math.sin(swing) * 62, -h + 70 + Math.cos(swing) * 62);
  ctx.stroke();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath();
  ctx.arc(w / 2 + Math.sin(swing) * 62, -h + 70 + Math.cos(swing) * 62, 11, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = 'rgba(160,210,230,0.16)';
  rr(ctx, 14, -h + 64, w - 28, h - 78, 6); ctx.fill();
}

function drawPlant(ctx, w, h, time) {
  ctx.fillStyle = grad(ctx, 6, -34, w - 6, 0, [[0, '#b85c38'], [1, '#7c3a22']]);
  ctx.beginPath();
  ctx.moveTo(8, -34); ctx.lineTo(w - 8, -34); ctx.lineTo(w - 14, 0); ctx.lineTo(14, 0); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#8a452a';
  rr(ctx, 4, -42, w - 8, 11, 4); ctx.fill();
  for (let i = 0; i < 7; i++) {
    const a = -Math.PI / 2 + (i - 3) * 0.34 + Math.sin(time * 2 + i) * 0.06;
    const len = h - 42 - Math.abs(i - 3) * 7;
    ctx.strokeStyle = i % 2 ? '#3f8f4d' : '#2e7040';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(w / 2, -40);
    ctx.quadraticCurveTo(w / 2 + Math.cos(a) * len * 0.6, -40 + Math.sin(a) * len * 0.7,
      w / 2 + Math.cos(a) * len, -40 + Math.sin(a) * len);
    ctx.stroke();
    ctx.fillStyle = i % 2 ? '#57b06a' : '#3f8f4d';
    ctx.beginPath();
    ctx.ellipse(w / 2 + Math.cos(a) * len, -40 + Math.sin(a) * len, 9, 5, a, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawBell(ctx, w, h, time) {
  ctx.fillStyle = '#54301c';
  ctx.fillRect(w / 2 - 7, -h, 14, 26);
  const sway = Math.sin(time * 1.4) * 0.05;
  ctx.save();
  ctx.translate(w / 2, -h + 24);
  ctx.rotate(sway);
  ctx.fillStyle = grad(ctx, -w / 2, 0, w / 2, 0, [[0, '#8a6420'], [0.35, '#f0c35c'], [0.55, '#ffe9a8'], [1, '#9a742f']]);
  ctx.beginPath();
  ctx.moveTo(-16, 0);
  ctx.quadraticCurveTo(-w * 0.42, h * 0.34, -w * 0.48, h - 46);
  ctx.lineTo(w * 0.48, h - 46);
  ctx.quadraticCurveTo(w * 0.42, h * 0.34, 16, 0);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#b9832e';
  rr(ctx, -w * 0.52, h - 50, w * 1.04, 15, 6); ctx.fill();
  ctx.fillStyle = '#6e5218';
  ctx.beginPath(); ctx.arc(0, h - 28, 11, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(110,82,24,0.8)';
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.moveTo(-w * 0.4, h * 0.52); ctx.quadraticCurveTo(0, h * 0.62, w * 0.4, h * 0.52); ctx.stroke();
  ctx.restore();
}

function drawDesk(ctx, w, h, time, seed) {
  woodPanel(ctx, 0, -h, w, 14, '#7c5230', '#54301c', seed);
  ctx.fillStyle = '#452a16';
  rr(ctx, 6, -h + 14, 44, h - 14, 4); ctx.fill();
  rr(ctx, w - 50, -h + 14, 44, h - 14, 4); ctx.fill();
  ctx.fillStyle = PALETTE.brass;
  for (let i = 0; i < 2; i++) {
    ctx.beginPath(); ctx.arc(28, -h + 32 + i * 24, 3.4, 0, Math.PI * 2); ctx.fill();
    ctx.beginPath(); ctx.arc(w - 28, -h + 32 + i * 24, 3.4, 0, Math.PI * 2); ctx.fill();
  }
  // Star chart unrolled, an astrolabe, an ink pot — the observatory at work.
  ctx.fillStyle = '#efe0bc';
  rr(ctx, w * 0.3, -h - 8, w * 0.42, 12, 4); ctx.fill();
  ctx.strokeStyle = '#7a6a4a';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(w * 0.36, -h - 3); ctx.lineTo(w * 0.48, -h - 7); ctx.lineTo(w * 0.6, -h - 2);
  ctx.stroke();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3;
  ctx.beginPath(); ctx.arc(26, -h - 14, 12, 0, Math.PI * 2); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(14, -h - 14); ctx.lineTo(38, -h - 14); ctx.stroke();
  const flicker = Math.sin(time * 11 + seed) * 1.6;
  ctx.fillStyle = 'rgba(255,170,60,0.95)';
  ctx.beginPath(); ctx.ellipse(w - 22 + flicker * 0.3, -h - 24, 3.4, 6.6, flicker * 0.05, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#f6e7c8';
  ctx.fillRect(w - 25, -h - 18, 6, 18);
}

// Draw one furniture piece with its base at the origin, "up" = -y.
export function drawFurniture(ctx, body, time) {
  const { kind, w, h, seed } = body;
  switch (kind) {
    case 'sofa': drawSofa(ctx, w, h, time); break;
    case 'table': drawTable(ctx, w, h, time, seed); break;
    case 'crate': drawCrate(ctx, w, h, seed); break;
    case 'armchair': drawArmchair(ctx, w, h); break;
    case 'clock': drawClock(ctx, w, h, time); break;
    case 'plant': drawPlant(ctx, w, h, time); break;
    case 'bell': drawBell(ctx, w, h, time); break;
    case 'desk': drawDesk(ctx, w, h, time, seed); break;
    default: drawCrate(ctx, w, h, seed);
  }
}
