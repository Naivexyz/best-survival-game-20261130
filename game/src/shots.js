// Emberfall Vale — screenshot staging. ?shot=day|night|craft|storm (with
// &seed=N) poses the world for one honest render of the real game code:
// the same loop, the same renderer, a fixed moment in a run.
import { addItem } from './player.js';
import { buildAt } from './world.js';

export function stageShot(name, world, player) {
  player.x = 1200;
  player.y = 800;
  player.facing = 1;
  if (name === 'day') {
    world.time = 0.22;
    world.weather = 'clear';
    player.inv = { wood: 6, stone: 4, berry: 5, fiber: 3, herb: 1, mushroom: 2, meat: 0 };
    player.health = 92;
    player.hunger = 78;
    player.stamina = 88;
    player.gathered = 14;
    return { screen: 'play', craftOpen: false, messages: ['+1 Wood — the vale provides', 'Berries picked: +3 hunger each'] };
  }
  if (name === 'night') {
    world.time = 0.78;
    world.weather = 'clear';
    buildAt(world, player, 'campfire');
    player.torch = true;
    player.inv = { wood: 9, stone: 6, berry: 2, fiber: 4, herb: 0, mushroom: 1, meat: 2 };
    player.health = 64;
    player.hunger = 41;
    player.stamina = 52;
    player.gathered = 23;
    // Three wolves closing in on the firelight — the threat, on screen.
    const spots = [[1010, 690], [1390, 700], [1140, 610]];
    for (const [x, y] of spots) {
      world.wolves.push({ x, y, hp: 3, biteTimer: 0, speed: 132, state: 'hunt', howl: 0 });
    }
    return { screen: 'play', craftOpen: false, messages: ['🌙 Night falls — wolves hunt!', '🔥 The campfire holds them back… barely'] };
  }
  if (name === 'craft') {
    world.time = 0.5;
    world.weather = 'clear';
    buildAt(world, player, 'campfire');
    buildAt(world, player, 'shelter');
    player.spear = true;
    player.torch = true;
    player.inv = { wood: 12, stone: 8, berry: 6, fiber: 7, herb: 2, mushroom: 3, meat: 4 };
    player.health = 100;
    player.hunger = 86;
    player.stamina = 95;
    player.gathered = 31;
    player.kills = 2;
    return { screen: 'play', craftOpen: true, messages: ['⚒ Campfire built!', '🗡 Spear crafted — double damage'] };
  }
  if (name === 'storm') {
    world.time = 0.55;
    world.weather = 'rain';
    world.rainDrops = [];
    for (let i = 0; i < 60; i++) world.rainDrops.push({ x: 700 + Math.random() * 1100, y: Math.random() * 700, v: 500 });
    buildAt(world, player, 'shelter');
    buildAt(world, player, 'campfire');
    player.inv = { wood: 4, stone: 2, berry: 3, fiber: 5, herb: 1, mushroom: 0, meat: 1 };
    player.health = 71;
    player.hunger = 55;
    player.stamina = 63;
    player.gathered = 18;
    return { screen: 'play', craftOpen: false, messages: ['🌧 Rain — the shelter holds', 'Dusk: get the fire lit before dark'] };
  }
  return { screen: 'play', craftOpen: false, messages: [] };
}
