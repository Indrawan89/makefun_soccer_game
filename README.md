# Garuda Strikers

[![make.fun](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/Indrawan89/makefun_soccer_game/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/Indrawan89/makefun_soccer_game/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600)

A 5-a-side top-down soccer match in the browser: **MERAH vs BIRU**, two minutes,
one ball, and a crowd that jumps every time the net ripples. Everything is drawn
on canvas and every sound is synthesised with WebAudio — no external assets, no
network.

## How to play

- **WASD / arrow keys** — run. The yellow ring marks the player you control; it
  switches to the red shirt nearest the ball.
- **Space** — shoot at the opponents' goal. **Click on the pitch** — shoot toward
  that spot. **X** — pass to the nearest teammate. **Shift** — sprint (watch the
  green stamina bar under your player; it refills when you stop sprinting).
- **Enter** — kick off. **P** — pause. **R** — play again after full time.

The clock counts down from 2:00. A goal freezes the match for a two-second
celebration — banner, cheering crowd, whistle — then the team that conceded
kicks off again. At 0:00 the long whistle blows and the full-time score is shown.

## Under the hood

- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded RNG (mulberry32) for repeatable scenes
- `game/src/world.js` — match state: players, ball, score, clock, crowd
- `game/src/input.js` — keyboard and mouse
- `game/src/physics.js` — ball roll, bounce, goals, dribbling, shots, passes
- `game/src/ai.js` — teammates holding shape, opponents pressing, keepers
  shadowing the ball along their line
- `game/src/audio.js` — WebAudio kicks, whistles and crowd cheers
- `game/src/render.js` — striped pitch, goals, players, ball, scoreboard, screens
- `game/src/shots.js` — the staged screenshot scenes (`?shot=start|play|end|goal`)
- `game/src/main.js` — boot and the fixed-step game loop

Screenshot scenes are deterministic from `?seed=`: `?shot=start&seed=1` is the
kick-off screen, `?shot=play&seed=1` is mid-match at 1-0 with 01:12 left,
`?shot=goal&seed=1` is a goal celebration, and `?shot=end&seed=1` is full time
at 2-1.

## Hand in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

`main.ts` copies `game/` and `screenshots/` to the output directory and writes
`dossier.json` with the vendored `vendor/makefun-game.ts` library.

## License

MIT — see [LICENSE](LICENSE).
