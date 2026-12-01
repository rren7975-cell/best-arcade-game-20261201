# Starlight Salvage

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/rren7975-cell/best-arcade-game-20261201/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/rren7975-cell/best-arcade-game-20261201/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

Starlight Salvage is a complete arcade game: fly a salvage skiff through a debris field, collect glowing cores to clear each wave, dodge tumbling mines, outrun hunter drones that chase you, and smash hazards with a well-timed dash — dashing through a rock splits it into shards. Chained pickups build a combo multiplier up to x8, near misses pay extra, shield cells absorb one hit, and overdrive doubles your points. Three hulls, escalating waves, a persistent best score, synthesised sound effects and music, and instant restarts. Plain static files under `game/` — no build step, no network — with original art and sound, and four real gameplay screenshots under `screenshots/`.

## Run it

```sh
node serve.ts
```

Then open http://localhost:8080 — WASD / arrows to move, hold the mouse button or drag to steer, SPACE or CLICK to dash (smashing hazards you pass through), P to pause, M to mute, R to restart after game over.

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes `dossier.json` with the vendored make.fun library.

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
