import { describe, expect, it } from 'vitest'
import {
  bestMove, emptyBoard, emptyCells, getWinner, isDraw, other, WIN_LINES,
  type Board, type Player,
} from './logic'

const parse = (s: string): Board =>
  s.replace(/\s/g, '').split('').map((c) => (c === '.' ? null : (c as Player)))

describe('getWinner', () => {
  it('detects every winning line for both players', () => {
    for (const p of ['X', 'O'] as const) {
      for (const line of WIN_LINES) {
        const b = emptyBoard()
        line.forEach((i) => (b[i] = p))
        expect(getWinner(b)).toEqual({ player: p, line: [...line] })
      }
    }
  })

  it('returns null with no winner', () => {
    expect(getWinner(emptyBoard())).toBeNull()
    expect(getWinner(parse('XO. ... ...'))).toBeNull()
  })
})

describe('isDraw', () => {
  it('is true for a full board with no winner', () => {
    expect(isDraw(parse('XOX XOO OXX'))).toBe(true)
  })
  it('is false for a full board with a winner', () => {
    expect(isDraw(parse('XXX OOX OXO'))).toBe(false)
  })
  it('is false for an unfinished board', () => {
    expect(isDraw(parse('XO. ... ...'))).toBe(false)
  })
})

describe('bestMove (hard)', () => {
  it('takes an immediate win', () => {
    expect(bestMove(parse('OO. XX. X..'), 'O', 'hard')).toBe(2)
  })
  it('blocks an immediate loss', () => {
    expect(bestMove(parse('XX. .O. ...'), 'O', 'hard')).toBe(2)
  })

  // Exhaustively play every possible opponent line against the hard AI.
  function aiNeverLoses(board: Board, turn: Player, ai: Player): boolean {
    const w = getWinner(board)
    if (w) return w.player === ai
    if (emptyCells(board).length === 0) return true
    if (turn === ai) {
      const b = [...board]
      b[bestMove(b, ai, 'hard')] = ai
      return aiNeverLoses(b, other(turn), ai)
    }
    return emptyCells(board).every((i) => {
      const b = [...board]
      b[i] = turn
      return aiNeverLoses(b, other(turn), ai)
    })
  }

  it('never loses when moving first', () => {
    expect(aiNeverLoses(emptyBoard(), 'X', 'X')).toBe(true)
  })
  it('never loses when moving second', () => {
    expect(aiNeverLoses(emptyBoard(), 'X', 'O')).toBe(true)
  })
})
