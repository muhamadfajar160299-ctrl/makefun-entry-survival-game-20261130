// Lumen Hollow — the night's creatures. Ember-wisps drift in from
// the mist and burst with one lantern swing; thorn-wisps arrive
// from the second night, faster and tougher. Both shy away from
// campfire light and a lit torch.
import { CONFIG } from './config.js';

export class Wisps {
  constructor() {
    this.list = [];
    this.spawnTimerEmber = 4;
    this.spawnTimerThorn = 8;
    this.idCounter = 0;
  }

  spawn(kind, x, y) {
    const wisp = {
      id: this.idCounter++,
      kind,
      x, y,
      hp: kind === 'thorn' ? 2 : 1,
      maxHp: kind === 'thorn' ? 2 : 1,
      speed: kind === 'thorn' ? CONFIG.thornSpeed : CONFIG.emberSpeed,
      damage: kind === 'thorn' ? CONFIG.thornDamage : CONFIG.emberDamage,
      phase: Math.random() * Math.PI * 2,
      flash: 0,
      touchCooldown: 0,
      knockX: 0,
      knockY: 0,
    };
    this.list.push(wisp);
    return wisp;
  }

  spawnAtEdge(player, rng, kind) {
    const angle = rng.range(0, Math.PI * 2);
    const dist = rng.range(620, 780);
    let x = player.x + Math.cos(angle) * dist;
    let y = player.y + Math.sin(angle) * dist;
    x = Math.max(60, Math.min(CONFIG.worldWidth - 60, x));
    y = Math.max(60, Math.min(CONFIG.worldHeight - 60, y));
    return this.spawn(kind, x, y);
  }

  update(dt, game) {
    const player = game.player;
    const isNight = game.phase === 'night' || game.phase === 'dusk';

    if (isNight) {
      this.spawnTimerEmber -= dt;
      this.spawnTimerThorn -= dt;
      if (this.spawnTimerEmber <= 0 && this.list.length < CONFIG.maxWisps) {
        this.spawnTimerEmber = CONFIG.spawnIntervalEmber;
        this.spawnAtEdge(player, game.rng, 'ember');
        game.events.push({ type: 'wispSpawn' });
      }
      if (game.day >= 2 && this.spawnTimerThorn <= 0 && this.list.length < CONFIG.maxWisps) {
        this.spawnTimerThorn = CONFIG.spawnIntervalThorn;
        this.spawnAtEdge(player, game.rng, 'thorn');
        game.events.push({ type: 'wispSpawn' });
      }
    } else {
      // Dawn burns the mist away: wisps fade out.
      for (const w of this.list) w.hp = 0;
      this.list = [];
    }

    for (const w of this.list) {
      w.flash = Math.max(0, w.flash - dt * 4);
      w.touchCooldown = Math.max(0, w.touchCooldown - dt);
      const dx = player.x - w.x;
      const dy = player.y - w.y;
      const dist = Math.hypot(dx, dy) || 1;
      let mx = dx / dist;
      let my = dy / dist;

      // Shy away from campfire light.
      const fire = game.buildings.nearestLitFire(w.x, w.y);
      if (fire) {
        const fdx = w.x - fire.x;
        const fdy = w.y - fire.y;
        const fd = Math.hypot(fdx, fdy) || 1;
        const light = fire.lightRadius;
        if (fd < light) {
          mx = fdx / fd;
          my = fdy / fd;
        }
      }
      // A lit torch scares them at close range.
      if (player.torchLit) {
        const tdx = w.x - player.x;
        const tdy = w.y - player.y;
        const td = Math.hypot(tdx, tdy) || 1;
        if (td < CONFIG.torchScareRadius) {
          mx = tdx / td;
          my = tdy / td;
        }
      }

      const wobble = Math.sin(game.timeSec * 2 + w.phase) * 0.35;
      const px = -my * wobble;
      const py = mx * wobble;
      w.x += (mx + px) * w.speed * dt + w.knockX * dt;
      w.y += (my + py) * w.speed * dt + w.knockY * dt;
      w.knockX *= Math.max(0, 1 - dt * 6);
      w.knockY *= Math.max(0, 1 - dt * 6);
      w.x = Math.max(30, Math.min(CONFIG.worldWidth - 30, w.x));
      w.y = Math.max(30, Math.min(CONFIG.worldHeight - 30, w.y));

      // Touching the player hurts.
      if (dist < player.radius + 20 && w.touchCooldown <= 0 && player.invuln <= 0) {
        w.touchCooldown = CONFIG.wispTouchCooldown;
        player.takeDamage(w.damage, game);
        const kx = (player.x - w.x) / (dist || 1);
        const ky = (player.y - w.y) / (dist || 1);
        player.x += kx * 26;
        player.y += ky * 26;
        w.knockX = -kx * 120;
        w.knockY = -ky * 120;
      }
    }
    this.list = this.list.filter((w) => w.hp > 0);
  }

  // A lantern swing: wisps inside the arc and range take a hit.
  swingHit(originX, originY, dirX, dirY) {
    let hits = 0;
    const range = CONFIG.swingRange;
    const arc = CONFIG.swingArc;
    for (const w of this.list) {
      const dx = w.x - originX;
      const dy = w.y - originY;
      const dist = Math.hypot(dx, dy);
      if (dist > range + 20) continue;
      const dot = (dx * dirX + dy * dirY) / (dist || 1);
      const angle = Math.acos(Math.max(-1, Math.min(1, dot)));
      if (angle > arc / 2) continue;
      w.hp -= 1;
      w.flash = 1;
      const kx = dx / (dist || 1);
      const ky = dy / (dist || 1);
      w.knockX = kx * 260;
      w.knockY = ky * 260;
      hits++;
    }
    this.list = this.list.filter((w) => w.hp > 0);
    return hits;
  }

  count() {
    return this.list.length;
  }
}
