// Cornfield Maze — shared constants for the whole game.
// A top-down maze escape at dusk: a turkey slips through a cornfield maze,
// dodges scarecrow sentries and the farmer's lantern, gathers three golden
// kernels and slips out through the locked exit gate.
export const VIEW = { width: 960, height: 640 };
export const HUD_HEIGHT = 56;
export const FOOTER_HEIGHT = 48;
export const MAZE = { cols: 19, rows: 11, cell: 48, ox: 24, oy: 64 };
export const STEP = 1 / 60;
export const START_LIVES = 3;
export const KERNELS_NEEDED = 3;
export const CORN_COUNT = 14;
export const SCARECROW_COUNT = 3;
export const TURKEY_SPEED = 150;
export const TURKEY_RADIUS = 14;
export const FARMER_SPEED = 78;
export const FARMER_CHASE_SPEED = 132;
export const SCARECROW_SPEED = 52;
export const SPOT_RADIUS = 118;
export const ALARM_SECONDS = 4;
export const CATCH_RADIUS = 26;
export const RESPAWN_SECONDS = 1.5;
export const SCORE_CORN = 10;
export const SCORE_KERNEL = 50;
export const SCORE_ESCAPE = 500;
export const BEST_KEY = 'cornfield-maze-best';
export const GATE_CELL = { col: 17, row: 1 };
export const START_CELL = { col: 1, row: 9 };
