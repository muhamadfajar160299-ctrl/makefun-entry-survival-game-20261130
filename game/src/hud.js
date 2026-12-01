// Lumen Hollow — the heads-up display and the menus: hearts and
// hunger, the sun-and-moon clock, the objective line, the six-slot
// inventory, the controls hint, edge arrows for unseen threats,
// and the title, help, pause and ending screens.
import { CONFIG } from './config.js';
import { RECIPES, costText } from './crafting.js';

const INK = '#f2ead8';
const DIM = '#b8c4a8';
const PANEL = 'rgba(10, 26, 22, 0.72)';

function panel(ctx, x, y, w, h, r) {
  ctx.fillStyle = PANEL;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r || 10);
  ctx.fill();
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.25)';
  ctx.lineWidth = 1.5;
  ctx.stroke();
}

function drawHeart(ctx, x, y, size, fill) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size / 16, size / 16);
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.fillStyle = 'rgba(20, 20, 20, 0.55)';
  ctx.fill();
  if (fill > 0) {
    ctx.save();
    ctx.beginPath();
    ctx.rect(-9, -11 + (1 - fill) * 16, 18, 16 * fill);
    ctx.clip();
    ctx.fillStyle = '#e5484d';
    ctx.beginPath();
    ctx.moveTo(0, 5);
    ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
    ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
  ctx.strokeStyle = '#f2ead8';
  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(0, 5);
  ctx.bezierCurveTo(-9, -3, -6, -11, 0, -5);
  ctx.bezierCurveTo(6, -11, 9, -3, 0, 5);
  ctx.closePath();
  ctx.stroke();
  ctx.restore();
}

function drawClockDial(ctx, x, y, r, game) {
  panel(ctx, x - r - 14, y - r - 26, r * 2 + 28, r * 2 + 44, 12);
  ctx.fillStyle = INK;
  ctx.font = 'bold 13px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('DAY ' + game.day, x, y - r - 8);
  // Arc of the day.
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.35)';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, r, Math.PI, 0);
  ctx.stroke();
  const frac = game.cycleFrac;
  const ang = Math.PI + frac * Math.PI;
  const cx = x + Math.cos(ang) * r;
  const cy = y + Math.sin(ang) * r;
  const isDay = game.phase === 'day' || game.phase === 'dusk';
  ctx.fillStyle = isDay ? '#ffd76a' : '#dfe8ff';
  ctx.beginPath();
  ctx.arc(cx, cy, 8, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c1f12';
  ctx.lineWidth = 1.5;
  ctx.stroke();
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText(game.phaseLabel, x, y + r + 16);
}

const SLOT_DEFS = [
  { key: 'wood', label: 'Wood', color: '#8a5a2e' },
  { key: 'stone', label: 'Stone', color: '#9aa0a0' },
  { key: 'berry', label: 'Berries', color: '#c94f5e' },
  { key: 'fiber', label: 'Fiber', color: '#7ba05b' },
  { key: 'glowcap', label: 'Glowcap', color: '#8fe3c0' },
  { key: 'torch', label: 'Torch', color: '#ff9a2e' },
];

