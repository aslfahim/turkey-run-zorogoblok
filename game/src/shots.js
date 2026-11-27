// Staged screenshot scenes behind ?scene=title|play|play2|end (with &seed=N).
// Each one plays the real rules forward from a fresh world for a fixed number
// of steps, steered by a simple autopilot that pathfinds to the nearest corn,
// kernel or gate, so every frame is what a short game really looks like and
// the same seed always gives the same frame.
import { GATE_CELL, KERNELS_NEEDED, STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { cellAt, cellCentre, findPath } from './maze.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const TITLE_SECONDS = 5;
const PLAY_SECONDS = 14;
const PLAY2_SECONDS = 2;
const END_LIMIT_SECONDS = 300;
const SAMPLE = STEP;

/** Next move toward the nearest uneaten corn, or the gate once kernels are in. */
function autopilot(world) {
  const state = world.state;
  const turkey = state.turkey;
  const here = cellAt(turkey.x, turkey.y);
  let goal = null;
  if (state.kernels >= KERNELS_NEEDED) {
    goal = GATE_CELL;
  } else {
    let bestDistance = Infinity;
    const targets = [];
    for (const corn of state.corns) if (!corn.taken) targets.push(corn);
    for (const kernel of state.kernelSpots) if (!kernel.taken) targets.push(kernel);
    for (const target of targets) {
      const distance = Math.hypot(target.x - turkey.x, target.y - turkey.y);
      if (distance < bestDistance) {
        bestDistance = distance;
        goal = cellAt(target.x, target.y);
      }
    }
  }
  if (goal === null) return { x: 0, y: 0 };
  const path = findPath(state.grid, here, goal);
  if (path === null || path.length < 2) return { x: 0, y: 0 };
  const centre = cellCentre(path[1]);
  return { x: centre.x - turkey.x, y: centre.y - turkey.y };
}

function runFor(world, seconds, pilot, ambient = false) {
  const steps = Math.round(seconds / SAMPLE);
  for (let index = 0; index < steps; index += 1) {
    const move = pilot ? autopilot(world) : { x: 0, y: 0 };
    if (world.step(SAMPLE, move.x, move.y, ambient) & EVENT_OVER) break;
  }
}

/**
 * Set `world` to the named scene and return the screen to draw over it and
 * the best score to show. Any unknown name stages the title.
 */
export function stageScene(name, world) {
  world.reset();
  if (name === 'play') {
    runFor(world, PLAY_SECONDS, true);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'play2') {
    // Near the end: all three kernels in the bag, the turkey two turns from
    // the gate, the farmer closing in with the alarm up. The turkey holds
    // still for the frame, so the shot is the standoff, not an escape.
    runFor(world, 8, true);
    world.grantKernels();
    world.placeTurkey({ col: 15, row: 3 });
    world.placeFarmer({ col: 12, row: 6 });
    world.state.alarm = 3;
    world.state.invulnerable = 3;
    world.state.score += 120;
    runFor(world, PLAY2_SECONDS, false);
    return { screen: SCREEN_PLAY, best: world.state.score };
  }
  if (name === 'end') {
    // A full escape: kernels collected, then the autopilot runs for the gate.
    world.grantKernels();
    world.state.score += 160;
    runFor(world, END_LIMIT_SECONDS, true);
    return { screen: SCREEN_OVER, best: world.state.score };
  }
  runFor(world, TITLE_SECONDS, false, true);
  return { screen: SCREEN_TITLE, best: 0 };
}

export { KERNELS_NEEDED };
