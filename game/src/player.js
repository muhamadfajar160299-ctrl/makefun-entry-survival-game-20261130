// Lumen Hollow — Wren, keeper of the ember lantern. Movement,
// gathering with its progress ring, the lantern swing, eating,
// hunger and health, and the torch she can carry.
import { CONFIG } from './config.js';
import { NODE_KINDS } from './world.js';

export class Player {
  constructor(world) {
    this.world = world;
    this.x = world.clearing.x;
    this.y = world.clearing.y + 60;
    this.radius = CONFIG.playerRadius;
    this.facingX = 0;
    this.facingY = 1;
    this.health = CONFIG.maxHealth;
    this.hunger = CONFIG.maxHunger;
    this.inventory = { wood: 0, stone: 0, berry: 0, fiber: 0, glowcap: 0, torch: 0 };
    this.torchLit = false;
    this.swingTimer = 0;
    this.swingCooldown = 0;
    this.swingDirX = 0;
    this.swingDirY = 1;
    this.invuln = 0;
    this.hurtFlash = 0;
    this.gather = null;
    this.walkPhase = 0;
    this.moving = false;
  }

  takeDamage(amount, game) {
    if (this.invuln > 0) return;
    this.health = Math.max(0, this.health - amount);
    this.invuln = 0.8;
    this.hurtFlash = 1;
    game.sound.hurt();
    game.events.push({ type: 'hurt', amount });
    if (this.health <= 0) game.loseGame();
  }

  startGather(node) {
    const def = NODE_KINDS[node.kind];
    this.gather = { node, progress: 0, time: def.gatherTime };
  }

  cancelGather() {
    this.gather = null;
  }

  finishGather(game) {
    const g = this.gather;
    if (!g) return;
    const node = g.node;
    const def = NODE_KINDS[node.kind];
    if (node.charges <= 0) {
      this.gather = null;
      return;
    }
    node.charges--;
    node.regrowTimer = 0;
    this.inventory[def.yieldKey] += def.yieldAmount;
    game.stats.gathered += def.yieldAmount;
    game.stats.score += CONFIG.scorePerGather * def.yieldAmount;
    game.floaters.push({
      x: node.x, y: node.y - 30,
      text: '+' + def.yieldAmount + ' ' + def.label,
      life: 1.2, color: '#ffe9a8',
    });
    game.sound.gatherDone();
    this.gather = null;
  }

  eatBerry(game) {
    if (this.inventory.berry <= 0) {
      game.floaters.push({ x: this.x, y: this.y - 30, text: 'No berries — gather from bushes', life: 1.4, color: '#ff9d9d' });
      return false;
    }
    if (this.hunger >= CONFIG.maxHunger) {
      game.floaters.push({ x: this.x, y: this.y - 30, text: 'Already full', life: 1.2, color: '#cfe8c0' });
      return false;
    }
    this.inventory.berry--;
    this.hunger = Math.min(CONFIG.maxHunger, this.hunger + CONFIG.eatBerryHunger);
    game.sound.eat();
    game.floaters.push({ x: this.x, y: this.y - 30, text: '+' + CONFIG.eatBerryHunger + ' hunger', life: 1.2, color: '#cfe8c0' });
    return true;
  }

  swing(game, dirX, dirY) {
    if (this.swingCooldown > 0) return;
    this.swingCooldown = CONFIG.swingCooldown;
    this.swingTimer = CONFIG.swingActive;
    this.swingDirX = dirX;
    this.swingDirY = dirY;
    this.facingX = dirX;
    this.facingY = dirY;
    game.sound.swing();
    const hits = game.wisps.swingHit(this.x, this.y, dirX, dirY);
    if (hits > 0) {
      game.stats.wispsDispersed += hits;
      game.stats.score += CONFIG.scorePerWisp * hits;
      game.sound.wispPop();
      game.floaters.push({ x: this.x + dirX * 60, y: this.y + dirY * 60 - 10, text: hits > 1 ? hits + ' wisps dispersed!' : 'Wisp dispersed!', life: 1.2, color: '#bfe8ff' });
    }
  }

  update(dt, input, game) {
    const speed = CONFIG.playerSpeed;
    const mv = input.moveVector();
    this.moving = mv.x !== 0 || mv.y !== 0;

    if (this.gather) {
      // Moving cancels a gather.
      if (this.moving) {
        this.cancelGather();
      } else {
        const g = this.gather;
        g.progress += dt / g.time;
        if (Math.random() < dt * 6) game.sound.chop();
        if (g.progress >= 1) this.finishGather(game);
      }
    }

    if (this.moving) {
      this.facingX = mv.x;
      this.facingY = mv.y;
      this.walkPhase += dt * 10;
      let nx = this.x + mv.x * speed * dt;
      let ny = this.y + mv.y * speed * dt;
      nx = Math.max(30, Math.min(CONFIG.worldWidth - 30, nx));
      ny = Math.max(30, Math.min(CONFIG.worldHeight - 30, ny));
      // The pond is waded around, not through.
      if (!this.world.inPond(nx, ny)) {
        this.x = nx;
        this.y = ny;
      } else if (!this.world.inPond(nx, this.y)) {
        this.x = nx;
      } else if (!this.world.inPond(this.x, ny)) {
        this.y = ny;
      }
    }

    this.swingTimer = Math.max(0, this.swingTimer - dt);
    this.swingCooldown = Math.max(0, this.swingCooldown - dt);
    this.invuln = Math.max(0, this.invuln - dt);
    this.hurtFlash = Math.max(0, this.hurtFlash - dt * 2.2);

    // Hunger drains faster at night; an empty belly eats health.
    const night = game.phase === 'night' || game.phase === 'dusk';
    this.hunger = Math.max(0, this.hunger - (night ? CONFIG.hungerDrainNight : CONFIG.hungerDrainDay) * dt);
    if (this.hunger <= 0) {
      this.health = Math.max(0, this.health - CONFIG.starveDamage * dt);
      if (this.health <= 0) game.loseGame();
    }

    // A burning campfire slowly mends the keeper.
    const fire = game.buildings.nearestLitFire(this.x, this.y, 200);
    if (fire && this.health > 0) {
      this.health = Math.min(CONFIG.maxHealth, this.health + CONFIG.campfireHeal * dt);
    }

    // A carried torch burns out by dawn.
    if (this.torchLit && game.phase === 'dawn') {
      this.torchLit = false;
      game.floaters.push({ x: this.x, y: this.y - 30, text: 'Torch burned out', life: 1.4, color: '#ffb37a' });
    }
  }
}
