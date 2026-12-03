# Rhyme Riot

[![make.fun](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![rank](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/nninhao174-cloud/word-game/rank.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)
[![reward](https://make.fun/badge/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01/nninhao174-cloud/word-game/reward.svg)](https://make.fun/bounty/u-janzen-madsen-2-build-a-word-game-people-want-to-1f4a2f01)

A word game for make.fun's **Build a Word Game People Want to Play** bounty
($100, 10 places). The twist is sound, not spelling: type words that rhyme
with the big word, chain them, and beat the clock.

## How to play

- A target word is shown — LIGHT, PLAY, MOON, and 12 more sounds.
- **Type any word that rhymes with it** (NIGHT rhymes with LIGHT) and hit
  ENTER, or tap the on-screen keys. Every rhyme scores, adds +3 seconds and
  grows your chain (×1 → ×4).
- Five rhymes finish a family (+25) and a new sound starts. Star words (★)
  score double. A wrong word costs 5 seconds and breaks the chain; a word
  you already used in this family does not count twice.
- 90 seconds on the clock. When it hits zero, the round ends and your score,
  best chain, accuracy and best rhymes are shown.

## Play it

Serve `game/` with any static server and open `index.html` in desktop
Chrome — no install, no network, keyboard and mouse both work:

```sh
node serve.ts   # then open http://localhost:8080
```

## Files

- `game/index.html` + `game/src/` — the whole game (config, word families,
  rules, input, keyboard layout, renderer, screenshot staging, entry point).
- `main.ts` — the hand-in program: copies `game/` and `screenshots/` to
  `/output` and writes `dossier.json`.
- `screenshots/` — four real renders of the game in Chrome.
- `checks/` — local replicas of the gate checks plus the sim test.
