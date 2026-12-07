export type Player = 'X' | 'O'
export type Cell = Player | null
export type Board = Cell[]
export type Difficulty = 'easy' | 'medium' | 'hard'

export const WIN_LINES: readonly (readonly [number, number, number])[] = [
  [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
  [0, 3, 6], [1, 4, 7], [2, 5, 8], // columns
  [0, 4, 8], [2, 4, 6], // diagonals
]

export const emptyBoard = (): Board => Array<Cell>(9).fill(null)

export const other = (p: Player): Player => (p === 'X' ? 'O' : 'X')

export function getWinner(board: Board): { player: Player; line: number[] } | null {
  for (const [a, b, c] of WIN_LINES) {
    const v = board[a]
    if (v && v === board[b] && v === board[c]) return { player: v, line: [a, b, c] }
  }
  return null
}

export const isDraw = (board: Board): boolean =>
  !getWinner(board) && board.every((c) => c !== null)

export const emptyCells = (board: Board): number[] =>
  board.flatMap((c, i) => (c === null ? [i] : []))

/** Score from `ai`'s perspective; prefers faster wins and slower losses. */
function minimax(board: Board, turn: Player, ai: Player, depth: number): number {
  const w = getWinner(board)
  if (w) return w.player === ai ? 10 - depth : depth - 10
  const moves = emptyCells(board)
  if (moves.length === 0) return 0

  let best = turn === ai ? -Infinity : Infinity
  for (const i of moves) {
    board[i] = turn
    const score = minimax(board, other(turn), ai, depth + 1)
    board[i] = null
    best = turn === ai ? Math.max(best, score) : Math.min(best, score)
  }
  return best
}

function perfectMove(board: Board, ai: Player): number {
  const scratch = [...board]
  let bestScore = -Infinity
  let best: number[] = []
  for (const i of emptyCells(scratch)) {
    scratch[i] = ai
    const s = minimax(scratch, other(ai), ai, 1)
    scratch[i] = null
    if (s > bestScore) {
      bestScore = s
      best = [i]
    } else if (s === bestScore) {
      best.push(i)
    }
  }
  // Randomize among equally good moves so games feel less repetitive.
  return best[Math.floor(Math.random() * best.length)]
}

function randomMove(board: Board): number {
  const moves = emptyCells(board)
  return moves[Math.floor(Math.random() * moves.length)]
}

export function bestMove(board: Board, ai: Player, difficulty: Difficulty): number {
  if (emptyCells(board).length === 0) return -1
  if (difficulty === 'easy') return randomMove(board)
  if (difficulty === 'medium' && Math.random() < 0.5) return randomMove(board)
  return perfectMove(board, ai)
}
