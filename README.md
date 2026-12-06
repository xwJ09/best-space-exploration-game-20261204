# MERIDIAN SALT — Rover Survey on the Salt Flats

[![make.fun](https://make.fun/badge/best-space-exploration-game-20261204-1200.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![rank](https://make.fun/badge/best-space-exploration-game-20261204-1200/xwJ09/best-space-exploration-game-20261204/rank.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
[![reward](https://make.fun/badge/best-space-exploration-game-20261204-1200/xwJ09/best-space-exploration-game-20261204/reward.svg)](https://make.fun/bounty/best-space-exploration-game-20261204-1200)

A complete, original space exploration game for the
[best-space-exploration-game-20261204-1200](https://make.fun/bounty/best-space-exploration-game-20261204-1200)
bounty on make.fun. No libraries, no network requests — plain static files
under `game/`, playable in any desktop browser.

## The game

You drive a survey rover across the salt flats of planet Meridian. Six named
sites are worth reaching — GLASS CRATER, ECHO VENT, RUST DUNES, FROST
SPIRE, OLD BEACON and HOLLOW MESA — each hiding a named discovery and a
handful of samples. Hold **E** near a site to scan it; the discovery lands
in the survey log on the right, next to a live flat map.

The twist is fuel: driving burns it, rock fields burn it twice as fast, and
only base camp refills it. Plan a route that surveys all six sites and gets
home before the 5-minute mission clock runs out — run dry away from base
and the rover is stranded.

- **Drive:** WASD / arrow keys, or click the map to set a waypoint
- **Scan:** hold E (or Space) inside a site's ring
- **Restart:** R or Enter
- **Win:** survey all six sites — ranked S / A / B / C on samples and time
- **Lose:** fuel empty away from base, or the clock expires

Everything on screen is drawn for the screenshots: a bright salt flat (not
another dark starfield), a big fuel figure, samples, sites surveyed, the
mission clock, a survey log with named discoveries, and a minimap.

## Play it

```sh
node serve.ts   # serves game/ on http://localhost:8080
```

Or open `game/index.html` through any static server. `?seed=N` rebuilds
the same flat from another seed; `?shot=start|play|scan|end` freezes a
staged state (used for the screenshots).

## Files

- `main.ts` — the entry program: copies `game/` + `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library
- `vendor/makefun-game.ts` — the kit's library, unchanged
- `game/` — the game: `index.html` + `src/` (config, world, input, game,
  render, audio, main). All original code, no libraries.
- `screenshots/` — 4 real renders of the game's own code (1440×900)

## License

MIT — see [LICENSE](LICENSE).
