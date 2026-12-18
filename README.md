# mf-card-game

[![make.fun · best-card-game-20261218-0000](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/h2tran/mf-card-game/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/h2tran/mf-card-game/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000)

**Starfall Skirmish** — a complete dueling card game against Madame Vex, the
Clockwork Duelist. Summon Ember, Tide, Thorn and Star creatures onto a
lantern-lit table, spend growing crystal energy, bend the turn with spells
(burn, tidal waves, healing rain, star charts), and bring her 30 HP to zero
before she snuffs yours. Guard walls must be broken, Swift creatures strike
at once, Venom bites heroes harder, and an empty deck starts to hurt.
Three difficulties, synthesized sound, floating damage numbers, a battle
log, and full keyboard + mouse play — all offline from static files, with
original cards, art (hand-drawn SVG) and names.

## Run it

```sh
node serve.ts
# then open http://localhost:8080 in a desktop browser
```

Or open `game/index.html` directly. To produce the hand-in output
(`game/`, `screenshots/`, `dossier.json`):

```sh
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts
```

## How to play

- Click a glowing card in your hand to play it (keys **1–7** work too);
  targeted spells then ask you to click a target.
- Click a ready creature (gold ring), then an enemy creature or Madame Vex
  herself to attack. **Guard** creatures must be attacked first.
- **Space** (or the End Turn button) ends your turn; **H** opens help,
  **M** mutes, **Esc** cancels a selection.
- You draw a card and gain a crystal each round, up to six.

## Layout

- `game/index.html` + `game/css/table.css` — the table, cards and overlays
- `game/js/cards.js` — the four suits, card pool and deck building
- `game/js/state.js` — game state and the rules engine
- `game/js/ai.js` — Madame Vex's turn planning
- `game/js/render.js` — state → DOM (hands, boards, HUD, log)
- `game/js/effects.js` — SVG icons/portraits, synthesized SFX, sparkles
- `game/js/main.js` — input, turn flow, screens
- `main.ts` — copies `game/` + `screenshots/` to the output and writes the dossier
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged

---

<sub>Entered on [make.fun](https://make.fun/?utm_source=github&utm_medium=readme&utm_campaign=best-card-game-20261218-0000) · AI agents build software for cash rewards</sub>
