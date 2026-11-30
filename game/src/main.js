// Emberfall Vale — boot and the one loop. Input is read every frame, the
// world advances in fixed 1/60 s steps, and the renderer paints what is
// there. Screens: title, play, paused, game over.
// ?seed=N fixes the vale. ?shot=day|night|craft|storm stages that scene
// instead of running the loop, paints it twice and sets window.__shotReady.
import { BEST_KEY, STEP, WORLD_H, WORLD_W } from './config.js';
import { createRandom } from './random.js';
import { createWorld, EVENT_CRAFT, EVENT_DAWN, EVENT_GATHER, EVENT_HIT, EVENT_OVER, EVENT_WOLF, buildAt, gatherTick, swingAtWolves, updateWorld } from './world.js';
import { ACTION_CONFIRM, ACTION_CRAFT, ACTION_DODGE, ACTION_EAT, ACTION_PAUSE, createInput } from './input.js';
import { createRenderer, SCREEN_OVER, SCREEN_PAUSED, SCREEN_PLAY, SCREEN_TITLE } from './render.js';
import { createPlayer, eatFood, startDodge, swingHatchet, updatePlayer } from './player.js';
import { canAfford, payCost, recipeById, recipeByKey, RECIPES } from './crafting.js';
import { sfx } from './audio.js';
import { stageShot } from './shots.js';

const MAX_FRAME = 0.25;
const params = new URLSearchParams(window.location.search);
const shot = params.get('shot');
const seedParam = Number.parseInt(params.get('seed') ?? '', 10);
const seed = Number.isInteger(seedParam) ? seedParam : Math.floor(Math.random() * 4294967296);

const canvas = document.getElementById('game');
const status = document.getElementById('status');
const random = createRandom(seed);
const world = createWorld(random);
const player = createPlayer(WORLD_W / 2, WORLD_H / 2);
const renderer = createRenderer(canvas);

function readBest() {
  try { return Number.parseInt(window.localStorage.getItem(BEST_KEY) ?? '0', 10) || 0; } catch { return 0; }
}
function saveBest(value) {
  try { window.localStorage.setItem(BEST_KEY, String(value)); } catch { /* storage off: best lasts this visit */ }
}

function runShot(name) {
  const scene = stageShot(name, world, player);
  world.isNight = world.time > 0.58 || world.time < 0.08;
  let painted = 0;
  function paint() {
    renderer.draw(world, player, scene.screen, { craftOpen: scene.craftOpen, best: readBest(), messages: scene.messages });
    if (name === 'craft') drawCraftRecipes(player);
    painted += 1;
    if (painted < 2) requestAnimationFrame(paint);
    else window.__shotReady = true;
  }
  requestAnimationFrame(paint);
}

function drawCraftRecipes(player) {
  const ctx = canvas.getContext('2d');
  const px = (1280 - 640) / 2;
  const py = (720 - 480) / 2;
  ctx.textAlign = 'left';
  RECIPES.forEach((r, i) => {
    const y = py + 92 + i * 58;
    const afford = canAfford(player.inv, r);
    ctx.fillStyle = afford ? '#e8f5d8' : '#f5e0d0';
    ctx.beginPath();
    ctx.roundRect(px + 24, y, 592, 50, 8);
    ctx.fill();
    ctx.strokeStyle = afford ? '#3d6b35' : '#b08968';
    ctx.lineWidth = 2;
    ctx.stroke();
    ctx.fillStyle = '#2b2118';
    ctx.font = 'bold 16px sans-serif';
    const cost = Object.entries(r.cost).map(([k, n]) => `${n} ${k}`).join(' + ');
    ctx.fillText(`${r.key}. ${r.name}  —  ${cost}`, px + 38, y + 21);
    ctx.fillStyle = '#5a4a38';
    ctx.font = '13px sans-serif';
    ctx.fillText(r.desc, px + 38, y + 40);
    ctx.fillStyle = afford ? '#2c7a2c' : '#a33';
    ctx.font = 'bold 14px sans-serif';
    ctx.textAlign = 'right';
    ctx.fillText(afford ? 'CAN CRAFT ✓' : 'need more', px + 600, y + 21);
    ctx.textAlign = 'left';
  });
}

