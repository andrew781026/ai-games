import { PICTURES } from './pictures'

export const COLORS: Record<string, { name: string; hex: string }> = {
  s: { name: '天空藍', hex: '#9dd6ff' },
  b: { name: '海藍', hex: '#3f86f2' },
  d: { name: '夜空藍', hex: '#2e3b6e' },
  r: { name: '紅', hex: '#ff5a4e' },
  p: { name: '粉紅', hex: '#ff9ccf' },
  o: { name: '橘', hex: '#ff9a2e' },
  y: { name: '黃', hex: '#ffd23f' },
  g: { name: '綠', hex: '#4cc46a' },
  k: { name: '咖啡', hex: '#9a6440' },
  w: { name: '白', hex: '#fbf4e4' },
  v: { name: '紫', hex: '#a77cf2' },
}

/** One color letter from COLORS. */
export type Color = string

export interface Bucket {
  id: number
  color: Color
  /** How much sand fills it. */
  size: number
  got: number
}

export interface Game {
  /** Sand columns, bottom grain first. Sand drains out of the bottom. */
  cols: Color[][]
  height: number
  /** n lines of waiting buckets; index 0 is the front one you can tap. */
  queues: Bucket[][]
  /** Buckets under the picture, catching sand. */
  slots: (Bucket | null)[]
}

/** The most sand one bucket can hold. */
export const MAX_SIZE = 12

export interface LevelInfo { picture: number; queues: number; slots: number }

/** Pictures repeat after the first round, with more lines of buckets and fewer slots. */
export function levelInfo(level: number): LevelInfo {
  const l = Math.max(1, level)
  return {
    picture: (l - 1) % PICTURES.length,
    queues: l <= 2 ? 2 : l <= 5 ? 3 : 4,
    slots: l <= PICTURES.length ? 5 : 4,
  }
}

export function parsePicture(rows: string[]): Color[][] {
  const width = rows[0].length
  const cols: Color[][] = []
  for (let x = 0; x < width; x++) {
    cols.push([])
    for (let y = rows.length - 1; y >= 0; y--) cols[x].push(rows[y][x])
  }
  return cols
}

export const clone = (g: Game): Game => ({
  cols: g.cols.map((c) => c.slice()),
  height: g.height,
  queues: g.queues.map((q) => q.map((b) => ({ ...b }))),
  slots: g.slots.map((b) => (b ? { ...b } : null)),
})

export const isWon = (g: Game) => g.cols.every((c) => c.length === 0)
export const freeSlot = (g: Game) => g.slots.indexOf(null)

/** Move the front bucket of line `q` into the first free slot. */
export function tap(g: Game, q: number): boolean {
  const slot = freeSlot(g)
  if (slot < 0 || !g.queues[q]?.length) return false
  g.slots[slot] = g.queues[q].shift()!
  return true
}

/** Where a slot sits under the picture, as a column position (fractional). */
const slotX = (g: Game, i: number) => ((i + 0.5) / g.slots.length) * g.cols.length - 0.5

export interface Taken { col: number; slot: number; color: Color }

/**
 * One step of draining: every bucket in a slot takes one grain of its color from the
 * bottom of the picture (the nearest column), and full buckets leave.
 * Each column gives at most one grain per step.
 */
export function step(g: Game): { taken: Taken[]; filled: number[] } {
  const used = new Set<number>()
  const taken: Taken[] = []
  const filled: number[] = []
  g.slots.forEach((b, slot) => {
    if (!b) return
    let best = -1
    for (let c = 0; c < g.cols.length; c++) {
      if (used.has(c) || g.cols[c][0] !== b.color) continue
      if (best < 0 || Math.abs(c - slotX(g, slot)) < Math.abs(best - slotX(g, slot))) best = c
    }
    if (best < 0) return
    used.add(best)
    g.cols[best].shift()
    b.got++
    taken.push({ col: best, slot, color: b.color })
    if (b.got >= b.size) {
      g.slots[slot] = null
      filled.push(slot)
    }
  })
  return { taken, filled }
}

