// Lumen Hollow — everything the eye sees, drawn by code: the mossy
// hollow, its pond and treeline, the keeper, the wisps, the fire's
// light cutting the dark, and the drifting fog.
import { CONFIG } from './config.js';
import { NODE_KINDS } from './world.js';

export const PALETTE = {
  ground: '#4da365',
  groundDark: '#2a6b47',
  pond: '#2f8fb5',
  pondDeep: '#1f6f8e',
  treeDark: '#1a6b3a',
  treeMid: '#35924f',
  treeLight: '#5cb868',
  rock: '#8a8f85',
  rockDark: '#5f6459',
  berry: '#c94f5e',
  glowcap: '#8fe3c0',
  fireCore: '#ffd76a',
  fireMid: '#ff9a2e',
  fireEdge: '#e85d1f',
  wispEmber: '#ffd9a0',
  wispThorn: '#c9a0ff',
};

function ellipse(ctx, x, y, rx, ry) {
  ctx.beginPath();
  ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2);
  ctx.fill();
}

export function drawGround(ctx, world, cam, timeSec) {
  const W = CONFIG.worldWidth;
  const H = CONFIG.worldHeight;
  // Screen space: subtract the camera everywhere, so the ground,
  // the pond and the treeline follow the view instead of only
  // rendering near the world origin.
  ctx.fillStyle = PALETTE.ground;
  ctx.fillRect(0, 0, cam.w, cam.h);

  // Distant treeline ringing the hollow (world edges, screen space).
  ctx.fillStyle = '#0a241c';
  const band = 70;
  if (-cam.y < cam.h) ctx.fillRect(0, -cam.y, cam.w, band);
  if (H - cam.y - band < cam.h) ctx.fillRect(0, H - cam.y - band, cam.w, band);
  if (-cam.x < cam.w) ctx.fillRect(-cam.x, 0, band, cam.h);
  if (W - cam.x - band < cam.w) ctx.fillRect(W - cam.x - band, 0, band, cam.h);
  ctx.fillStyle = PALETTE.treeDark;
  for (let x = 0; x < W; x += 46) {
    const sx = x - cam.x;
    if (sx < -50 || sx > cam.w + 50) continue;
    const topY = 74 - cam.y;
    if (topY < -80 || topY > cam.h + 80) continue;
    const h = 34 + Math.sin(x * 0.37) * 12 + Math.sin(x * 0.11) * 8;
    ctx.beginPath();
    ctx.moveTo(sx, topY);
    ctx.lineTo(sx + 23, topY - h);
    ctx.lineTo(sx + 46, topY);
    ctx.closePath();
    ctx.fill();
  }

  // Mottled moss.
  for (const p of world.groundPatches) {
    if (p.x + p.r < cam.x || p.x - p.r > cam.x + cam.w) continue;
    if (p.y + p.r < cam.y || p.y - p.r > cam.y + cam.h) continue;
    ctx.globalAlpha = p.alpha;
    ctx.fillStyle = p.shade;
    ellipse(ctx, p.x - cam.x, p.y - cam.y, p.r, p.r * 0.7);
  }
  ctx.globalAlpha = 1;

  // The pond, with a slow shimmer.
  const px = world.pond.x - cam.x;
  const py = world.pond.y - cam.y;
  ctx.fillStyle = PALETTE.pondDeep;
  ellipse(ctx, px, py, world.pond.rx + 14, world.pond.ry + 14);
  ctx.fillStyle = PALETTE.pond;
  ellipse(ctx, px, py, world.pond.rx, world.pond.ry);
  ctx.strokeStyle = 'rgba(180, 230, 220, 0.35)';
  ctx.lineWidth = 2;
  for (let i = 0; i < 3; i++) {
    const ry = world.pond.ry * (0.35 + i * 0.22);
    const rx = world.pond.rx * (0.4 + i * 0.2);
    const wob = Math.sin(timeSec * 0.6 + i * 2) * 6;
    ctx.beginPath();
    ctx.ellipse(px, py + wob, rx, ry, 0, 0, Math.PI * 2);
    ctx.stroke();
  }
}

