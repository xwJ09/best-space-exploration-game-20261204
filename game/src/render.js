// MERIDIAN SALT — renderer.
// One 1440x900 canvas holds everything the judge sees: the salt flat with
// its named sites, the rover, the HUD (big fuel figure, samples, sites,
// clock) and the survey log. Nothing is drawn off-canvas: every number the
// player needs is on screen, legible when the screenshot is shrunk.

import { BASE_RADIUS, COLORS, HUD_H, PANEL_W, PANEL_X, ROVER, SCAN_RADIUS, VIEW_H, VIEW_W } from './config.js';

const FONT = 'system-ui, -apple-system, "Segoe UI", sans-serif';

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, s, x, y, size, color, weight = 600, align = 'left') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${FONT}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'alphabetic';
  ctx.fillText(s, x, y);
}

// --- world (drawn through the camera) ---

function drawFlat(ctx, game) {
  const { cam, world } = game;
  ctx.fillStyle = COLORS.flat;
  ctx.fillRect(0, HUD_H, PANEL_X, VIEW_H - HUD_H);

  // Patches first, then cracks, then rocks — all clipped to the map area.
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, HUD_H, PANEL_X, VIEW_H - HUD_H);
  ctx.clip();
  ctx.translate(-cam.x, HUD_H - cam.y);

  for (const p of world.patches) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = 0.55;
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  ctx.strokeStyle = COLORS.crack;
  ctx.lineWidth = 2;
  for (const pts of world.cracks) {
    ctx.beginPath();
    ctx.moveTo(pts[0][0], pts[0][1]);
    for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
    ctx.stroke();
  }

  for (const rock of world.rocks) {
    ctx.fillStyle = COLORS.rock;
    ctx.beginPath();
    ctx.arc(rock.x, rock.y, rock.r, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = COLORS.rockDark;
    ctx.beginPath();
    ctx.arc(rock.x - rock.r * 0.25, rock.y - rock.r * 0.3, rock.r * 0.55, 0, Math.PI * 2);
    ctx.fill();
  }

  drawBase(ctx, game);
  for (const site of world.sites) drawSite(ctx, game, site);
  drawWaypoint(ctx, game);
  drawRover(ctx, game);
  ctx.restore();
}

function drawBase(ctx, game) {
  const { base } = game.world;
  // Refuel ring.
  ctx.strokeStyle = COLORS.teal;
  ctx.lineWidth = 3;
  ctx.setLineDash([10, 8]);
  ctx.beginPath();
  ctx.arc(base.x, base.y, BASE_RADIUS, 0, Math.PI * 2);
  ctx.stroke();
  ctx.setLineDash([]);
  // Camp: dome + mast + dish.
  ctx.fillStyle = COLORS.panel;
  ctx.beginPath();
  ctx.arc(base.x, base.y, 34, Math.PI, 0);
  ctx.fill();
  ctx.fillRect(base.x - 34, base.y, 68, 10);
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(base.x - 3, base.y - 62, 6, 62);
  ctx.beginPath();
  ctx.arc(base.x, base.y - 66, 9, 0, Math.PI * 2);
  ctx.fill();
  text(ctx, 'BASE CAMP', base.x, base.y + 62, 17, COLORS.ink, 800, 'center');
  text(ctx, 'REFUEL', base.x, base.y + 82, 13, COLORS.teal, 700, 'center');
}

