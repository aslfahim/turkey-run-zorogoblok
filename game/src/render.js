// All drawing: the dusk cornfield, the turkey, the scarecrows, the farmer's
// lantern, the HUD with score, kernels, lives and distance, the minimap, and
// the title, pause and end screens. Everything is drawn from the state, so a
// staged scene paints exactly what the game looks like mid-run.
import { GATE_CELL, KERNELS_NEEDED, MAZE, START_LIVES, VIEW } from './config.js';
import { cellCentre } from './maze.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

const CORN_DARK = '#1d4d1f';
const CORN_MID = '#2f6b2a';
const CORN_LIGHT = '#5da244';
const CORN_TIP = '#8fbf5a';
const DIRT = '#7a5a38';
const DIRT_LIGHT = '#93714a';
const GATE_WOOD = '#8b5a2b';

/** Deterministic per-cell jitter from the cell coordinates alone. */
function cellHash(col, row, salt) {
  let value = (col * 374761393 + row * 668265263 + salt * 974634211) | 0;
  value = Math.imul(value ^ (value >>> 13), 1274126177);
  return ((value ^ (value >>> 16)) >>> 0) / 4294967296;
}

export function createRenderer(canvas) {
  canvas.width = VIEW.width;
  canvas.height = VIEW.height;
  const ctx = canvas.getContext('2d');

  function drawBackground() {
    const sky = ctx.createLinearGradient(0, 0, 0, VIEW.height);
    sky.addColorStop(0, '#241633');
    sky.addColorStop(0.35, '#4a2547');
    sky.addColorStop(0.62, '#8a4a2e');
    sky.addColorStop(1, '#2c1a12');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    // Low sun sinking behind the field.
    const sun = ctx.createRadialGradient(820, 96, 4, 820, 96, 90);
    sun.addColorStop(0, 'rgba(255, 190, 90, 0.9)');
    sun.addColorStop(0.5, 'rgba(255, 130, 60, 0.35)');
    sun.addColorStop(1, 'rgba(255, 130, 60, 0)');
    ctx.fillStyle = sun;
    ctx.fillRect(700, 0, 260, 200);
  }

  function drawMaze(state) {
    // Dirt floor under the whole field.
    ctx.fillStyle = DIRT;
    ctx.fillRect(MAZE.ox - 4, MAZE.oy - 4, MAZE.cols * MAZE.cell + 8, MAZE.rows * MAZE.cell + 8);
    ctx.fillStyle = DIRT_LIGHT;
    for (let row = 0; row < MAZE.rows; row += 1) {
      for (let col = 0; col < MAZE.cols; col += 1) {
        if (state.grid[row][col] !== 0) continue;
        const x = MAZE.ox + col * MAZE.cell;
        const y = MAZE.oy + row * MAZE.cell;
        if (cellHash(col, row, 7) < 0.5) {
          ctx.fillRect(x + 8 + cellHash(col, row, 8) * 24, y + 10 + cellHash(col, row, 9) * 20, 5, 3);
        }
      }
    }
    // Tall corn walls: layered stalks so each wall cell reads as a thicket.
    for (let row = 0; row < MAZE.rows; row += 1) {
      for (let col = 0; col < MAZE.cols; col += 1) {
        if (state.grid[row][col] !== 1) continue;
        const x = MAZE.ox + col * MAZE.cell;
        const y = MAZE.oy + row * MAZE.cell;
        ctx.fillStyle = CORN_DARK;
        ctx.fillRect(x + 1, y + 1, MAZE.cell - 2, MAZE.cell - 2);
        for (let stalk = 0; stalk < 5; stalk += 1) {
          const sx = x + 6 + cellHash(col, row, stalk * 3 + 1) * (MAZE.cell - 12);
          const lean = (cellHash(col, row, stalk * 3 + 2) - 0.5) * 10;
          const top = y + 4 + cellHash(col, row, stalk * 3 + 3) * 8;
          ctx.strokeStyle = stalk % 2 === 0 ? CORN_MID : CORN_LIGHT;
          ctx.lineWidth = 3;
          ctx.beginPath();
          ctx.moveTo(sx, y + MAZE.cell - 4);
          ctx.quadraticCurveTo(sx + lean * 0.5, y + MAZE.cell / 2, sx + lean, top);
          ctx.stroke();
          ctx.fillStyle = CORN_TIP;
          ctx.beginPath();
          ctx.ellipse(sx + lean, top + 3, 3.5, 7, lean / 12, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    }
  }

  function drawGate(state) {
    const gate = cellCentre(GATE_CELL);
    const unlocked = state.kernels >= KERNELS_NEEDED;
    ctx.save();
    ctx.translate(gate.x, gate.y);
    ctx.fillStyle = unlocked ? '#c9a227' : '#5a4632';
    ctx.fillRect(-20, -20, 40, 40);
    ctx.strokeStyle = unlocked ? '#ffe27a' : '#8b5a2b';
    ctx.lineWidth = 3;
    ctx.strokeRect(-20, -20, 40, 40);
    ctx.beginPath();
    ctx.moveTo(-20, -7);
    ctx.lineTo(20, -7);
    ctx.moveTo(-20, 7);
    ctx.lineTo(20, 7);
    ctx.stroke();
    ctx.fillStyle = unlocked ? '#3a2c10' : '#2c2118';
    ctx.font = 'bold 20px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(unlocked ? 'OPEN' : '🔒', 0, 1);
    if (unlocked) {
      ctx.strokeStyle = 'rgba(255, 226, 122, 0.8)';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 26 + Math.sin(state.time * 3) * 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.restore();
  }

  function drawCorn(corn, time) {
    const bob = Math.sin(time * 2 + corn.phase) * 2;
    ctx.save();
    ctx.translate(corn.x, corn.y + bob);
    ctx.fillStyle = '#f2c14e';
    ctx.beginPath();
    ctx.ellipse(0, 0, 7, 11, 0.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#7fb069';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(-5, -8);
    ctx.lineTo(-9, -14);
    ctx.moveTo(5, -8);
    ctx.lineTo(9, -14);
    ctx.stroke();
    ctx.restore();
  }

  function drawKernel(kernel, time) {
    const pulse = 1 + Math.sin(time * 4) * 0.12;
    ctx.save();
    ctx.translate(kernel.x, kernel.y);
    ctx.scale(pulse, pulse);
    const glow = ctx.createRadialGradient(0, 0, 2, 0, 0, 20);
    glow.addColorStop(0, 'rgba(255, 215, 80, 0.85)');
    glow.addColorStop(1, 'rgba(255, 215, 80, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-20, -20, 40, 40);
    ctx.fillStyle = '#ffd94d';
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(9, 0);
    ctx.lineTo(0, 11);
    ctx.lineTo(-9, 0);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff3b0';
    ctx.beginPath();
    ctx.moveTo(0, -6);
    ctx.lineTo(5, 0);
    ctx.lineTo(0, 6);
    ctx.lineTo(-5, 0);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  }

  function drawTurkey(turkey, invulnerable, time) {
    if (invulnerable > 0 && Math.floor(time * 10) % 2 === 0) return;
    const bob = turkey.moving ? Math.sin(turkey.bob) * 2 : Math.sin(time * 2) * 1;
    ctx.save();
    ctx.translate(turkey.x, turkey.y + bob * 0.4);
    ctx.rotate(turkey.facing);
    // Tail fan behind.
    ctx.fillStyle = '#6b4423';
    for (let feather = -2; feather <= 2; feather += 1) {
      ctx.save();
      ctx.rotate(Math.PI + feather * 0.32);
      ctx.beginPath();
      ctx.ellipse(-16, 0, 12, 4.5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
    // Body.
    ctx.fillStyle = '#8a5a2b';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#a9743c';
    ctx.beginPath();
    ctx.ellipse(2, 0, 10, 8, 0, 0, Math.PI * 2);
    ctx.fill();
    // Head and beak.
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath();
    ctx.arc(14, -2, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#e8a33d';
    ctx.beginPath();
    ctx.moveTo(20, -4);
    ctx.lineTo(28, -1);
    ctx.lineTo(20, 2);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#c0392b';
    ctx.beginPath();
    ctx.arc(17, 4, 2.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(15, -4, 1.6, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawScarecrow(sentry, time) {
    const flashing = sentry.spotting;
    ctx.save();
    ctx.translate(sentry.x, sentry.y);
    // Alarm ring while it has the turkey in sight.
    if (flashing) {
      ctx.strokeStyle = `rgba(255, 60, 60, ${0.5 + Math.sin(time * 10) * 0.3})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 20 + Math.sin(time * 8) * 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ff3c3c';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('!', 0, -24);
    }
    ctx.strokeStyle = '#6b4423';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(0, -16);
    ctx.lineTo(0, 16);
    ctx.moveTo(-13, -4);
    ctx.lineTo(13, -4);
    ctx.stroke();
    // Straw body and hat.
    ctx.fillStyle = flashing ? '#c0392b' : '#b08954';
    ctx.beginPath();
    ctx.moveTo(-9, -6);
    ctx.lineTo(9, -6);
    ctx.lineTo(6, 10);
    ctx.lineTo(-6, 10);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#e8c88a';
    ctx.beginPath();
    ctx.arc(0, -12, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#4a3220';
    ctx.fillRect(-9, -19, 18, 4);
    ctx.fillRect(-4, -26, 8, 8);
    ctx.fillStyle = '#1a1a1a';
    ctx.beginPath();
    ctx.arc(-2.5, -13, 1.4, 0, Math.PI * 2);
    ctx.arc(2.5, -13, 1.4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  function drawFarmer(farmer, time) {
    ctx.save();
    ctx.translate(farmer.x, farmer.y);
    // Lantern glow.
    const glow = ctx.createRadialGradient(0, 0, 8, 0, 0, 86);
    glow.addColorStop(0, 'rgba(255, 200, 100, 0.4)');
    glow.addColorStop(1, 'rgba(255, 200, 100, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(-86, -86, 172, 172);
    ctx.rotate(farmer.facing);
    // Body in blue overalls, straw hat, lantern swinging ahead.
    ctx.fillStyle = '#2e5aa8';
    ctx.beginPath();
    ctx.ellipse(0, 0, 15, 12, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#d9c27a';
    ctx.beginPath();
    ctx.arc(13, 0, 7, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#8a6b2f';
    ctx.beginPath();
    ctx.ellipse(13, 0, 12, 4, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffdf6b';
    ctx.beginPath();
    ctx.arc(24, 6, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#8a6b2f';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(18, 4);
    ctx.lineTo(24, 6);
    ctx.stroke();
    ctx.restore();
    if (farmer.hunting) {
      ctx.fillStyle = '#ff5a3c';
      ctx.font = 'bold 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('THIEF!', farmer.x, farmer.y - 26);
    }
  }

  function drawFireflies(state) {
    for (const fly of state.fireflies) {
      const glow = 0.35 + Math.sin(fly.phase * 2) * 0.3;
      ctx.fillStyle = `rgba(255, 240, 140, ${Math.max(0.05, glow)})`;
      ctx.beginPath();
      ctx.arc(fly.x, fly.y, 2.2, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  function drawHud(state, best) {
    ctx.fillStyle = 'rgba(20, 12, 28, 0.88)';
    ctx.fillRect(0, 0, VIEW.width, MAZE.oy - 8);
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 22px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText('🌽 CORNFIELD MAZE', 16, 28);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 17px sans-serif';
    ctx.fillText(`SCORE ${state.score}`, 268, 28);
    // Golden kernels.
    for (let index = 0; index < KERNELS_NEEDED; index += 1) {
      const x = 430 + index * 26;
      ctx.save();
      ctx.translate(x, 28);
      ctx.fillStyle = index < state.kernels ? '#ffd94d' : 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.moveTo(0, -9);
      ctx.lineTo(7, 0);
      ctx.lineTo(0, 9);
      ctx.lineTo(-7, 0);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`${state.kernels}/${KERNELS_NEEDED}`, 512, 28);
    // Lives as hearts.
    for (let index = 0; index < START_LIVES; index += 1) {
      const x = 590 + index * 26;
      ctx.fillStyle = index < state.lives ? '#ff5a6e' : 'rgba(255, 255, 255, 0.18)';
      ctx.beginPath();
      ctx.arc(x - 4, 25, 6, 0, Math.PI * 2);
      ctx.arc(x + 4, 25, 6, 0, Math.PI * 2);
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(x - 9, 27);
      ctx.lineTo(x, 38);
      ctx.lineTo(x + 9, 27);
      ctx.closePath();
      ctx.fill();
    }
    ctx.fillStyle = '#ffffff';
    ctx.fillText(`DIST ${Math.round(state.distance / 48)}m`, 690, 28);
    ctx.fillStyle = '#ffd94d';
    ctx.fillText(`BEST ${best}`, 810, 28);
  }

  function drawMinimap(state) {
    const scale = 7;
    const width = MAZE.cols * scale;
    const height = MAZE.rows * scale;
    const x0 = VIEW.width - MAZE.ox - width - 8;
    // Bottom-right corner of the field, so the exit gate stays visible.
    const y0 = MAZE.oy + MAZE.rows * MAZE.cell - height - 8;
    ctx.fillStyle = 'rgba(15, 10, 22, 0.8)';
    ctx.fillRect(x0 - 6, y0 - 6, width + 12, height + 12);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.lineWidth = 1;
    ctx.strokeRect(x0 - 6, y0 - 6, width + 12, height + 12);
    for (let row = 0; row < MAZE.rows; row += 1) {
      for (let col = 0; col < MAZE.cols; col += 1) {
        ctx.fillStyle = state.grid[row][col] === 1 ? '#2f6b2a' : '#7a5a38';
        ctx.fillRect(x0 + col * scale, y0 + row * scale, scale - 1, scale - 1);
      }
    }
    for (const kernel of state.kernelSpots) {
      if (kernel.taken) continue;
      ctx.fillStyle = '#ffd94d';
      ctx.fillRect(x0 + kernel.col * scale + 1, y0 + kernel.row * scale + 1, scale - 2, scale - 2);
    }
    const gate = cellCentre(GATE_CELL);
    ctx.fillStyle = state.kernels >= KERNELS_NEEDED ? '#ffe27a' : '#8b5a2b';
    ctx.fillRect(x0 + GATE_CELL.col * scale, y0 + GATE_CELL.row * scale, scale, scale);
    ctx.fillStyle = '#ff5a3c';
    ctx.beginPath();
    ctx.arc(x0 + ((state.farmer.x - MAZE.ox) / MAZE.cell) * scale, y0 + ((state.farmer.y - MAZE.oy) / MAZE.cell) * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(x0 + ((state.turkey.x - MAZE.ox) / MAZE.cell) * scale, y0 + ((state.turkey.y - MAZE.oy) / MAZE.cell) * scale, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 10px sans-serif';
    ctx.textAlign = 'left';
    ctx.fillText('MAP', x0 - 4, y0 - 8);
    void gate;
  }

  function panel(width, height) {
    const x = (VIEW.width - width) / 2;
    const y = (VIEW.height - height) / 2;
    ctx.fillStyle = 'rgba(18, 10, 26, 0.92)';
    ctx.fillRect(x, y, width, height);
    ctx.strokeStyle = '#f2c14e';
    ctx.lineWidth = 3;
    ctx.strokeRect(x, y, width, height);
    return { x, y };
  }

  function drawTitle(state, best) {
    ctx.fillStyle = 'rgba(20, 10, 30, 0.55)';
    ctx.fillRect(0, MAZE.oy - 8, VIEW.width, MAZE.rows * MAZE.cell + 16);
    const box = panel(620, 300);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f2c14e';
    ctx.font = 'bold 44px sans-serif';
    ctx.fillText('🦃 CORNFIELD MAZE', VIEW.width / 2, box.y + 62);
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 19px sans-serif';
    ctx.fillText('The turkey that would not be Thanksgiving dinner.', VIEW.width / 2, box.y + 102);
    ctx.font = '17px sans-serif';
    ctx.fillStyle = '#ffd94d';
    ctx.fillText('Sneak through the corn. Dodge the scarecrows.', VIEW.width / 2, box.y + 138);
    ctx.fillText('Grab 3 golden kernels to unlock the gate —', VIEW.width / 2, box.y + 164);
    ctx.fillText('and do not let the farmer catch you.', VIEW.width / 2, box.y + 190);
    ctx.fillStyle = '#ffffff';
    ctx.font = '15px sans-serif';
    ctx.fillText('Move: WASD / arrows — or click a spot to walk there', VIEW.width / 2, box.y + 224);
    ctx.fillText('P pause · M mute · 3 lives · best score ' + best, VIEW.width / 2, box.y + 248);
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 20px sans-serif';
    const blink = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('▶  PRESS SPACE OR CLICK TO START', VIEW.width / 2, box.y + 282);
    ctx.globalAlpha = 1;
  }

  function drawPaused() {
    ctx.fillStyle = 'rgba(10, 6, 16, 0.6)';
    ctx.fillRect(0, 0, VIEW.width, VIEW.height);
    const box = panel(420, 140);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 30px sans-serif';
    ctx.fillText('PAUSED', VIEW.width / 2, box.y + 58);
    ctx.font = '16px sans-serif';
    ctx.fillText('Press P or Space to keep running.', VIEW.width / 2, box.y + 96);
  }

  function drawOver(state, best) {
    const box = panel(620, 300);
    ctx.textAlign = 'center';
    if (state.escaped) {
      ctx.fillStyle = '#7be382';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText('🦃 ESCAPED!', VIEW.width / 2, box.y + 60);
      ctx.fillStyle = '#ffffff';
      ctx.font = '19px sans-serif';
      ctx.fillText('The turkey slipped through the gate and vanished', VIEW.width / 2, box.y + 100);
      ctx.fillText('into the woods — no Thanksgiving dinner this year!', VIEW.width / 2, box.y + 126);
    } else {
      ctx.fillStyle = '#ff6b5a';
      ctx.font = 'bold 40px sans-serif';
      ctx.fillText('CAUGHT!', VIEW.width / 2, box.y + 60);
      ctx.fillStyle = '#ffffff';
      ctx.font = '19px sans-serif';
      ctx.fillText('The farmer carried the turkey off to the kitchen…', VIEW.width / 2, box.y + 100);
      ctx.fillText('The oven was already warm. Gobble one last time.', VIEW.width / 2, box.y + 126);
    }
    ctx.fillStyle = '#ffd94d';
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(`SCORE ${state.score}   ·   BEST ${best}`, VIEW.width / 2, box.y + 172);
    ctx.fillStyle = '#ffffff';
    ctx.font = '17px sans-serif';
    ctx.fillText(`Kernels ${state.kernels}/${KERNELS_NEEDED}   ·   Distance ${Math.round(state.distance / 48)}m`, VIEW.width / 2, box.y + 204);
    ctx.fillStyle = '#ffe27a';
    ctx.font = 'bold 20px sans-serif';
    const blink = 0.65 + Math.sin(state.time * 4) * 0.35;
    ctx.globalAlpha = blink;
    ctx.fillText('▶  PRESS SPACE OR CLICK TO PLAY AGAIN', VIEW.width / 2, box.y + 252);
    ctx.globalAlpha = 1;
  }

  function drawFooter(state) {
    ctx.fillStyle = 'rgba(20, 12, 28, 0.88)';
    ctx.fillRect(0, VIEW.height - 48, VIEW.width, 48);
    ctx.fillStyle = '#d8c8a8';
    ctx.font = '14px sans-serif';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    const hint = state.kernels >= KERNELS_NEEDED
      ? 'Gate unlocked! Run to the golden gate at the top-right corner of the maze.'
      : `Find ${KERNELS_NEEDED - state.kernels} more golden kernel${KERNELS_NEEDED - state.kernels === 1 ? '' : 's'} to unlock the exit gate.`;
    ctx.fillText(hint, 16, VIEW.height - 24);
    ctx.textAlign = 'right';
    ctx.fillText('WASD / arrows · click to walk · P pause · M mute', VIEW.width - 16, VIEW.height - 24);
    // Transient banners sit just inside the field, clear of the HUD and footer.
    if (state.alarm > 0) {
      ctx.fillStyle = `rgba(200, 30, 30, ${0.75 + Math.sin(state.time * 8) * 0.15})`;
      ctx.fillRect(330, MAZE.oy + 2, 300, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText('⚠ THE FARMER IS COMING! ⚠', 480, MAZE.oy + 16);
    }
    if (state.messageTimer > 0) {
      ctx.fillStyle = '#ffe27a';
      ctx.font = 'bold 16px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(state.message, VIEW.width / 2, VIEW.height - 68);
    }
  }

  function draw(state, screen, best) {
    drawBackground();
    drawMaze(state);
    drawGate(state);
    for (const corn of state.corns) if (!corn.taken) drawCorn(corn, state.time);
    for (const kernel of state.kernelSpots) if (!kernel.taken) drawKernel(kernel, state.time);
    for (const sentry of state.scarecrows) drawScarecrow(sentry, state.time);
    drawFarmer(state.farmer, state.time);
    drawTurkey(state.turkey, state.invulnerable, state.time);
    drawFireflies(state);
    drawHud(state, best);
    if (screen === SCREEN_PLAY || screen === SCREEN_PAUSED) drawMinimap(state);
    drawFooter(state);
    if (screen === SCREEN_TITLE) drawTitle(state, best);
    else if (screen === SCREEN_PAUSED) drawPaused();
    else if (screen === SCREEN_OVER) drawOver(state, best);
  }

  return { draw };
}
