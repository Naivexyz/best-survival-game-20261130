// Emberfall Vale — the survivor, Ash. Walks, gathers, swings, eats and
// freezes: health, hunger and stamina are one economy, and every choice
// spends one to save another.
import { ATTACK_COOLDOWN, MAX_HEALTH, MAX_HUNGER, MAX_STAMINA, PLAYER_RADIUS, PLAYER_SPEED, WORLD_H, WORLD_W } from './config.js';

export const ITEM_NAMES = {
  wood: 'Wood', stone: 'Stone', berry: 'Berries', fiber: 'Fiber',
  herb: 'Herb', mushroom: 'Mushroom', meat: 'Meat', rabbit: 'Rabbit',
};

export function createPlayer(x, y) {
  return {
    x, y, radius: PLAYER_RADIUS, facing: 1, walkPhase: 0, moving: false,
    health: MAX_HEALTH, hunger: 82, stamina: MAX_STAMINA,
    inv: { wood: 0, stone: 0, berry: 0, fiber: 0, herb: 0, mushroom: 0, meat: 0 },
    attackTimer: 0, attackAnim: 0, gatherTimer: 0, gatherTarget: null,
    dodgeTimer: 0, dodgeCooldown: 0, torch: false, spear: false,
    campfires: 0, shelters: 0, snares: 0, kills: 0, gathered: 0, days: 1,
    hurtFlash: 0, eatFlash: 0, warm: false, sheltered: false,
  };
}

export function addItem(player, item, n = 1) {
  player.inv[item] = (player.inv[item] || 0) + n;
  player.gathered += n;
}

export function eatFood(player, item) {
  const food = { berry: 18, mushroom: 12, meat: 34, rabbit: 30 };
  if (!food[item] || (player.inv[item] || 0) <= 0) return false;
  if (item === 'mushroom' && player.health > 30) {
    // Raw mushrooms are risky: small chance they bite back.
    player.health = Math.max(1, player.health - 4);
  }
  player.inv[item] -= 1;
  player.hunger = Math.min(MAX_HUNGER, player.hunger + food[item]);
  player.eatFlash = 0.6;
  return true;
}

export function updatePlayer(player, input, dt, world) {
  const axis = input.axis();
  const len = Math.hypot(axis.x, axis.y) || 1;
  let speed = PLAYER_SPEED;
  if (player.dodgeTimer > 0) speed *= 2.1;
  player.moving = Math.abs(axis.x) > 0.05 || Math.abs(axis.y) > 0.05;
  if (player.moving) {
    player.x += (axis.x / len) * speed * dt;
    player.y += (axis.y / len) * speed * dt;
    player.walkPhase += dt * 9;
    if (Math.abs(axis.x) > 0.05) player.facing = axis.x > 0 ? 1 : -1;
    player.stamina = Math.max(0, player.stamina - dt * 3);
  } else {
    player.stamina = Math.min(MAX_STAMINA, player.stamina + dt * 14);
  }
  player.x = Math.max(30, Math.min(WORLD_W - 30, player.x));
  player.y = Math.max(30, Math.min(WORLD_H - 30, player.y));
  if (player.attackTimer > 0) player.attackTimer -= dt;
  if (player.attackAnim > 0) player.attackAnim -= dt;
  if (player.dodgeTimer > 0) player.dodgeTimer -= dt;
  if (player.dodgeCooldown > 0) player.dodgeCooldown -= dt;
  if (player.hurtFlash > 0) player.hurtFlash -= dt;
  if (player.eatFlash > 0) player.eatFlash -= dt;
  if (player.gatherTimer > 0) player.gatherTimer -= dt;
  // Hunger drains; starving hurts. Warmth near a fire heals.
  const drain = world.isNight ? 0.9 : 0.55;
  player.hunger = Math.max(0, player.hunger - drain * dt);
  if (player.hunger <= 0) player.health -= 2.2 * dt;
  else if (player.warm && player.hunger > 25) player.health = Math.min(MAX_HEALTH, player.health + 1.6 * dt);
  if (player.health <= 0) player.health = 0;
}

export function swingHatchet(player) {
  if (player.attackTimer > 0) return false;
  player.attackTimer = ATTACK_COOLDOWN;
  player.attackAnim = 0.28;
  return true;
}

export function startDodge(player) {
  if (player.dodgeCooldown > 0 || player.stamina < 20) return false;
  player.dodgeTimer = 0.22;
  player.dodgeCooldown = 1.1;
  player.stamina -= 20;
  return true;
}
