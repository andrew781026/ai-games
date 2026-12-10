import { describe, expect, it } from 'vitest'
import {
  COLORS, MAX_SIZE, autoSolve, canCatch, clone, generateLevel, isStuck, isWon, levelInfo, parsePicture,
  settle, step, tap, type Game,
} from './logic'
import { PICTURES } from './pictures'

const bucket = (id: number, color: string, size: number) => ({ id, color, size, got: 0 })

/** Two columns: left is r over b (b at the bottom), right is b over b. */
const small = (): Game => ({
  cols: [['b', 'r'], ['b', 'b']],
  height: 2,
  queues: [[bucket(1, 'b', 3)], [bucket(2, 'r', 1)]],
  slots: [null, null],
})

describe('pictures', () => {
  it('are 12 × 12 and use known colors', () => {
    for (const p of PICTURES) {
      expect(p.rows).toHaveLength(12)
      for (const row of p.rows) {
        expect(row).toHaveLength(12)
        for (const ch of row) expect(COLORS[ch], `${p.name}: ${ch}`).toBeDefined()
      }
    }
  })

  it('parsePicture turns rows into columns, bottom first', () => {
    expect(parsePicture(['ab', 'cd'])).toEqual([['c', 'a'], ['d', 'b']])
  })
})

describe('playing', () => {
  it('tap moves the front bucket into the first free slot', () => {
    const g = small()
    expect(tap(g, 1)).toBe(true)
    expect(g.slots[0]?.color).toBe('r')
    expect(g.queues[1]).toEqual([])
    expect(tap(g, 1)).toBe(false) // that line is empty now
  })

  it('cannot tap when every slot is taken', () => {
    const g = small()
    g.slots = [null]
    tap(g, 0)
    expect(tap(g, 1)).toBe(false)
  })

  it('a bucket only catches its color from the bottom of the picture', () => {
    const g = small()
    tap(g, 1) // red is not at the bottom of any column
    expect(canCatch(g)).toBe(false)
    expect(step(g).taken).toEqual([])
    expect(isStuck(g)).toBe(false) // there is still a free slot
  })

  it('sand drains from the bottom and full buckets leave', () => {
    const g = small()
    tap(g, 0) // blue, size 3
    settle(g)
    // It took the bottom blues of both columns, then the next blue above on the right.
    expect(g.cols).toEqual([['r'], []])
    expect(g.slots).toEqual([null, null])
    tap(g, 1)
    settle(g)
    expect(isWon(g)).toBe(true)
  })

  it('each column gives one grain per step', () => {
    const g: Game = {
      cols: [['b', 'b', 'b']], height: 3, queues: [],
      slots: [bucket(1, 'b', 3), bucket(2, 'b', 3)],
    }
    expect(step(g).taken).toHaveLength(1)
  })

  it('gets stuck when the slots are full of buckets with nothing to catch', () => {
    const g: Game = {
      cols: [['b', 'r']], height: 2,
      queues: [[bucket(1, 'r', 1), bucket(2, 'r', 1), bucket(3, 'b', 1)]],
      slots: [null, null],
    }
    tap(g, 0)
    tap(g, 0)
    expect(isStuck(g)).toBe(true)
  })
})

describe('levels', () => {
  it('gets harder: more lines of buckets, then fewer slots', () => {
    expect(levelInfo(1)).toEqual({ picture: 0, queues: 2, slots: 5 })
    expect(levelInfo(4).queues).toBe(3)
    expect(levelInfo(8)).toEqual({ picture: 7, queues: 4, slots: 5 })
    expect(levelInfo(9)).toEqual({ picture: 0, queues: 4, slots: 4 })
  })

  it('buckets hold exactly the sand in the picture', () => {
    for (let level = 1; level <= 16; level++) {
      const g = generateLevel(level)
      const want = new Map<string, number>()
      for (const c of g.cols) for (const x of c) want.set(x, (want.get(x) ?? 0) + 1)
      const have = new Map<string, number>()
      for (const b of g.queues.flat()) {
        expect(b.size).toBeLessThanOrEqual(MAX_SIZE)
        have.set(b.color, (have.get(b.color) ?? 0) + b.size)
      }
      expect(have).toEqual(want)
      expect(g.queues).toHaveLength(levelInfo(level).queues)
    }
  })

  it('is the same level every time', () => {
    expect(generateLevel(3)).toEqual(generateLevel(3))
  })

  it('the first 24 levels can be cleared', () => {
    for (let level = 1; level <= 24; level++) {
      const g = generateLevel(level)
      const taps = autoSolve(g)
      expect(taps, `level ${level}`).not.toBeNull()
      // Replaying the taps really clears it.
      const h = clone(g)
      for (const q of taps!) { settle(h); tap(h, q) }
      settle(h)
      expect(isWon(h)).toBe(true)
    }
  })
})
