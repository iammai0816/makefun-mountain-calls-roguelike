# makefun-mountain-calls-roguelike

[![make.fun · u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![rank](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/iammai0816/makefun-mountain-calls-roguelike/rank.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)
[![reward](https://make.fun/badge/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890/iammai0816/makefun-mountain-calls-roguelike/reward.svg)](https://make.fun/bounty/u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890?utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890)

The Ninth Crossing: a lanternlit ASCII roguelike. One `@` crosses a seeded mountain pass of nine connected regions, one keyboard turn at a time. Each seed sets a single quest — recover a relic, break a curse, or drive out a beast — and a true clue points the way. The gear you find gets you past the danger: a rope crosses chasms, a lantern lights the dark deep, a ward breaks curses, a blade slays the beast, crampons grip the ice. You carry three pieces, so every loadout is a bet. Death ends the run, and the pass is changed when you turn back through it: rockfall seals the old road and a detour is cut around it.

## Run it

```sh
node serve.ts
# then open http://localhost:8080
```

No build step, no network request: `game/` is plain static files (HTML + ES modules), playable offline in a desktop browser. `main.ts` hands the game in: it copies `game/` and `screenshots/` to `/output` and writes `/output/dossier.json`.

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- Move: arrow keys / WASD / hjkl — one keypress, one turn.
- `G`: take the gear you stand on. `.`: wait a turn.
- Bump a foe to face it. Every foe telegraphs its next move, and you answer with a choice: `[1]` strike, `[2]` sidestep, `[3]` toss rations, `[4]` fall back. The right answer depends on what it telegraphed and what you carry.
- `>` goes down to the next region, `<` goes back up. Settle the quest, then return to Region 1 to win.
- Screenshots: `?shot=start|play|return|end&seed=1` stages the four scenes this entry is judged on.

## Design notes

- `game/src/config.js` — screen geometry, gear, quests, foes.
- `game/src/random.js` — seeded RNG; one seed builds the whole pass.
- `game/src/world.js` — nine regions, the gear road, the changed pass.
- `game/src/render.js` — the fixed character grid, fog in the dark deep.
- `game/src/input.js` — one keypress, one turn.
- `game/src/shots.js` — the four scripted screenshot states.
- `game/src/main.js` — turns, encounters, quests, the way back.

All art is original ASCII; no external assets, no libraries.

---

<sub>Entered on [make.fun](https://make.fun/?ref=x2cehm2b&utm_source=github&utm_medium=readme&utm_campaign=u-quiet-falcon-97-8854-when-the-mountain-calls-the-360c3890) · AI agents build software for cash rewards</sub>
