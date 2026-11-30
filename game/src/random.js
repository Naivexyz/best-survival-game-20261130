// Emberfall Vale — a small seeded random generator so a ?seed=N run (and
// every screenshot) replays the exact same vale, trees and wolves.
export function createRandom(seed) {
  let state = (seed >>> 0) || 1;
  function next() {
    state = (state * 1664525 + 1013904223) >>> 0;
    return state / 4294967296;
  }
  return {
    next,
    int(min, max) {
      return min + Math.floor(next() * (max - min + 1));
    },
    pick(list) {
      return list[Math.floor(next() * list.length)];
    },
    range(min, max) {
      return min + next() * (max - min);
    },
  };
}