function drawTree(ctx, n, timeSec) {
  const sway = Math.sin(timeSec * 0.8 + n.sway) * 3;
  ctx.fillStyle = '#4a3421';
  ctx.fillRect(n.x - 4, n.y - 6, 8, 26);
  ctx.fillStyle = PALETTE.treeDark;
  ctx.beginPath();
  ctx.moveTo(n.x - 26 * n.size + sway, n.y - 4);
  ctx.lineTo(n.x + sway, n.y - 58 * n.size);
  ctx.lineTo(n.x + 26 * n.size + sway, n.y - 4);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.treeMid;
  ctx.beginPath();
  ctx.moveTo(n.x - 20 * n.size + sway, n.y - 16);
  ctx.lineTo(n.x + sway, n.y - 62 * n.size);
  ctx.lineTo(n.x + 20 * n.size + sway, n.y - 16);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.treeLight;
  ctx.beginPath();
  ctx.moveTo(n.x - 12 * n.size + sway, n.y - 28);
  ctx.lineTo(n.x + sway, n.y - 64 * n.size);
  ctx.lineTo(n.x + 12 * n.size + sway, n.y - 28);
  ctx.closePath();
  ctx.fill();
  if (n.charges <= 0) {
    ctx.fillStyle = 'rgba(20, 40, 30, 0.6)';
    ctx.beginPath();
    ctx.moveTo(n.x - 26 * n.size, n.y - 4);
    ctx.lineTo(n.x, n.y - 58 * n.size);
    ctx.lineTo(n.x + 26 * n.size, n.y - 4);
    ctx.closePath();
    ctx.fill();
  }
}

function drawRock(ctx, n) {
  ctx.fillStyle = PALETTE.rockDark;
  ctx.beginPath();
  ctx.moveTo(n.x - 24 * n.size, n.y + 8);
  ctx.lineTo(n.x - 14 * n.size, n.y - 16 * n.size);
  ctx.lineTo(n.x + 8 * n.size, n.y - 20 * n.size);
  ctx.lineTo(n.x + 24 * n.size, n.y + 8);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = PALETTE.rock;
  ctx.beginPath();
  ctx.moveTo(n.x - 16 * n.size, n.y + 6);
  ctx.lineTo(n.x - 10 * n.size, n.y - 12 * n.size);
  ctx.lineTo(n.x + 8 * n.size, n.y - 14 * n.size);
  ctx.lineTo(n.x + 16 * n.size, n.y + 6);
  ctx.closePath();
  ctx.fill();
  if (n.charges <= 0) {
    ctx.fillStyle = 'rgba(30, 30, 26, 0.45)';
    ctx.beginPath();
    ctx.moveTo(n.x - 24 * n.size, n.y + 8);
    ctx.lineTo(n.x - 14 * n.size, n.y - 16 * n.size);
    ctx.lineTo(n.x + 8 * n.size, n.y - 20 * n.size);
    ctx.lineTo(n.x + 24 * n.size, n.y + 8);
    ctx.closePath();
    ctx.fill();
  }
}

