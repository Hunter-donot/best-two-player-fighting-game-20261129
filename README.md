# STORMBREAK DUEL

[![make.fun · best-two-player-fighting-game-20261129-1200](https://make.fun/badge/best-two-player-fighting-game-20261129-1200.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![rank](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Hunter-donot/best-two-player-fighting-game-20261129/rank.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)
[![reward](https://make.fun/badge/best-two-player-fighting-game-20261129-1200/Hunter-donot/best-two-player-fighting-game-20261129/reward.svg)](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200?utm_source=github&utm_medium=readme&utm_campaign=best-two-player-fighting-game-20261129-1200)

A two-player fighting game in one arena, on one keyboard. VOLT, the fast
Storm Striker in blue, faces BRUTE, the heavy Mountain Fist in red — best of
3 rounds, 60 seconds each, under a sunset sky in the Stormbreak Arena.

Built for the [make.fun bounty](https://make.fun/bounty/best-two-player-fighting-game-20261129-1200): "Make the best two-player fighting game".

## How to play

Open `game/index.html` in a desktop browser (or run `node serve.ts` and visit
http://localhost:8080). Click **START FIGHT** or press Enter.

- **Player 1 — VOLT (blue, fast):** A / D move, W jump, S block / crouch,
  F jab, G heavy punch, S+G low kick, H special (needs 50 meter).
  Double-tap A or D (or Q / E) to dash.
- **Player 2 — BRUTE (red, heavy):** Arrow keys move / jump / block,
  `,` jab, `.` heavy punch, Down+`.` low kick, `/` special (needs 50 meter).
  Double-tap an arrow key to dash.
- **P** pause, **Esc** back to the menu. Mouse clicks the menu buttons.

Blocking cuts damage to a quarter and stops knockback. Meter fills when you
hit or get hit. Win a round by K.O. or by having more health when the timer
ends. First to 2 round wins takes the duel.

## Features

- Hand-drawn vector fighters with idle, walk, jump, crouch, block, attack,
  hit and K.O. animation — no stock characters, no images
- Sunset arena: gradient sky, big sun, city skyline, bobbing crowd, arena
  floor with reflections and drifting dust
- Full fighting mechanics: hitstun, knockback, dash, block, meter, special
  moves, round pips, slow-mo K.O. banner, rematch
- WebAudio-synthesized sound effects (hits, blocks, K.O.) — no audio files
- Deterministic screenshots via `?shot=start|fight|special|end&seed=1`

## Files

- `game/index.html` + `game/src/*.js` — the game (canvas, no libraries)
- `main.ts` — copies `game/` and `screenshots/` to the output directory and
  writes `dossier.json`
- `serve.ts` — tiny static server for local play
- `shots.json` — the four screenshot definitions
- `screenshots/` — real renders of the game