function drawSlotIcon(ctx, x, y, key) {
  ctx.save();
  ctx.translate(x, y);
  if (key === 'wood') {
    ctx.fillStyle = '#8a5a2e';
    ctx.fillRect(-9, -4, 18, 8);
    ctx.fillStyle = '#c99a5e';
    ctx.beginPath();
    ctx.arc(9, 0, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'stone') {
    ctx.fillStyle = '#9aa0a0';
    ctx.beginPath();
    ctx.moveTo(-9, 5);
    ctx.lineTo(-4, -7);
    ctx.lineTo(6, -6);
    ctx.lineTo(9, 5);
    ctx.closePath();
    ctx.fill();
  } else if (key === 'berry') {
    ctx.fillStyle = '#c94f5e';
    ctx.beginPath();
    ctx.arc(-4, -2, 4.5, 0, Math.PI * 2);
    ctx.arc(5, 2, 4.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (key === 'fiber') {
    ctx.strokeStyle = '#7ba05b';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(-7, 7);
    ctx.quadraticCurveTo(-7, -7, -2, -8);
    ctx.moveTo(0, 7);
    ctx.quadraticCurveTo(0, -8, 4, -8);
    ctx.moveTo(7, 7);
    ctx.quadraticCurveTo(7, -6, 9, -8);
    ctx.stroke();
  } else if (key === 'glowcap') {
    ctx.fillStyle = '#8fe3c0';
    ctx.beginPath();
    ctx.arc(0, -3, 7, Math.PI, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#dfe8d8';
    ctx.fillRect(-2, -3, 4, 8);
  } else if (key === 'torch') {
    ctx.strokeStyle = '#8a5a2e';
    ctx.lineWidth = 3.5;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.lineTo(0, -2);
    ctx.stroke();
    ctx.fillStyle = '#ff9a2e';
    ctx.beginPath();
    ctx.arc(0, -6, 5.5, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

export function drawHUD(ctx, game, W, H) {
  const player = game.player;
  // Top-left: hearts and hunger, with big numbers beside them.
  const fire = game.buildings.list.find((b) => b.kind === 'campfire');
  const panelH = fire ? 92 : 64;
  panel(ctx, 12, 12, 300, panelH, 10);
  for (let i = 0; i < 5; i++) {
    const fill = Math.max(0, Math.min(1, (player.health - i * 20) / 20));
    drawHeart(ctx, 34 + i * 30, 36, 22, fill);
  }
  ctx.fillStyle = INK;
  ctx.font = 'bold 20px system-ui, sans-serif';
  ctx.textAlign = 'left';
  ctx.fillText(String(Math.round(player.health)), 182, 43);
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.fillText('HUNGER', 24, 66);
  ctx.fillStyle = 'rgba(20, 20, 20, 0.6)';
  ctx.fillRect(82, 56, 150, 12);
  ctx.fillStyle = player.hunger < 25 ? '#e5484d' : '#e8a33d';
  ctx.fillRect(82, 56, 150 * (player.hunger / CONFIG.maxHunger), 12);
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.4)';
  ctx.lineWidth = 1;
  ctx.strokeRect(82, 56, 150, 12);
  ctx.fillStyle = INK;
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.fillText(String(Math.round(player.hunger)), 240, 68);
  // FIRE meter: fuel of the nearest campfire, as a percentage.
  if (fire) {
    const pct = Math.max(0, Math.min(100, Math.round(fire.fuel)));
    ctx.fillStyle = DIM;
    ctx.font = '12px system-ui, sans-serif';
    ctx.fillText('FIRE', 24, 88);
    ctx.fillStyle = 'rgba(20, 20, 20, 0.6)';
    ctx.fillRect(82, 78, 150, 12);
    ctx.fillStyle = fire.fuel > 25 ? '#ff9a2e' : '#e5484d';
    ctx.fillRect(82, 78, 150 * (pct / 100), 12);
    ctx.strokeStyle = 'rgba(242, 234, 216, 0.4)';
    ctx.lineWidth = 1;
    ctx.strokeRect(82, 78, 150, 12);
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.fillText(pct + '%', 240, 90);
  }

  // Top-center: objective line (hidden on end screens, where the
  // objective text is empty — no bare panel).
  ctx.font = 'bold 16px system-ui, sans-serif';
  const obj = game.objectiveText;
  if (obj) {
    const ow = ctx.measureText(obj).width + 28;
    panel(ctx, W / 2 - ow / 2, 12, ow, 34, 10);
    ctx.fillStyle = INK;
    ctx.textAlign = 'center';
    ctx.fillText(obj, W / 2, 34);
  }

  // Live tally under the objective: gathered, built, wisps.
  const tally = 'Gathered ' + game.stats.gathered + ' · Built ' + game.stats.built + ' · Wisps ' + game.stats.wispsDispersed;
  ctx.font = 'bold 14px system-ui, sans-serif';
  const tw = ctx.measureText(tally).width + 28;
  panel(ctx, W / 2 - tw / 2, 52, tw, 28, 10);
  ctx.fillStyle = '#ffe9a8';
  ctx.textAlign = 'center';
  ctx.fillText(tally, W / 2, 71);

  // Nearest-threat readout when a wisp is close.
  let nearestW = null;
  let nearestD = Infinity;
  for (const w of game.wisps.list) {
    const d = Math.hypot(w.x - player.x, w.y - player.y);
    if (d < nearestD) { nearestD = d; nearestW = w; }
  }
  if (nearestW && nearestD <= 400) {
    const threat = (nearestW.kind === 'thorn' ? 'THORN-WISP' : 'EMBER-WISP') + ' ' + Math.round(nearestD / 10) + 'm';
    ctx.font = 'bold 15px system-ui, sans-serif';
    const ww = ctx.measureText(threat).width + 44;
    panel(ctx, W / 2 - ww / 2, 86, ww, 30, 10);
    ctx.fillStyle = '#ff8d8d';
    ctx.textAlign = 'center';
    ctx.fillText('! ' + threat, W / 2, 106);
  }

  // Top-right: clock dial.
  drawClockDial(ctx, W - 62, 52, 30, game);

  // Bottom-center: inventory strip of six slots.
  const slot = 54;
  const gap = 8;
  const totalW = SLOT_DEFS.length * slot + (SLOT_DEFS.length - 1) * gap;
  const startX = W / 2 - totalW / 2;
  const stripY = H - slot - 44;
  panel(ctx, startX - 10, stripY - 8, totalW + 20, slot + 16, 12);
  SLOT_DEFS.forEach((def, i) => {
    const x = startX + i * (slot + gap);
    ctx.fillStyle = 'rgba(242, 234, 216, 0.08)';
    ctx.fillRect(x, stripY, slot, slot);
    ctx.strokeStyle = 'rgba(242, 234, 216, 0.3)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x, stripY, slot, slot);
    drawSlotIcon(ctx, x + slot / 2, stripY + 24, def.key);
    ctx.fillStyle = INK;
    ctx.font = 'bold 14px system-ui, sans-serif';
    ctx.textAlign = 'right';
    const count = player.inventory[def.key] || 0;
    ctx.fillText(String(count), x + slot - 5, stripY + slot - 5);
    ctx.fillStyle = DIM;
    ctx.font = '10px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(def.label, x + slot / 2, stripY + slot + 12);
  });

  // Build selection + torch state, above the inventory.
  let buildLine = '';
  if (game.buildSelected === 'campfire') buildLine = '[1] Campfire — ' + costText(RECIPES.campfire.cost) + ' · click to place near you';
  else if (game.buildSelected === 'shelter') buildLine = '[2] Shelter — ' + costText(RECIPES.shelter.cost) + ' · click to place near you';
  else if (player.torchLit) buildLine = 'Torch lit — it burns out by dawn';
  else if (player.inventory.torch > 0) buildLine = 'Press T to light a torch (' + player.inventory.torch + ' carried)';
  if (buildLine) {
    ctx.font = '13px system-ui, sans-serif';
    const bw = ctx.measureText(buildLine).width + 20;
    panel(ctx, W / 2 - bw / 2, stripY - 34, bw, 26, 8);
    ctx.fillStyle = '#ffe9a8';
    ctx.textAlign = 'center';
    ctx.fillText(buildLine, W / 2, stripY - 16);
  }

  // Bottom hint line, always visible.
  ctx.fillStyle = 'rgba(10, 26, 22, 0.6)';
  ctx.fillRect(0, H - 24, W, 24);
  ctx.fillStyle = DIM;
  ctx.font = '12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText('WASD / arrows move · Click: gather or swing lantern · 1 campfire · 2 shelter · 3 torch · E eat · F feed fire · G glowcap · R rest · H help · M mute', W / 2, H - 8);

  // Hurt vignette.
  if (player.hurtFlash > 0) {
    ctx.fillStyle = 'rgba(200, 30, 30, ' + (player.hurtFlash * 0.28).toFixed(3) + ')';
    ctx.fillRect(0, 0, W, H);
  }
}

export function drawEdgeArrows(ctx, game, cam, W, H) {
  for (const w of game.wisps.list) {
    const sx = w.x - cam.x;
    const sy = w.y - cam.y;
    if (sx > -20 && sx < W + 20 && sy > -20 && sy < H + 20) continue;
    const cx = Math.max(30, Math.min(W - 30, sx));
    const cy = Math.max(90, Math.min(H - 90, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = w.kind === 'thorn' ? '#c9a0ff' : '#ffd9a0';
    ctx.beginPath();
    ctx.moveTo(12, 0);
    ctx.lineTo(-8, -9);
    ctx.lineTo(-4, 0);
    ctx.lineTo(-8, 9);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }
}

export function drawGatherRing(ctx, player, cam) {
  const g = player.gather;
  if (!g) return;
  // World coordinates: the caller translates by the camera.
  const sx = g.node.x;
  const sy = g.node.y - 34;
  ctx.strokeStyle = 'rgba(242, 234, 216, 0.3)';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(sx, sy, 14, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = '#ffe9a8';
  ctx.beginPath();
  ctx.arc(sx, sy, 14, -Math.PI / 2, -Math.PI / 2 + g.progress * Math.PI * 2);
  ctx.stroke();
}

export function drawBuildGhost(ctx, game, cam) {
  if (!game.buildSelected || game.buildSelected === 'torch') return;
  const mx = game.input.mouseX;
  const my = game.input.mouseY;
  const wx = mx + cam.x;
  const wy = my + cam.y;
  const near = Math.hypot(wx - game.player.x, wy - game.player.y) <= CONFIG.buildRange;
  ctx.globalAlpha = 0.6;
  ctx.fillStyle = near ? '#ffe9a8' : '#ff6b6b';
  ctx.beginPath();
  ctx.arc(wx, wy, 22, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  ctx.fillStyle = '#1a2a22';
  ctx.font = 'bold 12px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(game.buildSelected === 'campfire' ? 'FIRE' : 'HOME', wx, wy + 4);
}

export function drawFloaters(ctx, game, cam) {
  ctx.font = 'bold 14px system-ui, sans-serif';
  ctx.textAlign = 'center';
  for (const f of game.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life));
    ctx.fillStyle = f.color;
    ctx.fillText(f.text, f.x, f.y);
  }
  ctx.globalAlpha = 1;
}

function centerText(ctx, text, y, font, color) {
  ctx.font = font;
  ctx.fillStyle = color;
  ctx.textAlign = 'center';
  ctx.fillText(text, ctx.canvas.width / 2, y);
}

export function drawTitle(ctx, game, W, H) {
  ctx.fillStyle = 'rgba(6, 18, 16, 0.55)';
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, 'LUMEN HOLLOW', H * 0.2, 'bold 64px Georgia, serif', '#ffd76a');
  ctx.strokeStyle = 'rgba(255, 215, 106, 0.6)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(W / 2 - 220, H * 0.2 + 18);
  ctx.lineTo(W / 2 + 220, H * 0.2 + 18);
  ctx.stroke();
  centerText(ctx, 'Wren, keeper of the ember lantern, is stranded in a misty marsh hollow.', H * 0.2 + 52, 'italic 19px Georgia, serif', INK);
  centerText(ctx, 'Gather by day. Keep the fire burning by night. Survive until the dawn of Day 4.', H * 0.2 + 82, '18px system-ui, sans-serif', DIM);
  const lines = [
    'WASD / arrows — move      Click — gather, swing lantern      Space — swing',
    '1 campfire · 2 shelter · 3 craft torch · T light torch · E eat berries',
    'F feed the fire wood · G feed it a glowcap · R rest in a shelter · H help · M mute',
  ];
  lines.forEach((l, i) => centerText(ctx, l, H * 0.52 + i * 26, '15px system-ui, sans-serif', INK));
  const pulse = 0.6 + Math.sin(game.timeSec * 3) * 0.4;
  ctx.globalAlpha = pulse;
  centerText(ctx, 'Click or press Enter to begin', H * 0.68, 'bold 22px system-ui, sans-serif', '#ffe9a8');
  ctx.globalAlpha = 1;
  centerText(ctx, 'An original game — all art drawn and all sounds synthesized by its own code.', H - 28, '12px system-ui, sans-serif', DIM);
}

export function drawHelp(ctx, W, H) {
  ctx.fillStyle = 'rgba(6, 18, 16, 0.82)';
  ctx.fillRect(0, 0, W, H);
  panel(ctx, W / 2 - 340, 60, 680, H - 140, 14);
  centerText(ctx, 'HOW TO SURVIVE THE HOLLOW', 104, 'bold 24px Georgia, serif', '#ffd76a');
  const rows = [
    ['Move', 'WASD or arrow keys'],
    ['Gather', 'Click a tree, rock, bush, reed bed or glowcap near you — the ring fills, then it is yours'],
    ['Swing lantern', 'Click away from a resource, or press Space — one swing bursts an ember-wisp, two burst a thorn-wisp'],
    ['Campfire [1]', '5 wood + 3 stone. Its light pushes wisps back and heals you nearby. Feed it wood [F] or a glowcap [G]'],
    ['Shelter [2]', '8 wood + 4 fiber. Press R beside it at night to rest until dawn and heal'],
    ['Torch [3] then [T]', '1 wood + 1 fiber to craft, T to light. Scares wisps close up, burns out by dawn'],
    ['Eat [E]', 'Eat a berry to restore hunger. Empty hunger drains health'],
    ['Day & night', 'About two minutes a cycle. Dusk warns you — get back to the fire before dark'],
    ['Win', 'Survive until the dawn of Day 4. Lose: your health reaches zero'],
  ];
  ctx.textAlign = 'left';
  rows.forEach((r, i) => {
    const y = 150 + i * 52;
    ctx.fillStyle = '#ffd76a';
    ctx.font = 'bold 15px system-ui, sans-serif';
    ctx.fillText(r[0], W / 2 - 310, y);
    ctx.fillStyle = INK;
    ctx.font = '14px system-ui, sans-serif';
    wrapText(ctx, r[1], W / 2 - 160, y, 460, 18);
  });
  centerText(ctx, 'Press H or Esc to close', H - 96, '15px system-ui, sans-serif', DIM);
}

function wrapText(ctx, text, x, y, maxW, lh) {
  const words = text.split(' ');
  let line = '';
  let yy = y;
  for (const w of words) {
    const test = line ? line + ' ' + w : w;
    if (ctx.measureText(test).width > maxW && line) {
      ctx.fillText(line, x, yy);
      line = w;
      yy += lh;
    } else {
      line = test;
    }
  }
  ctx.fillText(line, x, yy);
}

export function drawPause(ctx, W, H) {
  ctx.fillStyle = 'rgba(6, 18, 16, 0.6)';
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, 'PAUSED', H / 2 - 10, 'bold 44px Georgia, serif', INK);
  centerText(ctx, 'Press P to keep playing', H / 2 + 30, '16px system-ui, sans-serif', DIM);
}

export function drawEndScreen(ctx, game, W, H, won) {
  // The victory screen stays light enough that the shelter and the
  // campfire still show through behind the tally.
  ctx.fillStyle = won ? 'rgba(20, 40, 22, 0.62)' : 'rgba(30, 10, 12, 0.8)';
  ctx.fillRect(0, 0, W, H);
  centerText(ctx, won ? 'DAWN OF DAY 4 — YOU SURVIVED!' : 'THE MIST TAKES WREN', H * 0.22, 'bold 46px Georgia, serif', won ? '#ffd76a' : '#ff9d9d');
  centerText(ctx, won ? 'The hollow is yours. The lantern still burns.' : 'The lantern gutters out among the reeds.', H * 0.22 + 40, 'italic 18px Georgia, serif', INK);
  const s = game.stats;
  const lines = [
    'Days survived: ' + (won ? 4 : game.day),
    'Resources gathered: ' + s.gathered,
    'Wisps dispersed: ' + s.wispsDispersed,
    'Buildings raised: ' + s.built,
  ];
  lines.forEach((l, i) => centerText(ctx, l, H * 0.40 + i * 32, '21px system-ui, sans-serif', INK));
  centerText(ctx, 'SCORE  ' + s.score, H * 0.40 + 4 * 32 + 26, 'bold 44px Georgia, serif', '#ffd76a');
  const pulse = 0.6 + Math.sin(game.timeSec * 3) * 0.4;
  ctx.globalAlpha = pulse;
  centerText(ctx, 'Press R to play again', H * 0.68, 'bold 20px system-ui, sans-serif', '#ffe9a8');
  ctx.globalAlpha = 1;
}