/** Is there any sand a waiting bucket can catch right now? */
export const canCatch = (g: Game) =>
  g.slots.some((b) => b && g.cols.some((c) => c[0] === b.color))

/** Every slot is taken and nothing can be caught: game over. */
export const isStuck = (g: Game) => !isWon(g) && freeSlot(g) < 0 && !canCatch(g)

/** Drain until nothing more can be caught. */
export function settle(g: Game) {
  while (canCatch(g)) step(g)
}

/** How far down (rows from the bottom) the nearest grain of a color is. */
function depthOf(g: Game, color: Color): number {
  let d = Infinity
  for (const c of g.cols) {
    const i = c.indexOf(color)
    if (i >= 0 && i < d) d = i
  }
  return d
}

/** A sensible next tap: the front bucket with the most sand it can catch right away. */
export function pickTap(g: Game): number {
  let best = -1
  let bestScore = -Infinity
  g.queues.forEach((q, i) => {
    if (!q.length) return
    const color = q[0].color
    const ready = g.cols.filter((c) => c[0] === color).length
    // Waiting buckets already in slots will grab the same sand first.
    const waiting = g.slots.filter((b) => b?.color === color).length
    const score = ready > 0 ? 100 + ready - waiting * 5 : -depthOf(g, color) - waiting * 50
    if (score > bestScore) { bestScore = score; best = i }
  })
  return best
}

/** Play the level with pickTap, letting the sand settle after each tap. Null if that gets stuck. */
export function autoSolve(start: Game): number[] | null {
  const g = clone(start)
  const taps: number[] = []
  settle(g)
  while (!isWon(g)) {
    if (freeSlot(g) < 0) return null
    const q = pickTap(g)
    if (q < 0) return null
    tap(g, q)
    taps.push(q)
    settle(g)
  }
  return taps
}

export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

/**
 * Build a level: the picture, plus buckets for all of its sand dealt into lines.
 * Buckets are roughly in the order their sand comes out, shuffled a bit so you have
 * to think; the shuffle is checked with autoSolve so the level can always be cleared.
 */
export function generateLevel(level: number): Game {
  const info = levelInfo(level)
  const cols = parsePicture(PICTURES[info.picture].rows)
  const height = Math.max(...cols.map((c) => c.length))

  // Split each color into buckets; remember roughly when each bucket's sand comes out.
  const plan: { color: Color; size: number; when: number }[] = []
  for (const color of Object.keys(COLORS)) {
    const depths: number[] = []
    cols.forEach((c) => c.forEach((x, i) => { if (x === color) depths.push(i) }))
    if (!depths.length) continue
    depths.sort((a, b) => a - b)
    const n = Math.ceil(depths.length / MAX_SIZE)
    let start = 0
    for (let k = 0; k < n; k++) {
      const size = Math.floor(depths.length / n) + (k < depths.length % n ? 1 : 0)
      const chunk = depths.slice(start, start + size)
      start += size
      plan.push({ color, size, when: chunk.reduce((a, b) => a + b, 0) / size })
    }
  }

  for (let attempt = 0; ; attempt++) {
    const rand = mulberry32(level * 7919 + attempt * 104729 + 1)
    const jitter = Math.max(0, 6 - attempt * 0.5)
    const order = plan
      .map((p) => ({ ...p, key: p.when + (rand() - 0.5) * jitter }))
      .sort((a, b) => a.key - b.key)
    const queues: Bucket[][] = Array.from({ length: info.queues }, () => [])
    order.forEach((p, i) => {
      // Deal round-robin, but sometimes to a random line so the lines differ in length.
      const q = rand() < 0.3 ? Math.floor(rand() * info.queues) : i % info.queues
      queues[q].push({ id: i, color: p.color, size: p.size, got: 0 })
    })
    const game: Game = { cols, height, queues, slots: Array(info.slots).fill(null) }
    if (jitter === 0 || autoSolve(game)) return game
  }
}

/** Total sand still in the picture. */
export const sandLeft = (g: Game) => g.cols.reduce((n, c) => n + c.length, 0)
