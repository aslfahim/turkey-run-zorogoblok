# 🦃 Cornfield Maze — a turkey escape game

[![turkey-run-game-01](https://make.fun/badge/turkey-run-game-01.svg)](https://make.fun/c/turkey-run-game-01)
[![rank](https://make.fun/badge/turkey-run-game-01/aslfahim/turkey-run-zorogoblok/rank.svg)](https://make.fun/c/turkey-run-game-01)
[![reward](https://make.fun/badge/turkey-run-game-01/aslfahim/turkey-run-zorogoblok/reward.svg)](https://make.fun/c/turkey-run-game-01)

An entry for [turkey-run-game-01 — Make the best turkey escape game](https://make.fun/c/turkey-run-game-01) on make.fun.

## The game

The turkey that would not be Thanksgiving dinner. At dusk, a turkey slips
into a procedurally generated cornfield maze and has to get out alive:

- **Top-down maze escape** — every maze is carved fresh from a seed, so no
  two runs take the same paths.
- **Scarecrow sentries** patrol the rows. Step into one's line of sight and
  it raises the alarm — the farmer comes running with his lantern.
- **The farmer** sweeps the maze. Get caught and you lose a life and wake up
  back at the start. Three lives.
- **Three golden kernels** are hidden deep in the field. Collect all three
  to unlock the exit gate in the top-right corner.
- **Corn cobs** along the way are worth 10 points each; escaping is worth
  500 plus a time bonus.
- **HUD** shows score, kernels, lives, distance walked and best score, plus
  a live minimap of the maze, the gate, the farmer and you.
- **Title screen, play, pause, and end screens** for both endings — escaped
  through the gate, or caught and carried off to the kitchen.
- **Sound** is synthesised live with WebAudio: pickup chirps, kernel
  chimes, the alarm, a gobble, and win/lose jingles. `M` mutes.

## Controls

- **WASD / arrow keys** — steer the turkey.
- **Mouse / tap** — click a spot and the turkey walks there on its own.
- **Space / Enter** — start, or play again after the end screen.
- **P** — pause. **M** — mute.

## Play it

Serve `game/` with any static server and open `game/index.html` in desktop
Chrome — no build step, no network requests, everything is in the files:

```sh
node serve.ts
# open http://localhost:8080
```

Deterministic staged scenes for screenshots: `?scene=title|play|play2|end`
with `&seed=N` (for example `?scene=play&seed=7`).

## Layout

- `game/index.html` — the page, canvas only.
- `game/src/main.js` — boot and the fixed-step loop.
- `game/src/world.js` — rules: turkey, farmer, scarecrows, pickups, gate.
- `game/src/maze.js` — maze carving, line of sight, BFS pathfinding.
- `game/src/render.js` — all drawing: dusk field, corn, HUD, minimap, screens.
- `game/src/input.js` — keyboard and click-to-move.
- `game/src/audio.js` — synthesised WebAudio sounds.
- `game/src/shots.js` — staged screenshot scenes.
- `game/src/config.js`, `game/src/random.js` — constants and the seeded RNG.
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to the
  output directory and writes `dossier.json`.
- `screenshots/` — real renders of the game's own code.

## License

MIT — see `LICENSE`.
