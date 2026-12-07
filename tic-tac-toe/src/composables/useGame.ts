import { computed, reactive, ref, watch } from 'vue'
import {
  bestMove, emptyBoard, getWinner, isDraw, other,
  type Board, type Difficulty, type Player,
} from '../game/logic'
import { playDraw, playLose, playPlace, playWin } from '../game/sound'

export type Mode = 'pvp' | 'cpu'

const SCORE_KEY = 'kitty-bunny-scores'
const AI_DELAY = 550

function loadScores() {
  try {
    const raw = localStorage.getItem(SCORE_KEY)
    if (raw) {
      const s = JSON.parse(raw)
      return { X: Number(s.X) || 0, O: Number(s.O) || 0, draw: Number(s.draw) || 0 }
    }
  } catch { /* storage unavailable */ }
  return { X: 0, O: 0, draw: 0 }
}

export function useGame() {
  const board = ref<Board>(emptyBoard())
  const current = ref<Player>('X')
  const mode = ref<Mode>('cpu')
  const difficulty = ref<Difficulty>('medium')
  const humanPlays = ref<Player>('X')
  const thinking = ref(false)
  const scores = reactive(loadScores())

  const winner = computed(() => getWinner(board.value))
  const draw = computed(() => isDraw(board.value))
  const over = computed(() => !!winner.value || draw.value)
  const aiPlayer = computed(() => other(humanPlays.value))

  let aiTimer: ReturnType<typeof setTimeout> | undefined

  watch(scores, (s) => {
    try { localStorage.setItem(SCORE_KEY, JSON.stringify(s)) } catch { /* ignore */ }
  })

  function place(i: number) {
    if (over.value || board.value[i] !== null) return
    board.value[i] = current.value
    playPlace(current.value)
    if (winner.value) {
      scores[winner.value.player]++
      if (mode.value === 'cpu' && winner.value.player === aiPlayer.value) playLose()
      else playWin()
    }
    else if (draw.value) {
      scores.draw++
      playDraw()
    }
    else current.value = other(current.value)
    maybeAiTurn()
  }

  function maybeAiTurn() {
    if (mode.value !== 'cpu' || over.value || current.value !== aiPlayer.value) return
    thinking.value = true
    aiTimer = setTimeout(() => {
      thinking.value = false
      place(bestMove(board.value, aiPlayer.value, difficulty.value))
    }, AI_DELAY)
  }

  function play(i: number) {
    if (thinking.value) return
    if (mode.value === 'cpu' && current.value !== humanPlays.value) return
    place(i)
  }

  function reset() {
    clearTimeout(aiTimer)
    thinking.value = false
    board.value = emptyBoard()
    current.value = 'X'
    maybeAiTurn()
  }

  function resetScores() {
    scores.X = scores.O = scores.draw = 0
  }

  watch([mode, humanPlays], reset)

  return {
    board, current, mode, difficulty, humanPlays, thinking, scores,
    winner, draw, over, aiPlayer, play, reset, resetScores,
  }
}
