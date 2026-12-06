// MERIDIAN SALT — entry point.
// Wires the canvas, input, game state and renderer together. The URL carries
// two optional parameters: ?seed=N rebuilds the same flat from another seed,
// and ?shot=start|play|scan|end freezes a staged state for screenshots —
// the same code path as play, only the state is preset and the clock stops.

import { VIEW_H, VIEW_W, WORLD_H, WORLD_W } from './config.js';
import { createInput } from './input.js';
import { addLog, clockString, newGame, restart, update } from './game.js';
import { render } from './render.js';
import { ensureAudio } from './audio.js';

const MAP_W = 1020;
const MAP_H = VIEW_H - 76;

const canvas = document.getElementById('game');
canvas.width = VIEW_W;
canvas.height = VIEW_H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || 1;
const shot = params.get('shot') || '';

const input = createInput(canvas);
const game = newGame(seed);
game.input = input;

// First gesture unlocks the synthesized audio.
window.addEventListener('keydown', ensureAudio, { once: false });
window.addEventListener('mousedown', ensureAudio, { once: false });

function centreCameraOnRover() {
  game.cam.x = Math.max(0, Math.min(WORLD_W - MAP_W, game.rover.x - MAP_W / 2));
  game.cam.y = Math.max(0, Math.min(WORLD_H - MAP_H, game.rover.y - MAP_H / 2));
}

function markSurveyed(game, id) {
  const site = game.world.sites.find((s) => s.id === id);
  if (!site || site.surveyed) return;
  site.surveyed = true;
  game.sitesDone += 1;
  game.samples += site.samples;
  addLog(game, `Surveyed ${site.name}: ${site.find} (+${site.samples} samples)`);
}

// Staged states for screenshots. Each one is a legal game state reached by
// playing; the preset only skips the driving.
function applyShot(shot) {
  const world = game.world;
  const byId = (id) => world.sites.find((s) => s.id === id);

  if (shot === 'start') {
    game.phase = 'title';
    game.elapsed = 0;
    addLog(game, 'MISSION BRIEF — survey all six sites, then return to base. Fuel is life.');
    game.rover.x = world.base.x;
    game.rover.y = world.base.y - 150;
    centreCameraOnRover();
    return;
  }

  if (shot === 'play') {
    game.phase = 'playing';
    game.elapsed = 122; // clock reads SOL 1 12:04
    markSurveyed(game, 'glass');
    markSurveyed(game, 'echo');
    markSurveyed(game, 'rust');
    game.fuel = 62;
    game.timeLeft = 178;
    game.samples = 15;
    game.rover.x = byId('frost').x - 190;
    game.rover.y = byId('frost').y + 120;
    game.rover.angle = Math.atan2(byId('frost').y - game.rover.y, byId('frost').x - game.rover.x);
    addLog(game, 'En route to FROST SPIRE — fuel 62%, holding steady.');
    centreCameraOnRover();
    return;
  }

  if (shot === 'scan') {
    game.phase = 'playing';
    game.elapsed = 60; // clock reads SOL 1 10:00
    markSurveyed(game, 'echo');
    markSurveyed(game, 'rust');
    game.fuel = 81;
    game.timeLeft = 240;
    game.samples = 9;
    const glass = byId('glass');
    game.rover.x = glass.x + 70;
    game.rover.y = glass.y + 60;
    game.rover.angle = Math.atan2(glass.y - game.rover.y, glass.x - game.rover.x);
    game.scanSite = glass;
    game.scanProgress = 0.72;
    addLog(game, 'SCANNING GLASS CRATER — hold steady…');
    centreCameraOnRover();
    return;
  }

  if (shot === 'end') {
    game.phase = 'complete';
    game.elapsed = 259; // clock reads SOL 1 16:38
    for (const site of world.sites) markSurveyed(game, site.id);
    game.fuel = 24;
    game.timeLeft = 41;
    game.samples = 31;
    game.rank = 'A';
    game.endReason = 'complete';
    game.rover.x = world.base.x;
    game.rover.y = world.base.y - 150;
    addLog(game, 'MISSION COMPLETE — all six sites surveyed. Rank A.');
    centreCameraOnRover();
    return;
  }
}

if (shot) {
  applyShot(shot);
} else {
  addLog(game, 'MISSION BRIEF — survey all six sites, then return to base. Fuel is life.');
  game.rover.x = game.world.base.x;
  game.rover.y = game.world.base.y - 150;
  centreCameraOnRover();
}

// Main loop. In shot mode the simulation is frozen so the staged frame is
// identical on every render; in play mode the update runs each frame.
// The first frame is painted synchronously so the canvas is never blank
// if a screenshot lands the instant the page loads.
let last = performance.now();
render(ctx, game);
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  if (!shot) update(game, input, dt);
  render(ctx, game);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);

// Keep the canvas fitted to the browser window without changing its pixels.
function fit() {
  const scale = Math.min(window.innerWidth / VIEW_W, window.innerHeight / VIEW_H);
  canvas.style.width = `${Math.floor(VIEW_W * scale)}px`;
  canvas.style.height = `${Math.floor(VIEW_H * scale)}px`;
}
window.addEventListener('resize', fit);
fit();
