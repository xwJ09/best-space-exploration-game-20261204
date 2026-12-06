// MERIDIAN SALT — game state and update loop.
// Phases: title -> playing -> complete / failed. The rover drives a salt
// flat, scans six named sites, and minds its fuel: run dry away from base
// camp and the mission ends stranded. Everything here is deterministic
// given a seed; the shot presets in main.js only set state, never rules.

import { BASE_RADIUS, COLORS, MISSION_TIME, PANEL_X, PANEL_W, ROVER, SCAN_RADIUS, SCAN_TIME, VIEW_H, VIEW_W, WORLD_H, WORLD_W, HUD_H } from './config.js';
import { buildWorld, inRocks, siteInRange } from './world.js';
import { driveVector } from './input.js';
import { discoveryChime, lowFuelWarn, missionFanfare, scanTick } from './audio.js';

const MAP_W = PANEL_X; // map area width on screen
const MAP_H = VIEW_H - HUD_H; // map area height on screen

export function newGame(seed = 1) {
  const world = buildWorld(seed);
  return {
    seed,
    world,
    phase: 'title', // title | playing | complete | failed
    rover: { x: world.base.x, y: world.base.y - 150, vx: 0, vy: 0, angle: -Math.PI / 2 },
    fuel: ROVER.fuelMax,
    samples: 0,
    sitesDone: 0,
    timeLeft: MISSION_TIME,
    elapsed: 0, // mission seconds elapsed (drives the SOL clock)
    log: [],
    scanSite: null,
    scanProgress: 0,
    cam: { x: 0, y: 0 },
    endReason: '',
    rank: '',
    warnedLow: false,
    tickAcc: 0,
  };
}

