<script setup lang="ts">
import { computed } from 'vue'
import type { Cell, Player } from '../game/logic'
import { NAMES } from '../names'
import Mark from './Mark.vue'

const props = defineProps<{
  value: Cell
  index: number
  preview: Player | null
  winning: boolean
  disabled: boolean
}>()
defineEmits<{ play: [] }>()

const label = computed(() => {
  const pos = `Row ${Math.floor(props.index / 3) + 1}, column ${(props.index % 3) + 1}`
  return `${pos}, ${props.value ? NAMES[props.value] : 'empty'}`
})
</script>

<template>
  <button
    class="cell"
    :class="{ filled: value, winning, playable: !value && !disabled }"
    :aria-label="label"
    :disabled="disabled || !!value"
    @click="$emit('play')"
  >
    <Transition name="pop">
      <span v-if="value" :key="value" class="mark-wrap"><Mark :player="value" /></span>
    </Transition>
    <span v-if="!value && preview && !disabled" class="ghost"><Mark :player="preview" /></span>
  </button>
</template>
