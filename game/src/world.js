// Emberfall Vale — the world: seeded terrain, gatherable resources, the
// day/night clock, weather, wolves that hunt after dark, and everything the
// player builds. One update step advances all of it.
import { DAY_LENGTH, GATHER_TIME, WOLF_BITE, WOLF_HP, WOLF_SPEED, WORLD_H, WORLD_W } from './config.js';
import { addItem } from './player.js';

export const EVENT_HIT = 'hit';
export const EVENT_OVER = 'over';
export const EVENT_GATHER = 'gather';
export const EVENT_CRAFT = 'craft';
export const EVENT_DAWN = 'dawn';
export const EVENT_WOLF = 'wolf';

const TREE_KINDS = ['pine', 'oak', 'birch'];

export function createWorld(random) {
  const world = {
    random, time: 0.12, // 0..1 across the day; 0.12 = mid-morning
    day: 1, isNight: false, weather: 'clear', weatherTimer: 40,
    rain: 0, wind: 0,
    trees: [], rocks: [], bushes: [], herbs: [], mushrooms: [],
    wolves: [], fires: [], shelters: [], snares: [],
    embers: [], fireflies: [], rainDrops: [],
    events: [], messages: [],
    wolfSpawnTimer: 6, dawnAnnounced: false,
  };
  const placed = [];
  function farEnough(x, y, min) {
    return placed.every((p) => Math.hypot(p.x - x, p.y - y) > min);
  }
  function scatter(n, minDist, make) {
    let tries = 0;
    let made = 0;
    while (made < n && tries < n * 30) {
      tries++;
      const x = random.range(80, WORLD_W - 80);
      const y = random.range(80, WORLD_H - 80);
      if (Math.hypot(x - WORLD_W / 2, y - WORLD_H / 2) < 160) continue;
      if (!farEnough(x, y, minDist)) continue;
      placed.push({ x, y });
      make(x, y);
      made++;
    }
  }
  scatter(64, 90, (x, y) => world.trees.push({ x, y, kind: random.pick(TREE_KINDS), hp: 3, sway: random.range(0, 6.28), size: random.range(0.85, 1.25) }));
  scatter(30, 110, (x, y) => world.rocks.push({ x, y, hp: 3, size: random.range(0.8, 1.3) }));
  scatter(26, 100, (x, y) => world.bushes.push({ x, y, berries: 3, regrow: 0 }));
  scatter(12, 160, (x, y) => world.herbs.push({ x, y, taken: false }));
  scatter(14, 150, (x, y) => world.mushrooms.push({ x, y, taken: false }));
  for (let i = 0; i < 40; i++) world.embers.push({ x: random.range(0, WORLD_W), y: random.range(0, WORLD_H), s: random.range(0.4, 1.4), ph: random.range(0, 6.28) });
  for (let i = 0; i < 26; i++) world.fireflies.push({ x: random.range(0, WORLD_W), y: random.range(0, WORLD_H), ph: random.range(0, 6.28) });
  return world;
}

export function dayPhase(world) {
  // 0 = dawn, 0.25 = noon, 0.5 = dusk, 0.75 = midnight
  return world.time;
}

export function isNightTime(world) {
  const t = world.time;
  return t > 0.58 || t < 0.08;
}

export function lightLevel(world) {
  const t = world.time;
  if (t < 0.08) return 0.25 + (t / 0.08) * 0.55; // dawn
  if (t < 0.45) return 0.8 + Math.sin(((t - 0.08) / 0.37) * Math.PI) * 0.2; // day
  if (t < 0.58) return 0.8 - ((t - 0.45) / 0.13) * 0.55; // dusk
  return 0.25; // night
}

export function nearestResource(world, x, y, range) {
  let best = null;
  let bestD = range;
  const consider = (list, kind) => {
    for (const r of list) {
      if (r.taken || (kind === 'bush' && r.berries <= 0) || r.hp <= 0) continue;
      const d = Math.hypot(r.x - x, r.y - y);
      if (d < bestD) { bestD = d; best = { ...r, kind, ref: r, d }; }
    }
  };
  consider(world.trees, 'tree');
  consider(world.rocks, 'rock');
  consider(world.bushes, 'bush');
  consider(world.herbs, 'herb');
  consider(world.mushrooms, 'mushroom');
  return best;
}

