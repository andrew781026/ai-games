# ai-games

Small, cute browser games. Each game is its own Vue 3 + TypeScript + Vite project in its own folder.

| Game | Folder | What it is |
|---|---|---|
| 🐱🐰 **Kitty vs Bunny** | [`tic-tac-toe/`](tic-tac-toe/) | Tic-tac-toe against the computer (Easy / Medium / Hard) or a friend, with scores, background themes, sound effects and music. |
| 🪣 **桶子跟顏色沙** | [`sand-sort/`](sand-sort/) | Pour colored sand between buckets until each bucket holds one color. Undo, restart, one extra bucket per level, hints. |
| 🏖️ **沙畫接桶子** | [`sand-picture/`](sand-picture/) | A picture made of colored sand drains into the buckets you send from lines below. Catch all the sand without filling every slot. |

## Play

Needs Node.js 24.

```sh
cd sand-picture   # or sand-sort, tic-tac-toe
npm install
npm run dev       # open the URL it prints
```

`sand-sort` and `sand-picture` also take `?level=N` in the URL to jump to a level.

## Test

Inside a game's folder:

```sh
npm test              # unit tests for the game logic (Vitest)
npm run test:e2e      # browser tests (Playwright, Chromium)
npm run test:e2e:ui   # the same tests in Playwright's UI mode
npm run build         # type-check and build to dist/
```

First time only: `npx playwright install chromium`.

## CI

[`.github/workflows/playwright.yml`](.github/workflows/playwright.yml) runs every game's Playwright tests on each push and pull request, one job per game. Each job's run summary shows a screenshot of every test; the screenshots are stored on the `ci-screenshots` branch.
