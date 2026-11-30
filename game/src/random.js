// Lumen Hollow — seeded random source. The world is generated from
// one fixed seed, so every run of the game grows the same hollow
// and playtests stay comparable.
export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export class SeededRandom {
  constructor(seed) {
    this.nextFloat = mulberry32(seed);
  }
  float() {
    return this.nextFloat();
  }
  range(min, max) {
    return min + this.nextFloat() * (max - min);
  }
  int(min, max) {
    return Math.floor(this.range(min, max + 1));
  }
  pick(list) {
    return list[Math.floor(this.nextFloat() * list.length)];
  }
  chance(p) {
    return this.nextFloat() < p;
  }
}
