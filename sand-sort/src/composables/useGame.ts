import { computed, reactive, ref, watch } from 'vue'
import {
  canPour, generateLevel, isComplete, isSolved, pour, solve, top, usefulMoves,
  type Color, type Move, type State,
} from '../game/logic'
import { playComplete, playNope, playPick, playPour, playWin } from '../game/sound'

const PROGRESS_KEY = 'sand-sort-progress'
/** How long the pour animation locks the board. */
export const POUR_MS = 650

export interface Pouring { from: number; to: number; color: Color; layers: number }

function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}')
    const unlocked = Math.max(1, Number(p.unlocked) || 1)
    const best: Record<number, number> = typeof p.best === 'object' && p.best ? p.best : {}
    return { level: Math.min(Math.max(1, Number(p.level) || 1), unlocked), unlocked, best }
  } catch {
    return { level: 1, unlocked: 1, best: {} as Record<number, number> }
  }
}

const clone = (s: State): State => s.map((b) => b.slice())

export function useGame() {
  const progress = reactive(loadProgress())

  // `?level=7` jumps straight to a level (handy for testing and sharing).
  const asked = Number(new URLSearchParams(location.search).get('level'))
  if (Number.isInteger(asked) && asked > 0) {
    progress.level = asked
    progress.unlocked = Math.max(progress.unlocked, asked)
  }

  watch(progress, (p) => {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)) } catch { /* ignore */ }
  })

  let initial: State = []
  const buckets = ref<State>([])
  const history = ref<State[]>([])
  const selected = ref<number | null>(null)
  const pouring = ref<Pouring | null>(null)
  const hint = ref<Move | null>(null)
  const shake = ref<number | null>(null)
  const message = ref('')
  const extraUsed = ref(false)

  const moves = computed(() => history.value.length)
  const won = computed(() => isSolved(buckets.value))
  const stuck = computed(() => !won.value && usefulMoves(buckets.value).length === 0)
  const best = computed<number | undefined>(() => progress.best[progress.level])

  let timers: ReturnType<typeof setTimeout>[] = []
  const later = (ms: number, fn: () => void) => timers.push(setTimeout(fn, ms))
  const clearTimers = () => { timers.forEach(clearTimeout); timers = [] }

  function load(level: number) {
    clearTimers()
    progress.level = level
    initial = generateLevel(level)
    restart()
  }

  function restart() {
    clearTimers()
    buckets.value = clone(initial)
    history.value = []
    selected.value = null
    pouring.value = null
    hint.value = null
    shake.value = null
    message.value = ''
    extraUsed.value = false
  }

  function nope(i: number) {
    playNope()
    shake.value = null
    // Restart the shake animation even when the same bucket is tapped twice.
    requestAnimationFrame(() => { shake.value = i })
    later(400, () => { if (shake.value === i) shake.value = null })
  }

  const pickable = (i: number) => buckets.value[i].length > 0 && !isComplete(buckets.value[i])

  function tap(i: number) {
    if (pouring.value || won.value) return
    hint.value = null
    message.value = ''
    const from = selected.value

    if (from === null) {
      if (!pickable(i)) return nope(i)
      selected.value = i
      playPick()
      return
    }
    if (from === i) {
      selected.value = null
      return
    }
    if (canPour(buckets.value, from, i)) return doPour(from, i)
    // Tapping another bucket with sand switches to it.
    if (pickable(i)) {
      selected.value = i
      playPick()
      return
    }
    nope(i)
  }

  function doPour(from: number, to: number) {
    const color = top(buckets.value[from])!
    const { state, moved } = pour(buckets.value, from, to)
    history.value.push(buckets.value)
    selected.value = null
    pouring.value = { from, to, color, layers: moved }
    playPour(moved)
    // Sand leaves the source right away and lands in the target as the stream arrives.
    const drained = clone(buckets.value)
    drained[from].length -= moved
    buckets.value = drained
    later(POUR_MS * 0.45, () => {
      buckets.value = state
      if (isComplete(state[to])) playComplete()
    })
    later(POUR_MS, () => {
      pouring.value = null
      if (isSolved(state)) finish()
    })
  }

  function finish() {
    playWin()
    const lv = progress.level
    const prev = progress.best[lv]
    if (prev === undefined || moves.value < prev) progress.best[lv] = moves.value
    progress.unlocked = Math.max(progress.unlocked, lv + 1)
  }

  function undo() {
    if (pouring.value || !history.value.length) return
    buckets.value = history.value.pop()!
    selected.value = null
    hint.value = null
    message.value = ''
  }

  /** One extra empty bucket per level. Undo keeps it. */
  function addBucket() {
    if (extraUsed.value || pouring.value || won.value) return
    extraUsed.value = true
    buckets.value = [...buckets.value, []]
    history.value = history.value.map((s) => [...s, []])
  }

  function showHint() {
    if (pouring.value || won.value) return
    selected.value = null
    const path = solve(buckets.value)
    if (!path?.length) {
      message.value = extraUsed.value
        ? '這樣解不開了，試試「復原」或「重來」吧'
        : '這樣解不開了，試試「復原」或「加一個桶子」吧'
      return
    }
    hint.value = path[0]
    later(2600, () => { hint.value = null })
  }

  const go = (level: number) => {
    if (level >= 1 && level <= progress.unlocked) load(level)
  }

  load(progress.level)

  return {
    progress, buckets, selected, pouring, hint, shake, message, extraUsed,
    moves, won, stuck, best,
    tap, undo, restart, addBucket, showHint, go,
  }
}
