// Lumen Hollow — the main loop and the game states: title, play,
// help, pause, won and lost. Owns the day-night cycle, the camera,
// and the wiring between input, world, creatures and rendering.
import { CONFIG } from './config.js';
import { SeededRandom } from './random.js';
import { SoundBank } from './audio.js';
import { Input } from './input.js';
import { World, NODE_KINDS } from './world.js';
import { Wisps } from './creatures.js';
import { Player } from './player.js';
import { Buildings, RECIPES, canAfford } from './crafting.js';
import * as render from './render.js';
import * as hud from './hud.js';

const TEST_MODE = new URLSearchParams(window.location.search).has('fast');

export class Game {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.lightCanvas = document.createElement('canvas');
    this.lightCtx = this.lightCanvas.getContext('2d');
    this.input = new Input(canvas);
    this.sound = new SoundBank();
    this.rng = new SeededRandom(CONFIG.seed + 7);
    this.world = new World();
    this.player = new Player(this.world);
    this.wisps = new Wisps();
    this.buildings = new Buildings();
    this.state = 'title';
    this.helpOpen = false;
    this.paused = false;
    this.day = 1;
    this.cycleTime = 8; // start mid-morning of day 1
    this.cycleLength = CONFIG.dayLength + CONFIG.duskLength + CONFIG.nightLength + CONFIG.dawnLength;
    this.timeSec = 0;
    this.phase = 'day';
    this.phaseLabel = 'Day';
    this.daylight = 1;
    this.cycleFrac = 0;
    this.buildSelected = null;
    this.floaters = [];
    this.events = [];
    this.stats = { gathered: 0, wispsDispersed: 0, built: 0, score: 0 };
    this.cam = { x: 0, y: 0, w: 1280, h: 720 };
    this.lastTs = 0;
    this.restFade = 0;
    this.won = false;
    this.endAt = 0; // timeSec when the win/lose screen appeared
    this.resize();
    window.addEventListener('resize', () => this.resize());
  }

  resize() {
    const w = Math.max(480, window.innerWidth);
    const h = Math.max(360, window.innerHeight);
    this.canvas.width = w;
    this.canvas.height = h;
    this.lightCanvas.width = w;
    this.lightCanvas.height = h;
    this.cam.w = w;
    this.cam.h = h;
  }

  get objectiveText() {
    if (this.state !== 'playing') return '';
    if (this.day === 1 && this.phase === 'day') return 'Day 1 — Gather wood & stone before nightfall';
    if (this.phase === 'day') return 'Day ' + this.day + ' — Gather, build, and be ready for dark';
    if (this.phase === 'dusk') return 'Dusk — get back to your campfire!';
    if (this.phase === 'night') return 'Night — keep the fire lit, swing your lantern!';
    return 'Dawn — you survived the night!';
  }

  cyclePhase() {
    const t = this.cycleTime;
    const { dayLength, duskLength, nightLength } = CONFIG;
    if (t < dayLength) {
      this.phase = 'day';
      this.phaseLabel = 'Day';
      this.daylight = 1;
    } else if (t < dayLength + duskLength) {
      this.phase = 'dusk';
      this.phaseLabel = 'Dusk';
      const f = (t - dayLength) / duskLength;
      this.daylight = 1 - f * 0.85;
    } else if (t < dayLength + duskLength + nightLength) {
      this.phase = 'night';
      this.phaseLabel = 'Night';
      this.daylight = 0.15;
    } else {
      this.phase = 'dawn';
      this.phaseLabel = 'Dawn';
      const f = (t - dayLength - duskLength - nightLength) / CONFIG.dawnLength;
      this.daylight = 0.15 + f * 0.85;
    }
    this.cycleFrac = t / this.cycleLength;
  }

  advanceCycle(dt) {
    const prevPhase = this.phase;
    this.cycleTime += dt;
    if (this.cycleTime >= this.cycleLength) {
      this.cycleTime -= this.cycleLength;
      this.day += 1;
      if (this.day >= CONFIG.winDay) {
        this.winGame();
        return;
      }
      this.stats.score += CONFIG.scorePerDay;
    }
    this.cyclePhase();
    if (this.phase !== prevPhase) {
      if (this.phase === 'night') this.sound.setNightDrone(true);
      if (this.phase === 'dawn') {
        this.sound.setNightDrone(false);
        this.sound.dawnChime();
      }
      if (this.phase === 'day') this.sound.setNightDrone(false);
    }
  }

  winGame() {
    if (this.state !== 'playing') return;
    this.state = 'won';
    this.won = true;
    this.endAt = this.timeSec;
    this.input.clear();
    this.phase = 'dawn';
    this.phaseLabel = 'Dawn';
    this.daylight = 1;
    this.stats.score += CONFIG.scorePerDay;
    this.sound.winFanfare();
    this.sound.setNightDrone(false);
  }

  loseGame() {
    if (this.state !== 'playing') return;
    this.state = 'lost';
    this.endAt = this.timeSec;
    this.input.clear();
    this.sound.loseDrone();
    this.sound.setNightDrone(false);
  }

  restThroughNight() {
    const shelter = this.buildings.nearestBuilding(this.player.x, this.player.y, 'shelter', CONFIG.shelterRestRadius + 40);
    if (!shelter) {
      this.floaters.push({ x: this.player.x, y: this.player.y - 30, text: 'No shelter nearby — build one with [2]', life: 1.6, color: '#ff9d9d' });
      return;
    }
    if (this.phase !== 'night' && this.phase !== 'dusk') {
      this.floaters.push({ x: this.player.x, y: this.player.y - 30, text: 'Rest at night, beside a shelter', life: 1.4, color: '#ff9d9d' });
      return;
    }
    this.restFade = 1;
    this.day += 1;
    this.player.health = Math.min(CONFIG.maxHealth, this.player.health + CONFIG.restHeal);
    this.player.hunger = Math.max(0, this.player.hunger - CONFIG.restHungerCost);
    this.wisps.list = [];
    this.cycleTime = CONFIG.dayLength + CONFIG.duskLength + CONFIG.nightLength;
    this.cyclePhase();
    this.floaters.push({ x: this.player.x, y: this.player.y - 30, text: 'You rest until dawn…', life: 2, color: '#cfe8c0' });
    if (this.day >= CONFIG.winDay) this.winGame();
  }

  handleClick(click) {
    const wx = click.x + this.cam.x;
    const wy = click.y + this.cam.y;
    if (this.buildSelected && this.buildSelected !== 'torch') {
      const ok = this.buildings.place(this.buildSelected, wx, wy, this.player.inventory, this);
      if (!ok) {
        this.floaters.push({ x: wx, y: wy - 20, text: 'Cannot build here', life: 1.2, color: '#ff9d9d' });
      } else {
        this.buildSelected = null;
      }
      return;
    }
    const node = this.world.nearestGatherable(wx, wy, 90);
    const nearPlayer = node && Math.hypot(node.x - this.player.x, node.y - this.player.y) <= CONFIG.gatherRange;
    if (node && nearPlayer) {
      this.player.startGather(node);
      return;
    }
    const dx = wx - this.player.x;
    const dy = wy - this.player.y;
    const len = Math.hypot(dx, dy) || 1;
    this.player.swing(this, dx / len, dy / len);
  }

  update(dt) {
    this.timeSec += dt;
    const input = this.input;

    if (input.wasPressed('KeyM')) {
      this.sound.setMuted(!this.sound.muted);
    }
    if (input.anyGesture) this.sound.ensure();

    if (this.state === 'title') {
      if (input.wasPressed('Enter') || input.clickQueue.length > 0) {
        this.state = 'playing';
        this.sound.ensure();
      }
      this.world.update(dt, this.timeSec);
      return;
    }

    if (this.state === 'won' || this.state === 'lost') {
      // Grace period: the end screen must be visible for a moment
      // before any click or R restarts, so a click made while playing
      // (e.g. a lantern swing landing on the dawn frame) cannot
      // restart the game before the player has seen the screen.
      if (this.timeSec - this.endAt >= CONFIG.endScreenGrace && (input.wasPressed('KeyR') || input.clickQueue.length > 0)) this.restart();
      return;
    }

    if (input.wasPressed('KeyH') || (input.wasPressed('Escape') && !this.buildSelected)) {
      this.helpOpen = !this.helpOpen;
    }
    if (input.wasPressed('KeyP')) this.paused = !this.paused;
    if (this.helpOpen || this.paused) return;

    if (input.rightClickQueue.length > 0) this.buildSelected = null;

    if (input.wasPressed('Digit1')) this.buildSelected = this.buildSelected === 'campfire' ? null : 'campfire';
    if (input.wasPressed('Digit2')) this.buildSelected = this.buildSelected === 'shelter' ? null : 'shelter';
    if (input.wasPressed('Digit3')) {
      this.buildSelected = null;
      this.buildings.craftTorch(this.player.inventory, this);
    }
    if (input.wasPressed('KeyE')) this.player.eatBerry(this);
    if (input.wasPressed('KeyT')) {
      if (this.player.inventory.torch > 0 && !this.player.torchLit) {
        this.player.inventory.torch--;
        this.player.torchLit = true;
        this.sound.feedFire();
        this.floaters.push({ x: this.player.x, y: this.player.y - 30, text: 'Torch lit', life: 1.2, color: '#ffe9a8' });
      } else if (!this.player.torchLit) {
        this.floaters.push({ x: this.player.x, y: this.player.y - 30, text: 'No torch — craft one with [3]', life: 1.4, color: '#ff9d9d' });
      }
    }
    if (input.wasPressed('KeyF')) {
      const fire = this.buildings.nearestLitFire(this.player.x, this.player.y, 130);
      const cold = this.buildings.nearestBuilding(this.player.x, this.player.y, 'campfire', 130);
      if (fire) this.buildings.feedFire(fire, 'wood', this);
      else if (cold) {
        if (this.player.inventory.wood > 0) {
          this.player.inventory.wood--;
          cold.fuel = CONFIG.campfireFuelPerWood;
          this.sound.feedFire();
          this.floaters.push({ x: cold.x, y: cold.y - 40, text: 'Fire relit!', life: 1.4, color: '#ffe9a8' });
        } else {
          this.floaters.push({ x: cold.x, y: cold.y - 40, text: 'No wood to relight', life: 1.2, color: '#ff9d9d' });
        }
      }
    }
    if (input.wasPressed('KeyG')) {
      const fire = this.buildings.nearestLitFire(this.player.x, this.player.y, 130);
      if (fire) this.buildings.feedFire(fire, 'glowcap', this);
    }
    if (input.wasPressed('KeyR')) this.restThroughNight();

    for (const click of input.clickQueue) this.handleClick(click);

    if (input.wasPressed('Space')) {
      this.player.swing(this, this.player.facingX, this.player.facingY);
    }

    // In test mode only the day-night cycle runs fast; the player,
    // the wisps and the world all move at real speed.
    const step = TEST_MODE ? dt * 12 : dt;
    this.advanceCycle(step);
    if (this.state !== 'playing') return;
    this.world.update(dt, this.timeSec);
    this.player.update(dt, input, this);
    if (this.state !== 'playing') return;
    this.wisps.update(dt, this);
    this.buildings.update(dt, this);
    this.sound.update(dt, this.buildings.list.some((b) => b.kind === 'campfire' && b.fuel > 0));
    for (const f of this.floaters) {
      f.life -= dt;
      f.y -= 18 * dt;
    }
    this.floaters = this.floaters.filter((f) => f.life > 0);
    this.restFade = Math.max(0, this.restFade - dt * 0.5);

    // Camera follows the player, clamped to the hollow.
    const targetX = this.player.x - this.cam.w / 2;
    const targetY = this.player.y - this.cam.h / 2;
    this.cam.x += (Math.max(0, Math.min(CONFIG.worldWidth - this.cam.w, targetX)) - this.cam.x) * Math.min(1, dt * 6);
    this.cam.y += (Math.max(0, Math.min(CONFIG.worldHeight - this.cam.h, targetY)) - this.cam.y) * Math.min(1, dt * 6);
  }

  restart() {
    const fresh = new Game(this.canvas);
    Object.assign(this, fresh);
    this.state = 'playing';
  }

  render() {
    const ctx = this.ctx;
    const W = this.cam.w;
    const H = this.cam.h;
    const cam = this.cam;
    ctx.save();
    ctx.clearRect(0, 0, W, H);

    // Title screen: the pond at dusk behind the words — the hollow's
    // most distinctive feature, centred, instead of an empty clearing.
    const titleCam = { x: 1510, y: 340, w: W, h: H };
    const viewCam = this.state === 'title' ? titleCam : cam;
    render.drawGround(ctx, this.world, viewCam, this.timeSec);
    ctx.save();
    ctx.translate(-viewCam.x, -viewCam.y);
    const visible = this.world.nodes.filter((n) => n.x > viewCam.x - 80 && n.x < viewCam.x + viewCam.w + 80 && n.y > viewCam.y - 100 && n.y < viewCam.y + viewCam.h + 80);
    visible.sort((a, b) => a.y - b.y);
    for (const n of visible) render.drawNode(ctx, n, this.timeSec);
    render.drawBuildings(ctx, this.buildings, this.timeSec, this.daylight);
    if (this.state !== 'title') {
      render.drawPlayer(ctx, this.player, this.timeSec);
      render.drawWisps(ctx, this.wisps, this.timeSec);
    }
    ctx.restore();
    render.drawFogAndFireflies(ctx, this.world, viewCam, this.state === 'title' ? 0.4 : this.daylight, this.timeSec);

    // Warm daylight wash so a bright day reads as day, not dusk.
    if (this.state !== 'title' && this.daylight > 0.55) {
      ctx.fillStyle = 'rgba(255, 238, 190, ' + ((this.daylight - 0.55) * 0.5).toFixed(3) + ')';
      ctx.fillRect(0, 0, W, H);
    }

    if (this.state !== 'title') {
      render.drawLighting(this.lightCtx, W, H, this, cam);
      ctx.drawImage(this.lightCanvas, 0, 0);
    }

    if (this.state === 'title') {
      hud.drawTitle(ctx, this, W, H);
    } else if (this.state === 'playing') {
      hud.drawEdgeArrows(ctx, this, cam, W, H);
      ctx.save();
      ctx.translate(-cam.x, -cam.y);
      hud.drawGatherRing(ctx, this.player, cam);
      hud.drawBuildGhost(ctx, this, cam);
      hud.drawFloaters(ctx, this, cam);
      ctx.restore();
      hud.drawHUD(ctx, this, W, H);
      if (this.restFade > 0) {
        ctx.fillStyle = 'rgba(6, 18, 16, ' + this.restFade.toFixed(3) + ')';
        ctx.fillRect(0, 0, W, H);
      }
      if (this.helpOpen) hud.drawHelp(ctx, W, H);
      else if (this.paused) hud.drawPause(ctx, W, H);
    } else if (this.state === 'won' || this.state === 'lost') {
      hud.drawHUD(ctx, this, W, H);
      hud.drawEndScreen(ctx, this, W, H, this.state === 'won');
    }
    ctx.restore();
  }

  frame(ts) {
    const dt = Math.min(0.05, (ts - this.lastTs) / 1000 || 0.016);
    this.lastTs = ts;
    try {
      this.update(dt);
    } catch (err) {
      console.error('game update error', err);
      this.state = 'title';
    }
    this.render();
    this.input.endFrame();
    requestAnimationFrame((t) => this.frame(t));
  }

  start() {
    requestAnimationFrame((t) => this.frame(t));
  }
}

