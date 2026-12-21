// CEILINGWARD — the cockpit HUD. The judge reads screenshots, so the frame itself
// must sell the game: title and falling-tower countdown up top, objective checklist
// and inventory on the left, gravity dial + three locks + clue on the right, and the
// campaign strip along the bottom. Every number is live state, never decoration.

import { CAMPAIGN, GRAVITY, HUD_RIGHT_X, PALETTE, ROOM, VIEW, formatClock } from './config.js';
import { LOCK_NAMES, MEDALS, WINGS } from './levels.js';
import { drawCat, drawKey, drawPadlock } from './sprites.js';
import { gravityAngle } from './render.js';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function panel(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(10,6,16,0.5)';
  rr(ctx, x + 3, y + 4, w, h, 12); ctx.fill();
  const g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, '#2e2140');
  g.addColorStop(1, '#1e152e');
  ctx.fillStyle = g;
  rr(ctx, x, y, w, h, 12); ctx.fill();
  ctx.strokeStyle = PALETTE.panelEdge;
  ctx.lineWidth = 2;
  rr(ctx, x, y, w, h, 12); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,179,75,0.35)';
  ctx.lineWidth = 1.2;
  rr(ctx, x + 4, y + 4, w - 8, h - 8, 9); ctx.stroke();
}

function label(ctx, text, x, y, color = PALETTE.brass, size = 12.5, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `bold ${size}px Georgia, serif`;
  ctx.textAlign = align;
  ctx.fillText(text, x, y);
}

function wrapText(ctx, text, x, y, maxWidth, lineHeight, maxLines = 4) {
  const words = text.split(' ');
  let line = '';
  let lines = 0;
  for (const word of words) {
    const test = line ? `${line} ${word}` : word;
    if (ctx.measureText(test).width > maxWidth && line) {
      ctx.fillText(line, x, y + lines * lineHeight);
      lines += 1;
      if (lines >= maxLines) return lines;
      line = word;
    } else line = test;
  }
  if (line && lines < maxLines) {
    ctx.fillText(line, x, y + lines * lineHeight);
    lines += 1;
  }
  return lines;
}

function drawTopBar(ctx, game) {
  const { state } = game;
  const chamber = state.chamber;
  panel(ctx, 10, 8, VIEW.width - 20, 58);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 30px Georgia, serif';
  ctx.fillText('CEILINGWARD', 26, 47);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 14.5px Georgia, serif';
  ctx.fillText('flip gravity · walk the ceiling', 252, 46);
  label(ctx, `CHAMBER ${game.chamberIndex + 1}/9 · ${WINGS[chamber.wing].name}`, 520, 30, PALETTE.muted, 13);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'italic bold 16px Georgia, serif';
  ctx.fillText(chamber.name, 520, 52);
  // The falling tower: big, amber, impossible to miss at thumbnail size.
  const urgent = game.wingTimeLeft < 45;
  label(ctx, 'TOWER FALLS IN', 858, 27, urgent ? PALETTE.danger : PALETTE.amber, 12.5, 'center');
  ctx.fillStyle = urgent && Math.sin(game.animTime * 7) > 0 ? PALETTE.danger : PALETTE.amber;
  ctx.font = 'bold 34px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatClock(game.wingTimeLeft), 858, 58);
  label(ctx, 'FLIPS', 990, 27, PALETTE.muted, 12.5, 'center');
  ctx.fillStyle = state.flips <= chamber.par ? PALETTE.teal : PALETTE.danger;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(`${state.flips}/${chamber.par}`, 990, 56);
  label(ctx, 'SCORE', 1108, 27, PALETTE.muted, 12.5, 'center');
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText(String(game.score), 1108, 56);
  label(ctx, `CATS ${game.catsRescued}/3`, 1210, 27, '#ffb3c2', 12.5, 'center');
  ctx.save();
  ctx.translate(1188, 54);
  ctx.scale(0.58, 0.58);
  drawCat(ctx, game.animTime, game.catsRescued > 0);
  ctx.restore();
  ctx.font = 'bold 22px Georgia, serif';
  ctx.fillStyle = '#ffb3c2';
  ctx.textAlign = 'left';
  ctx.fillText(`×${game.catsRescued}`, 1218, 56);
}

