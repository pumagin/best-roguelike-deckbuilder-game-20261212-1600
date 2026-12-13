# Ashfall Spire — a roguelike deckbuilder

[![make.fun](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600.svg)](https://make.fun/competitions/best-roguelike-deckbuilder-game-20261212-1600)
[![rank](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/pumagin/best-roguelike-deckbuilder-game-20261212-1600/rank.svg)](https://make.fun/competitions/best-roguelike-deckbuilder-game-20261212-1600)
[![reward](https://make.fun/badge/best-roguelike-deckbuilder-game-20261212-1600/pumagin/best-roguelike-deckbuilder-game-20261212-1600/reward.svg)](https://make.fun/competitions/best-roguelike-deckbuilder-game-20261212-1600)

Climb 16 floors of ash and bell-metal. Draft a deck card by card, read every enemy's
intent before it lands, spend gold at the Ash Merchant, rest or smith at campfires,
collect relics and potions — and silence **the Ashen Warden** at the top. Death is
permanent; the deck you draft is the run you get.

## How to play

- **Combat:** each turn you draw 5 cards and gain 3 Energy. Click a card to play it;
  targeted cards then ask for an enemy. The badge above an enemy is its **intent** —
  the exact damage (or block, buff, debuff) it will do after your turn. Block absorbs
  damage first and normally fades at the start of your turn.
- **Statuses:** Vulnerable takes +50% attack damage, Weak deals −25%, Poison ticks
  down each turn, Strength adds to every hit, Dexterity adds to every Block.
- **The climb:** pick your path on the branching map — combat, elites (relic rewards),
  rest sites (heal or upgrade), shops (cards, relics, potions, card removal), unknown
  events, and treasure. After each fight, add 1 of 3 cards or skip to keep the deck lean.
- **Keys:** 1–9 play a card · E / Space end turn · D view deck · Esc close.
- **Seeded runs:** add `?seed=word` to the URL to replay the exact same spire.

## Run it

```sh
node serve.ts          # serves game/ at http://localhost:8080
mkdir -p out && MAKEFUN_OUTPUT_DIR=out node main.ts   # hand-in: copies game/ + screenshots/, writes dossier.json
```

## Layout

- `game/` — the game itself: `index.html`, `styles.css`, and `src/` modules with one
  job each (`cards`, `enemies`, `relics`, `map`, `combat`, `run`, `render`, `art`,
  `audio`, `rng`, `shots`, `main`). No external assets; all art is inline SVG and all
  sound is synthesized with WebAudio.
- `screenshots/` — four real renders staged through the game's own state functions
  (`?shot=cover|map|reward|boss&seed=7`, see `shots.json`).
- `vendor/makefun-game.ts` — the kit's dossier library, unchanged.
- `main.ts` — the hand-in program; `serve.ts` — the local dev server.

Built for the make.fun bounty
[Make the best roguelike deckbuilder game](https://make.fun/competitions/best-roguelike-deckbuilder-game-20261212-1600).
Referral code: `z9221bm1`
