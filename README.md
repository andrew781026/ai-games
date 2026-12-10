# ai-games

Small, cute browser games. Each game is its own Vue 3 + TypeScript + Vite project in its own folder.

| Game | Folder | What it is |
|---|---|---|
| 🐱🐰 **Kitty vs Bunny** | [`tic-tac-toe/`](tic-tac-toe/) | Tic-tac-toe against the computer (Easy / Medium / Hard) or a friend, with scores, background themes, sound effects and music. |
| 🪣 **桶子跟顏色沙** | [`sand-sort/`](sand-sort/) | Pour colored sand between buckets until each bucket holds one color. Undo, restart, one extra bucket per level, hints. |
| 🏖️ **沙畫接桶子** | [`sand-picture/`](sand-picture/) | A picture made of colored sand drains into the buckets you send from lines below. Catch all the sand without filling every slot. |
| 🕵️ **偵探聊天室** | [`detective-chat/`](detective-chat/) | Solve original murder mysteries in a chat app: question suspects, investigate the scene, collect clues, then name the culprit and explain the trick. Optional free-text questions answered by Claude. |

## Play

Needs Node.js 24.

```sh
cd sand-picture   # or sand-sort, tic-tac-toe, detective-chat
npm install
npm run dev       # open the URL it prints
```

`sand-sort` and `sand-picture` also take `?level=N` in the URL to jump to a level.

### 偵探聊天室: AI free questions (optional)

The scripted questions are enough to solve every case. To also type your own questions and have Claude answer
in character, give the dev server Anthropic credentials before `npm run dev`, either `export ANTHROPIC_API_KEY=...`
or an `ant auth login` profile. The key stays in the Vite dev server (`detective-chat/server/aiPlugin.ts`); the
browser only calls `/api/ask`. A static build (`npm run build`) has no server, so it runs without AI.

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

[`.github/workflows/playwright.yml`](.github/workflows/playwright.yml) runs every game's unit tests, build and Playwright tests on each push and pull request, one job per game. Each game also gets a `Tests (<game>)` check in the pull request's Checks panel that lists every unit and e2e test (from JUnit XML, via `dorny/test-reporter`). Each job's run summary shows a screenshot of every test; the screenshots are stored on the `ci-screenshots` branch.

[`.github/workflows/pages.yml`](.github/workflows/pages.yml) deploys every game to GitHub Pages after the Playwright workflow
passes on `main` (to redeploy, re-run that workflow on `main`): a landing page ([`pages/index.html`](pages/index.html)) at
https://andrew781026.github.io/ai-games/ and each game at `/ai-games/<game>/`. Before each deployment it creates a GitHub release (tag `v<date>-<run number>`, auto-generated notes, and the built site as a
zip). Games are built with `--base=./`, so they
work under any path. On Pages there is no server, so 偵探聊天室 runs without AI: typed questions are matched to the
scripted ones. One-time setup: **Settings → Pages → Source: GitHub Actions**.
