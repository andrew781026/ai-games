<script setup lang="ts">
import { computed, nextTick, ref, watch } from 'vue'
import { COLORS, type Move, type State } from '../game/logic'
import type { Pouring } from '../composables/useGame'
import { POUR_MS } from '../composables/useGame'
import Bucket from './Bucket.vue'

const props = defineProps<{
  buckets: State
  selected: number | null
  pouring: Pouring | null
  hint: Move | null
  shake: number | null
  showMarks: boolean
  locked: boolean
}>()
defineEmits<{ tap: [i: number] }>()

const board = ref<HTMLElement>()

// Lay the buckets out in even rows of at most 6.
const perRow = computed(() => {
  const n = props.buckets.length
  return Math.ceil(n / Math.ceil(n / 6))
})

const stream = ref<{ d: string; color: string; dir: number } | null>(null)

watch(
  () => props.pouring,
  async (p) => {
    if (!p) { stream.value = null; return }
    await nextTick()
    const el = board.value
    if (!el) return
    const items = el.querySelectorAll<HTMLElement>('.bucket')
    const a = items[p.from]?.getBoundingClientRect()
    const b = items[p.to]?.getBoundingClientRect()
    const o = el.getBoundingClientRect()
    if (!a || !b) return
    const dir = b.left + b.width / 2 >= a.left + a.width / 2 ? 1 : -1
    const sx = a.left - o.left + a.width / 2 + dir * a.width * 0.55
    const sy = a.top - o.top + 4
    const tx = b.left - o.left + b.width / 2
    const ty = b.top - o.top + 40
    const cy = Math.min(sy, ty) - 50
    stream.value = { d: `M${sx},${sy} Q${(sx + tx) / 2},${cy} ${tx},${ty}`, color: COLORS[p.color].hex, dir }
  },
)

const tiltOf = (i: number) => (props.pouring?.from === i ? stream.value?.dir ?? 1 : 0)
const hintOf = (i: number) => (props.hint?.from === i ? 'from' : props.hint?.to === i ? 'to' : null)
</script>

<template>
  <section ref="board" class="board" :style="{ '--cols': perRow }" :data-pouring="pouring ? '' : undefined" aria-label="桶子">
    <Bucket
      v-for="(sand, i) in buckets"
      :key="i"
      :sand="sand"
      :index="i"
      :selected="selected === i"
      :tilt="tiltOf(i)"
      :hint="hintOf(i)"
      :shaking="shake === i"
      :show-marks="showMarks"
      :disabled="locked"
      @tap="$emit('tap', i)"
    />
    <svg v-if="stream" class="stream" aria-hidden="true" :style="{ '--pour-ms': `${POUR_MS}ms` }">
      <path :d="stream.d" :stroke="stream.color" class="grains a" />
      <path :d="stream.d" :stroke="stream.color" class="grains b" />
    </svg>
  </section>
</template>

<style scoped>
.board {
  position: relative;
  display: grid;
  grid-template-columns: repeat(var(--cols), auto);
  justify-content: center;
  gap: 14px clamp(8px, 3vw, 20px);
  padding: 22px 6px 18px;
}
.stream {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  overflow: visible;
  pointer-events: none;
  animation: fade var(--pour-ms) ease both;
}
.grains {
  fill: none;
  stroke-linecap: round;
  animation: flow .35s linear infinite;
}
.grains.a { stroke-width: 8; stroke-dasharray: 0.1 7; }
.grains.b { stroke-width: 5; stroke-dasharray: 0.1 4; stroke-dashoffset: 3; opacity: .75; animation-duration: .25s; }

@keyframes flow { to { stroke-dashoffset: -32; } }
@keyframes fade {
  0%, 15% { opacity: 0; }
  30%, 75% { opacity: 1; }
  100% { opacity: 0; }
}
</style>
