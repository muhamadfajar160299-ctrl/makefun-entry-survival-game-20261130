// Lumen Hollow — the hollow itself: mossy ground, a pond, reeds,
// trees, rocks, berry bushes and glowcap clusters, all grown from
// the seeded random source. Nodes hold gather charges and regrow.
import { CONFIG } from './config.js';
import { SeededRandom } from './random.js';

export const NODE_KINDS = {
  tree: { label: 'Tree', yieldKey: 'wood', yieldAmount: CONFIG.yieldWood, gatherTime: CONFIG.gatherTimeTree, charges: 3, regrow: 0 },
  rock: { label: 'Rock', yieldKey: 'stone', yieldAmount: CONFIG.yieldStone, gatherTime: CONFIG.gatherTimeRock, charges: 3, regrow: 0 },
  bush: { label: 'Berry bush', yieldKey: 'berry', yieldAmount: CONFIG.yieldBerry, gatherTime: CONFIG.gatherTimeBush, charges: 3, regrow: CONFIG.bushRegrow },
  reed: { label: 'Reed bed', yieldKey: 'fiber', yieldAmount: CONFIG.yieldFiber, gatherTime: CONFIG.gatherTimeReed, charges: 2, regrow: CONFIG.reedRegrow },
  glowcap: { label: 'Glowcap cluster', yieldKey: 'glowcap', yieldAmount: CONFIG.yieldGlowcap, gatherTime: CONFIG.gatherTimeGlowcap, charges: 2, regrow: CONFIG.glowcapRegrow },
};

export class World {
  constructor() {
    this.rng = new SeededRandom(CONFIG.seed);
    this.nodes = [];
    this.groundPatches = [];
    this.fogBanks = [];
    this.fireflies = [];
    this.pond = { x: 2150, y: 700, rx: 320, ry: 210 };
    this.clearing = { x: 1600, y: 1200 };
    this.buildWorld();
  }

  buildWorld() {
    const rng = this.rng;
    const W = CONFIG.worldWidth;
    const H = CONFIG.worldHeight;

    // Mottled moss ground patches, precomputed once.
    for (let i = 0; i < 900; i++) {
      this.groundPatches.push({
        x: rng.range(0, W),
        y: rng.range(0, H),
        r: rng.range(6, 42),
        shade: rng.pick(['#2f6b45', '#3a7d50', '#27603c', '#44895a', '#4d9455']),
        alpha: rng.range(0.12, 0.3),
      });
    }

    const farFrom = (x, y, minDist) => {
      if (Math.hypot(x - this.clearing.x, y - this.clearing.y) < minDist) return false;
      const px = (x - this.pond.x) / (this.pond.rx + 60);
      const py = (y - this.pond.y) / (this.pond.ry + 60);
      return px * px + py * py > 1;
    };

    const scatter = (kind, count, minClear) => {
      let placed = 0;
      let tries = 0;
      while (placed < count && tries < count * 30) {
        tries++;
        const x = rng.range(90, W - 90);
        const y = rng.range(90, H - 90);
        if (!farFrom(x, y, minClear)) continue;
        if (this.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 70)) continue;
        const def = NODE_KINDS[kind];
        this.nodes.push({
          kind,
          x, y,
          charges: def.charges,
          maxCharges: def.charges,
          regrowTimer: 0,
          sway: rng.range(0, Math.PI * 2),
          size: rng.range(0.85, 1.25),
        });
        placed++;
      }
    };

    scatter('tree', 70, 190);
    scatter('rock', 34, 170);
    scatter('bush', 44, 160);
    scatter('reed', 30, 150);
    scatter('glowcap', 32, 150);

    // Reeds ring the pond shore.
    for (let i = 0; i < 14; i++) {
      const a = rng.range(0, Math.PI * 2);
      const x = this.pond.x + Math.cos(a) * (this.pond.rx + rng.range(10, 70));
      const y = this.pond.y + Math.sin(a) * (this.pond.ry + rng.range(10, 60));
      const def = NODE_KINDS.reed;
      this.nodes.push({ kind: 'reed', x, y, charges: def.charges, maxCharges: def.charges, regrowTimer: 0, sway: rng.range(0, Math.PI * 2), size: rng.range(0.85, 1.2) });
    }

    // Drifting fog banks.
    for (let i = 0; i < 26; i++) {
      this.fogBanks.push({
        x: rng.range(0, W),
        y: rng.range(0, H),
        rx: rng.range(120, 300),
        ry: rng.range(40, 90),
        speed: rng.range(4, 12),
        alpha: rng.range(0.05, 0.12),
      });
    }

    // Fireflies, visible at night.
    for (let i = 0; i < 90; i++) {
      this.fireflies.push({
        x: rng.range(0, W),
        y: rng.range(0, H),
        phase: rng.range(0, Math.PI * 2),
        speed: rng.range(0.4, 1.2),
        baseY: 0,
      });
    }
    this.fireflies.forEach((f) => { f.baseY = f.y; });
  }

  inPond(x, y) {
    const px = (x - this.pond.x) / this.pond.rx;
    const py = (y - this.pond.y) / this.pond.ry;
    return px * px + py * py < 1;
  }

  // Nearest node with charges left, within maxDist of a point.
  nearestGatherable(x, y, maxDist) {
    let best = null;
    let bestD = maxDist;
    for (const n of this.nodes) {
      if (n.charges <= 0) continue;
      const d = Math.hypot(n.x - x, n.y - y);
      if (d < bestD) {
        bestD = d;
        best = n;
      }
    }
    return best;
  }

  update(dt, timeSec) {
    for (const n of this.nodes) {
      const def = NODE_KINDS[n.kind];
      if (n.charges < n.maxCharges && def.regrow > 0) {
        n.regrowTimer += dt;
        if (n.regrowTimer >= def.regrow) {
          n.regrowTimer = 0;
          n.charges++;
        }
      }
    }
    for (const f of this.fogBanks) {
      f.x += f.speed * dt;
      if (f.x - f.rx > CONFIG.worldWidth) f.x = -f.rx;
    }
    for (const fly of this.fireflies) {
      fly.x += Math.sin(timeSec * fly.speed + fly.phase) * 12 * dt;
      fly.y = fly.baseY + Math.sin(timeSec * fly.speed * 0.7 + fly.phase) * 18;
    }
  }
}
