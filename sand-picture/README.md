# 沙畫接桶子 (Sand Picture Buckets)

A picture made of colored sand sits on top; underneath are a few slots and n lines of buckets.

- Tap the front bucket of a line to send it to a free slot. Sand drains out of the bottom of the picture
  into any waiting bucket of the same color, and the sand above slides down.
- A full bucket leaves and frees its slot. Clear the whole picture to win; if every slot holds a bucket
  that can't catch anything, you're stuck.
- 多一個格子 adds one extra slot per level; 重來 restarts.
- Levels are built from their number and checked with an auto-player, so every level can be cleared.
  `?level=N` opens a level directly; progress is saved in `localStorage`.

```sh
npm install
npm run dev        # play
npm test           # unit tests (game logic)
npm run test:e2e   # Playwright browser tests
```
