// Lumen Hollow — tuning constants. One place for every number the
// rest of the game balances against, so a playtest can retune the
// game here without touching the mechanics.
export const CONFIG = {
  // World
  worldWidth: 3200,
  worldHeight: 2400,
  seed: 20261130,

  // Day / night cycle (seconds). A full cycle is about two minutes.
  dayLength: 75,
  duskLength: 15,
  nightLength: 25,
  dawnLength: 5,
  winDay: 4,

  // End screen: seconds the win/lose screen stays up before a click
  // or R can restart, so input made while playing cannot restart the
  // game before the player has seen the screen.
  endScreenGrace: 1,

  // Player
  playerSpeed: 215,
  playerRadius: 16,
  maxHealth: 100,
  maxHunger: 100,
  hungerDrainDay: 0.32,
  hungerDrainNight: 0.6,
  starveDamage: 2.0,
  campfireHeal: 2.5,
  restHeal: 45,
  restHungerCost: 15,
  eatBerryHunger: 30,
  swingRange: 115,
  swingArc: 1.9,
  swingCooldown: 0.45,
  swingActive: 0.2,

  // Gathering
  gatherRange: 150,
  gatherTimeTree: 1.1,
  gatherTimeRock: 1.1,
  gatherTimeBush: 0.7,
  gatherTimeReed: 0.7,
  gatherTimeGlowcap: 0.9,
  yieldWood: 2,
  yieldStone: 2,
  yieldBerry: 2,
  yieldFiber: 2,
  yieldGlowcap: 1,
  bushRegrow: 30,
  glowcapRegrow: 35,
  reedRegrow: 25,

  // Building (costs are the choices: one resource saved for another)
  campfireCost: { wood: 5, stone: 3 },
  shelterCost: { wood: 8, fiber: 4 },
  torchCost: { wood: 1, fiber: 1 },
  buildRange: 180,
  campfireFuelStart: 70,
  campfireFuelPerWood: 30,
  campfireLight: 300,
  campfireLightBoosted: 440,
  glowcapBoostTime: 30,
  shelterRestRadius: 90,

  // Wisps
  emberSpeed: 58,
  thornSpeed: 88,
  emberDamage: 10,
  thornDamage: 14,
  wispTouchCooldown: 1.0,
  spawnIntervalEmber: 6.5,
  spawnIntervalThorn: 9.0,
  maxWisps: 9,
  torchScareRadius: 115,

  // Score
  scorePerDay: 100,
  scorePerGather: 2,
  scorePerBuild: 15,
  scorePerWisp: 5,
};
