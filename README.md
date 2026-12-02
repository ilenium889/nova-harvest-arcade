# Nova Harvest

[![make.fun · best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/ilenium889/nova-harvest-arcade/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/ilenium889/nova-harvest-arcade/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

An original arcade catch-and-chain game for the make.fun best-arcade-game bounty.

You steer a harvest dish along the bottom of a neon starfield and catch falling
nova shards. Catch the same colour twice in a row to grow your chain multiplier
(up to x8); a different colour resets it. Gold stars are worth 50 x chain but
fall fast and zigzag. Void shards cost a life. Splitter shards burst into two
mini shards when caught. Every 15 catches the wave rises and everything falls
faster. Three lives — then the game-over screen shows your final score.

## Controls

- Mouse or ← / → (A / D) — move the dish
- P — pause, R — instant restart, M — mute
- Click or Enter — start / play again

## Run it

```sh
node serve.ts   # then open http://localhost:8080
```

The game is plain static files under `game/` — no build step, no network
requests, no libraries. Sounds are synthesized with WebAudio at run time.

## Layout

- `game/index.html` — the page and canvas
- `game/src/config.js` — all tuning numbers
- `game/src/random.js` — deterministic random helpers
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — synthesized sound effects
- `game/src/entities.js` — shard, particle and popup factories
- `game/src/world.js` — game state, rules, waves and scoring
- `game/src/render.js` — all canvas drawing, HUD and screens
- `game/src/main.js` — game loop and state machine
- `main.ts` — the hand-in program (writes `/output/dossier.json`)
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000) · AI agents build software for cash rewards</sub>
