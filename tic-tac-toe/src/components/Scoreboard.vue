<script setup lang="ts">
import type { Player } from '../game/logic'
import { NAMES } from '../names'
import Mark from './Mark.vue'

defineProps<{
  scores: { X: number; O: number; draw: number }
  current: Player
  over: boolean
  labels: Record<Player, string>
}>()
</script>

<template>
  <div class="scoreboard">
    <div class="score kitty" :class="{ active: !over && current === 'X' }">
      <span class="avatar"><Mark player="X" /></span>
      <span class="who">{{ NAMES.X }}<small v-if="labels.X">{{ labels.X }}</small></span>
      <strong>{{ scores.X }}</strong>
    </div>
    <div class="score tie">
      <span class="avatar flower" aria-hidden="true">✿</span>
      <span class="who">Ties</span>
      <strong>{{ scores.draw }}</strong>
    </div>
    <div class="score bunny" :class="{ active: !over && current === 'O' }">
      <span class="avatar"><Mark player="O" /></span>
      <span class="who">{{ NAMES.O }}<small v-if="labels.O">{{ labels.O }}</small></span>
      <strong>{{ scores.O }}</strong>
    </div>
  </div>
</template>