// SOL clock: the mission starts SOL 1 08:00; each real second is 2 game-min.
export function clockString(game) {
  const mins = Math.floor(game.elapsed * 2);
  const hh = 8 + Math.floor(mins / 60);
  const mm = mins % 60;
  return `SOL 1 ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

export function addLog(game, text) {
  game.log.push({ time: clockString(game), text });
}

function rankFor(game) {
  if (game.sitesDone < 4) return 'C';
  if (game.sitesDone < 6) return 'B';
  return game.timeLeft >= 60 ? 'S' : 'A';
}

function finish(game, reason) {
  game.phase = reason === 'complete' ? 'complete' : 'failed';
  game.endReason = reason;
  game.rank = rankFor(game);
  if (game.phase === 'complete') {
    missionFanfare();
    addLog(game, `MISSION COMPLETE — all six sites surveyed. Rank ${game.rank}.`);
  } else if (reason === 'stranded') {
    addLog(game, 'ROVER STRANDED — fuel empty, far from base camp.');
  } else {
    addLog(game, 'MISSION CLOCK EXPIRED — the survey window closed.');
  }
}

export function restart(game) {
  const fresh = newGame(game.seed);
  Object.assign(game, fresh);
  addLog(game, 'MISSION BRIEF — survey all six sites, then return to base. Fuel is life.');
}

export function update(game, input, dt) {
  if (dt > 0.05) dt = 0.05; // clamp tab-switch jumps

  if (game.phase === 'title') {
    if (input.pressedEnter || input.clicked) {
      game.phase = 'playing';
      addLog(game, 'ROVER DEPLOYED from base camp. Fuel 100%.');
    }
    input.pressedEnter = false;
    input.pressedR = false;
    input.clicked = false;
    return;
  }

  if (game.phase === 'complete' || game.phase === 'failed') {
    if (input.pressedR || input.pressedEnter || input.clicked) restart(game);
    input.pressedEnter = false;
    input.pressedR = false;
    input.clicked = false;
    return;
  }

  // --- playing ---
  game.elapsed += dt;
  game.timeLeft -= dt;
  const rover = game.rover;
  const world = game.world;

  // Mouse click on the map sets a waypoint (clicks on the panel/HUD ignored).
  if (input.clicked && input.clickX !== undefined && input.clickX < PANEL_X && input.clickY > HUD_H) {
    input.waypoint = {
      x: game.cam.x + input.clickX,
      y: game.cam.y + (input.clickY - HUD_H),
    };
  }
  input.clicked = false;

  // Drive: keys win over the waypoint.
  let drive = driveVector(input);
  if (!drive && input.waypoint) {
    const dx = input.waypoint.x - rover.x;
    const dy = input.waypoint.y - rover.y;
    const d = Math.hypot(dx, dy);
    if (d < 24) input.waypoint = null;
    else drive = { x: dx / d, y: dy / d };
  }
  if (drive) {
    rover.vx += drive.x * ROVER.accel * dt;
    rover.vy += drive.y * ROVER.accel * dt;
    rover.angle = Math.atan2(drive.y, drive.x);
  }
  // Friction + speed cap.
  const damp = Math.exp(-ROVER.friction * dt);
  rover.vx *= damp;
  rover.vy *= damp;
  const speed = Math.hypot(rover.vx, rover.vy);
  if (speed > ROVER.maxSpeed) {
    rover.vx = (rover.vx / speed) * ROVER.maxSpeed;
    rover.vy = (rover.vy / speed) * ROVER.maxSpeed;
  }
  // Integrate; rocks block movement (slide along by reverting the step).
  const nx = rover.x + rover.vx * dt;
  const ny = rover.y + rover.vy * dt;
  if (!inRocks(world, nx, rover.y)) rover.x = nx;
  else rover.vx *= 0.4;
  if (!inRocks(world, rover.x, ny)) rover.y = ny;
  else rover.vy *= 0.4;
  rover.x = Math.max(ROVER.radius, Math.min(WORLD_W - ROVER.radius, rover.x));
  rover.y = Math.max(ROVER.radius, Math.min(WORLD_H - ROVER.radius, rover.y));

  // Fuel: driving burns it, rocks burn it faster, base camp refills it.
  const atBase = Math.hypot(rover.x - world.base.x, rover.y - world.base.y) < BASE_RADIUS;
  const moving = Math.hypot(rover.vx, rover.vy) > 12;
  if (atBase && game.fuel < ROVER.fuelMax) {
    game.fuel = Math.min(ROVER.fuelMax, game.fuel + ROVER.refuelRate * dt);
    if (game.fuel >= ROVER.fuelMax) addLog(game, 'Tanks full at base camp.');
  } else if (moving) {
    game.fuel -= (inRocks(world, rover.x, rover.y) ? ROVER.fuelRock : ROVER.fuelDrive) * dt;
  } else {
    game.fuel -= ROVER.fuelIdle * dt;
  }
  game.fuel = Math.max(0, game.fuel);
  if (game.fuel < 20 && !game.warnedLow) {
    game.warnedLow = true;
    lowFuelWarn();
    addLog(game, 'WARNING — fuel below 20%. Return to base camp.');
  }
  if (game.fuel >= 25) game.warnedLow = false;
  if (game.fuel <= 0 && !atBase) {
    finish(game, 'stranded');
    return;
  }

  // Scanning: hold E / Space near an unsurveyed site.
  const near = siteInRange(world, rover.x, rover.y, SCAN_RADIUS);
  game.scanSite = near;
  if (near && input.keys.has('scan')) {
    game.scanProgress += dt / SCAN_TIME;
    game.tickAcc += dt;
    if (game.tickAcc > 0.25) {
      game.tickAcc = 0;
      scanTick();
    }
    if (game.scanProgress >= 1) {
      near.surveyed = true;
      near.scan = 0;
      game.scanProgress = 0;
      game.sitesDone += 1;
      game.samples += near.samples;
      discoveryChime();
      addLog(game, `Surveyed ${near.name}: ${near.find} (+${near.samples} samples)`);
      if (game.sitesDone >= world.sites.length) {
        finish(game, 'complete');
        return;
      }
    }
  } else {
    game.scanProgress = Math.max(0, game.scanProgress - dt * 2);
  }

  if (game.timeLeft <= 0) {
    game.timeLeft = 0;
    finish(game, 'timeout');
    return;
  }

  // Camera follows the rover, clamped to the world.
  const tx = Math.max(0, Math.min(WORLD_W - MAP_W, rover.x - MAP_W / 2));
  const ty = Math.max(0, Math.min(WORLD_H - MAP_H, rover.y - MAP_H / 2));
  game.cam.x += (tx - game.cam.x) * Math.min(1, dt * 6);
  game.cam.y += (ty - game.cam.y) * Math.min(1, dt * 6);

  input.pressedEnter = false;
  input.pressedR = false;
}

// Screen-space helpers the renderer uses.
export function mapArea() {
  return { x: 0, y: HUD_H, w: MAP_W, h: MAP_H };
}

export { COLORS, PANEL_X, PANEL_W, VIEW_W, VIEW_H, HUD_H };