export function gatherTick(world, player, dt) {
  const target = nearestResource(world, player.x, player.y, 86);
  if (!target) { player.gatherTimer = 0; player.gatherTarget = null; return null; }
  player.gatherTarget = target;
  player.gatherTimer += dt;
  if (player.gatherTimer < GATHER_TIME) return null;
  player.gatherTimer = 0;
  const r = target.ref;
  let got = null;
  if (target.kind === 'tree') { r.hp -= 1; got = 'wood'; if (r.hp <= 0) addItem(player, 'wood', 2); }
  else if (target.kind === 'rock') { r.hp -= 1; got = 'stone'; if (r.hp <= 0) addItem(player, 'stone', 2); }
  else if (target.kind === 'bush') { r.berries -= 1; got = 'berry'; if (r.berries <= 0) r.regrow = 45; }
  else if (target.kind === 'herb') { r.taken = true; got = 'herb'; }
  else if (target.kind === 'mushroom') { r.taken = true; got = 'mushroom'; }
  if (got) {
    addItem(player, got, 1);
    world.events.push({ type: EVENT_GATHER, item: got, x: r.x, y: r.y });
  }
  return got;
}

export function spawnWolf(world, player) {
  const angle = world.random.range(0, Math.PI * 2);
  const dist = world.random.range(520, 640);
  const x = Math.max(40, Math.min(WORLD_W - 40, player.x + Math.cos(angle) * dist));
  const y = Math.max(40, Math.min(WORLD_H - 40, player.y + Math.sin(angle) * dist));
  const wolf = { x, y, hp: WOLF_HP, biteTimer: 0, speed: WOLF_SPEED + world.day * 4, state: 'hunt', howl: world.random.range(0, 2) };
  world.wolves.push(wolf);
  world.events.push({ type: EVENT_WOLF, x, y });
  return wolf;
}

export function swingAtWolves(world, player) {
  const reach = player.spear ? 108 : 92;
  const damage = player.spear ? 2 : 1;
  let hit = 0;
  for (const w of world.wolves) {
    if (Math.hypot(w.x - player.x, w.y - player.y) < reach) {
      w.hp -= damage;
      w.x += (w.x - player.x) * 0.12;
      w.y += (w.y - player.y) * 0.12;
      hit++;
      if (w.hp <= 0) {
        player.kills += 1;
        addItem(player, 'meat', 2);
        world.events.push({ type: EVENT_GATHER, item: 'meat', x: w.x, y: w.y });
      }
    }
  }
  world.wolves = world.wolves.filter((w) => w.hp > 0);
  return hit;
}

export function buildAt(world, player, recipeId) {
  const fire = { x: player.x + player.facing * 46, y: player.y + 26, fuel: 120, lit: true };
  if (recipeId === 'campfire') {
    world.fires.push(fire);
    player.campfires += 1;
    world.events.push({ type: EVENT_CRAFT, item: 'campfire', x: fire.x, y: fire.y });
  } else if (recipeId === 'shelter') {
    world.shelters.push({ x: player.x + player.facing * 60, y: player.y + 10 });
    player.shelters += 1;
  } else if (recipeId === 'snare') {
    world.snares.push({ x: player.x + player.facing * 60, y: player.y + 30, armed: true, caught: false });
    player.snares += 1;
  }
}

