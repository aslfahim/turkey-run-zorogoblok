// The game state and its rules: the turkey, the patrolling farmer with his
// lantern, the scarecrow sentries, the corn and golden kernels, the locked
// exit gate, lives and the score. Everything advances in fixed steps, driven
// only by the seeded random source, so a staged scene replays identically.
import {
  ALARM_SECONDS, CATCH_RADIUS, CORN_COUNT, FARMER_CHASE_SPEED, FARMER_SPEED,
  GATE_CELL, KERNELS_NEEDED, RESPAWN_SECONDS, SCORE_CORN, SCORE_ESCAPE,
  SCORE_KERNEL, SCARECROW_COUNT, SCARECROW_SPEED, SPOT_RADIUS, START_CELL,
  START_LIVES, STEP, TURKEY_RADIUS, TURKEY_SPEED,
} from './config.js';
import { carveMaze, cellAt, cellCentre, cellDistance, findPath, hasLineOfSight, isWallCell } from './maze.js';
import { MAZE } from './config.js';

export const EVENT_HIT = 1;
export const EVENT_OVER = 2;
export const EVENT_PICKUP = 4;
export const EVENT_KERNEL = 8;
export const EVENT_ALARM = 16;
export const EVENT_ESCAPED = 32;

function circleHitsWall(grid, x, y, radius) {
  const left = Math.floor((x - radius - MAZE.ox) / MAZE.cell);
  const right = Math.floor((x + radius - MAZE.ox) / MAZE.cell);
  const top = Math.floor((y - radius - MAZE.oy) / MAZE.cell);
  const bottom = Math.floor((y + radius - MAZE.oy) / MAZE.cell);
  for (let row = top; row <= bottom; row += 1) {
    for (let col = left; col <= right; col += 1) {
      if (!isWallCell(grid, col, row)) continue;
      const nearestX = Math.max(MAZE.ox + col * MAZE.cell, Math.min(x, MAZE.ox + (col + 1) * MAZE.cell));
      const nearestY = Math.max(MAZE.oy + row * MAZE.cell, Math.min(y, MAZE.oy + (row + 1) * MAZE.cell));
      if ((x - nearestX) ** 2 + (y - nearestY) ** 2 < radius * radius) return true;
    }
  }
  return false;
}

function moveWithWalls(grid, body, dx, dy) {
  const nextX = body.x + dx;
  if (!circleHitsWall(grid, nextX, body.y, body.radius)) body.x = nextX;
  const nextY = body.y + dy;
  if (!circleHitsWall(grid, body.x, nextY, body.radius)) body.y = nextY;
}

function farCells(random, grid, passages, from, count, minDistance) {
  const ranked = passages
    .filter((cell) => cellDistance(grid, from, cell) >= minDistance)
    .map((cell) => ({ cell, distance: cellDistance(grid, from, cell) }))
    .sort((a, b) => b.distance - a.distance);
  const chosen = [];
  for (const entry of random.shuffle(ranked)) {
    if (chosen.length >= count) break;
    if (chosen.some((other) => cellDistance(grid, other, entry.cell) < 6)) continue;
    chosen.push(entry.cell);
  }
  return chosen;
}

function patrolLine(grid, passages, random) {
  // A straight open run of at least 4 cells in one row or column.
  for (let attempt = 0; attempt < 200; attempt += 1) {
    const start = random.pick(passages);
    const horizontal = random.next() < 0.5;
    const cells = [start];
    for (let step = 1; step < 6; step += 1) {
      const next = horizontal ? { col: start.col + step, row: start.row } : { col: start.col, row: start.row + step };
      if (isWallCell(grid, next.col, next.row)) break;
      cells.push(next);
    }
    if (cells.length >= 4) return cells;
  }
  return [start];
}

