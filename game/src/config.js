// MERIDIAN SALT — configuration.
// A rover survey game on the salt flats of planet Meridian. All tuning lives
// here so the balance (fuel, scan time, mission clock) can be read at a glance.

export const VIEW_W = 1440;
export const VIEW_H = 900;

export const WORLD_W = 2600;
export const WORLD_H = 1700;

// Right-hand panel (survey log + minimap) and top HUD bar, in screen pixels.
export const PANEL_X = 1020;
export const PANEL_W = VIEW_W - PANEL_X;
export const HUD_H = 76;

export const MISSION_TIME = 300; // seconds on the mission clock
export const SCAN_TIME = 2.5; // seconds of holding E to survey a site
export const SCAN_RADIUS = 130; // px from a site centre to start a scan
export const BASE_RADIUS = 120; // px around base camp that refuels the rover

// Rover physics + fuel. Fuel drains faster off the pale flats (rock fields).
export const ROVER = {
  accel: 620, // px/s^2
  maxSpeed: 300, // px/s
  friction: 2.6, // 1/s damping when no input
  radius: 18,
  fuelMax: 100,
  fuelDrive: 1.05, // per second at full throttle
  fuelIdle: 0.12, // per second standing still
  fuelRock: 1.9, // per second driving through rock fields
  refuelRate: 9, // per second inside base camp
};

// The six survey sites. Positions are fixed by the seeded world generator;
// names, colours and discoveries are the game's own fiction.
export const SITES = [
  { id: 'glass', name: 'GLASS CRATER', short: 'GLASS', color: '#2fb3a6', samples: 6, find: 'Quartz Bloom — glass flowers drinking the morning frost' },
  { id: 'echo', name: 'ECHO VENT', short: 'ECHO', color: '#e07840', samples: 5, find: 'Humming vent — warm gas sings a three-note chord' },
  { id: 'rust', name: 'RUST DUNES', short: 'RUST', color: '#c25b4a', samples: 4, find: 'Iron dunes — rust grains line up like compass needles' },
  { id: 'frost', name: 'FROST SPIRE', short: 'FROST', color: '#7fa8d9', samples: 5, find: 'Frost spire — a frozen geyser, still ticking cold' },
  { id: 'beacon', name: 'OLD BEACON', short: 'BEACON', color: '#d9a441', samples: 6, find: 'Old beacon — a dead surveyor probe, its log intact' },
  { id: 'hollow', name: 'HOLLOW MESA', short: 'HOLLOW', color: '#8a6fd9', samples: 5, find: 'Hollow mesa — the rock is a shell; something nested here' },
];

// Palette: a bright salt flat, not another dark starfield. The map reads at
// thumbnail size because the ground is pale and the rover/HUD are dark.
export const COLORS = {
  flat: '#ece4d0',
  flatDark: '#e0d5b8',
  crack: '#c9bb96',
  rock: '#b09a72',
  rockDark: '#8d7a58',
  rustPatch: '#d8b48f',
  frostPatch: '#cfdcea',
  panel: '#20262e',
  panelEdge: '#39424d',
  ink: '#20262e',
  paper: '#f7f2e4',
  accent: '#e07840',
  teal: '#2fb3a6',
  gold: '#d9a441',
  danger: '#c23b2e',
};
