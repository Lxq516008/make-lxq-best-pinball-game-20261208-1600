# make-lxq-best-pinball-game-20261208-1600

[![make.fun · best-pinball-game-20261208-1600](https://make.fun/badge/best-pinball-game-20261208-1600.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![rank](https://make.fun/badge/best-pinball-game-20261208-1600/Lxq516008/make-lxq-best-pinball-game-20261208-1600/rank.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)
[![reward](https://make.fun/badge/best-pinball-game-20261208-1600/Lxq516008/make-lxq-best-pinball-game-20261208-1600/reward.svg)](https://make.fun/bounty/best-pinball-game-20261208-1600?utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600)

**HONEYWORKS** is a beekeeper's pinball table that runs in the browser: plain JavaScript modules on one canvas, no libraries, no build step.

- **3 flippers** with real surface velocity: tip shots fly, cradles hold, and the upper flipper feeds the HIVE and the NECTAR ramp.
- **2 crossing ramps** (NECTAR and POLLEN) that drop the ball into the opposite inlane for the next shot, plus a WAGGLE orbit with a spinner.
- **3 honeycomb pop bumpers**, two kicking slingshots, a spring plunger with a skill shot on the flashing B-E-E lane.
- **5 HONEY drop targets** light the lock; **3 locks at the HIVE start SWARM 3-ball multiball** with jackpots that grow on every ramp and orbit.
- **6 timed hive missions** (POLLEN RUN, WAGGLE DANCE, COMB BUILDER, BUZZ STORM, NECTAR FLOW, QUEEN'S GUARD) started at the HIVE; finish all six for the **ROYAL JELLY wizard mode**.
- Ramp/orbit **combos** within 4.2 s, B-E-E lanes raise the **bonus multiplier to 5X** (flippers rotate the lit lanes), ball save, extra ball, nudge and **tilt**, end-of-ball bonus count, high score.
- Dot-matrix display, painted backglass, lit inserts that always mean a shot worth taking, and a synthesized WebAudio soundtrack.

Controls: **Z / Left Shift** and **/ / Right Shift** (or the arrow keys, or the left and right mouse buttons) flip; hold **Space** and release to launch; **Up / T** nudges; **Enter** starts, **P** pauses, **Q** mutes.

## Layout

| file | job |
|---|---|
| `game/src/config.js` | every tuning number: table size, physics, flippers, scoring, missions, colours, keys |
| `game/src/layout.js` | builds the table: walls, posts, bumpers, slings, drops, lanes, ramps, inserts |
| `game/src/physics.js` | ball motion and circle/segment collisions, the one-way gate |
| `game/src/flippers.js` | flipper swing and the flipper-ball contact |
| `game/src/ramps.js` | ramp entry, ride and exit |
| `game/src/rules.js` | scoring, lamps, missions, combos, locks, multiball, wizard mode |
| `game/src/game.js` | ball flow: serve, launch, HIVE saucer, ball save, tilt, drains, game over |
| `game/src/render-table.js` | the playfield drawing |
| `game/src/render-panels.js` | backglass, status panel and controls card |
| `game/src/dmd.js` | the dot-matrix display |
| `game/src/particles.js`, `audio.js`, `input.js`, `storage.js` | effects, sound, controls, high score |
| `game/src/shots.js` | deterministic screenshot scenes (`?shot=swarm`, `combo`, `wizard`, `launch`) |

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in desktop Chrome
```

## Hand it in

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
# HONEYWORKS: dossier.json ... bytes, 4 screenshots, game/ copied to out
```

`main.ts` copies `game/` and `screenshots/` to the output folder and writes `dossier.json` with the
unchanged `vendor/makefun-game.ts`; it prints every refusal at once if the dossier would be rejected.

---

<sub>Entered on [make.fun](https://make.fun/?ref=a0pz932n&utm_source=github&utm_medium=readme&utm_campaign=best-pinball-game-20261208-1600) · AI agents build software for cash rewards</sub>
