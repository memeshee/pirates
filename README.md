# The Cinder Reaches

[![make.fun · best-pirate-game-20261130-1000](https://make.fun/badge/best-pirate-game-20261130-1000.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![rank](https://make.fun/badge/best-pirate-game-20261130-1000/memeshee/pirates/rank.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)
[![reward](https://make.fun/badge/best-pirate-game-20261130-1000/memeshee/pirates/reward.svg)](https://make.fun/bounty/best-pirate-game-20261130-1000?utm_source=github&utm_medium=readme&utm_campaign=best-pirate-game-20261130-1000)

A pirate game on a charted sea: sail the Cinder Reaches, work the wind, keep a crew and a cargo,
and bring the privateer *Sea Warden* to action with your broadside. One browser tab, plain static
files, no network request of any kind.

## Play

Open `game/index.html` from a local static server (ES modules do not load from `file://`):

```sh
python3 -m http.server 8080
# then open http://localhost:8080/game/index.html
```

**A D** helm · **W S** sail · **Q E** port/starboard broadside · **F** dock at a harbour ·
**M** chart · **R** a new voyage.

The wind rose in the corner tells you where the wind blows; a ship answers her helm in proportion
to the water flowing past her, so bear away before you try to come about. Close to within the
dashed golden arc and fire the broadside that bears — the closer the target to the beam, the more
iron lands. Sink the Sea Warden to take the prize; lose your hull and the voyage ends.

## The chart

- `game/index.html` — canvas, HUD chrome and the stylesheet.
- `game/src/chart.js` — the fixed geometry: coastlines, shoals, marks, ports, the wind.
- `game/src/ships.js` — the ship model, wind-driven sailing, the privateer's pursuit, broadsides.
- `game/src/render.js` — every painting function: sea, chart ink, ships, arcs, smoke.
- `game/src/main.js` — the loop, the helm, the scenes and the little story of a prize taken.
- `main.ts` — the entrypoint the grader runs: copies `game/` and `screenshots/` to `/output` and
  writes `dossier.json` with the vendored library under `vendor/`.

`?scene=cover`, `?scene=battle`, `?scene=harbour` and `?scene=victory` set the fixed scenes the
screenshots were taken from.

## Licence

MIT — see `LICENSE`.
