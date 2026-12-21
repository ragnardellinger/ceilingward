// CEILINGWARD HUD: one thin strip, a few chips, a clickable gravity dial.
//
// The poles pass deleted the old left/right cockpit panels — they ate the
// room and buried the flip. What remains must earn its pixels: where am I,
// what is the objective, how long before the wing falls, what locks are
// open, and which way is down right now.

import { GRAVITY, HUD_STRIP_H, PALETTE, VIEW, clamp, fmtClock } from './config.js';
import { LOCK_NAMES, WINGS } from './levels.js';
import { drawPadlock } from './sprites.js';

export const DIAL = { x: VIEW.w - 78, y: VIEW.h - 78, r: 52 };

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function text(ctx, str, x, y, size, color, align = 'left', weight = 'bold') {
  ctx.font = `${weight} ${size}px Georgia, 'Times New Roman', serif`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillStyle = color;
  ctx.fillText(str, x, y);
}

function chip(ctx, x, y, label, active, accent) {
  ctx.font = 'bold 15px Georgia, serif';
  const w = ctx.measureText(label).width + 30;
  ctx.fillStyle = active ? 'rgba(24,80,72,0.92)' : 'rgba(34,22,46,0.88)';
  rr(ctx, x, y, w, 32, 16); ctx.fill();
  ctx.strokeStyle = active ? PALETTE.teal : accent;
  ctx.lineWidth = 1.8;
  rr(ctx, x, y, w, 32, 16); ctx.stroke();
  text(ctx, label, x + w / 2, y + 17, 15, active ? '#a8ffe9' : PALETTE.cream, 'center');
  return w;
}

export function drawHud(ctx, game, time) {
  const { chamber, state } = game;
  // --- the strip -----------------------------------------------------------
  ctx.fillStyle = 'rgba(22,13,34,0.94)';
  ctx.fillRect(0, 0, VIEW.w, HUD_STRIP_H);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillRect(0, HUD_STRIP_H, VIEW.w, 2);
  text(ctx, 'CEILINGWARD', 22, HUD_STRIP_H / 2 + 1, 25, PALETTE.cream);
  const wing = WINGS[chamber.wing];
  text(
    ctx,
    `${wing.name} · ${game.chamberIndex + 1}/9 ${chamber.name}`,
    252, HUD_STRIP_H / 2 + 1, 18, 'rgba(246,231,200,0.88)',
  );
  text(ctx, chamber.objective, VIEW.w / 2 + 128, HUD_STRIP_H / 2 + 1, 15, PALETTE.amber, 'center', 'italic');
  // Wing countdown: the tower is falling, and the number should feel it.
  const urgent = game.wingLeft < 45;
  const pulse = urgent ? 0.7 + Math.sin(time * 7) * 0.3 : 1;
  ctx.globalAlpha = pulse;
  text(ctx, `⏳ ${fmtClock(game.wingLeft)}`, VIEW.w - 292, HUD_STRIP_H / 2 + 1, 23, urgent ? PALETTE.danger : PALETTE.cream, 'center');
  ctx.globalAlpha = 1;
  text(ctx, `score ${game.displayScore}`, VIEW.w - 182, HUD_STRIP_H / 2 + 1, 19, PALETTE.cream, 'center');
  text(ctx, `flips ${state.flips}/${chamber.par} · 🐱 ${game.catsRescued}/3`, VIEW.w - 22, HUD_STRIP_H / 2 + 1, 17, 'rgba(246,231,200,0.9)', 'right');

  // --- chips under the strip: gravity now, then each lock ------------------
  let cx = 22;
  const cy = HUD_STRIP_H + 12;
  const g = GRAVITY[state.gravity];
  cx += chip(ctx, cx, cy, `${g.arrow} GRAVITY: ${g.label}`, false, PALETTE.amber) + 10;
  for (const name of chamber.locks) {
    const open = Boolean(game.locks[name]);
    ctx.font = 'bold 15px Georgia, serif';
    const label = `${open ? '✓' : '🔒'} ${LOCK_NAMES[name]}`;
    const w = ctx.measureText(label).width + 30;
    chip(ctx, cx, cy, label, open, PALETTE.brass);
    drawPadlock(ctx, cx + 17, cy + 16, 17, open, time);
    cx += w + 10;
  }
  if (game.hasKey) cx += chip(ctx, cx, cy, '🗝 KEY IN HAND', true, PALETTE.teal) + 10;
  const tools = [];
  if (game.tools.anchorBoots) tools.push('⚓ Anchor Boots');
  if (game.tools.magnet) tools.push('🧲 Brass Magnet');
  if (game.tools.slowBell) tools.push('🔔 Slow Bell');
  for (const tool of tools) cx += chip(ctx, cx, cy, tool, false, 'rgba(232,179,75,0.55)') + 10;

  // --- radio line, bottom-left ---------------------------------------------
  if (game.radio) {
    ctx.font = 'italic 17px Georgia, serif';
    const w = ctx.measureText(game.radio).width + 36;
    ctx.fillStyle = 'rgba(22,13,34,0.82)';
    rr(ctx, 18, VIEW.h - 52, w, 38, 10); ctx.fill();
    ctx.strokeStyle = 'rgba(232,179,75,0.5)';
    ctx.lineWidth = 1.4;
    rr(ctx, 18, VIEW.h - 52, w, 38, 10); ctx.stroke();
    text(ctx, `📻 ${game.radio}`, 36, VIEW.h - 32, 17, 'rgba(246,231,200,0.94)', 'left', 'italic');
  }
  if (game.muted) text(ctx, '🔇 M', 26, VIEW.h - 76, 16, 'rgba(246,231,200,0.7)');

  drawDial(ctx, game, time);
}

