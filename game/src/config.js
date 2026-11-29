// TURKEY RUN — tuning, palette and spawn tables.
// One clear job: every number the simulation and the renderer share, so a
// balance tweak is one edit here and never a hunt through the game code.

export const STEP = 1 / 60;
export const VIEW_WIDTH = 1280;
export const VIEW_HEIGHT = 720;
export const GROUND_Y = 620;

export const GOAL_DISTANCE_M = 1000;
export const START_LIVES = 3;
export const TURKEY_X = 300;
export const TURKEY_RADIUS = 26;

export const BASE_SPEED = 260; // px/s of world scroll at the start
export const MAX_SPEED = 580; // px/s at full tilt
export const SPEED_PER_100M = 14; // extra px/s per 100 m escaped

export const DANGER_PER_HIT = 26; // farmer closes in this far (0..100) per hit
export const DANGER_DECAY = 2.5; // danger drained per second while clean
export const DANGER_GRACE = 2.0; // seconds after a hit before decay resumes

export const CORN_SCORE = 25;
export const DODGE_SCORE = 5;

export const PALETTE = {
  skyTop: '#f7b733',
  skyMid: '#fcb045',
  skyBot: '#f78d5c',
  sun: '#fff3b0',
  hillFar: '#8a6b3f',
  hillNear: '#6f9e4f',
  ground: '#c98a4b',
  groundDark: '#a96f35',
  fence: '#7a4a21',
  barn: '#a63a2e',
  barnRoof: '#7c2a20',
  turkeyBody: '#8b5a2b',
  turkeyDark: '#6b4423',
  turkeyWing: '#5d3a1e',
  turkeyHead: '#e8b48a',
  turkeyBeak: '#f2a007',
  wattle: '#d7263d',
  tailOuter: '#b0713a',
  tailMid: '#d98e32',
  tailInner: '#8b5a2b',
  farmerShirt: '#3e6fb0',
  farmerOveralls: '#2e4a6b',
  farmerSkin: '#f0c297',
  farmerHat: '#e8d44d',
  ovenBody: '#4a4a55',
  ovenDoor: '#2b2b33',
  ovenFire: '#ff7a1a',
  knifeBlade: '#dfe6ee',
  knifeHandle: '#3a2a1a',
  corn: '#ffd23f',
  cornLeaf: '#4e9b47',
  hay: '#e0b64f',
  leaf1: '#d94f2b',
  leaf2: '#e8a13a',
  leaf3: '#b8542e',
  hudPanel: 'rgba(40, 20, 5, 0.55)',
  hudText: '#fff6e0',
  danger: '#e5382a',
  dangerOk: '#57c84d',
};
