# 桶子跟顏色沙 (Buckets & Colored Sand)

A sand-sorting puzzle: pour colored sand between buckets until every bucket holds a single color.

- Tap a bucket to pick it up, then tap another to pour. Sand only lands on the same color or in an empty bucket.
- Each level is generated from its number (so level 7 is always the same puzzle) and checked to be solvable.
- 復原 (undo), 重來 (restart), 加一個桶子 (one extra empty bucket per level) and 💡 提示 (a hint from the built-in solver).
- `?level=N` opens a level directly. Progress and best move counts are saved in `localStorage`.

```sh
npm install
npm run dev        # play
npm test           # unit tests (game logic)
npm run test:e2e   # Playwright browser tests
```
