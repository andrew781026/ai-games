import { describe, expect, it } from 'vitest'
import {
  CAPACITY, canPour, generateLevel, isComplete, isSolved, levelInfo, pour, solve, topRun, usefulMoves,
  type State,
} from './logic'

describe('pouring', () => {
  it('moves the whole top run when it fits', () => {
    const { state, moved } = pour([[0, 1, 1], [1]], 0, 1)
    expect(moved).toBe(2)
    expect(state).toEqual([[0], [1, 1, 1]])
  })

  it('moves only as much as fits', () => {
    const { state, moved } = pour([[0, 1, 1, 1], [2, 2, 1]], 0, 1)
    expect(moved).toBe(1)
    expect(state).toEqual([[0, 1, 1], [2, 2, 1, 1]])
  })

  it('pours anything into an empty bucket', () => {
    expect(pour([[3, 2], []], 0, 1).state).toEqual([[3], [2]])
  })

  it('does not change the original state', () => {
    const s: State = [[0, 1], []]
    pour(s, 0, 1)
    expect(s).toEqual([[0, 1], []])
  })

  it('refuses mismatched colors, full targets, empty sources and itself', () => {
    expect(canPour([[0], [1]], 0, 1)).toBe(false)
    expect(canPour([[0], [0, 0, 0, 0].slice(0, CAPACITY)], 0, 1)).toBe(false)
    expect(canPour([[], [1]], 0, 1)).toBe(false)
    expect(canPour([[0], []], 0, 0)).toBe(false)
  })

  it('does not pour out of a finished bucket', () => {
    expect(canPour([[2, 2, 2, 2], []], 0, 1)).toBe(false)
  })
})

describe('state checks', () => {
  it('topRun counts same colors on top', () => {
    expect(topRun([])).toBe(0)
    expect(topRun([1, 0, 0])).toBe(2)
  })

  it('isComplete needs a full bucket of one color', () => {
    expect(isComplete([1, 1, 1, 1])).toBe(true)
    expect(isComplete([1, 1, 1])).toBe(false)
    expect(isComplete([1, 1, 2, 1])).toBe(false)
  })

  it('isSolved allows empty buckets', () => {
    expect(isSolved([[1, 1, 1, 1], [], [0, 0, 0, 0]])).toBe(true)
    expect(isSolved([[1, 1, 1], [1]])).toBe(false)
  })

  it('skips pointless moves of a one-colored bucket into an empty one', () => {
    expect(usefulMoves([[1, 1], [], [0, 1]])).toEqual([
      { from: 0, to: 2 },
      { from: 2, to: 0 },
      { from: 2, to: 1 },
    ])
  })
})

describe('solver', () => {
  it('finds a solution that really solves the puzzle', () => {
    const start: State = [[0, 1, 0, 1], [1, 0, 1, 0], [], []]
    const moves = solve(start)
    expect(moves).not.toBeNull()
    let s = start
    for (const m of moves!) s = pour(s, m.from, m.to).state
    expect(isSolved(s)).toBe(true)
  })

  it('reports a stuck position', () => {
    expect(solve([[0, 1, 0, 1], [1, 0, 1, 0]])).toBeNull()
  })
})

describe('levels', () => {
  it('gets harder every 3 levels', () => {
    expect(levelInfo(1).colors).toBe(3)
    expect(levelInfo(3).colors).toBe(3)
    expect(levelInfo(4).colors).toBe(4)
    expect(levelInfo(999).colors).toBe(10)
  })

  it('is the same puzzle every time', () => {
    expect(generateLevel(5)).toEqual(generateLevel(5))
    expect(generateLevel(5)).not.toEqual(generateLevel(6))
  })

  it('has every color exactly CAPACITY times, plus two empty buckets', () => {
    for (const level of [1, 4, 10, 25]) {
      const s = generateLevel(level)
      const { colors } = levelInfo(level)
      expect(s).toHaveLength(colors + 2)
      expect(s.slice(-2)).toEqual([[], []])
      const counts = new Map<number, number>()
      for (const c of s.flat()) counts.set(c, (counts.get(c) ?? 0) + 1)
      expect(counts.size).toBe(colors)
      for (const n of counts.values()) expect(n).toBe(CAPACITY)
    }
  })

  it('first 30 levels are solvable', () => {
    for (let level = 1; level <= 30; level++) expect(solve(generateLevel(level))).not.toBeNull()
  })
})
