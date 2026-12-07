# CLAUDE.md

Guidance for working in this repo. See README.md for the list of games.

## Layout

- One folder per game (`tic-tac-toe/`, `sand-sort/`, `sand-picture/`), each a standalone Vue 3 + TypeScript + Vite
  project with its own `package.json` and `package-lock.json`. There is no root package or workspace: run npm
  commands inside the game's folder.
- Inside a game:
  - `src/game/` – pure game logic (no Vue, no DOM), with `*.test.ts` unit tests next to it. Keep rules here so
    they can be unit-tested and reused by the Playwright tests.
  - `src/game/sound.ts` – Web Audio sound effects (synthesized, no audio files).
  - `src/composables/useGame.ts` – game state, timers, saved progress (`localStorage`).
  - `src/components/` – Vue SFCs (`<script setup lang="ts">`, scoped CSS).
  - `playwright/` – config, `helpers.ts`, `tests/*.spec.ts`, and `scripts/summary.mjs` for the CI run summary.
    All test output stays inside `playwright/` and is git-ignored.

## Adding a new game

Copy the setup of an existing game (configs, `playwright/` folder, `package.json`/lock with the name changed), then:

1. Give it its own Playwright port in `playwright/playwright.config.ts` (used: 5174 tic-tac-toe, 5175 sand-sort,
   5176 sand-picture).
2. Rename the report/artifact names in `playwright/scripts/summary.mjs` to `playwright-report-<folder>`.
3. Add the folder to `matrix.game` in `.github/workflows/playwright.yml`.
4. Add a row to the table in README.md.

## Conventions

- Every Playwright spec imports `test`/`expect` from `../helpers`, not `@playwright/test`: its auto fixture attaches
  the end-of-test screenshot that CI shows in the run summary.
- Find elements by role and accessible name (`getByRole('button', { name: … })`). Give interactive game pieces a
  descriptive `aria-label` (e.g. `第 3 桶：紅、藍（由下到上，2/4）`); add a `data-*` attribute only when the state
  isn't readable that way (e.g. `data-sand`, `data-busy`).
- Levels are generated from a seeded RNG, so level N is always the same puzzle, and are checked to be solvable
  (a solver in sand-sort, an auto-player in sand-picture). Tests rely on this: they rebuild the level with the same
  logic module and replay its solution.
- The sand games' UI text is Traditional Chinese (zh-Hant); tic-tac-toe's is English. Code and comments are English.
- Support light and dark mode (`prefers-color-scheme`) and `prefers-reduced-motion`. sand-sort and sand-picture
  share the same `src/style.css` theme; change both together.
- Games must be original: own names, art and pictures. Genre mechanics are fine.

## Before committing

In each game you touched: `npm test`, `npm run test:e2e`, and `npm run build` (runs `vue-tsc`). If a Vite dev server
for that game is already running, Playwright can't start its own one; stop the dev server first.