const canvas = document.getElementById('game');
const game = new Game(canvas);
window.__lumenGame = game;

// Testing aids, only when the page address carries ?fast: the cycle
// runs faster and a small debug handle lets a playtest set the
// scene. The normal game is unchanged without the marker.
if (TEST_MODE) {
  window.__lumen = {
    game,
    state: () => ({
      state: game.state,
      day: game.day,
      phase: game.phase,
      cycleTime: game.cycleTime,
      health: game.player.health,
      hunger: game.player.hunger,
      inventory: { ...game.player.inventory },
      player: { x: game.player.x, y: game.player.y },
      wisps: game.wisps.list.length,
      buildings: game.buildings.list.map((b) => ({ kind: b.kind, x: b.x, y: b.y, fuel: b.fuel })),
      score: game.stats.score,
    }),
    start: () => { game.state = 'playing'; },
    setTime: (day, cycleTime) => { game.day = day; game.cycleTime = cycleTime; game.cyclePhase(); },
    give: (key, n) => { game.player.inventory[key] = (game.player.inventory[key] || 0) + (n || 5); },
    teleport: (x, y) => { game.player.x = x; game.player.y = y; game.cam.x = Math.max(0, Math.min(CONFIG.worldWidth - game.cam.w, x - game.cam.w / 2)); game.cam.y = Math.max(0, Math.min(CONFIG.worldHeight - game.cam.h, y - game.cam.h / 2)); },
    nearest: (kind) => {
      const p = game.player;
      let best = null;
      let bestD = Infinity;
      for (const n of game.world.nodes) {
        if (kind && n.kind !== kind) continue;
        if (n.charges <= 0) continue;
        const d = Math.hypot(n.x - p.x, n.y - p.y);
        if (d < bestD) { bestD = d; best = n; }
      }
      return best ? { kind: best.kind, x: best.x, y: best.y, charges: best.charges, dist: bestD } : null;
    },
    screenPos: (x, y) => ({ x: x - game.cam.x, y: y - game.cam.y }),
    clearSpot: (cx, cy, r) => {
      for (let a = 0; a < Math.PI * 2; a += 0.5) {
        for (let d = 40; d <= r; d += 20) {
          const x = cx + Math.cos(a) * d;
          const y = cy + Math.sin(a) * d;
          if (game.world.inPond(x, y)) continue;
          if (game.world.nodes.some((n) => Math.hypot(n.x - x, n.y - y) < 55)) continue;
          if (game.buildings.list.some((b) => Math.hypot(b.x - x, b.y - y) < 80)) continue;
          return { x, y };
        }
      }
      return { x: cx, y: cy };
    },
    spawnWisp: (kind, dist) => {
      const a = Math.random() * Math.PI * 2;
      const d = dist || 300;
      return game.wisps.spawn(kind || 'ember', game.player.x + Math.cos(a) * d, game.player.y + Math.sin(a) * d);
    },
    hurt: (n) => { game.player.health = Math.max(0, game.player.health - (n || 10)); },
    heal: () => { game.player.health = CONFIG.maxHealth; game.player.hunger = CONFIG.maxHunger; },
  };
}

game.start();
