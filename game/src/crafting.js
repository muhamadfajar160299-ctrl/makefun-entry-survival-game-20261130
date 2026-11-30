// Lumen Hollow — crafting and building. A campfire of wood and
// stone whose light holds the wisps back, a shelter of wood and
// fiber to rest the night away in, and a torch to carry. Every
// build spends one resource to save another.
import { CONFIG } from './config.js';

export const RECIPES = {
  campfire: { name: 'Campfire', cost: CONFIG.campfireCost, key: '1', desc: 'Light pushes wisps back · feed it wood' },
  shelter: { name: 'Shelter', cost: CONFIG.shelterCost, key: '2', desc: 'Rest through the night · heals you' },
  torch: { name: 'Torch', cost: CONFIG.torchCost, key: '3', desc: 'Portable light · scares wisps close up' },
};

export function canAfford(inventory, cost) {
  for (const key of Object.keys(cost)) {
    if ((inventory[key] || 0) < cost[key]) return false;
  }
  return true;
}

export function payCost(inventory, cost) {
  for (const key of Object.keys(cost)) inventory[key] -= cost[key];
}

export function costText(cost) {
  return Object.entries(cost).map(([k, v]) => v + ' ' + k).join(' + ');
}

export class Buildings {
  constructor() {
    this.list = [];
  }

  place(kind, x, y, inventory, game) {
    const recipe = RECIPES[kind];
    if (!recipe || kind === 'torch') return false;
    if (!canAfford(inventory, recipe.cost)) return false;
    // Buildings go up near the keeper, not across the hollow.
    if (Math.hypot(x - game.player.x, y - game.player.y) > CONFIG.buildRange) return false;
    // Keep buildings out of the pond and off resource nodes.
    if (game.world.inPond(x, y)) return false;
    if (game.world.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 46)) return false;
    if (this.list.some((b) => Math.hypot(b.x - x, b.y - y) < 70)) return false;
    payCost(inventory, recipe.cost);
    const building = {
      kind,
      x, y,
      fuel: kind === 'campfire' ? CONFIG.campfireFuelStart : 0,
      glowBoost: 0,
      lightRadius: kind === 'campfire' ? CONFIG.campfireLight : 0,
      born: game.timeSec,
    };
    this.list.push(building);
    game.stats.built++;
    game.stats.score += CONFIG.scorePerBuild;
    game.sound.build();
    game.floaters.push({ x, y: y - 34, text: recipe.name + ' built!', life: 1.4, color: '#ffe9a8' });
    return true;
  }

  craftTorch(inventory, game) {
    if (!canAfford(inventory, RECIPES.torch.cost)) {
      game.floaters.push({ x: game.player.x, y: game.player.y - 30, text: 'Need 1 wood + 1 fiber for a torch', life: 1.4, color: '#ff9d9d' });
      return false;
    }
    payCost(inventory, RECIPES.torch.cost);
    inventory.torch++;
    game.stats.built++;
    game.stats.score += CONFIG.scorePerBuild;
    game.sound.build();
    game.floaters.push({ x: game.player.x, y: game.player.y - 30, text: 'Torch crafted — press T to light it', life: 1.6, color: '#ffe9a8' });
    return true;
  }

  nearestLitFire(x, y, maxDist) {
    let best = null;
    let bestD = maxDist === undefined ? Infinity : maxDist;
    for (const b of this.list) {
      if (b.kind !== 'campfire' || b.fuel <= 0) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  nearestBuilding(x, y, kind, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const b of this.list) {
      if (kind && b.kind !== kind) continue;
      const d = Math.hypot(b.x - x, b.y - y);
      if (d < bestD) {
        bestD = d;
        best = b;
      }
    }
    return best;
  }

  // Feed the fire: wood keeps it burning, a glowcap makes its
  // light stronger for a while.
  feedFire(fire, item, game) {
    const player = game.player;
    if (item === 'wood') {
      if (player.inventory.wood <= 0) {
        game.floaters.push({ x: fire.x, y: fire.y - 40, text: 'No wood to feed', life: 1.2, color: '#ff9d9d' });
        return false;
      }
      player.inventory.wood--;
      fire.fuel += CONFIG.campfireFuelPerWood;
      game.sound.feedFire();
      game.floaters.push({ x: fire.x, y: fire.y - 40, text: '+wood — fire burns brighter', life: 1.2, color: '#ffe9a8' });
      return true;
    }
    if (item === 'glowcap') {
      if (player.inventory.glowcap <= 0) {
        game.floaters.push({ x: fire.x, y: fire.y - 40, text: 'No glowcaps to feed', life: 1.2, color: '#ff9d9d' });
        return false;
      }
      player.inventory.glowcap--;
      fire.glowBoost = CONFIG.glowcapBoostTime;
      fire.lightRadius = CONFIG.campfireLightBoosted;
      game.sound.feedFire();
      game.floaters.push({ x: fire.x, y: fire.y - 40, text: 'Glowcap fed — light strengthened!', life: 1.4, color: '#bfe8ff' });
      return true;
    }
    return false;
  }

  update(dt, game) {
    for (const b of this.list) {
      if (b.kind === 'campfire') {
        if (b.fuel > 0) b.fuel = Math.max(0, b.fuel - dt);
        if (b.glowBoost > 0) {
          b.glowBoost = Math.max(0, b.glowBoost - dt);
          if (b.glowBoost <= 0) b.lightRadius = CONFIG.campfireLight;
        }
      }
    }
  }
}
