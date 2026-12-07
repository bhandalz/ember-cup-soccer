[![make.fun · best-soccer-game-20261207-1600](https://make.fun/badge/best-soccer-game-20261207-1600.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![rank](https://make.fun/badge/best-soccer-game-20261207-1600/bhandalz/ember-cup-soccer/rank.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)
[![reward](https://make.fun/badge/best-soccer-game-20261207-1600/bhandalz/ember-cup-soccer/reward.svg)](https://make.fun/bounty/best-soccer-game-20261207-1600?utm_source=github&utm_medium=readme&utm_campaign=best-soccer-game-20261207-1600)

# Ember Cup

An original 7-a-side arcade soccer game, built for the
[make.fun](https://make.fun/bounty/best-soccer-game-20261207-1600)
"Make the best soccer game" bounty. Entry by
[@dodi-pasaribu](https://make.fun) on make.fun.

The Ember Cup final is here: **Ember Vale** (red and amber) host **Cobalt
Reef** (blue) in a full 90-minute match compressed into 150 seconds of real
time. You control one Vale player at a time — control passes automatically to
the teammate nearest the ball — while your AI teammates hold their formation,
press the carrier, and your keeper tracks the ball and parries shots.

## How to play

Serve it locally with `node serve.ts`, then open http://localhost:8080.
No build step, no network requests: plain HTML, CSS and canvas 2D.

- **WASD / Arrow keys** — move
- **Shift (hold)** — sprint (drains the stamina bar under your player; it
  refills when you stop sprinting)
- **Space / J** — pass to the best-placed teammate in your movement direction
- **K / X** — shoot at goal
- **Mouse click** — shoot toward the pointer (an amber aim guide shows while
  you carry the ball)
- **Enter / click** — kick off, and restart after full time
- **P** — pause

Score more than Cobalt Reef before the clock hits 90' and Ember Vale lift the
Cup. Passing, pressing, shooting and stamina all reward shaping a move
instead of just chasing the ball: passes travel with a lead, shots rise and
curve, keepers parry, and a goal brings a celebration and a crowd swell.

## Sound

Every sound is synthesized in code with WebAudio — boot thumps, the referee's
whistle, the goal cheer — no audio files.

## Files

- `game/index.html` — the page; `game/src/` holds one module per job:
  `config.js` (tuning and formations), `input.js` (keyboard and pointer),
  `audio.js` (synthesized sounds), `ball.js` (ball physics), `players.js`
  (movement and stamina), `ai.js` (teammates, pressing, keepers, autopilot),
  `render.js` (canvas drawing), `shots.js` (screenshot staging) and
  `main.js` (the match loop).
- `screenshots/` — four real renders of the game's own code: kick-off, open
  play, a goal celebration and full time.
- `main.ts` — hands the game in with `buildDossier` from
  `vendor/makefun-game.ts` (the kit's copy, unchanged).
