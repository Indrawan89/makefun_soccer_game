# Progress — Garuda Strikers (best-soccer-game-20261207-1600)

## 8 Dec 2026 — build

- Read the kit's RULES.txt, starter layout and `buildDossier` contract; wrote the
  whole game from scratch (no starter code copied, no outside entry read).
- Game: top-down 2D canvas soccer, 5v5 MERAH vs BIRU, 1280x720, 2-minute match,
  striped pitch, penalty boxes, keepers, pressing AI, sprint stamina, dribbling,
  shooting, passing, mouse-aimed shots, GOAL banner + crowd cheer + whistle,
  full-time screen with restart.
- Screenshots staged deterministically via `?shot=start|play|end|goal&seed=1`
  (autopilot plays the real rules forward, then score/clock/ball are set to the
  promised frame); `window.__shot`, `window.__errors` and a hidden `#debug`
  summary make each shot verifiable headless.
- `main.ts` written from scratch (same behaviour as the kit contract: copy
  game/ + screenshots/, write dossier.json via vendored `buildDossier`, full
  refusal report on stderr).
- `vendor/makefun-game.ts` copied from the kit unchanged (sha256 verified).

## Local checks — all passed (8 Dec 2026, ~12:00 WIB)

- Headless Chrome per shot (`?shot=start|play|end|goal&seed=1`): `window.__errors`
  empty on all four, `#debug` state correct (start 0-0 2:00 title; play 1-0 01:12
  ball at the blue box; end 2-1 0:00 full time; goal 1-0 1:36 GOAL banner).
  Plain load (no `?shot=`) also renders the title screen with 0 errors.
- Screenshots visually checked: pitch, both goals, both teams, ball, scoreboard
  and clock all readable. A `tidy()` pass was added to shots.js so simulated
  scenes never stack three shirts on one spot.
- `MAKEFUN_OUTPUT_DIR=out node main.ts` twice (two dirs) + once re-run into the
  same dir: all OK, `diff -r` byte-identical, `out/` holds game/, screenshots/
  (4 JPGs), dossier.json (441,059 B, under the 1.5 MiB cap, all 10 source
  files listed).
- No `http` references in `game/` (grep clean); game/ 72K, screenshots/ 292K,
  11 files in game/ — all inside the gate (993 files / 48 MiB).