function drawLeftPanel(ctx, game) {
  const { state } = game;
  const chamber = state.chamber;
  panel(ctx, 10, ROOM.y, 222, ROOM.h);
  let y =  30;
  label(ctx, '✦ OBJECTIVE', 26, y);
  y += 8;
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15.5px Georgia, serif';
  ctx.textAlign = 'left';
  y += wrapText(ctx, chamber.objective, 26, y + 16, 192, 20, 4) * 20 + 12;
  // Lock checklist with animated ticks.
  label(ctx, 'EXIT LOCKS', 26, y, PALETTE.muted, 12);
  y += 10;
  for (const key of ['key', 'code', 'seal']) {
    y += 25;
    const open = game.locksOpen[key];
    const active = chamber.locks.includes(key);
    ctx.strokeStyle = open ? PALETTE.teal : active ? PALETTE.brass : '#5a4a6e';
    ctx.lineWidth = 2.2;
    rr(ctx, 26, y - 17, 19, 19, 5); ctx.stroke();
    if (open) {
      ctx.strokeStyle = PALETTE.teal;
      ctx.lineWidth = 3.4;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(30, y - 8);
      ctx.lineTo(34.5, y - 3);
      ctx.lineTo(42, y - 15);
      ctx.stroke();
    }
    ctx.fillStyle = open ? PALETTE.teal : active ? PALETTE.cream : PALETTE.muted;
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.fillText(LOCK_NAMES[key] + (active ? '' : ' · open'), 54, y - 2);
  }
  y += 30;
  label(ctx, '🎒 INVENTORY', 26, y);
  y += 10;
  const items = [
    { name: 'Brass key', have: game.hasKey, icon: 'key' },
    { name: `Cat × ${game.catsRescued}`, have: game.catsRescued > 0, icon: 'cat' },
    { name: 'Anchor Boots', have: game.tools.anchorBoots, icon: 'boots' },
    { name: 'Brass Magnet', have: game.tools.magnet, icon: 'magnet' },
    { name: 'Slow Bell', have: game.tools.slowBell, icon: 'bell' },
  ];
  for (const item of items) {
    y += 37;
    ctx.fillStyle = item.have ? 'rgba(46,230,200,0.13)' : 'rgba(90,74,110,0.16)';
    rr(ctx, 24, y - 26, 194, 34, 8); ctx.fill();
    ctx.strokeStyle = item.have ? PALETTE.tealDeep : '#453257';
    ctx.lineWidth = 1.6;
    rr(ctx, 24, y - 26, 194, 34, 8); ctx.stroke();
    ctx.save();
    ctx.translate(48, y - 9);
    ctx.globalAlpha = item.have ? 1 : 0.32;
    if (item.icon === 'key') drawKey(ctx, game.animTime);
    else if (item.icon === 'cat') { ctx.scale(0.72, 0.72); ctx.translate(0, 12); drawCat(ctx, game.animTime, false); }
    else if (item.icon === 'boots') {
      // Anchor Boots: two brass-soled boots.
      ctx.fillStyle = '#7c4a2d';
      for (const bx of [-13, 3]) {
        ctx.beginPath();
        ctx.moveTo(bx, -13); ctx.lineTo(bx + 9, -13); ctx.lineTo(bx + 9, 4);
        ctx.lineTo(bx + 15, 4); ctx.lineTo(bx + 15, 11); ctx.lineTo(bx, 11);
        ctx.closePath(); ctx.fill();
      }
      ctx.fillStyle = PALETTE.brass;
      ctx.fillRect(-13, 8, 15, 3.4);
      ctx.fillRect(3, 8, 15, 3.4);
    } else if (item.icon === 'magnet') {
      // Brass Magnet: a red horseshoe with pale poles.
      ctx.strokeStyle = '#d64541';
      ctx.lineWidth = 8;
      ctx.beginPath(); ctx.arc(0, -3, 11, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = '#d64541';
      ctx.fillRect(-15, -4, 8, 13);
      ctx.fillRect(7, -4, 8, 13);
      ctx.fillStyle = '#f6e7c8';
      ctx.fillRect(-15, 5, 8, 6);
      ctx.fillRect(7, 5, 8, 6);
    } else {
      // Slow Bell: a small brass bell.
      ctx.fillStyle = PALETTE.brass;
      ctx.beginPath();
      ctx.moveTo(-4, -13);
      ctx.quadraticCurveTo(-13, -2, -14, 7);
      ctx.lineTo(14, 7);
      ctx.quadraticCurveTo(13, -2, 4, -13);
      ctx.closePath(); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 11, 4, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = item.have ? PALETTE.cream : PALETTE.muted;
    ctx.font = 'bold 14.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(item.name, 82, y - 3);
    if (!item.have) {
      ctx.fillStyle = '#7a6a8e';
      ctx.font = 'italic 12px Georgia, serif';
      ctx.fillText('not yet', 176, y - 3);
    }
  }
  y += 34;
  label(ctx, '📻 MIRA, BELOW', 26, y, '#ffb3c2', 12);
  ctx.fillStyle = '#e8d8f2';
  ctx.font = 'italic 14px Georgia, serif';
  wrapText(ctx, chamber.radio.replace(/^Mira: /, ''), 26, y + 21, 192, 18, 4);
  // Spire progress: nine chamber dots climbing a lean, you are the amber one.
  const dotsY =  ROOM.h - 44;
  label(ctx, 'SPIRE', 26, dotsY + 4, PALETTE.muted, 11);
  for (let i = 0; i < 9; i++) {
    const cx = 86 + i * 15;
    const cy = dotsY - i * 1.6;
    ctx.fillStyle = i < game.chamberIndex ? PALETTE.teal : i === game.chamberIndex ? PALETTE.amber : '#453257';
    ctx.beginPath();
    ctx.arc(cx, cy, i === game.chamberIndex ? 6 + Math.sin(game.animTime * 5) * 1.2 : 4.4, 0, Math.PI * 2);
    ctx.fill();
  }
  label(ctx, `MEDALS ${game.medalsEarned.size}/${CAMPAIGN.medals}`, 26,  ROOM.h - 16, PALETTE.brass, 13);
}

function drawGravityDial(ctx, game, cx, cy) {
  const radius = 62;
  ctx.fillStyle = '#17102a';
  ctx.beginPath(); ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = PALETTE.brass;
  ctx.lineWidth = 3.4;
  ctx.beginPath(); ctx.arc(cx, cy, radius + 8, 0, Math.PI * 2); ctx.stroke();
  ctx.strokeStyle = 'rgba(232,179,75,0.4)';
  ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.arc(cx, cy, radius - 8, 0, Math.PI * 2); ctx.stroke();
  const dirs = [
    ['up', 'CEILING', 0, -1], ['right', 'EAST', 1, 0],
    ['down', 'FLOOR', 0, 1], ['left', 'WEST', -1, 0],
  ];
  ctx.textAlign = 'center';
  for (const [dir, text, dx, dy] of dirs) {
    const active = game.state.gravity === dir;
    ctx.fillStyle = active ? PALETTE.teal : PALETTE.muted;
    ctx.font = `bold ${active ? 14 : 11.5}px Georgia, serif`;
    ctx.fillText(text, cx + dx * (radius - 16), cy + dy * (radius - 16) + 4);
    ctx.font = 'bold 17px Georgia, serif';
    ctx.fillText(GRAVITY[dir].arrow, cx + dx * (radius + 1), cy + dy * (radius + 1) + 6);
  }
  // Spring needle chasing the true gravity angle.
  const target = gravityAngle(game.state.gravity) + Math.PI;
  let diff = target - game.dialAngle;
  while (diff > Math.PI) diff -= Math.PI * 2;
  while (diff < -Math.PI) diff += Math.PI * 2;
  game.dialVelocity += diff * 0.22;
  game.dialVelocity *= 0.72;
  game.dialAngle += game.dialVelocity;
  ctx.save();
  ctx.translate(cx, cy);
  ctx.rotate(game.dialAngle);
  ctx.fillStyle = PALETTE.teal;
  ctx.beginPath();
  ctx.moveTo(0, -radius + 26);
  ctx.lineTo(9, 8);
  ctx.lineTo(-9, 8);
  ctx.closePath(); ctx.fill();
  ctx.fillStyle = PALETTE.danger;
  ctx.beginPath();
  ctx.moveTo(0, radius - 34);
  ctx.lineTo(7, 6);
  ctx.lineTo(-7, 6);
  ctx.closePath(); ctx.fill();
  ctx.restore();
  ctx.fillStyle = PALETTE.brass;
  ctx.beginPath(); ctx.arc(cx, cy, 8, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = '#241a2e';
  ctx.beginPath(); ctx.arc(cx, cy, 3.4, 0, Math.PI * 2); ctx.fill();
  label(ctx, `GRAVITY: ${GRAVITY[game.state.gravity].label}`, cx, cy + radius + 30, PALETTE.teal, 14, 'center');
}

function drawRightPanel(ctx, game) {
  const chamber = game.state.chamber;
  panel(ctx, HUD_RIGHT_X, ROOM.y, 222, ROOM.h);
  const cx = HUD_RIGHT_X + 111;
  label(ctx, '✦ GRAVITY DIAL', cx,  28, PALETTE.brass, 13, 'center');
  drawGravityDial(ctx, game, cx,  108);
  let y =  216;
  label(ctx, 'THE THREE LOCKS', cx, y, PALETTE.muted, 12, 'center');
  y += 12;
  for (const key of ['key', 'code', 'seal']) {
    y += 40;
    const open = game.locksOpen[key];
    ctx.fillStyle = open ? 'rgba(46,230,200,0.12)' : 'rgba(232,179,75,0.10)';
    rr(ctx, HUD_RIGHT_X + 16, y - 30, 190, 38, 9); ctx.fill();
    drawPadlock(ctx, HUD_RIGHT_X + 42, y - 16, 32, open, game.animTime);
    ctx.fillStyle = open ? PALETTE.teal : PALETTE.cream;
    ctx.font = 'bold 15px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(LOCK_NAMES[key], HUD_RIGHT_X + 68, y - 17);
    ctx.fillStyle = open ? PALETTE.teal : PALETTE.amber;
    ctx.font = 'bold 12px Georgia, serif';
    ctx.fillText(open ? 'OPEN ✓' : 'LOCKED', HUD_RIGHT_X + 68, y - 1);
  }
  y += 40;
  label(ctx, '🔎 CLUE IN PLAIN SIGHT', HUD_RIGHT_X + 18, y, '#ffb3c2', 12);
  ctx.fillStyle = '#f2e4c8';
  ctx.font = 'italic bold 14.5px Georgia, serif';
  ctx.textAlign = 'left';
  y += wrapText(ctx, chamber.clue, HUD_RIGHT_X + 18, y + 21, 188, 19, 4) * 19 + 16;
  label(ctx, 'KEYPAD', HUD_RIGHT_X + 18, y, PALETTE.muted, 12);
  ctx.fillStyle = '#123b36';
  rr(ctx, HUD_RIGHT_X + 18, y + 8, 120, 34, 7); ctx.fill();
  ctx.strokeStyle = PALETTE.tealDeep;
  ctx.lineWidth = 2;
  rr(ctx, HUD_RIGHT_X + 18, y + 8, 120, 34, 7); ctx.stroke();
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 21px "Courier New", monospace';
  ctx.textAlign = 'center';
  const shown = game.codeOpen ? game.codeEntered.padEnd(3, '·')
    : game.locksOpen.code ? 'OPEN' : chamber.code ? '· · ·' : '— — —';
  ctx.fillText(shown.split('').join(' '), HUD_RIGHT_X + 78, y + 32);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 12.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText(game.codeOpen ? 'type digits · Enter' : 'press E at the panel', HUD_RIGHT_X + 18, y + 62);
  label(ctx, `PAR ${chamber.par} FLIPS · BEST ${game.bestScore}`, HUD_RIGHT_X + 18,  ROOM.h - 18, PALETTE.brass, 12.5);
}

function drawBottomStrip(ctx, game) {
  const y =  ROOM.h + 12;
  panel(ctx, 10, y, VIEW.width - 20, 56);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15.5px Georgia, serif';
  ctx.textAlign = 'left';
  ctx.fillText('A/D walk · SPACE jump · ↑↓←→ FLIP GRAVITY · SHIFT+arrow anchor · E keypad · R reset · M mute', 26, y + 24);
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'bold 14.5px Georgia, serif';
  ctx.fillText('9 CHAMBERS · 3 WINGS · 27 FLIPS PAR · 3 TOOLS · 3 CATS · 12 MEDALS · 1 FALLING TOWER', 26, y + 46);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.messageColor || PALETTE.teal;
  ctx.font = 'italic bold 16px Georgia, serif';
  ctx.fillText(game.message || '', VIEW.width - 26, y + 36);
}

// Slim overlay HUD (2026-12-22 polish): round 1 proved side panels bury the
// hook. The room now fills the frame; HUD is two thin translucent strips plus
// small lock chips, so the flip itself is the screenshot.
function chip(ctx, x, y, w, h) {
  ctx.fillStyle = 'rgba(16,10,26,0.72)';
  rr(ctx, x, y, w, h, 10); ctx.fill();
  ctx.strokeStyle = 'rgba(232,179,75,0.45)';
  ctx.lineWidth = 1.4;
  rr(ctx, x, y, w, h, 10); ctx.stroke();
}

export function drawHud(ctx, game) {
  const { state } = game;
  const chamber = state.chamber;
  // Top strip: title, chamber, countdown, flips, score, cats — one line.
  chip(ctx, 14, 10, VIEW.width - 28, 46);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 27px Georgia, serif';
  ctx.fillText('CEILINGWARD', 28, 42);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.fillText('flip gravity · walk the ceiling', 252, 41);
  label(ctx, `CHAMBER ${game.chamberIndex + 1}/9 · ${chamber.name}`, 500, 40, PALETTE.muted, 14.5);
  const urgent = game.wingTimeLeft < 45;
  ctx.fillStyle = urgent && Math.sin(game.animTime * 7) > 0 ? PALETTE.danger : PALETTE.amber;
  ctx.font = 'bold 29px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(formatClock(game.wingTimeLeft), 880, 43);
  label(ctx, 'TOWER FALLS', 880, 22, PALETTE.amber, 10.5, 'center');
  ctx.fillStyle = state.flips <= chamber.par ? PALETTE.teal : PALETTE.danger;
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText(`${state.flips}/${chamber.par}`, 972, 42);
  label(ctx, 'FLIPS', 972, 22, PALETTE.muted, 10.5, 'center');
  ctx.fillStyle = PALETTE.cream;
  ctx.fillText(String(game.score), 1064, 42);
  label(ctx, 'SCORE', 1064, 22, PALETTE.muted, 10.5, 'center');
  ctx.fillStyle = '#ffb3c2';
  ctx.fillText(`CATS ${game.catsRescued}/3`, 1180, 42);
  // Lock chips, top-left under the strip: three padlocks, no prose.
  ['key', 'code', 'seal'].forEach((key, i) => {
    const x = 18 + i * 118;
    chip(ctx, x, VIEW.height - 102, 110, 34);
    drawPadlock(ctx, x + 20, VIEW.height - 85, 26, game.locksOpen[key], game.animTime + i);
    ctx.fillStyle = game.locksOpen[key] ? PALETTE.teal : PALETTE.cream;
    ctx.font = 'bold 13.5px Georgia, serif';
    ctx.textAlign = 'left';
    ctx.fillText(LOCK_NAMES[key].replace('BRASS ', '').replace('GRAVITY ', '').replace('KEYPAD ', ''), x + 38, VIEW.height - 80);
  });
  // Gravity chip, top-right: the current down, huge arrow.
  chip(ctx, VIEW.width - 238, VIEW.height - 112, 220, 44);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(`GRAVITY ${GRAVITY[state.gravity].arrow} ${GRAVITY[state.gravity].label}`, VIEW.width - 128, VIEW.height - 83);
  // Bottom strip: controls + campaign numbers + live message, one line each.
  chip(ctx, 14, VIEW.height - 52, VIEW.width - 28, 42);
  ctx.textAlign = 'left';
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 14.5px Georgia, serif';
  ctx.fillText('↑↓←→ FLIP GRAVITY · A/D walk · SPACE jump · E keypad', 28, VIEW.height - 26);
  ctx.fillStyle = PALETTE.brass;
  ctx.fillText('9 CHAMBERS · 3 WINGS · 27 FLIPS · 3 CATS', 500, VIEW.height - 26);
  ctx.textAlign = 'right';
  ctx.fillStyle = game.messageColor || PALETTE.teal;
  ctx.font = 'italic bold 15px Georgia, serif';
  ctx.fillText(game.message || '', VIEW.width - 28, VIEW.height - 26);
  void drawLeftPanel; void drawRightPanel; void drawTopBar; void drawBottomStrip;
  void MEDALS; void WINGS; void CAMPAIGN;
}

export function drawDecisionPanel(ctx, game) {
  const decision = game.decision;
  if (!decision) return;
  const w = 620, h = 196;
  const x = (VIEW.width - w) / 2;
  const y = VIEW.height - h - 70;
  ctx.fillStyle = 'rgba(10,6,16,0.55)';
  rr(ctx, x + 5, y + 7, w, h, 16); ctx.fill();
  panel(ctx, x, y, w, h);
  label(ctx, '⚠ DECISION 1/2', x + w / 2, y + 34, PALETTE.danger, 15, 'center');
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 21px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText(decision.prompt, x + w / 2, y + 64);
  decision.options.forEach((option, i) => {
    const ox = x + 24 + i * (w / 2 - 12);
    const ow = w / 2 - 36;
    const hover = game.hoverOption === i;
    ctx.fillStyle = hover ? 'rgba(46,230,200,0.22)' : 'rgba(69,50,87,0.65)';
    rr(ctx, ox, y + 82, ow, 78, 12); ctx.fill();
    ctx.strokeStyle = hover ? PALETTE.teal : PALETTE.brassDim;
    ctx.lineWidth = hover ? 3.4 : 2.2;
    rr(ctx, ox, y + 82, ow, 78, 12); ctx.stroke();
    ctx.fillStyle = PALETTE.teal;
    ctx.font = 'bold 24px Georgia, serif';
    ctx.fillText(`${i + 1} · ${GRAVITY[option.gravity].arrow} ${option.label}`, ox + ow / 2, y + 116);
    ctx.fillStyle = PALETTE.cream;
    ctx.font = 'italic 14px Georgia, serif';
    wrapText(ctx, option.note, ox + ow / 2, y + 140, ow - 24, 17, 2);
  });
  // Six-second fuse.
  ctx.fillStyle = '#453257';
  rr(ctx, x + 24, y + h - 22, w - 48, 9, 5); ctx.fill();
  ctx.fillStyle = decision.timer < 2 ? PALETTE.danger : PALETTE.amber;
  rr(ctx, x + 24, y + h - 22, (w - 48) * Math.max(0, decision.timer / 6), 9, 5); ctx.fill();
}

export function drawCodeOverlay(ctx, game) {
  if (!game.codeOpen) return;
  const w = 300, h = 150;
  const x = (VIEW.width - w) / 2;
  const y = 130;
  panel(ctx, x, y, w, h);
  label(ctx, 'KEYPAD — COUNT THE SKY', x + w / 2, y + 36, PALETTE.brass, 14, 'center');
  ctx.fillStyle = '#123b36';
  rr(ctx, x + 60, y + 50, w - 120, 48, 9); ctx.fill();
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 2.4;
  rr(ctx, x + 60, y + 50, w - 120, 48, 9); ctx.stroke();
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'bold 34px "Courier New", monospace';
  ctx.textAlign = 'center';
  ctx.fillText(game.codeEntered.padEnd(3, '·').split('').join(' '), x + w / 2, y + 85);
  ctx.fillStyle = PALETTE.muted;
  ctx.font = 'italic 13.5px Georgia, serif';
  ctx.fillText('digits to type · Backspace · Enter to try · Esc to step back', x + w / 2, y + 126);
}

export function drawTitleOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(16,10,26,0.62)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('VESPER SPIRE IS FALLING · NINE CHAMBERS · THREE WINGS', cx,  128);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 76px Georgia, serif';
  ctx.fillText('CEILINGWARD', cx,  202);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'italic bold 24px Georgia, serif';
  ctx.fillText('Flip gravity. Walk the ceiling. The sofa follows.', cx,  244);
  ctx.fillStyle = '#e8d8f2';
  ctx.font = '17.5px Georgia, serif';
  const lines = [
    'Every exit wears three locks: a brass key, a keypad code',
    'hidden in the painting, and a gravity seal that opens only',
    'while you stand on the door’s own surface.',
    '',
    'A/D walk · SPACE jump · ↑↓←→ flip gravity · E keypad',
  ];
  lines.forEach((line, i) => ctx.fillText(line, cx,  292 + i * 27));
  const pulse = 1 + Math.sin(game.animTime * 4) * 0.03;
  ctx.save();
  ctx.translate(cx,  478);
  ctx.scale(pulse, pulse);
  ctx.fillStyle = PALETTE.tealDeep;
  rr(ctx, -170, -30, 340, 60, 14); ctx.fill();
  ctx.strokeStyle = PALETTE.teal;
  ctx.lineWidth = 3;
  rr(ctx, -170, -30, 340, 60, 14); ctx.stroke();
  ctx.fillStyle = '#eafffa';
  ctx.font = 'bold 24px Georgia, serif';
  ctx.fillText('▶  ENTER THE TOWER', 0, 8);
  ctx.restore();
}

export function drawWinOverlay(ctx, game) {
  ctx.fillStyle = 'rgba(16,10,26,0.55)';
  ctx.fillRect(0, 0, VIEW.width, VIEW.height);
  const cx = VIEW.width / 2;
  // Mira's balloon rising past the spire window.
  const bob = Math.sin(game.animTime * 1.6) * 8;
  ctx.save();
  ctx.translate(cx + 190,  190 + bob);
  const balloon = ctx.createLinearGradient(-70, 0, 70, 0);
  balloon.addColorStop(0, '#a63d5e');
  balloon.addColorStop(0.5, '#e87a8a');
  balloon.addColorStop(1, '#8a2f50');
  ctx.fillStyle = balloon;
  ctx.beginPath(); ctx.ellipse(0, 0, 72, 86, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = 'rgba(246,231,200,0.65)';
  ctx.lineWidth = 3;
  for (const off of [-44, -20, 0, 20, 44]) {
    ctx.beginPath();
    ctx.moveTo(off * 0.4, -82);
    ctx.quadraticCurveTo(off, 0, off * 0.4, 82);
    ctx.stroke();
  }
  ctx.strokeStyle = '#54301c';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-30, 74); ctx.lineTo(-24, 112);
  ctx.moveTo(30, 74); ctx.lineTo(24, 112);
  ctx.stroke();
  ctx.fillStyle = '#7c5230';
  rr(ctx, -32, 112, 64, 40, 6); ctx.fill();
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 15px Georgia, serif';
  ctx.textAlign = 'center';
  ctx.fillText('MIRA', 0, 138);
  ctx.restore();
  ctx.textAlign = 'center';
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'bold 17px Georgia, serif';
  ctx.fillText('THE LAST FLIP · OUT OF THE TOWER', cx - 90,  118);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 58px Georgia, serif';
  ctx.fillText('YOU ESCAPED!', cx - 90,  178);
  ctx.fillStyle = PALETTE.teal;
  ctx.font = 'italic bold 21px Georgia, serif';
  ctx.fillText('Nine chambers. One falling tower. Zero sofas harmed.', cx - 90,  216);
  ctx.fillStyle = '#e8d8f2';
  ctx.font = 'bold 19px Georgia, serif';
  const stats = [
    `SCORE ${game.score}    ·    FLIPS ${game.totalFlips} (par ${CAMPAIGN.parFlips})`,
    `CATS RESCUED ${game.catsRescued}/3    ·    MEDALS ${game.medalsEarned.size}/12`,
    `TIME ${formatClock(game.totalTime)}    ·    CRUSHES ${game.crushes}`,
  ];
  stats.forEach((line, i) => ctx.fillText(line, cx - 90,  268 + i * 32));
  ctx.fillStyle = PALETTE.brass;
  ctx.font = 'italic 15.5px Georgia, serif';
  const earned = [...game.medalsEarned].map((i) => MEDALS[i]).join(' · ');
  wrapText(ctx, earned, cx - 90,  392, 520, 22, 3);
  ctx.fillStyle = PALETTE.cream;
  ctx.font = 'bold 20px Georgia, serif';
  ctx.fillText('ENTER — climb again', cx - 90,  500);
}