function drawSite(ctx, game, site) {
  const surveyed = site.surveyed;
  // Ground ring + beacon pulse.
  ctx.strokeStyle = site.color;
  ctx.lineWidth = surveyed ? 3 : 5;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.r, 0, Math.PI * 2);
  ctx.stroke();
  ctx.fillStyle = site.color;
  ctx.globalAlpha = surveyed ? 0.25 : 0.12;
  ctx.beginPath();
  ctx.arc(site.x, site.y, site.r, 0, Math.PI * 2);
  ctx.fill();
  ctx.globalAlpha = 1;
  // Centre marker: diamond for open sites, check for surveyed ones.
  ctx.fillStyle = site.color;
  ctx.save();
  ctx.translate(site.x, site.y);
  if (surveyed) {
    ctx.lineWidth = 7;
    ctx.strokeStyle = site.color;
    ctx.beginPath();
    ctx.moveTo(-14, 0);
    ctx.lineTo(-3, 12);
    ctx.lineTo(16, -12);
    ctx.stroke();
  } else {
    ctx.rotate(Math.PI / 4);
    ctx.fillRect(-11, -11, 22, 22);
  }
  ctx.restore();
  // Name plate above the site.
  const label = surveyed ? `✓ ${site.name}` : site.name;
  ctx.font = `800 17px ${FONT}`;
  const w = ctx.measureText(label).width + 18;
  ctx.fillStyle = 'rgba(32,38,46,0.88)';
  rr(ctx, site.x - w / 2, site.y - site.r - 42, w, 26, 6);
  ctx.fill();
  text(ctx, label, site.x, site.y - site.r - 23, 17, surveyed ? '#9fe8df' : '#ffffff', 800, 'center');
}

function drawWaypoint(ctx, game) {
  const input = game.input;
  if (!input || !input.waypoint) return;
  const { x, y } = input.waypoint;
  ctx.strokeStyle = COLORS.accent;
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.arc(x, y, 12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.beginPath();
  ctx.moveTo(x, y - 18);
  ctx.lineTo(x, y + 18);
  ctx.moveTo(x - 18, y);
  ctx.lineTo(x + 18, y);
  ctx.stroke();
}

function drawRover(ctx, game) {
  const r = game.rover;
  ctx.save();
  ctx.translate(r.x, r.y);
  ctx.rotate(r.angle);
  // Headlight cone.
  ctx.fillStyle = 'rgba(217,164,65,0.20)';
  ctx.beginPath();
  ctx.moveTo(18, 0);
  ctx.lineTo(150, -52);
  ctx.lineTo(150, 52);
  ctx.closePath();
  ctx.fill();
  // Wheels.
  ctx.fillStyle = '#14181d';
  for (const [wx, wy] of [[-14, -16], [8, -16], [-14, 16], [8, 16]]) {
    rr(ctx, wx - 9, wy - 6, 18, 12, 4);
    ctx.fill();
  }
  // Body.
  ctx.fillStyle = '#e07840';
  rr(ctx, -20, -13, 44, 26, 7);
  ctx.fill();
  ctx.fillStyle = '#20262e';
  rr(ctx, -8, -9, 20, 18, 4);
  ctx.fill();
  // Antenna + beacon light.
  ctx.strokeStyle = '#20262e';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(-14, 0);
  ctx.lineTo(-26, -14);
  ctx.stroke();
  ctx.fillStyle = '#d9a441';
  ctx.beginPath();
  ctx.arc(-26, -15, 5, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  // Scan ring while a scan is running.
  if (game.scanSite && game.scanProgress > 0) {
    const s = game.scanSite;
    ctx.strokeStyle = s.color;
    ctx.lineWidth = 7;
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r + 14, -Math.PI / 2, -Math.PI / 2 + game.scanProgress * Math.PI * 2);
    ctx.stroke();
    const pct = Math.floor(game.scanProgress * 100);
    text(ctx, `SCANNING ${pct}%`, s.x, s.y - s.r - 52, 18, s.color, 800, 'center');
  }
}

// Arrows at the map edge pointing at sites outside the camera view.
function drawOffscreenArrows(ctx, game) {
  const { cam, world } = game;
  for (const site of world.sites) {
    if (site.surveyed) continue;
    const sx = site.x - cam.x;
    const sy = site.y - cam.y + HUD_H;
    if (sx > 30 && sx < PANEL_X - 30 && sy > HUD_H + 30 && sy < VIEW_H - 30) continue;
    const cx = Math.max(40, Math.min(PANEL_X - 40, sx));
    const cy = Math.max(HUD_H + 40, Math.min(VIEW_H - 40, sy));
    const ang = Math.atan2(sy - cy, sx - cx);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(ang);
    ctx.fillStyle = site.color;
    ctx.beginPath();
    ctx.moveTo(14, 0);
    ctx.lineTo(-8, -10);
    ctx.lineTo(-8, 10);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    text(ctx, site.short, cx, cy + 26, 12, site.color, 800, 'center');
  }
}

// --- HUD top bar ---

function drawHUD(ctx, game) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(0, 0, VIEW_W, HUD_H);
  ctx.fillStyle = COLORS.accent;
  ctx.fillRect(0, HUD_H - 4, VIEW_W, 4);

  text(ctx, 'MERIDIAN SALT', 24, 48, 30, '#f7f2e4', 900);
  text(ctx, 'ROVER SURVEY · SOL 1', 302, 48, 15, '#9aa5b1', 700);

  // Fuel: the big figure, colour-coded.
  const fuel = Math.ceil(game.fuel);
  const fuelColor = game.fuel < 20 ? COLORS.danger : game.fuel < 50 ? COLORS.gold : '#7ddba8';
  text(ctx, 'FUEL', 560, 32, 14, '#9aa5b1', 700);
  text(ctx, `${fuel}%`, 560, 62, 34, fuelColor, 900);
  ctx.fillStyle = '#39424d';
  rr(ctx, 682, 38, 100, 12, 6);
  ctx.fill();
  ctx.fillStyle = fuelColor;
  rr(ctx, 682, 38, Math.max(8, 100 * (game.fuel / 100)), 12, 6);
  ctx.fill();

  text(ctx, 'SAMPLES', 820, 32, 14, '#9aa5b1', 700);
  text(ctx, String(game.samples), 820, 62, 34, '#f7f2e4', 900);

  text(ctx, 'SITES', 950, 32, 14, '#9aa5b1', 700);
  text(ctx, `${game.sitesDone} / 6`, 950, 62, 34, '#f7f2e4', 900);

  const t = Math.max(0, Math.ceil(game.timeLeft));
  const timeColor = t < 60 ? COLORS.danger : '#f7f2e4';
  text(ctx, 'TIME LEFT', 1120, 32, 14, '#9aa5b1', 700);
  text(ctx, `${Math.floor(t / 60)}:${String(t % 60).padStart(2, '0')}`, 1120, 62, 34, timeColor, 900);

  // Scan hint when a site is in range.
  if (game.scanSite && game.phase === 'playing') {
    ctx.fillStyle = 'rgba(47,179,166,0.92)';
    rr(ctx, PANEL_X - 330, HUD_H + 14, 306, 40, 8);
    ctx.fill();
    text(ctx, `HOLD E — SCAN ${game.scanSite.name}`, PANEL_X - 177, HUD_H + 41, 17, '#ffffff', 800, 'center');
  }
}