export function createWorld(random) {
  const maze = carveMaze(random);
  const grid = maze.grid;
  const start = cellCentre(START_CELL);
  const gate = cellCentre(GATE_CELL);

  const state = {
    grid,
    time: 0,
    score: 0,
    distance: 0,
    lives: START_LIVES,
    kernels: 0,
    over: false,
    escaped: false,
    alarm: 0,
    alarmFlash: 0,
    invulnerable: 0,
    message: '',
    messageTimer: 0,
    turkey: { x: start.x, y: start.y, radius: TURKEY_RADIUS, facing: 0, moving: false, bob: 0 },
    farmer: null,
    scarecrows: [],
    corns: [],
    kernelSpots: [],
    fireflies: [],
  };

  function scatterPickups() {
    const spots = farCells(random, grid, maze.passages, START_CELL, KERNELS_NEEDED, 14);
    state.kernelSpots = spots.map((cell) => ({ ...cellCentre(cell), taken: false }));
    const cornCells = random.shuffle(maze.passages.filter((cell) => {
      if (cell.col === START_CELL.col && cell.row === START_CELL.row) return false;
      if (cell.col === GATE_CELL.col && cell.row === GATE_CELL.row) return false;
      return !spots.some((spot) => spot.col === cell.col && spot.row === cell.row);
    })).slice(0, CORN_COUNT);
    state.corns = cornCells.map((cell) => ({ ...cellCentre(cell), taken: false, phase: random.next() * Math.PI * 2 }));
  }

  function placeSentries() {
    state.scarecrows = [];
    for (let index = 0; index < SCARECROW_COUNT; index += 1) {
      const line = patrolLine(grid, maze.passages, random);
      const centre = cellCentre(line[Math.floor(line.length / 2)]);
      state.scarecrows.push({
        x: centre.x, y: centre.y, radius: 13,
        line: line.map((cell) => cellCentre(cell)),
        leg: 0, forward: true, spotting: false,
      });
    }
    // The farmer sweeps a loop through the middle of the field.
    const loop = random.shuffle(maze.passages.filter((cell) => cellDistance(grid, START_CELL, cell) >= 6)).slice(0, 5);
    const first = cellCentre(loop[0]);
    state.farmer = {
      x: first.x, y: first.y, radius: 15, facing: 0,
      waypoints: loop.map((cell) => cellCentre(cell)),
      waypoint: 1, chasePath: [], chaseTimer: 0, hunting: false,
    };
  }

  function reset() {
    state.time = 0;
    state.score = 0;
    state.distance = 0;
    state.lives = START_LIVES;
    state.kernels = 0;
    state.over = false;
    state.escaped = false;
    state.alarm = 0;
    state.alarmFlash = 0;
    state.invulnerable = 0;
    state.message = '';
    state.messageTimer = 0;
    state.turkey.x = start.x;
    state.turkey.y = start.y;
    state.turkey.facing = 0;
    state.turkey.moving = false;
    state.turkey.bob = 0;
    state.fireflies = [];
    for (let index = 0; index < 26; index += 1) {
      state.fireflies.push({
        x: random.range(MAZE.ox, MAZE.ox + MAZE.cols * MAZE.cell),
        y: random.range(MAZE.oy, MAZE.oy + MAZE.rows * MAZE.cell),
        phase: random.next() * Math.PI * 2,
        speed: random.range(0.3, 0.9),
      });
    }
    scatterPickups();
    placeSentries();
  }

  function showMessage(text, seconds) {
    state.message = text;
    state.messageTimer = seconds;
  }

  function respawnTurkey() {
    state.turkey.x = start.x;
    state.turkey.y = start.y;
    state.invulnerable = RESPAWN_SECONDS;
    state.alarm = 0;
    state.farmer.hunting = false;
    state.farmer.chasePath = [];
  }

  function stepScarecrow(sentry, dt) {
    const target = sentry.line[sentry.leg];
    const dx = target.x - sentry.x;
    const dy = target.y - sentry.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 3) {
      if (sentry.forward) {
        sentry.leg += 1;
        if (sentry.leg >= sentry.line.length) { sentry.leg = sentry.line.length - 2; sentry.forward = false; }
      } else {
        sentry.leg -= 1;
        if (sentry.leg < 0) { sentry.leg = 1; sentry.forward = true; }
      }
      return;
    }
    const speed = SCARECROW_SPEED * dt;
    sentry.x += (dx / distance) * speed;
    sentry.y += (dy / distance) * speed;
  }

  function stepFarmer(dt) {
    const farmer = state.farmer;
    const turkey = state.turkey;
    farmer.chaseTimer -= dt;
    if (state.alarm > 0 && farmer.chaseTimer <= 0) {
      farmer.chaseTimer = 0.5;
      farmer.chasePath = findPath(grid, cellAt(farmer.x, farmer.y), cellAt(turkey.x, turkey.y)) ?? [];
      farmer.chasePath.shift();
    }
    let target = null;
    let speed = FARMER_SPEED;
    if (state.alarm > 0 && farmer.chasePath.length > 0) {
      target = farmer.chasePath[0];
      speed = FARMER_CHASE_SPEED;
      farmer.hunting = true;
    } else {
      farmer.hunting = false;
      target = farmer.waypoints[farmer.waypoint];
      const d = Math.hypot(target.x - farmer.x, target.y - farmer.y);
      if (d < 6) {
        farmer.waypoint = (farmer.waypoint + 1) % farmer.waypoints.length;
        target = farmer.waypoints[farmer.waypoint];
      }
    }
    const dx = target.x - farmer.x;
    const dy = target.y - farmer.y;
    const distance = Math.hypot(dx, dy);
    if (distance > 2) {
      farmer.facing = Math.atan2(dy, dx);
      const stepLength = Math.min(distance, speed * dt);
      moveWithWalls(grid, farmer, (dx / distance) * stepLength, (dy / distance) * stepLength);
      if (farmer.chasePath.length > 0 && distance < 10) farmer.chasePath.shift();
    }
  }

  function step(dt, moveX, moveY, ambient) {
    if (state.over) return 0;
    state.time += dt;
    state.alarm = Math.max(0, state.alarm - dt);
    state.alarmFlash = Math.max(0, state.alarmFlash - dt);
    state.invulnerable = Math.max(0, state.invulnerable - dt);
    state.messageTimer = Math.max(0, state.messageTimer - dt);
    for (const fly of state.fireflies) {
      fly.phase += dt * fly.speed;
      fly.x += Math.sin(fly.phase * 0.7) * 6 * dt;
      fly.y += Math.cos(fly.phase * 0.5) * 5 * dt;
    }
    for (const sentry of state.scarecrows) stepScarecrow(sentry, dt);
    stepFarmer(dt);

    const turkey = state.turkey;
    let events = 0;
    if (!ambient && (moveX !== 0 || moveY !== 0)) {
      const length = Math.hypot(moveX, moveY);
      const stepX = (moveX / length) * TURKEY_SPEED * dt;
      const stepY = (moveY / length) * TURKEY_SPEED * dt;
      const beforeX = turkey.x;
      const beforeY = turkey.y;
      moveWithWalls(grid, turkey, stepX, stepY);
      turkey.facing = Math.atan2(stepY, stepX);
      turkey.moving = true;
      turkey.bob += dt * 10;
      state.distance += Math.hypot(turkey.x - beforeX, turkey.y - beforeY);
    } else {
      turkey.moving = false;
    }

    // Scarecrow spotting: close, in sight, and the turkey is not hiding still.
    // Only while actually playing — the title screen stays calm.
    for (const sentry of state.scarecrows) {
      const distance = Math.hypot(turkey.x - sentry.x, turkey.y - sentry.y);
      const sees = !ambient && distance < SPOT_RADIUS && hasLineOfSight(grid, sentry, turkey);
      sentry.spotting = sees;
      if (sees && state.alarm <= 0 && state.invulnerable <= 0) {
        state.alarm = ALARM_SECONDS;
        state.alarmFlash = 0.6;
        showMessage('SPOTTED! The scarecrows raised the alarm!', 2.5);
        events |= EVENT_ALARM;
      }
    }

    // Pickups.
    for (const corn of state.corns) {
      if (corn.taken) continue;
      if (Math.hypot(turkey.x - corn.x, turkey.y - corn.y) < TURKEY_RADIUS + 12) {
        corn.taken = true;
        state.score += SCORE_CORN;
        events |= EVENT_PICKUP;
      }
    }
    for (const kernel of state.kernelSpots) {
      if (kernel.taken) continue;
      if (Math.hypot(turkey.x - kernel.x, turkey.y - kernel.y) < TURKEY_RADIUS + 14) {
        kernel.taken = true;
        state.kernels += 1;
        state.score += SCORE_KERNEL;
        events |= EVENT_KERNEL;
        if (state.kernels >= KERNELS_NEEDED) showMessage('All golden kernels! The exit gate is unlocked!', 3);
        else showMessage(`Golden kernel ${state.kernels} of ${KERNELS_NEEDED}!`, 2);
      }
    }

    // The exit gate.
    if (Math.hypot(turkey.x - gate.x, turkey.y - gate.y) < TURKEY_RADIUS + 16) {
      if (state.kernels >= KERNELS_NEEDED) {
        state.over = true;
        state.escaped = true;
        state.score += SCORE_ESCAPE + Math.max(0, Math.round(300 - state.time));
        return events | EVENT_OVER | EVENT_ESCAPED;
      }
      if (state.messageTimer <= 0) showMessage('The gate is locked — find 3 golden kernels first!', 2);
    }

    // The farmer catches the turkey (never during the title-screen ambience).
    const farmerDistance = Math.hypot(turkey.x - state.farmer.x, turkey.y - state.farmer.y);
    if (!ambient && farmerDistance < CATCH_RADIUS && state.invulnerable <= 0) {
      state.lives -= 1;
      events |= EVENT_HIT;
      if (state.lives <= 0) {
        state.over = true;
        return events | EVENT_OVER;
      }
      showMessage('Caught by the farmer! Back to the start — run!', 2.5);
      respawnTurkey();
    }
    return events;
  }

  // Staging helpers used by the screenshot scenes (and only there).
  function grantKernels() {
    for (const kernel of state.kernelSpots) kernel.taken = true;
    state.kernels = KERNELS_NEEDED;
  }
  function placeTurkey(cell) {
    const centre = cellCentre(cell);
    state.turkey.x = centre.x;
    state.turkey.y = centre.y;
  }
  function placeFarmer(cell) {
    const centre = cellCentre(cell);
    state.farmer.x = centre.x;
    state.farmer.y = centre.y;
  }

  reset();
  return { state, step, reset, grantKernels, placeTurkey, placeFarmer, gate, start };
}

export { STEP };
