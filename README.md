# Kestrel Post

[![make.fun bounty](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/kacky000/kestrel-post/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/kacky000/kestrel-post/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

An original flight game for the browser: fly the island air mail of the Saltwind Isles in the
Kestrel, a cream-and-red high-wing bush plane. Static files, three.js vendored, no network.

![Ring run](screenshots/1-ring-run.jpg)

## Missions

1. **Corrie Ring Run** — nine gold rings up a mountain valley on a half tank, then land to post the time.
2. **Gannet Mail** — carry the post over the ridge and stop on Gannet Strip. Fuel for one try.
3. **Ridge Supply** — drop three crates on hill huts (Space), low and slow over the smoke, then fly home.
4. **Sunset Patrol** — free flight with scored landings at either strip.
5. **Squall Medevac** — dusk, rain and a gusting crosswind; land the doctor at Gannet before the squall closes it.

Wind is part of the flight model: the wing flies in the moving air, so a crosswind makes you crab,
and the HUD shows wind direction, speed and gusts.

## Flying

- Lift, induced drag, stall and flaps; the tail trims the wing so speed follows the throttle.
- Fuel burns with throttle; damage from hard landings and overspeed costs engine power.
- Touchdowns are graded by sink rate, bank and centreline; anything else is a crash.
- Chase and cockpit cameras, a lit six-gauge panel, speed/altitude/heading tapes, approach-slope lights and a chart.

Keys: W/S pitch, A/D roll, Q/E rudder, Shift/Ctrl or mouse wheel throttle, G flaps, B brakes,
Space drop, C camera, Esc pause, M mute. Hold the left mouse button and drag for a virtual stick.

## Run

```
node serve.ts 8080
```

Open http://localhost:8080. Screenshots: `node tools/shoot.mjs <chrome> http://localhost:8080/ <dir> 1-ring-run=?shot=rings`.

## Code

- `game/src/world/` heightfield, terrain mesh, sky, airfields, rings
- `game/src/aircraft/` model, flight model, landing judge
- `game/src/missions/` one file per mission
- `game/src/hud/` tapes, instrument panel, chart, HUD
- `game/src/game.js` states and the frame; `game/src/shots.js` scripted screenshot moments

MIT licensed. three.js (MIT) is vendored at `game/vendor/three.module.min.js`.
