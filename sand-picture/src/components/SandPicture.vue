<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref, watch } from 'vue'
import { COLORS, type Game, type Taken } from '../game/logic'
import type { DrainListener } from '../composables/useGame'

const props = defineProps<{
  game: Game
  round: number
  left: number
  onDrain: (fn: DrainListener) => () => void
}>()

const CELL = 24
/** Space under the picture where grains fall into the slots. */
const GAP = 28
const FALL_CELLS_PER_S = 30
const PARTICLE_S = 0.28

const canvas = ref<HTMLCanvasElement>()
const W = () => props.game.cols.length * CELL
const H = () => props.game.height * CELL

let seeds: number[][] = []
let offset: number[] = []
let particles: { x0: number; y0: number; x1: number; y1: number; t: number; color: string }[] = []
let raf = 0
let last = 0

function reset() {
  seeds = props.game.cols.map((c) => c.map(() => (Math.random() * 2 ** 31) | 0))
  offset = props.game.cols.map(() => 0)
  particles = []
  size()
  kick()
}

function size() {
  const el = canvas.value
  if (!el) return
  const dpr = window.devicePixelRatio || 1
  el.width = W() * dpr
  el.height = (H() + GAP) * dpr
  el.getContext('2d')!.setTransform(dpr, 0, 0, dpr, 0, 0)
}

function drained(taken: Taken[]) {
  const slots = props.game.slots.length
  for (const t of taken) {
    seeds[t.col]?.shift()
    offset[t.col] = (offset[t.col] ?? 0) + 1
    const x0 = t.col * CELL + CELL / 2
    const x1 = ((t.slot + 0.5) / slots) * W()
    for (let k = 0; k < 3; k++) {
      particles.push({
        x0: x0 + (Math.random() - 0.5) * CELL * 0.6,
        y0: H() - CELL / 2 + (Math.random() - 0.5) * CELL * 0.4,
        x1: x1 + (Math.random() - 0.5) * 10,
        y1: H() + GAP + 4,
        t: -k * 0.12,
        color: COLORS[t.color].hex,
      })
    }
  }
  kick()
}

function kick() {
  if (raf) return
  last = performance.now()
  raf = requestAnimationFrame(frame)
}

function frame(now: number) {
  const dt = Math.min(0.05, (now - last) / 1000)
  last = now
  let moving = false
  for (let c = 0; c < offset.length; c++) {
    if (offset[c] > 0) {
      offset[c] = Math.max(0, offset[c] - dt * FALL_CELLS_PER_S)
      moving = true
    }
  }
  for (const p of particles) p.t += dt / PARTICLE_S
  particles = particles.filter((p) => p.t < 1)
  draw()
  raf = moving || particles.length ? requestAnimationFrame(frame) : 0
}

/** Cheap repeatable pseudo-random numbers from a grain's seed. */
const bits = (seed: number, k: number) => ((seed >>> (k * 4)) & 15) / 15

function draw() {
  const el = canvas.value
  if (!el) return
  const ctx = el.getContext('2d')!
  const w = W(), h = H()
  ctx.clearRect(0, 0, w, h + GAP)

  // The picture, column by column; grains above a drained one slide down.
  props.game.cols.forEach((col, c) => {
    col.forEach((color, i) => {
      const x = c * CELL
      const y = h - (i + 1 + offset[c]) * CELL
      const seed = seeds[c]?.[i] ?? 0
      ctx.fillStyle = COLORS[color].hex
      ctx.fillRect(x, y, CELL + 0.5, CELL + 0.5)
      // Speckles make it look like sand.
      for (let k = 0; k < 6; k++) {
        const sx = x + 2 + bits(seed, k) * (CELL - 4)
        const sy = y + 2 + bits(seed, k + 2) * (CELL - 4)
        ctx.fillStyle = k % 2 ? 'rgb(255 255 255 / .35)' : 'rgb(0 0 0 / .13)'
        ctx.fillRect(sx, sy, 1.6, 1.6)
      }
    })
  })

  // Falling grains between the picture and the slots.
  for (const p of particles) {
    if (p.t < 0) continue
    const x = p.x0 + (p.x1 - p.x0) * p.t
    const y = p.y0 + (p.y1 - p.y0) * p.t * p.t
    ctx.fillStyle = p.color
    ctx.beginPath()
    ctx.arc(x, y, 2.6, 0, Math.PI * 2)
    ctx.fill()
  }
}

let off: (() => void) | undefined
onMounted(() => {
  off = props.onDrain(drained)
  reset()
})
onBeforeUnmount(() => {
  off?.()
  cancelAnimationFrame(raf)
})
watch(() => props.round, reset, { flush: 'post' })
</script>

<template>
  <div class="frame" :style="{ '--w': `${game.cols.length * CELL}px` }">
    <canvas
      ref="canvas"
      class="picture"
      role="img"
      :aria-label="`沙畫，還剩 ${left} 粒沙`"
      :style="{ aspectRatio: `${game.cols.length * CELL} / ${game.height * CELL + GAP}` }"
    />
  </div>
</template>

<style scoped>
.frame {
  width: min(var(--w), 100%);
  margin: 0 auto;
}
.picture {
  display: block;
  width: 100%;
  border-radius: 14px 14px 0 0;
  /* The glass box the sand sits in. */
  background:
    linear-gradient(transparent calc(100% - 28px), var(--chute) calc(100% - 28px));
  box-shadow: inset 0 0 0 3px var(--glass-edge);
}
</style>