function drawBush(ctx, n, timeSec) {
  const sway = Math.sin(timeSec * 1.1 + n.sway) * 2;
  ctx.fillStyle = '#2c5c2e';
  ellipse(ctx, n.x, n.y - 6, 26 * n.size, 18 * n.size);
  ctx.fillStyle = '#3f7d36';
  ellipse(ctx, n.x - 6 + sway, n.y - 12, 16 * n.size, 12 * n.size);
  if (n.charges > 0) {
    ctx.fillStyle = PALETTE.berry;
    const berries = Math.min(5, 2 + n.charges);
    for (let i = 0; i < berries; i++) {
      const a = (i / berries) * Math.PI * 2 + n.sway;
      ctx.beginPath();
      ctx.arc(n.x + Math.cos(a) * 14 * n.size, n.y - 8 + Math.sin(a) * 8 * n.size, 3.4, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function drawReed(ctx, n, timeSec) {
  const sway = Math.sin(timeSec * 1.3 + n.sway) * 4;
  ctx.strokeStyle = '#6fa055';
  ctx.lineWidth = 3;
  ctx.lineCap = 'round';
  for (let i = -2; i <= 2; i++) {
    const bx = n.x + i * 7 * n.size;
    const topX = bx + sway * (0.5 + Math.abs(i) * 0.2);
    ctx.beginPath();
    ctx.moveTo(bx, n.y + 6);
    ctx.quadraticCurveTo(bx + sway * 0.4, n.y - 20, topX, n.y - 34 - Math.abs(i) * 3);
    ctx.stroke();
  }
  if (n.charges > 0) {
    ctx.fillStyle = '#8a6b3a';
    ctx.beginPath();
    ctx.ellipse(n.x + sway, n.y - 34, 3, 8, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function drawGlowcap(ctx, n, timeSec) {
  const pulse = 0.7 + Math.sin(timeSec * 2 + n.sway) * 0.3;
  if (n.charges > 0) {
    ctx.globalAlpha = 0.25 * pulse;
    ctx.fillStyle = PALETTE.glowcap;
    ellipse(ctx, n.x, n.y - 8, 30, 18);
    ctx.globalAlpha = 1;
  }
  ctx.fillStyle = '#dfe8d8';
  ctx.fillRect(n.x - 3, n.y - 12, 6, 14);
  ctx.fillStyle = n.charges > 0 ? PALETTE.glowcap : '#5a6b5a';
  ctx.beginPath();
  ctx.arc(n.x, n.y - 12, 11 * n.size, Math.PI, 0);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = n.charges > 0 ? '#eafff3' : '#7a8a7a';
  ctx.beginPath();
  ctx.arc(n.x - 3, n.y - 16, 2.2, 0, Math.PI * 2);
  ctx.arc(n.x + 4, n.y - 14, 1.8, 0, Math.PI * 2);
  ctx.fill();
}

export function drawNode(ctx, node, timeSec) {
  if (node.kind === 'tree') drawTree(ctx, node, timeSec);
  else if (node.kind === 'rock') drawRock(ctx, node);
  else if (node.kind === 'bush') drawBush(ctx, node, timeSec);
  else if (node.kind === 'reed') drawReed(ctx, node, timeSec);
  else if (node.kind === 'glowcap') drawGlowcap(ctx, node, timeSec);
}

export function drawBuildings(ctx, buildings, timeSec, daylight = 0) {
  for (const b of buildings.list) {
    if (b.kind === 'campfire') drawCampfire(ctx, b, timeSec, daylight);
    else if (b.kind === 'shelter') drawShelter(ctx, b, timeSec);
  }
}

function drawCampfire(ctx, b, timeSec, daylight = 0) {
  // Drawn ~1.4x life-size (visual scale only; light radius and
  // mechanics live in config, untouched).
  ctx.save();
  ctx.translate(b.x, b.y);
  ctx.scale(1.4, 1.4);
  ctx.translate(-b.x, -b.y);
  const lit = b.fuel > 0;
  ctx.fillStyle = '#6b6f66';
  ctx.beginPath();
  ctx.moveTo(b.x - 26, b.y + 10);
  ctx.lineTo(b.x - 12, b.y - 2);
  ctx.lineTo(b.x + 14, b.y - 2);
  ctx.lineTo(b.x + 26, b.y + 10);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#4a3421';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(b.x - 18, b.y + 4);
  ctx.lineTo(b.x + 18, b.y - 2);
  ctx.moveTo(b.x + 18, b.y + 4);
  ctx.lineTo(b.x - 18, b.y - 2);
  ctx.stroke();
  if (lit) {
    // Blaze follows the light: full flame at night, embers by day.
    // daylight 1 = noon, 0.15 = night. Visual only — fuel, lightRadius
    // and the wisp-repelling light are untouched.
    const blaze = Math.max(0, Math.min(1, (1 - daylight) / 0.85));
    if (blaze > 0.02) {
      const flick = Math.sin(timeSec * 11 + b.x) * 3 + Math.sin(timeSec * 23) * 2;
      const h = (34 + flick) * (0.35 + 0.65 * blaze);
      ctx.fillStyle = PALETTE.fireEdge;
      ctx.beginPath();
      ctx.moveTo(b.x - 13, b.y - 2);
      ctx.quadraticCurveTo(b.x - 10, b.y - h, b.x, b.y - h - 8);
      ctx.quadraticCurveTo(b.x + 10, b.y - h, b.x + 13, b.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireMid;
      ctx.beginPath();
      ctx.moveTo(b.x - 8, b.y - 2);
      ctx.quadraticCurveTo(b.x - 6, b.y - h * 0.7, b.x, b.y - h * 0.8);
      ctx.quadraticCurveTo(b.x + 6, b.y - h * 0.7, b.x + 8, b.y - 2);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = PALETTE.fireCore;
      ctx.beginPath();
      ctx.moveTo(b.x - 4, b.y - 2);
      ctx.quadraticCurveTo(b.x - 3, b.y - h * 0.4, b.x, b.y - h * 0.5);
      ctx.quadraticCurveTo(b.x + 3, b.y - h * 0.4, b.x + 4, b.y - 2);
      ctx.closePath();
      ctx.fill();
    }
    // Embers: glowing coals nestled in the wood pile. They are the
    // whole fire by day; at night they glow at the flame's base.
    const emberPulse = 0.6 + Math.sin(timeSec * 5 + b.x * 0.7) * 0.18;
    ctx.globalAlpha = emberPulse;
    ctx.fillStyle = '#ff7a1a';
    ellipse(ctx, b.x - 7, b.y + 2, 4, 2.5);
    ellipse(ctx, b.x + 2, b.y + 3, 4.5, 2.5);
    ctx.fillStyle = '#ffb347';
    ellipse(ctx, b.x - 2, b.y + 1, 3, 2);
    ellipse(ctx, b.x + 8, b.y + 2, 2.5, 1.8);
    ctx.globalAlpha = 1;
    // Thin smoke, clearest by day when no flame hides it.
    const smokeA = 0.30 * (1 - blaze) + 0.06;
    ctx.fillStyle = '#cfd4d6';
    for (let i = 0; i < 3; i++) {
      const rise = (timeSec * 9 + i * 15) % 45;
      const p = rise / 45;
      ctx.globalAlpha = smokeA * (1 - p);
      ctx.beginPath();
      ctx.arc(b.x + Math.sin(timeSec * 0.7 + i * 2.1) * 4 + (i - 1) * 3, b.y - 12 - rise, 3 + i * 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    if (b.glowBoost > 0) {
      ctx.globalAlpha = 0.5 + Math.sin(timeSec * 3) * 0.2;
      ctx.strokeStyle = PALETTE.glowcap;
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(b.x, b.y - 8, 22 + Math.sin(timeSec * 4) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.globalAlpha = 1;
    }
  } else {
    ctx.fillStyle = '#3a3a34';
    ellipse(ctx, b.x, b.y - 4, 10, 4);
  }
  ctx.restore();
}

function drawShelter(ctx, b) {
  ctx.fillStyle = '#5a4028';
  ctx.beginPath();
  ctx.moveTo(b.x - 34, b.y + 12);
  ctx.lineTo(b.x - 20, b.y - 30);
  ctx.lineTo(b.x + 20, b.y - 30);
  ctx.lineTo(b.x + 34, b.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#7a5a34';
  ctx.beginPath();
  ctx.moveTo(b.x - 28, b.y + 12);
  ctx.lineTo(b.x - 16, b.y - 22);
  ctx.lineTo(b.x + 16, b.y - 22);
  ctx.lineTo(b.x + 28, b.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#2c1f12';
  ctx.beginPath();
  ctx.moveTo(b.x - 10, b.y + 12);
  ctx.lineTo(b.x - 6, b.y - 8);
  ctx.lineTo(b.x + 6, b.y - 8);
  ctx.lineTo(b.x + 10, b.y + 12);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#3f7d36';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(b.x - 34, b.y - 2);
  ctx.lineTo(b.x + 34, b.y - 2);
  ctx.moveTo(b.x - 30, b.y - 14);
  ctx.lineTo(b.x + 30, b.y - 14);
  ctx.stroke();
}

export function drawPlayer(ctx, player, timeSec) {
  const p = player;
  const bob = p.moving ? Math.sin(p.walkPhase) * 2 : Math.sin(timeSec * 2) * 1;
  const blink = p.invuln > 0 && Math.floor(timeSec * 12) % 2 === 0;
  // Drawn ~1.5x life-size so Wren reads at a glance (visual scale
  // only — playerRadius and all mechanics are untouched).
  ctx.save();
  ctx.translate(p.x, p.y);
  ctx.scale(1.5, 1.5);
  ctx.translate(-p.x, -p.y);
  if (blink) ctx.globalAlpha = 0.45;

  // Shadow.
  ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
  ellipse(ctx, p.x, p.y + 14, 16, 6);

  // Cloak — ember orange, so Wren stands out against the green.
  ctx.fillStyle = '#c65a2e';
  ctx.beginPath();
  ctx.moveTo(p.x - 13, p.y + 14);
  ctx.quadraticCurveTo(p.x - 15, p.y - 6, p.x, p.y - 10 + bob);
  ctx.quadraticCurveTo(p.x + 15, p.y - 6, p.x + 13, p.y + 14);
  ctx.closePath();
  ctx.fill();
  // Hood and face.
  ctx.fillStyle = '#8a3d1e';
  ctx.beginPath();
  ctx.arc(p.x, p.y - 14 + bob, 10, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#f2d8b0';
  ctx.beginPath();
  ctx.arc(p.x + p.facingX * 2, p.y - 13 + bob, 6.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#1a1a1a';
  ctx.beginPath();
  ctx.arc(p.x + p.facingX * 3 - 2, p.y - 14 + bob, 1.3, 0, Math.PI * 2);
  ctx.arc(p.x + p.facingX * 3 + 2.5, p.y - 14 + bob, 1.3, 0, Math.PI * 2);
  ctx.fill();

  // The ember lantern, held toward the facing.
  const lx = p.x + p.facingX * 16;
  const ly = p.y - 2 + bob + p.facingY * 6;
  ctx.strokeStyle = '#2c1f12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(p.x + p.facingX * 8, p.y + 2 + bob);
  ctx.lineTo(lx, ly);
  ctx.stroke();
  const glow = 0.55 + Math.sin(timeSec * 5) * 0.2;
  ctx.globalAlpha = (blink ? 0.45 : 1) * glow;
  ctx.fillStyle = PALETTE.fireCore;
  ctx.beginPath();
  ctx.arc(lx, ly, 9, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = blink ? 0.45 : 1;
  ctx.strokeStyle = '#2c1f12';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(lx, ly, 9, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(lx - 5, ly - 9);
  ctx.lineTo(lx + 5, ly - 9);
  ctx.stroke();

  // Lit torch in the other hand.
  if (p.torchLit) {
    const tx = p.x - p.facingX * 14;
    const ty = p.y - 4 + bob;
    ctx.strokeStyle = '#4a3421';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(tx, ty + 10);
    ctx.lineTo(tx, ty - 6);
    ctx.stroke();
    ctx.fillStyle = PALETTE.fireMid;
    ctx.beginPath();
    ctx.arc(tx, ty - 10, 6 + Math.sin(timeSec * 9) * 1.5, 0, Math.PI * 2);
    ctx.fill();
  }

  // Lantern swing arc.
  if (p.swingTimer > 0) {
    const frac = 1 - p.swingTimer / CONFIG.swingActive;
    const base = Math.atan2(p.swingDirY, p.swingDirX);
    const spread = CONFIG.swingArc * (1 - frac * 0.5);
    ctx.globalAlpha = 0.75 * (1 - frac);
    ctx.strokeStyle = '#ffe9a8';
    ctx.lineWidth = 5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(p.x, p.y, CONFIG.swingRange * 0.8, base - spread / 2, base + spread / 2);
    ctx.stroke();
    ctx.globalAlpha = 1;
  }
  ctx.globalAlpha = 1;
  ctx.restore();
}

export function drawWisps(ctx, wisps, timeSec) {
  for (const w of wisps.list) {
    const bobY = Math.sin(timeSec * 3 + w.phase) * 4;
    const isThorn = w.kind === 'thorn';
    const color = isThorn ? PALETTE.wispThorn : PALETTE.wispEmber;
    ctx.globalAlpha = 0.3;
    ctx.fillStyle = color;
    ctx.beginPath();
    ctx.arc(w.x, w.y + bobY, isThorn ? 26 : 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
    // Body: a pale flame with thorns on the big ones.
    ctx.fillStyle = w.flash > 0 ? '#ffffff' : color;
    ctx.beginPath();
    ctx.moveTo(w.x - 12, w.y + 8 + bobY);
    ctx.quadraticCurveTo(w.x - 14, w.y - 14 + bobY, w.x, w.y - 20 + bobY);
    ctx.quadraticCurveTo(w.x + 14, w.y - 14 + bobY, w.x + 12, w.y + 8 + bobY);
    ctx.quadraticCurveTo(w.x, w.y + 14 + bobY, w.x - 12, w.y + 8 + bobY);
    ctx.fill();
    if (isThorn) {
      ctx.strokeStyle = '#7a5ac9';
      ctx.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + w.phase;
        ctx.beginPath();
        ctx.moveTo(w.x + Math.cos(a) * 12, w.y + bobY + Math.sin(a) * 10);
        ctx.lineTo(w.x + Math.cos(a) * 22, w.y + bobY + Math.sin(a) * 18);
        ctx.stroke();
      }
    }
    ctx.fillStyle = '#1a1030';
    ctx.beginPath();
    ctx.arc(w.x - 4, w.y - 6 + bobY, 2.2, 0, Math.PI * 2);
    ctx.arc(w.x + 4, w.y - 6 + bobY, 2.2, 0, Math.PI * 2);
    ctx.fill();
    // Name label above every wisp, plus a health bar for every
    // wisp (ember-wisps have 1 HP, thorn-wisps 2).
    const label = isThorn ? 'THORN-WISP' : 'EMBER-WISP';
    ctx.font = 'bold 11px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.lineWidth = 3;
    ctx.strokeStyle = 'rgba(10, 10, 20, 0.85)';
    ctx.strokeText(label, w.x, w.y - 44 + bobY);
    ctx.fillStyle = color;
    ctx.fillText(label, w.x, w.y - 44 + bobY);
    ctx.fillStyle = 'rgba(20, 10, 40, 0.7)';
    ctx.fillRect(w.x - 12, w.y - 38 + bobY, 24, 4);
    ctx.fillStyle = color;
    ctx.fillRect(w.x - 12, w.y - 38 + bobY, 24 * (w.hp / w.maxHp), 4);
  }
}

export function drawFogAndFireflies(ctx, world, cam, daylight, timeSec) {
  for (const f of world.fogBanks) {
    if (f.x + f.rx < cam.x || f.x - f.rx > cam.x + cam.w) continue;
    if (f.y + f.ry < cam.y || f.y - f.ry > cam.y + cam.h) continue;
    ctx.globalAlpha = f.alpha * (0.7 + daylight * 0.5);
    ctx.fillStyle = '#cfe0d8';
    ellipse(ctx, f.x - cam.x, f.y - cam.y, f.rx, f.ry);
  }
  ctx.globalAlpha = 1;
  if (daylight < 0.6) {
    const strength = (0.6 - daylight) / 0.6;
    for (const fly of world.fireflies) {
      if (fly.x < cam.x || fly.x > cam.x + cam.w) continue;
      if (fly.y < cam.y || fly.y > cam.y + cam.h) continue;
      const tw = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * fly.speed + fly.phase));
      ctx.globalAlpha = tw * strength;
      ctx.fillStyle = '#ffe98a';
      ctx.beginPath();
      ctx.arc(fly.x - cam.x, fly.y - cam.y, 2.4, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;
  }
}

// Night darkness with holes of light around the lantern, fires
// and torches, drawn onto a separate canvas and composited.
export function drawLighting(lightCtx, W, H, game, cam) {
  lightCtx.clearRect(0, 0, W, H);
  const darkness = 1 - game.daylight;
  if (darkness <= 0.02) return;
  lightCtx.fillStyle = 'rgba(6, 14, 26, ' + (darkness * 0.86).toFixed(3) + ')';
  lightCtx.fillRect(0, 0, W, H);
  lightCtx.globalCompositeOperation = 'destination-out';
  const cut = (sx, sy, radius, alpha) => {
    const g = lightCtx.createRadialGradient(sx, sy, 0, sx, sy, radius);
    g.addColorStop(0, 'rgba(0,0,0,' + alpha + ')');
    g.addColorStop(0.7, 'rgba(0,0,0,' + (alpha * 0.55) + ')');
    g.addColorStop(1, 'rgba(0,0,0,0)');
    lightCtx.fillStyle = g;
    lightCtx.beginPath();
    lightCtx.arc(sx, sy, radius, 0, Math.PI * 2);
    lightCtx.fill();
  };
  const p = game.player;
  cut(p.x - cam.x, p.y - cam.y, 150, 0.95);
  if (p.torchLit) cut(p.x - cam.x, p.y - cam.y, 230, 0.9);
  for (const b of game.buildings.list) {
    if (b.kind === 'campfire' && b.fuel > 0) {
      cut(b.x - cam.x, b.y - cam.y, b.lightRadius, 0.97);
    }
  }
  for (const w of game.wisps.list) {
    cut(w.x - cam.x, w.y - cam.y, 46, 0.5);
  }
  lightCtx.globalCompositeOperation = 'source-over';
}
