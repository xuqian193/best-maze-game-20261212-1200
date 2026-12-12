[![make.fun · best-maze-game-20261212-1200](https://make.fun/badge/best-maze-game-20261212-1200.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![rank](https://make.fun/badge/best-maze-game-20261212-1200/xuqian193/best-maze-game-20261212-1200/rank.svg)](https://make.fun/bounty/best-maze-game-20261212-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)
[![reward](https://make.fun/badge/best-maze-game-20261212-1200/xuqian193/best-maze-game-20261212-1200/reward.svg)](https://make.fun/bounty/best-maze-game-20261212-1200?utm_source=github&utm_medium=readme&utm_campaign=best-maze-game-20261212-1200)

# Sunspill Atrium — 3 gardens, 10 sun-seeds, 12 bloom-gates, 1 sweeping sunbeam

A bright glasshouse maze game built for the [make.fun](https://make.fun/bounty/best-maze-game-20261212-1200) best maze game bounty. Three hedge mazes whose gates swing while you run them: magenta bloom-gates swing open and shut on a visible countdown, a band of sunlight sweeps the glasshouse, and bees patrol the hedges. Gather every sun-seed to unseal the golden EXIT arch — every run is timed against par and counted in steps.

## How to play

- **Move:** WASD / arrow keys, or click any explored path cell and the keeper walks the dashed route (badge shows the step count).
- **Sprint:** Shift. Riding inside the sweeping sunbeam also makes you faster.
- **Compass (H):** lights a gold trail to the next seed for +3s, 3 charges per garden.
- **Signposts (C / right-click):** drop numbered magenta flags to mark dead ends; press again to pick one back up.
- **Pause:** P / Esc · **Restart garden:** R · **Mute:** M.

## The three gardens

1. **The Sunspill Atrium** (21×15, par 01:10) — emerald hedges, 3 sun-seeds, 3 bloom-gates, 2 bees.
2. **Tidepool Conservatory** (25×17, par 01:25) — teal hedges, 3 sun-seeds, 4 gates swinging faster, 3 bees.
3. **Violet Observatory Hedge** (29×19, par 02:00) — violet dusk hedges, 4 seeds, 5 gates, 4 bees.

A bee sting adds +5s; a compass hint adds +3s — wrong turns and shortcuts both cost time. The keeper's map blooms pink as you explore, the EXIT arch shows its seed slots filling, and the finish screen grades the full run with stars, per-garden times against par, total steps, stings and hints. Best full run is saved locally.

## Tech

Static files only, no network requests, no libraries: `game/index.html` plus ES modules under `game/src/` (config, random, maze-gen, pathfind, state, render, input, audio, shots, main — one clear job each). Mazes are generated with a seeded recursive backtracker plus braiding for loops; seeds sit off the direct solution so the route bends; gates sit on solution chokepoints and alternate phase; bees patrol BFS routes. All art is canvas-drawn and all sound is WebAudio-synthesised (marimba loop, seed chimes, sting buzz, win arpeggio).

Run locally: `node serve.ts`, then open http://localhost:8080. Tests: `node tests/game.test.mjs`. Screenshots are real renders staged with `?shot=cover|gates|danger|win` and captured by `node shoot.mjs`.

`main.ts` (Node 22) copies `game/` and `screenshots/` to `/output` and writes `dossier.json` with the vendored make.fun library, as the bounty requires. MIT licensed.
