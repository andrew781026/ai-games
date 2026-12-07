<script setup lang="ts">
import type { Board, Player } from '../game/logic'
import Cell from './Cell.vue'

defineProps<{
  board: Board
  winLine: number[] | null
  preview: Player | null
  locked: boolean
  draw: boolean
}>()
defineEmits<{ play: [index: number] }>()
</script>

<template>
  <div class="board" :class="{ sleepy: draw }" role="grid" aria-label="Tic-tac-toe board">
    <Cell
      v-for="(value, i) in board"
      :key="i"
      :index="i"
      :value="value"
      :preview="preview"
      :winning="!!winLine?.includes(i)"
      :disabled="locked"
      @play="$emit('play', i)"
    />
    <span v-if="draw" class="zzz" aria-hidden="true">z<small>z</small><small>z</small></span>
  </div>
</template>
