// Keyboard and mouse input. Arrows / WASD steer the turkey directly; a mouse
// click (or tap) sets a destination the turkey walks to on its own. Space or
// Enter confirms on the title and end screens; P pauses.
import { findPath } from './maze.js';
import { cellAt } from './maze.js';
import { MAZE } from './config.js';

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_MUTE = 4;

const KEY_ACTIONS = {
  ' ': ACTION_CONFIRM,
  Enter: ACTION_CONFIRM,
  p: ACTION_PAUSE,
  P: ACTION_PAUSE,
  m: ACTION_MUTE,
  M: ACTION_MUTE,
};

export function createInput(canvas, world) {
  const keys = new Set();
  let actions = 0;
  let clickTarget = null;
  let clickPath = [];
  let clickCell = null;

  function onKeyDown(event) {
    if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(event.key)) event.preventDefault();
    const action = KEY_ACTIONS[event.key];
    if (action !== undefined && !event.repeat) actions |= action;
    keys.add(event.key.toLowerCase());
  }
  function onKeyUp(event) {
    keys.delete(event.key.toLowerCase());
  }
  function onPointer(event) {
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    const x = (event.clientX - rect.left) * scaleX;
    const y = (event.clientY - rect.top) * scaleY;
    clickTarget = { x, y };
    clickCell = cellAt(x, y);
    clickPath = [];
    actions |= ACTION_CONFIRM;
  }

  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  canvas.addEventListener('pointerdown', onPointer);

  function takeActions() {
    const taken = actions;
    actions = 0;
    return taken;
  }

  /** Movement vector for this frame: keys first, then the click-to-move path. */
  function direction() {
    let x = 0;
    let y = 0;
    if (keys.has('arrowleft') || keys.has('a')) x -= 1;
    if (keys.has('arrowright') || keys.has('d')) x += 1;
    if (keys.has('arrowup') || keys.has('w')) y -= 1;
    if (keys.has('arrowdown') || keys.has('s')) y += 1;
    if (x !== 0 || y !== 0) {
      clickTarget = null;
      clickPath = [];
      return { x, y };
    }
    if (clickTarget !== null && world !== null) {
      const turkey = world.state.turkey;
      const distance = Math.hypot(clickTarget.x - turkey.x, clickTarget.y - turkey.y);
      if (distance < 10) {
        clickTarget = null;
        clickPath = [];
        return { x: 0, y: 0 };
      }
      if (clickPath.length === 0 && clickCell !== null) {
        const path = findPath(world.state.grid, cellAt(turkey.x, turkey.y), clickCell);
        clickPath = path === null ? [] : path.slice(1);
      }
      if (clickPath.length > 0) {
        const nextCell = clickPath[0];
        const centre = { x: MAZE.ox + (nextCell.col + 0.5) * MAZE.cell, y: MAZE.oy + (nextCell.row + 0.5) * MAZE.cell };
        const dx = centre.x - turkey.x;
        const dy = centre.y - turkey.y;
        if (Math.hypot(dx, dy) < 8) {
          clickPath.shift();
          return { x: 0, y: 0 };
        }
        return { x: dx, y: dy };
      }
      return { x: clickTarget.x - turkey.x, y: clickTarget.y - turkey.y };
    }
    return { x: 0, y: 0 };
  }

  return { takeActions, direction };
}
