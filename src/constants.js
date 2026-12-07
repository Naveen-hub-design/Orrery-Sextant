export const LOGICAL_WIDTH = 1280;
export const LOGICAL_HEIGHT = 720;

export const GAME_STATES = Object.freeze({
  MENU: 'MENU',
  LEVEL_SELECT: 'LEVEL_SELECT',
  HOW_TO_PLAY: 'HOW_TO_PLAY',
  SETTINGS: 'SETTINGS',
  PLAYING: 'PLAYING',
  PAUSED: 'PAUSED',
  LEVEL_COMPLETE: 'LEVEL_COMPLETE',
  GAME_OVER: 'GAME_OVER',
  VICTORY: 'VICTORY',
});

export const PALETTE = Object.freeze({
  navyDeep: '#060c1a',
  navyMid: '#0c1830',
  navyLight: '#152748',
  brassBright: '#f5d787',
  brassMid: '#c89b3c',
  brassDark: '#704f18',
  copper: '#b8683c',
  bronze: '#8f6030',
  ivory: '#f4ebd9',
  cyan: '#6ee7e0',
  emerald: '#58e69a',
  amber: '#ffb347',
  danger: '#ff5252',
  voidDark: '#03060d',
});

export const UNSTABLE_TILE_DURATION = 2.0; // Exact 2.000 seconds
export const SEXTANT_TOLERANCE_DEG = 5.5;
