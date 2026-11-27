// Canyon Courier — every number that tunes the game lives here, so the
// flight model, the canyon and the three legs can be balanced in one place.

export const VIEW_W = 1280;
export const VIEW_H = 720;

// The plane sits this far from the left edge; the world scrolls past it.
export const PLANE_SCREEN_X = 380;

// One screen pixel stands for this many feet of altitude and this many
// miles per hour of speed on the HUD.
export const FEET_PER_PX = 2;
export const MPH_PER_PX_S = 0.35;

// Flight model. Speed is the plane's speed along its heading, in px/s.
export const PHYSICS = {
  // Throttle lever travel, per second held.
  throttleRate: 0.9,
  // Pitch rate and limits (radians; positive pitch is nose-up).
  pitchRate: 1.7,
  maxPitch: 0.56,
  // Speed band. Below stallSpeed while nose-up, the wings quit.
  minSpeed: 90,
  maxSpeed: 350,
  stallSpeed: 140,
  // How fast speed chases the throttle's target speed.
  accel: 70,
  // Speed bled per radian-per-second of turning, scaled by speed.
  turnBleed: 30,
  // Sinking while stalled, px/s^2.
  stallSink: 150,
  // Landing window: gentle enough to count as a landing, not a crash.
  landMaxSink: 130,
  landMaxSpeed: 265,
  landMaxPitch: 0.3,
  // A hard hit (impact speed above this) crashes outright.
  crashImpact: 300,
  // Damage of a gentle scrape against rock, with a short grace period after.
  scrapeDamage: 14,
  scrapeGrace: 0.6,
  // Damage of clipping a ring's rim.
  rimDamage: 12,
  // Engine heat: rises above this throttle, cools below it.
  heatThrottle: 0.72,
  heatRise: 34,
  heatCool: 20,
  // Damage per second while the engine is overheated.
  overheatDamage: 6,
  // Fuel burn per second: a base drain plus throttle.
  fuelBase: 0.22,
  fuelThrottle: 1.05,
};

// The three delivery legs. Length is world pixels; the dirt strip sits at
// the end of each one. Wind is the gust strength in px/s (0 = calm).
export const LEGS = [
  {
    name: 'Copperton Mail Run',
    seed: 11,
    length: 9500,
    rings: 8,
    wind: 0,
    channelMin: 360,
    channelMax: 470,
  },
  {
    name: 'Storm Pass',
    seed: 23,
    length: 11500,
    rings: 10,
    wind: 55,
    channelMin: 320,
    channelMax: 430,
  },
  {
    name: 'The Long Cut',
    seed: 47,
    length: 14500,
    rings: 12,
    wind: 80,
    channelMin: 300,
    channelMax: 420,
  },
];

// Scoring.
export const SCORES = {
  ringClean: 150,
  ringGraze: 50,
  legComplete: 500,
  landingSoftMax: 300,
  mailBonus: 25,
};

// The palette: sunbaked ochre mesas under a teal sky, a cream plane with a
// red stripe, golden postal rings. One style for terrain and sky alike.
export const COLORS = {
  skyTop: '#5fa8c4',
  skyMid: '#8fc3d4',
  skyHorizon: '#f2d8a7',
  sun: '#fff3c4',
  sunGlow: 'rgba(255, 236, 170, 0.55)',
  mesaFar: '#c98d5f',
  mesaFarShade: '#b57a4e',
  mesaMid: '#a96b3f',
  mesaMidShade: '#93582f',
  rockTop: '#d9a05f',
  rockMid: '#b4713d',
  rockDeep: '#7d4a24',
  rockDark: '#5d3418',
  sand: '#e0b878',
  sandDark: '#c99a58',
  river: '#5e9db4',
  planeCream: '#f3e6c8',
  planeRed: '#b33327',
  planeDark: '#3a2a1e',
  ringGold: '#f2b705',
  ringRed: '#c0392b',
  hudPanel: 'rgba(24, 18, 12, 0.72)',
  hudCream: '#f6ead0',
  hudAmber: '#ffb347',
  hudGreen: '#7ddb8a',
  hudRed: '#ff6b57',
};
