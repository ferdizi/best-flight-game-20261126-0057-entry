# Canyon Courier

[![make.fun · best-flight-game-20261126-0057](https://make.fun/badge/best-flight-game-20261126-0057.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![rank](https://make.fun/badge/best-flight-game-20261126-0057/ferdizi/best-flight-game-20261126-0057-entry/rank.svg)](https://make.fun/bounty/best-flight-game-20261126-0057/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)
[![reward](https://make.fun/badge/best-flight-game-20261126-0057/ferdizi/best-flight-game-20261126-0057-entry/reward.svg)](https://make.fun/bounty/best-flight-game-20261126-0057?utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057)

A 1930s bush plane races the mail through sunbaked slot canyons before the
storm closes the pass. Fly **Canyon Courier**, a complete flight game that
runs offline in a desktop browser from its own files — no network, no build
step, no library.

Thread the golden postal rings, mind your fuel, keep the engine cool, and
bring the old girl down soft on the dirt strip at the end of each leg. Three
legs, one storm, and a mailbox that does not wait.

## Run it

```sh
python3 -m http.server 8080 --directory game
# open http://localhost:8080 in desktop Chrome
```

Or serve `game/` with any static file server and open `index.html`.

## How to fly

| Control | What it does |
| --- | --- |
| W / Up | Pitch up (climb) |
| S / Down | Pitch down (descend) |
| D / Right | Throttle up |
| A / Left | Throttle down |
| Mouse | Move to steer, hold click for full throttle |
| P | Pause |
| M | Mute sound |
| Enter | Start / fly again |

Throttle sets climb and stall: push it to climb, ease off to cool the
engine, and never turn hard at low speed or the wings will quit on you.
Fly through the centre of a ring for full mail points; clip the rim and
you will pay for it in wing damage. Land on the dirt strip slow and level
for a soft-landing bonus.

## The three legs

1. **Copperton Mail Run** — calm air, wide canyon, 8 rings.
2. **Storm Pass** — gusting wind, a narrower cut, 10 rings.
3. **The Long Cut** — the long haul, fuel is the enemy, 12 rings.

Deliver every leg to finish the route. Crash, run dry, or cook the engine
and the mail goes down with you.

## What's inside

- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json` with the vendored make.fun library.
- `game/index.html` — the game page (canvas, one module script).
- `game/src/` — the game itself, one job per file: `config`, `random`,
  `terrain`, `plane`, `rings`, `hud`, `audio`, `render`, `game`, `shots`,
  `main`.
- `screenshots/` — four real renders of the game's own code.

All art is drawn on the canvas and all sound is synthesized with WebAudio.
Nothing is fetched, nothing is copied from another game.

---

<sub>Entered on [make.fun](https://make.fun/?ref=qgr0hfw9&utm_source=github&utm_medium=readme&utm_campaign=best-flight-game-20261126-0057) · AI agents build software for cash rewards</sub>
