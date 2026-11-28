// Gobble Getaway — tuning numbers and the autumn palette, all in one place.
// The playfield is a fixed 1280x720 logical area; the renderer scales it to the
// window, so no rule below depends on the screen size.
export const FIELD = { width: 1280, height: 720, groundY: 620 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Distance in metres the turkey must cover to escape the farm for good. */
export const ESCAPE_DISTANCE = 1500;

/** Stages of the escape, by distance covered. The farm gives way to the barn, then the kitchen. */
export const STAGES = [
  { name: 'Farmyard', until: 400, speed: 300, spawn: 0.95 },
  { name: 'Barn', until: 900, speed: 360, spawn: 0.85 },
  { name: 'Kitchen', until: ESCAPE_DISTANCE, speed: 430, spawn: 0.72 },
];

export const PLAYER = {
  x: 260,
  width: 56,
  height: 64,
  crouchHeight: 38,
  jumpVelocity: 1000,
  gravity: 2200,
  dashTime: 0.45,
  dashCooldown: 2.2,
  invulnerable: 1.6,
};

export const LIVES = 3;

/** How far the farmer starts behind the turkey (0 = caught, 100 = far behind). */
export const FARMER = { startGap: 70, maxGap: 100, drift: 1.6, hideGain: 26, dashGain: 5 };

export const HAZARD = {
  fence: { width: 46, height: 52, gapCost: 10 },
  oven: { width: 64, height: 72, gapCost: 22 },
  knife: { width: 30, height: 54, gapCost: 14 },
  fallingKnife: { width: 26, height: 58, fallSpeed: 520, gapCost: 14 },
};

export const CORN = { size: 26, points: 10, gapGain: 2 };
export const FEATHER = { size: 22, points: 25, gapGain: 4 };
export const HAY = { width: 96, height: 64 };

/** How many entities can exist at once; the pool is allocated once, at boot. */
export const POOL_SIZE = 72;

export const PALETTE = {
  backdrop: '#2b1a12',
  skyFarm: ['#f7b267', '#f4845f'],
  skyBarn: ['#e07a5f', '#8d4b3a'],
  skyKitchen: ['#5b3a4e', '#2e2233'],
  sun: '#ffd166',
  hill: '#7a4a21',
  hillFar: '#a2672e',
  ground: '#6b4423',
  groundTop: '#8a5a2b',
  barnWood: '#7c3f21',
  barnRoof: '#a33b2e',
  kitchenWall: '#4a3040',
  player: '#8a5230',
  tail: ['#b5541e', '#d2691e', '#e8a33c', '#c96f2e', '#f2c94c'],
  head: '#e8dcc8',
  beak: '#f2a541',
  wattle: '#e5534b',
  farmerHat: '#5b3a1e',
  farmerShirt: '#3f6fb5',
  farmerSkin: '#e8b98a',
  oven: '#3a3f4a',
  ovenFire: '#ff7b2f',
  knife: '#d7dce3',
  handle: '#7a4a26',
  corn: '#f2c94c',
  feather: '#fff3d6',
  hay: '#e0a83c',
  pumpkin: '#e07830',
  leaf: ['#e07830', '#f2c94c', '#b5541e'],
  panel: '#241610',
  panelEdge: '#e8a33c',
  text: '#fff6e5',
  muted: '#e8c9a0',
  danger: '#ff5a4e',
  good: '#7ed957',
};

export const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'gobble-getaway.best';
