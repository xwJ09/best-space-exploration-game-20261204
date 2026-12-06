// MERIDIAN SALT — world generation.
// Builds one deterministic salt flat from a seed: crack polylines, coloured
// patches, rock fields (slow ground), the six survey sites and base camp.
// The same seed always builds the same world.

import { COLORS, SITES, WORLD_W, WORLD_H } from './config.js';
import { mulberry32, randFloat, randInt } from './random.js';

// Fixed site anchors (fractions of the world) so the map reads the same in
// every run; a small seeded jitter keeps the flat from looking stamped.
const SITE_ANCHORS = [
  { fx: 0.16, fy: 0.2 }, // GLASS CRATER — north-west
  { fx: 0.84, fy: 0.18 }, // ECHO VENT — north-east
  { fx: 0.1, fy: 0.62 }, // RUST DUNES — west
  { fx: 0.9, fy: 0.58 }, // FROST SPIRE — east
  { fx: 0.24, fy: 0.86 }, // OLD BEACON — south-west
  { fx: 0.76, fy: 0.84 }, // HOLLOW MESA — south-east
];

export function buildWorld(seed) {
  const rng = mulberry32(seed);

  // Salt cracks: wandering polylines across the flat.
  const cracks = [];
  for (let i = 0; i < 46; i++) {
    let x = randFloat(rng, 0, WORLD_W);
    let y = randFloat(rng, 0, WORLD_H);
    let angle = rng() * Math.PI * 2;
    const pts = [[x, y]];
    const steps = randInt(rng, 4, 9);
    for (let s = 0; s < steps; s++) {
      angle += randFloat(rng, -0.7, 0.7);
      const len = randFloat(rng, 40, 130);
      x += Math.cos(angle) * len;
      y += Math.sin(angle) * len;
      pts.push([x, y]);
    }
    cracks.push(pts);
  }

  // Coloured patches: rust dunes and frost blooms.
  const patches = [];
  for (let i = 0; i < 26; i++) {
    patches.push({
      x: randFloat(rng, 0, WORLD_W),
      y: randFloat(rng, 0, WORLD_H),
      r: randFloat(rng, 60, 190),
      color: rng() < 0.55 ? COLORS.rustPatch : COLORS.frostPatch,
    });
  }

  // Rock fields: clusters of boulders; driving through them burns fuel fast.
  const rocks = [];
  for (let i = 0; i < 9; i++) {
    const cx = randFloat(rng, 150, WORLD_W - 150);
    const cy = randFloat(rng, 150, WORLD_H - 150);
    const n = randInt(rng, 4, 8);
    for (let j = 0; j < n; j++) {
      rocks.push({
        x: cx + randFloat(rng, -90, 90),
        y: cy + randFloat(rng, -70, 70),
        r: randFloat(rng, 14, 34),
      });
    }
  }

  // Sites: fixed anchors with a small jitter, each carrying its config.
  const sites = SITES.map((def, i) => {
    const a = SITE_ANCHORS[i];
    return {
      ...def,
      x: a.fx * WORLD_W + randFloat(rng, -40, 40),
      y: a.fy * WORLD_H + randFloat(rng, -30, 30),
      r: 58,
      surveyed: false,
      scan: 0, // 0..1 progress while the rover holds E nearby
    };
  });

  // Base camp sits near the south-centre, clear of the two southern sites.
  const base = { x: WORLD_W * 0.5, y: WORLD_H * 0.88 };

  return { seed, cracks, patches, rocks, sites, base };
}

// True when a point is inside any rock (used for the fuel penalty + bump).
export function inRocks(world, x, y) {
  for (const rock of world.rocks) {
    const dx = x - rock.x;
    const dy = y - rock.y;
    if (dx * dx + dy * dy < (rock.r + 14) * (rock.r + 14)) return true;
  }
  return false;
}

// The nearest unsurveyed site within scan range of the rover, or null.
export function siteInRange(world, x, y, range) {
  let best = null;
  let bestD = range * range;
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const dx = x - site.x;
    const dy = y - site.y;
    const d = dx * dx + dy * dy;
    if (d < bestD) {
      bestD = d;
      best = site;
    }
  }
  return best;
}