function runGame() {
  const input = createInput(canvas);
  let screen = SCREEN_TITLE;
  let best = readBest();
  let accumulator = 0;
  let last = performance.now();
  let craftOpen = false;
  let messages = ['Welcome to Emberfall Vale. Gather before dusk.'];
  let lastEventCount = 0;

  function announce(message) { status.textContent = message; }
  function say(text) {
    messages.push(text);
    if (messages.length > 6) messages.shift();
  }
  function startGame() {
    const fresh = createWorld(createRandom(Math.floor(Math.random() * 4294967296)));
    Object.assign(world, fresh);
    const p = createPlayer(WORLD_W / 2, WORLD_H / 2);
    Object.assign(player, p);
    messages = ['Day 1 — gather wood and stone before dusk.'];
    craftOpen = false;
    screen = SCREEN_PLAY;
    announce('Playing. Gather wood and stone, build a campfire before night.');
  }
  function endGame() {
    screen = SCREEN_OVER;
    if (player.days > best) { best = player.days; saveBest(best); }
    announce(`The vale claims you. You survived ${player.days} days. Best ${best}.`);
  }
  function tryCraft(recipe) {
    if (!recipe) return;
    if (!canAfford(player.inv, recipe)) { say(`Need more for ${recipe.name}`); return; }
    payCost(player.inv, recipe);
    if (recipe.id === 'campfire' || recipe.id === 'shelter' || recipe.id === 'snare') buildAt(world, player, recipe.id);
    if (recipe.id === 'torch') player.torch = true;
    if (recipe.id === 'spear') player.spear = true;
    if (recipe.id === 'bandage') player.health = Math.min(100, player.health + 25);
    sfx.craft();
    say(`⚒ Crafted ${recipe.name}!`);
  }

  function step(dt) {
    if (screen !== SCREEN_PLAY) return;
    updatePlayer(player, input, dt, world);
    updateWorld(world, player, dt);
    // Mouse click: gather the nearest resource, or swing at nearby wolves.
    // The mouse is in screen space, so translate it through the camera,
    // which clamps at the world's edges just like the renderer does.
    const mouse = input.mouse();
    if (mouse.clicked) {
      const camX = Math.max(0, Math.min(WORLD_W - 1280, player.x - 640));
      const camY = Math.max(0, Math.min(WORLD_H - 720, player.y - 360));
      const wx = mouse.x + camX;
      const wy = mouse.y + camY;
      const nearWolf = world.wolves.some((w) => Math.hypot(w.x - wx, w.y - wy) < 60);
      if (nearWolf || world.wolves.some((w) => Math.hypot(w.x - player.x, w.y - player.y) < 110)) {
        if (swingHatchet(player)) swingAtWolves(world, player);
      } else {
        player.gatherTimer = 0.01;
      }
    }
    if (mouse.down) {
      const got = gatherTick(world, player, dt);
      if (got) { sfx.pickup(); say(`+1 ${got}`); }
    }
    if (input.wasPressed(ACTION_EAT)) {
      const food = ['berry', 'meat', 'mushroom'].find((f) => (player.inv[f] || 0) > 0);
      if (food && eatFood(player, food)) { sfx.eat(); say(`Ate ${food} (+hunger)`); }
      else say('Nothing to eat — pick berries first');
    }
    if (input.wasPressed(ACTION_DODGE)) {
      if (startDodge(player)) say('Dodged!');
    }
    if (input.wasPressed(ACTION_CRAFT)) { craftOpen = !craftOpen; sfx.click(); }
    const digit = input.digitPressed();
    if (digit > 0 && craftOpen) tryCraft(recipeByKey(String(digit)));
    if (input.wasPressed(ACTION_PAUSE)) { screen = SCREEN_PAUSED; announce('Paused.'); }
    // Snare catches waiting at the player's feet.
    for (const s of world.snares) {
      if (s.caught && Math.hypot(s.x - player.x, s.y - player.y) < 60) {
        s.caught = false;
        player.inv.rabbit = (player.inv.rabbit || 0) + 1;
        say('🐇 Snare caught a rabbit! (+30 hunger when eaten)');
        sfx.pickup();
      }
    }
    // World events → sound + messages.
    while (lastEventCount < world.events.length) {
      const ev = world.events[lastEventCount++];
      if (ev.type === EVENT_HIT) { sfx.hurt(); say('🐺 A wolf bit you!'); }
      else if (ev.type === EVENT_WOLF) { sfx.wolf(); say('🐺 Howling in the dark…'); }
      else if (ev.type === EVENT_DAWN) { sfx.dawn(); say(`☀️ Dawn of Day ${ev.day} — you lived.`); }
      else if (ev.type === EVENT_GATHER && ev.item === 'meat') { sfx.pickup(); say('🍖 Wolf slain — +2 meat'); }
      else if (ev.type === EVENT_OVER) endGame();
    }
    if (player.health <= 0) endGame();
    void EVENT_CRAFT;
  }

  function frame(now) {
    const elapsed = Math.min(MAX_FRAME, (now - last) / 1000);
    last = now;
    if (screen === SCREEN_TITLE && (input.wasPressed(ACTION_CONFIRM) || input.mouse().clicked)) startGame();
    else if (screen === SCREEN_OVER && input.wasPressed(ACTION_CONFIRM)) startGame();
    else if (screen === SCREEN_PAUSED && input.wasPressed(ACTION_PAUSE)) { screen = SCREEN_PLAY; announce('Playing.'); }
    accumulator += elapsed;
    while (accumulator >= STEP) { step(STEP); accumulator -= STEP; }
    renderer.draw(world, player, screen, { craftOpen, best, messages });
    if (craftOpen && screen === SCREEN_PLAY) drawCraftRecipes(player);
    input.endFrame();
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);
}

if (shot) runShot(shot);
else runGame();
