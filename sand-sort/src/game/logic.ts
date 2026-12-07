/** A sand color: an index into COLORS. */
export type Color = number
/** One bucket's sand layers, bottom → top. */
export type Bucket = Color[]
export type State = Bucket[]
export interface Move { from: number; to: number }

/** How many layers of sand fit in one bucket. */
export const CAPACITY = 4

export const COLORS = [
  { name: '珊瑚紅', hex: '#ff6f61', mark: '●' },
  { name: '向日葵黃', hex: '#ffc83d', mark: '▲' },
  { name: '薄荷綠', hex: '#3fcf9a', mark: '■' },
  { name: '天空藍', hex: '#479cff', mark: '◆' },
  { name: '葡萄紫', hex: '#9a74ff', mark: '★' },
  { name: '櫻花粉', hex: '#ff8cc6', mark: '♥' },
  { name: '橘子橙', hex: '#ff9433', mark: '✚' },
  { name: '可可棕', hex: '#a8714a', mark: '◐' },
  { name: '湖水青', hex: '#22b8c4', mark: '✿' },
  { name: '月光白', hex: '#f1ead8', mark: '☾' },
] as const

export const MAX_COLORS = COLORS.length

export const top = (b: Bucket): Color | undefined => b[b.length - 1]

/** How many same-colored layers sit on top of the bucket. */
export function topRun(b: Bucket): number {
  const c = top(b)
  if (c === undefined) return 0
  let n = 0
  for (let i = b.length - 1; i >= 0 && b[i] === c; i--) n++
  return n
}

/** Full of a single color: this bucket is finished. */
export const isComplete = (b: Bucket) => b.length === CAPACITY && topRun(b) === CAPACITY

export function canPour(s: State, from: number, to: number): boolean {
  if (from === to) return false
  const a = s[from], b = s[to]
  if (!a || !b || a.length === 0 || isComplete(a) || b.length >= CAPACITY) return false
  return b.length === 0 || top(b) === top(a)
}

/** Pour the top run of `from` into `to`, as much as fits. Returns a new state. */
export function pour(s: State, from: number, to: number): { state: State; moved: number } {
  if (!canPour(s, from, to)) return { state: s, moved: 0 }
  const moved = Math.min(topRun(s[from]), CAPACITY - s[to].length)
  const state = s.map((b) => b.slice())
  const color = top(state[from])!
  state[from].length -= moved
  for (let i = 0; i < moved; i++) state[to].push(color)
  return { state, moved }
}

export const isSolved = (s: State) => s.every((b) => b.length === 0 || isComplete(b))

/** Moves that can change something: no pouring a one-colored bucket into an empty one. */
export function usefulMoves(s: State): Move[] {
  const moves: Move[] = []
  for (let from = 0; from < s.length; from++) {
    for (let to = 0; to < s.length; to++) {
      if (!canPour(s, from, to)) continue
      if (s[to].length === 0 && topRun(s[from]) === s[from].length) continue
      moves.push({ from, to })
    }
  }
  return moves
}

/** Bucket order doesn't matter, so sort them for a position key. */
const keyOf = (s: State) => s.map((b) => b.join('')).sort().join('|')

/**
 * Depth-first search for any solution (not necessarily the shortest).
 * Returns null when there is none, or when it gives up after `limit` positions.
 */
export function solve(start: State, limit = 60_000): Move[] | null {
  if (isSolved(start)) return []
  const seen = new Set<string>([keyOf(start)])
  const path: Move[] = []
  let budget = limit

  const dfs = (s: State): boolean => {
    // Try pours onto matching sand first; pours into empty buckets last.
    const moves = usefulMoves(s).sort((a, b) => Number(s[a.to].length === 0) - Number(s[b.to].length === 0))
    for (const m of moves) {
      if (--budget < 0) return false
      const next = pour(s, m.from, m.to).state
      const k = keyOf(next)
      if (seen.has(k)) continue
      seen.add(k)
      path.push(m)
      if (isSolved(next) || dfs(next)) return true
      path.pop()
    }
    return false
  }
  return dfs(start) ? path : null
}

/** Small seeded random generator, so level N always looks the same. */
export function mulberry32(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export interface LevelInfo { colors: number; empty: number }

/** Level 1 has 3 colors; one more color every 3 levels, up to all of them. */
export function levelInfo(level: number): LevelInfo {
  const colors = Math.min(3 + Math.floor((Math.max(1, level) - 1) / 3), MAX_COLORS)
  return { colors, empty: 2 }
}

/** Build a shuffled, solvable level. The same level number always gives the same puzzle. */
export function generateLevel(level: number): State {
  const { colors, empty } = levelInfo(level)
  for (let attempt = 0; ; attempt++) {
    const rand = mulberry32(level * 9973 + attempt * 31 + 7)
    // Pick which colors this level uses, so later levels don't all start with red & yellow.
    const palette = [...Array(MAX_COLORS).keys()]
    shuffle(palette, rand)
    const grains: Color[] = []
    for (let c = 0; c < colors; c++) for (let i = 0; i < CAPACITY; i++) grains.push(palette[c])
    shuffle(grains, rand)

    const state: State = []
    for (let c = 0; c < colors; c++) state.push(grains.slice(c * CAPACITY, (c + 1) * CAPACITY))
    for (let i = 0; i < empty; i++) state.push([])

    // Reject puzzles that start partly solved, or that we can't prove solvable.
    if (state.some((b) => topRun(b) >= 3)) continue
    if (attempt < 50 && !solve(state)) continue
    return state
  }
}

function shuffle<T>(a: T[], rand: () => number) {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
}