export function updateWorld(world, player, dt) {
  world.time += dt / DAY_LENGTH;
  if (world.time >= 1) {
    world.time -= 1;
    world.day += 1;
    player.days = world.day;
    world.events.push({ type: EVENT_DAWN, day: world.day });
    for (const s of world.snares) {
      if (s.armed && world.random.next() < 0.55) { s.armed = false; s.caught = true; }
    }
    for (const b of world.bushes) if (b.berries < 3) b.berries = 3;
  }
  world.isNight = isNightTime(world);
  // Weather drifts: clear, rain, then clearing.
  world.weatherTimer -= dt;
  if (world.weatherTimer <= 0) {
    world.weather = world.weather === 'clear' ? (world.random.next() < 0.45 ? 'rain' : 'clear') : 'clear';
    world.weatherTimer = world.random.range(25, 55);
    world.rain = world.weather === 'rain' ? 1 : 0;
  }
  world.wind = Math.sin(world.time * 40) * 18;
  // Wolves: more of them, sooner, as nights pass.
  if (world.isNight) {
    world.wolfSpawnTimer -= dt;
    const cap = Math.min(2 + world.day, 6);
    if (world.wolfSpawnTimer <= 0 && world.wolves.length < cap) {
      spawnWolf(world, player);
      world.wolfSpawnTimer = world.random.range(7, 13);
    }
  } else {
    world.wolfSpawnTimer = Math.max(world.wolfSpawnTimer, 4);
  }
  // Wolf behaviour: stalk the player, shy away from firelight and torches.
  for (const w of world.wolves) {
    const d = Math.hypot(player.x - w.x, player.y - w.y);
    const nearFire = world.fires.some((f) => Math.hypot(f.x - w.x, f.y - w.y) < 190);
    const nearTorch = player.torch && d < 170;
    if ((nearFire || nearTorch) && d < 220) {
      w.state = 'flee';
    } else if (d < 60) {
      w.state = 'bite';
    } else {
      w.state = 'hunt';
    }
    if (w.state === 'hunt') {
      const dx = (player.x - w.x) / (d || 1);
      const dy = (player.y - w.y) / (d || 1);
      w.x += dx * w.speed * dt;
      w.y += dy * w.speed * dt;
    } else if (w.state === 'flee') {
      const dx = (w.x - player.x) / (d || 1);
      const dy = (w.y - player.y) / (d || 1);
      w.x += dx * w.speed * 0.9 * dt;
      w.y += dy * w.speed * 0.9 * dt;
      if (d > 700) w.hp = 0;
    } else if (w.state === 'bite') {
      w.biteTimer -= dt;
      if (w.biteTimer <= 0) {
        w.biteTimer = 1.1;
        if (player.dodgeTimer <= 0) {
          player.health -= WOLF_BITE;
          player.hurtFlash = 0.5;
          world.events.push({ type: EVENT_HIT, x: player.x, y: player.y });
        }
      }
    }
    w.x = Math.max(30, Math.min(WORLD_W - 30, w.x));
    w.y = Math.max(30, Math.min(WORLD_H - 30, w.y));
  }
  world.wolves = world.wolves.filter((w) => w.hp > 0);
  // Campfires burn down; warmth heals near a lit one.
  player.warm = false;
  for (const f of world.fires) {
    f.fuel -= dt;
    if (f.fuel > 0 && Math.hypot(f.x - player.x, f.y - player.y) < 150) player.warm = true;
  }
  world.fires = world.fires.filter((f) => f.fuel > 0);
  // Shelter keeps the rain off.
  player.sheltered = world.shelters.some((s) => Math.hypot(s.x - player.x, s.y - player.y) < 110);
  if (player.sheltered && world.weather === 'rain') player.hunger = Math.min(100, player.hunger + dt * 0.4);
  // Bushes regrow berries.
  for (const b of world.bushes) {
    if (b.berries <= 0 && b.regrow > 0) {
      b.regrow -= dt;
      if (b.regrow <= 0) b.berries = 2;
    }
  }
  // Ambient particles drift with the wind.
  for (const e of world.embers) {
    e.x += world.wind * dt * 0.4;
    e.y -= e.s * 12 * dt;
    if (e.y < 0) { e.y = WORLD_H; e.x = world.random.range(0, WORLD_W); }
  }
  if (world.weather === 'rain' && world.rainDrops.length < 90) {
    world.rainDrops.push({ x: world.random.range(0, WORLD_W), y: -10, v: world.random.range(420, 620) });
  }
  for (const drop of world.rainDrops) {
    drop.y += drop.v * dt;
    drop.x += world.wind * dt;
  }
  world.rainDrops = world.rainDrops.filter((d) => d.y < WORLD_H + 20);
  if (world.weather !== 'rain') world.rainDrops.length = 0;
  if (player.health <= 0) world.events.push({ type: EVENT_OVER });
}

export function resetWorld(world, random) {
  const fresh = createWorld(random);
  Object.assign(world, fresh);
}
