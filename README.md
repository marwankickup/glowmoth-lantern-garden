# Glowmoth — Lantern Garden

[![best-arcade-game-20261201-2000](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![rank](https://make.fun/badge/best-arcade-game-20261201-2000/marwankickup/glowmoth-lantern-garden/rank.svg)](https://make.fun/c/best-arcade-game-20261201-2000)
[![reward](https://make.fun/badge/best-arcade-game-20261201-2000/marwankickup/glowmoth-lantern-garden/reward.svg)](https://make.fun/c/best-arcade-game-20261201-2000)

An original arcade game for the [best-arcade-game-20261201-2000](https://make.fun/c/best-arcade-game-20261201-2000) competition on make.fun.

You are a glowmoth in a dark lantern garden. Gather pollen lights to feed your
glow, chain pickups into combos, and dodge the thorn-bats that hunt the light.
Dash straight through a bat to banish it — risky, but it pays.

## How to play

- **Move:** WASD / arrow keys, or move the mouse — the moth follows it.
- **Dash:** Space or click. A short burst of speed; dashing through a bat
  banishes it for +25 points. Dash takes a moment to recharge.
- **Score:** pollen orbs are worth 10 points each; pick them up quickly in a
  row to raise the combo multiplier (up to x5).
- **Lives:** you carry 3 lanterns. A bat's touch costs one lantern.
- **Waves:** every 20 seconds the wave rises — bats come faster and more often.
- **Restart:** press R on the game-over screen to fly again, instantly.

## Play it

Serve `game/` with any static server and open `game/index.html` in a desktop
browser (no network needed, everything is local):

```sh
node serve.ts
# then open http://localhost:8080
```

## Layout

- `game/` — the playable game, plain static files (`index.html` + `src/` modules)
- `game/src/config.js` — every tuning number and colour
- `game/src/random.js` — seeded random numbers
- `game/src/input.js` — keyboard and mouse input
- `game/src/audio.js` — procedural WebAudio sounds
- `game/src/world.js` — rules: spawning, movement, collisions, scoring, waves
- `game/src/render.js` — canvas drawing: moth, bats, orbs, HUD and screens
- `game/src/shots.js` — staged screenshot scenes (`?shot=start|play|wave|end`)
- `game/src/main.js` — boot and the game loop
- `screenshots/` — 4 screenshots of the game itself (cover first)
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged
