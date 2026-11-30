# Emberfall Vale — Best Survival Game

[![make.fun · best-survival-game-20261130-2200](https://make.fun/badge/best-survival-game-20261130-2200.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![rank](https://make.fun/badge/best-survival-game-20261130-2200/Naivexyz/best-survival-game-20261130/rank.svg)](https://make.fun/bounty/best-survival-game-20261130-2200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)
[![reward](https://make.fun/badge/best-survival-game-20261130-2200/Naivexyz/best-survival-game-20261130/reward.svg)](https://make.fun/bounty/best-survival-game-20261130-2200?utm_source=github&utm_medium=readme&utm_campaign=best-survival-game-20261130-2200)

An original 2D survival game, built from scratch for the make.fun
**best-survival-game-20261130-2200** bounty. You are Ash, a hooded forager
in a vale where embers drift by day and wolves hunt by night.

## How to play

- **Gather by day** — chop pines and oaks for wood, mine rocks for stone,
  pick berries, fiber, herbs and mushrooms. Click (or hold) near a resource.
- **Craft before dusk** — press `C`: a Campfire (5 wood + 3 stone) keeps
  wolves back and heals you; a Torch lights the dark; a Spear doubles your
  damage; a Snare may hold a rabbit by dawn; a Bandage patches you up; a
  Lean-to Shelter keeps the rain off.
- **Survive the night** — wolves hunt after dark and shy away from
  firelight. Hunger drains faster at night and in the rain; starving hurts.
  Eat berries and meat with `E`, dodge with `Space`.
- **Win** — survive as many days as you can. Your best run is saved.

Controls: WASD / arrows walk · mouse click gathers and swings the hatchet ·
E eats · C crafts (1–6 picks a recipe) · Space dodges · P pauses · M mutes.

## How to run

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome. No build step, no network requests, no libraries — plain ES modules
and a canvas, with sounds synthesized in WebAudio.

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

## Layout

- `game/index.html` — the page
- `game/src/main.js` — boot + game loop
- `game/src/world.js` — terrain, day/night, weather, wolves, building
- `game/src/player.js` — the survivor: health, hunger, stamina, inventory
- `game/src/crafting.js` — recipes: what each craft costs and answers
- `game/src/render.js` — canvas art, HUD, day/night light, screens
- `game/src/input.js` — keyboard, mouse and touch
- `game/src/audio.js` — synthesized WebAudio sounds
- `game/src/shots.js` — staged screenshot scenes (`?shot=day|night|craft|storm`)
- `game/src/config.js`, `game/src/random.js` — tuning and seeded RNG

## Screenshots

Taken as real renders of the game's own code in headless Chromium
(`?shot=…&seed=1` at 1280×720): day gathering, night wolves at the
campfire, the crafting panel, and a dusk rainstorm.
