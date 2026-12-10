<script setup lang="ts">
import { computed } from 'vue'
import { CAPACITY, COLORS, isComplete, type Bucket } from '../game/logic'

const props = defineProps<{
  sand: Bucket
  index: number
  selected: boolean
  /** Tilt left (-1) or right (1) while pouring out of this bucket. */
  tilt: number
  hint: 'from' | 'to' | null
  shaking: boolean
  showMarks: boolean
  disabled: boolean
}>()
defineEmits<{ tap: [] }>()

const done = computed(() => isComplete(props.sand))

const label = computed(() => {
  const n = `第 ${props.index + 1} 桶`
  if (!props.sand.length) return `${n}：空的`
  const names = props.sand.map((c) => COLORS[c].name).join('、')
  return `${n}：${names}（由下到上，${props.sand.length}/${CAPACITY}）${done.value ? '，完成' : ''}`
})
</script>

<template>
  <button
    class="bucket"
    type="button"
    :class="{
      selected, done, shaking,
      'tilt-left': tilt < 0, 'tilt-right': tilt > 0,
      'hint-from': hint === 'from', 'hint-to': hint === 'to',
    }"
    :aria-label="label"
    :aria-pressed="selected"
    :data-sand="sand.join(',')"
    :disabled="disabled"
    @click="$emit('tap')"
  >
    <span class="lift">
      <span class="handle" />
      <span class="pail">
        <span class="body">
          <TransitionGroup name="sand" tag="span" class="layers">
            <span
              v-for="(c, k) in sand"
              :key="k"
              class="layer"
              :class="{ top: k === sand.length - 1 }"
              :style="{ '--c': COLORS[c].hex }"
            ><i v-if="showMarks" aria-hidden="true">{{ COLORS[c].mark }}</i></span>
          </TransitionGroup>
          <span class="shine" />
        </span>
        <span class="rim" />
      </span>
      <span v-if="done" class="star" aria-hidden="true">★</span>
    </span>
    <span v-if="hint" class="hint-tag" aria-hidden="true">{{ hint === 'from' ? '拿這桶' : '倒這裡' }}</span>
  </button>
</template>

<style scoped>
.bucket {
  --w: 58px;
  --layer-h: 24px;
  position: relative;
  width: var(--w);
  padding: 28px 0 6px;
  border: 0;
  background: none;
  box-shadow: none;
  cursor: pointer;
  font: inherit;
  -webkit-tap-highlight-color: transparent;
}
.bucket:disabled { cursor: default; opacity: 1; }
.bucket:not(:disabled):active { transform: none; box-shadow: none; }
.bucket:focus-visible { outline: none; }
.bucket:focus-visible .pail { filter: drop-shadow(0 0 0 #fff) drop-shadow(0 0 4px var(--focus)); }

.lift {
  position: relative;
  display: block;
  transition: transform .28s var(--spring);
  transform-origin: 50% 85%;
}
.selected .lift { transform: translateY(-20px); }
.tilt-left .lift { transform: translateY(-26px) rotate(-38deg); transition-duration: .22s; }
.tilt-right .lift { transform: translateY(-26px) rotate(38deg); transition-duration: .22s; }
.shaking .lift { animation: shake .36s ease; }

.handle {
  position: absolute;
  left: 14%;
  right: 14%;
  top: -20px;
  height: 34px;
  border: 3px solid var(--handle);
  border-bottom: 0;
  border-radius: 50% 50% 0 0 / 80% 80% 0 0;
}

.pail {
  position: relative;
  display: block;
  filter: drop-shadow(0 3px 0 var(--pail-shadow));
}
.body {
  position: relative;
  display: block;
  height: calc(var(--layer-h) * 4 + 10px);
  background: var(--pail);
  clip-path: polygon(0 0, 100% 0, 87% 100%, 13% 100%);
  overflow: hidden;
}
.layers {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column-reverse;
}
.layer {
  position: relative;
  flex: 0 0 var(--layer-h);
  display: grid;
  place-items: center;
  background-color: var(--c);
  /* Speckles make it look like sand. */
  background-image:
    radial-gradient(rgb(255 255 255 / .45) .8px, transparent 1.4px),
    radial-gradient(rgb(0 0 0 / .16) .8px, transparent 1.4px),
    linear-gradient(rgb(255 255 255 / .12), rgb(0 0 0 / .08));
  background-size: 6px 6px, 5px 5px, 100% 100%;
  background-position: 0 0, 2px 3px, 0 0;
  transform-origin: 50% 100%;
}
.layer.top {
  /* A little mound on the top layer. */
  border-radius: 45% 45% 0 0 / 5px 5px 0 0;
}
.layer i {
  font-style: normal;
  font-size: 13px;
  line-height: 1;
  color: rgb(0 0 0 / .45);
  text-shadow: 0 1px 0 rgb(255 255 255 / .4);
}
.shine {
  position: absolute;
  top: 6px;
  bottom: 10px;
  left: 18%;
  width: 6px;
  border-radius: 3px;
  background: rgb(255 255 255 / .45);
  pointer-events: none;
}
.rim {
  position: absolute;
  left: -3px;
  right: -3px;
  top: -4px;
  height: 8px;
  border-radius: 4px;
  background: var(--rim);
}
.done .rim { background: var(--gold); box-shadow: 0 0 10px var(--gold); }
.star {
  position: absolute;
  left: 50%;
  top: -38px;
  translate: -50% 0;
  color: var(--gold);
  font-size: 18px;
  text-shadow: 0 1px 0 rgb(0 0 0 / .15);
  animation: pop .5s var(--spring) both;
}

.hint-from .pail, .hint-to .pail { animation: glow 0.9s ease-in-out infinite alternate; }
.hint-tag {
  position: absolute;
  left: 50%;
  bottom: -20px;
  translate: -50% 0;
  white-space: nowrap;
  font-size: 12px;
  font-weight: 600;
  color: var(--hint);
  animation: pop .3s var(--spring) both;
}

/* Sand pouring in grows up from the bottom; sand pouring out shrinks away. */
.sand-enter-active { transition: transform .26s ease-out; }
.sand-leave-active { transition: transform .2s ease-in, opacity .2s; }
.sand-enter-from { transform: scaleY(0); }
.sand-leave-to { transform: scaleY(0); opacity: 0; }

@keyframes shake {
  20%, 60% { transform: translateX(-5px); }
  40%, 80% { transform: translateX(5px); }
}
@keyframes pop { from { transform: scale(0); opacity: 0; } }
@keyframes glow {
  from { filter: drop-shadow(0 3px 0 var(--pail-shadow)); }
  to { filter: drop-shadow(0 0 8px var(--hint)) drop-shadow(0 0 2px var(--hint)); }
}

@media (max-width: 420px) {
  .bucket { --w: 48px; --layer-h: 21px; }
}
@media (prefers-reduced-motion: reduce) {
  .lift, .sand-enter-active, .sand-leave-active { transition-duration: 0s; }
  .shaking .lift, .hint-from .pail, .hint-to .pail { animation: none; }
}
</style>
