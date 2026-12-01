# BREAKSHIFT — Punch Enemies Into Each Other

[![Competition](https://make.fun/badge/best-arcade-game-20261201-2000.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Rank](https://make.fun/badge/best-arcade-game-20261201-2000/masadawasesa-cloud/breakshift/rank.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)
[![Reward](https://make.fun/badge/best-arcade-game-20261201-2000/masadawasesa-cloud/breakshift/reward.svg)](https://make.fun/bounty/best-arcade-game-20261201-2000?utm_source=github&utm_medium=readme&utm_campaign=best-arcade-game-20261201-2000)

**CLOCK OUT. HIT BACK.**

You are **BOLT-07**, a demolition robot with one huge hydraulic fist, working
the last shift in Furnace Nine — a single-screen factory arena. The other
machines have stopped taking orders. There is one rule on this floor:

**Punch enemies into other enemies.**

A punched machine becomes the projectile: it flies, spins, bounces off the
cyan rebound plates, and smashes whatever it hits. Chains multiply your
score. Six waves, four enemy types, one boss.

## The shift

- **Runner** — locks on, flashes its lane, charges. Sidestep it, then punch
  it while it catches its breath.
- **Gunner** — keeps its distance; the barrel flash is your warning before a
  three-round burst. Keep moving.
- **Bulwark** — a walking shield. Frontal punches clang off it. Flank it, or
  hit it with a thrown co-worker.
- **Volatile** — one punch starts its fuse: blinking faster, blast ring
  showing. Throw it into a crowd, then be somewhere else.
- **THE FOREMAN** (wave 6) — a mobile press. Its core is locked: break both
  side pods with *thrown* enemies, then punch the exposed core three times
  while its clamps slam the floor.

Clean waves pay a +250 bonus. Three lives. Every hit you take drops your
chain multiplier — the score itself is never wiped.

## Controls

- **WASD** — move
- **Mouse** — aim
- **Click** — punch (three readable phases: windup, strike, recover)
- **Space** — dash (escape only)
- **Esc** — pause · **R** — restart · **M** — mute
- **V** — camera shake: full / low / off · **F** — reduced flash

## Run it

The game is plain static files under `game/` — no libraries, no network,
everything drawn and sounded by code (Canvas 2D + WebAudio synth).

```sh
node serve.ts   # then open http://localhost:8080
```

Or run the entry program, which copies `game/` and `screenshots/` to the
output directory and writes the dossier:

```sh
MAKEFUN_OUTPUT_DIR=out node main.ts
```

## Layout

- `game/src/world.js` — the simulation: punch, throw physics, chains,
  enemies, waves, the boss.
- `game/src/render.js` — all drawing: comic cel-shaded Canvas, HUD, screens.
- `game/src/audio.js` — synthesized sound, one voice per event.
- `game/src/main.js` — input, letterboxing, the frame loop.
- `game/src/shots.js` — development hooks used by the test drivers.
- `tools/` is not shipped; the drivers there play the game through real
  keyboard and mouse input over the browser debugging protocol.
