import { computed, reactive, shallowRef, triggerRef, watch } from 'vue'
import {
  canCatch, freeSlot, generateLevel, isStuck, isWon, levelInfo, sandLeft, step, tap as tapLine,
  type Game, type Taken,
} from '../game/logic'
import { PICTURES } from '../game/pictures'
import {
  playComplete, playNope, playPick, playStuck, playWin, settings, startHiss, stopHiss,
} from '../game/sound'

const PROGRESS_KEY = 'sand-picture-progress'
/** Time between grains. */
export const STEP_MS = 45

function loadProgress() {
  try {
    const p = JSON.parse(localStorage.getItem(PROGRESS_KEY) ?? '{}')
    const unlocked = Math.max(1, Number(p.unlocked) || 1)
    return { level: Math.min(Math.max(1, Number(p.level) || 1), unlocked), unlocked }
  } catch {
    return { level: 1, unlocked: 1 }
  }
}

export type DrainListener = (taken: Taken[]) => void

export function useGame() {
  const progress = reactive(loadProgress())

  // `?level=7` jumps straight to a level.
  const asked = Number(new URLSearchParams(location.search).get('level'))
  if (Number.isInteger(asked) && asked > 0) {
    progress.level = asked
    progress.unlocked = Math.max(progress.unlocked, asked)
  }
  watch(progress, (p) => {
    try { localStorage.setItem(PROGRESS_KEY, JSON.stringify(p)) } catch { /* ignore */ }
  })

  const game = shallowRef<Game>(generateLevel(progress.level))
  /** Bumped whenever a level (re)starts, so the picture redraws from scratch. */
  const round = shallowRef(0)
  const extraUsed = shallowRef(false)
  const taps = shallowRef(0)
  const total = shallowRef(sandLeft(game.value))
  const shakeLine = shallowRef<number | null>(null)

  const won = computed(() => isWon(game.value))
  const stuck = computed(() => isStuck(game.value))
  const busy = computed(() => canCatch(game.value))
  const left = computed(() => sandLeft(game.value))
  const pictureName = computed(() => PICTURES[levelInfo(progress.level).picture].name)

  const listeners = new Set<DrainListener>()
  const onDrain = (fn: DrainListener) => {
    listeners.add(fn)
    return () => listeners.delete(fn)
  }

  let timer: ReturnType<typeof setInterval> | undefined
  function stopTimer() {
    clearInterval(timer)
    timer = undefined
    stopHiss()
  }

  /** Drain a grain at a time while any bucket can catch something. */
  function run() {
    if (timer || !canCatch(game.value)) return
    startHiss()
    timer = setInterval(() => {
      const g = game.value
      const { taken, filled } = step(g)
      triggerRef(game)
      if (taken.length) listeners.forEach((fn) => fn(taken))
      if (filled.length) playComplete()
      if (canCatch(g)) return
      stopTimer()
      if (isWon(g)) finish()
      else if (isStuck(g)) playStuck()
    }, STEP_MS)
  }

  function finish() {
    playWin()
    progress.unlocked = Math.max(progress.unlocked, progress.level + 1)
  }

  function load(level: number) {
    stopTimer()
    progress.level = level
    game.value = generateLevel(level)
    total.value = sandLeft(game.value)
    extraUsed.value = false
    taps.value = 0
    round.value++
  }

  function tap(line: number) {
    if (won.value) return
    const g = game.value
    if (!g.queues[line]?.length) return
    if (freeSlot(g) < 0) {
      playNope()
      shakeLine.value = null
      requestAnimationFrame(() => { shakeLine.value = line })
      setTimeout(() => { if (shakeLine.value === line) shakeLine.value = null }, 400)
      return
    }
    tapLine(g, line)
    taps.value++
    triggerRef(game)
    playPick()
    run()
  }

  /** One more slot, once per level. */
  function addSlot() {
    if (extraUsed.value || won.value) return
    extraUsed.value = true
    game.value.slots.push(null)
    triggerRef(game)
  }

  const restart = () => load(progress.level)
  const go = (level: number) => {
    if (level >= 1 && level <= progress.unlocked) load(level)
  }

  watch(() => settings.sound, (on) => {
    if (!on) stopHiss()
    else if (timer) startHiss()
  })

  return {
    progress, game, round, extraUsed, taps, total, left, shakeLine, pictureName,
    won, stuck, busy,
    tap, addSlot, restart, go, onDrain,
  }
}