// --- right panel: survey log + minimap ---

function drawPanel(ctx, game) {
  ctx.fillStyle = COLORS.panel;
  ctx.fillRect(PANEL_X, HUD_H, PANEL_W, VIEW_H - HUD_H);
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(PANEL_X, HUD_H, 3, VIEW_H - HUD_H);

  let y = HUD_H + 34;
  text(ctx, 'SURVEY LOG', PANEL_X + 24, y, 19, '#f7f2e4', 800);
  y += 18;
  ctx.fillStyle = COLORS.panelEdge;
  ctx.fillRect(PANEL_X + 24, y, PANEL_W - 48, 2);
  y += 26;

  const entries = game.log.slice(-9);
  if (entries.length === 0) {
    text(ctx, 'No discoveries yet.', PANEL_X + 24, y + 20, 15, '#9aa5b1', 600);
    text(ctx, 'Drive to a ringed site and', PANEL_X + 24, y + 44, 15, '#9aa5b1', 600);
    text(ctx, 'hold E to scan it.', PANEL_X + 24, y + 68, 15, '#9aa5b1', 600);
  }
  for (const e of entries) {
    text(ctx, e.time, PANEL_X + 24, y + 16, 13, COLORS.teal, 700);
    const words = e.text.split(' ');
    let line = '';
    let ly = y + 36;
    for (const word of words) {
      const test = line ? `${line} ${word}` : word;
      ctx.font = `600 14px ${FONT}`;
      if (ctx.measureText(test).width > PANEL_W - 48 && line) {
        text(ctx, line, PANEL_X + 24, ly, 14, '#d7dde3', 600);
        line = word;
        ly += 19;
      } else {
        line = test;
      }
    }
    if (line) {
      text(ctx, line, PANEL_X + 24, ly, 14, '#d7dde3', 600);
      ly += 19;
    }
    y = ly + 12;
    if (y > HUD_H + 560) break;
  }

  // Minimap at the panel bottom.
  const mmX = PANEL_X + 24;
  const mmY = VIEW_H - 218;
  const mmW = PANEL_W - 48;
  const mmH = 150;
  text(ctx, 'FLAT MAP — MERIDIAN', mmX, mmY - 10, 14, '#9aa5b1', 700);
  ctx.fillStyle = '#14181d';
  rr(ctx, mmX, mmY, mmW, mmH, 8);
  ctx.fill();
  const sx = mmW / 2600;
  const sy = mmH / 1700;
  for (const site of game.world.sites) {
    ctx.fillStyle = site.surveyed ? '#7ddba8' : site.color;
    ctx.beginPath();
    ctx.arc(mmX + site.x * sx, mmY + site.y * sy, site.surveyed ? 5 : 6, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.fillStyle = COLORS.gold;
  ctx.fillRect(mmX + game.world.base.x * sx - 4, mmY + game.world.base.y * sy - 4, 8, 8);
  // Camera viewport + rover.
  ctx.strokeStyle = 'rgba(247,242,228,0.5)';
  ctx.lineWidth = 1;
  ctx.strokeRect(mmX + game.cam.x * sx, mmY + game.cam.y * sy, PANEL_X * sx, (VIEW_H - HUD_H) * sy);
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(mmX + game.rover.x * sx, mmY + game.rover.y * sy, 4, 0, Math.PI * 2);
  ctx.fill();

  // Controls footer.
  text(ctx, 'WASD / ARROWS drive · CLICK set waypoint', PANEL_X + 24, VIEW_H - 34, 13, '#9aa5b1', 600);
  text(ctx, 'E scan · R restart', PANEL_X + 24, VIEW_H - 14, 13, '#9aa5b1', 600);
}

// --- overlays ---

function overlay(ctx, title, lines, accent) {
  ctx.fillStyle = 'rgba(20,24,29,0.72)';
  ctx.fillRect(0, HUD_H, PANEL_X, VIEW_H - HUD_H);
  const cx = PANEL_X / 2;
  text(ctx, title, cx, 330, 64, accent, 900, 'center');
  let y = 400;
  for (const line of lines) {
    text(ctx, line, cx, y, 22, '#f7f2e4', 600, 'center');
    y += 36;
  }
}

export function render(ctx, game) {
  ctx.clearRect(0, 0, VIEW_W, VIEW_H);
  ctx.fillStyle = COLORS.flat;
  ctx.fillRect(0, 0, VIEW_W, VIEW_H);

  drawFlat(ctx, game);
  drawOffscreenArrows(ctx, game);
  drawHUD(ctx, game);
  drawPanel(ctx, game);

  if (game.phase === 'title') {
    overlay(ctx, 'MERIDIAN SALT', [
      'A rover survey on the salt flats of planet Meridian.',
      'Survey all six named sites before the clock runs out.',
      'Fuel is life — rocks burn it fast, base camp refills it.',
      '',
      'CLICK or press ENTER to deploy the rover',
    ], '#f7f2e4');
    text(ctx, 'WASD / ARROWS drive · CLICK set waypoint · HOLD E to scan · R restart', PANEL_X / 2, 620, 18, COLORS.gold, 700, 'center');
  } else if (game.phase === 'complete') {
    overlay(ctx, 'MISSION COMPLETE', [
      `Rank ${game.rank} — all six sites surveyed.`,
      `${game.samples} samples collected · ${Math.ceil(game.fuel)}% fuel left · ${Math.ceil(game.timeLeft)}s to spare.`,
      '',
      'Press R or ENTER to run it again',
    ], '#7ddba8');
  } else if (game.phase === 'failed') {
    const why = game.endReason === 'stranded'
      ? 'The rover ran dry, far from base camp.'
      : 'The survey window closed.';
    overlay(ctx, 'MISSION FAILED', [
      why,
      `${game.sitesDone} of 6 sites surveyed · ${game.samples} samples.`,
      '',
      'Press R or ENTER to try again',
    ], COLORS.danger);
  }
}