// Gravity dial: four arrows, the lit one is where down currently is.
// Clicking an arrow flips gravity that way (mouse parity with arrow keys).
function drawDial(ctx, game, time) {
  const { x, y, r } = DIAL;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.6)';
  ctx.shadowBlur = 14;
  ctx.fillStyle = 'rgba(30,19,44,0.94)';
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  ctx.shadowBlur = 0;
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.stroke();
  const dirs = ['up', 'right', 'down', 'left'];
  dirs.forEach((dir, i) => {
    const a = -Math.PI / 2 + i * Math.PI / 2;
    const ax = x + Math.cos(a) * (r - 19);
    const ay = y + Math.sin(a) * (r - 19);
    const active = game.state.gravity === dir;
    const hover = game.hoverDial === dir;
    if (active || hover) {
      ctx.fillStyle = active ? 'rgba(255,150,60,0.9)' : 'rgba(246,231,200,0.25)';
      ctx.beginPath(); ctx.arc(ax, ay, 15, 0, Math.PI * 2); ctx.fill();
    }
    const scale = active ? 1.25 + Math.sin(time * 4) * 0.08 : 1;
    ctx.save();
    ctx.translate(ax, ay);
    ctx.scale(scale, scale);
    text(ctx, GRAVITY[dir].arrow, 0, 1, 19, active ? '#2a1408' : PALETTE.cream, 'center');
    ctx.restore();
  });
  text(ctx, 'FLIP', x, y + 1, 13, 'rgba(246,231,200,0.85)', 'center');
  ctx.restore();
}

export function dialDirectionAt(px, py) {
  const dx = px - DIAL.x;
  const dy = py - DIAL.y;
  const dist = Math.hypot(dx, dy);
  if (dist > DIAL.r + 6 || dist < 14) return null;
  if (Math.abs(dx) > Math.abs(dy)) return dx > 0 ? 'right' : 'left';
  return dy > 0 ? 'down' : 'up';
}

export function clamp01(v) {
  return clamp(v, 0, 1);
}
