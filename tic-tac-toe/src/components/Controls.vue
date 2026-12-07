<script setup lang="ts">
import type { Difficulty, Player } from '../game/logic'
import type { Mode } from '../composables/useGame'
import { NAMES } from '../names'
import { settings } from '../settings'

const mode = defineModel<Mode>('mode', { required: true })
const difficulty = defineModel<Difficulty>('difficulty', { required: true })
const humanPlays = defineModel<Player>('humanPlays', { required: true })
defineEmits<{ newGame: []; resetScores: [] }>()

const modes: { value: Mode; label: string }[] = [
  { value: 'cpu', label: '🤖 Vs Computer' },
  { value: 'pvp', label: '👯 2 Players' },
]
const levels: { value: Difficulty; label: string }[] = [
  { value: 'easy', label: 'Easy 🍼' },
  { value: 'medium', label: 'Medium 🍓' },
  { value: 'hard', label: 'Hard 🌶️' },
]
</script>

<template>
  <div class="controls">
    <div class="pills" role="radiogroup" aria-label="Game mode">
      <button
        v-for="m in modes" :key="m.value"
        class="pill" :class="{ on: mode === m.value }"
        role="radio" :aria-checked="mode === m.value"
        @click="mode = m.value"
      >{{ m.label }}</button>
    </div>

    <template v-if="mode === 'cpu'">
      <div class="pills small" role="radiogroup" aria-label="Difficulty">
        <button
          v-for="l in levels" :key="l.value"
          class="pill" :class="{ on: difficulty === l.value }"
          role="radio" :aria-checked="difficulty === l.value"
          @click="difficulty = l.value"
        >{{ l.label }}</button>
      </div>
      <div class="pills small" role="radiogroup" aria-label="Play as">
        <span class="hint">Play as</span>
        <button
          v-for="p in (['X', 'O'] as const)" :key="p"
          class="pill" :class="{ on: humanPlays === p }"
          role="radio" :aria-checked="humanPlays === p"
          @click="humanPlays = p"
        >{{ p === 'X' ? '🐱' : '🐰' }} {{ NAMES[p] }}</button>
      </div>
    </template>

    <div class="actions">
      <button class="btn primary" @click="$emit('newGame')">♡ New Game</button>
      <button class="btn" @click="$emit('resetScores')">Reset Scores</button>
      <button
        class="btn icon"
        :aria-label="settings.muted ? 'Unmute all sounds' : 'Mute all sounds'"
        :aria-pressed="settings.muted"
        @click="settings.muted = !settings.muted"
      >{{ settings.muted ? '🔇' : '🔊' }}</button>
    </div>
  </div>
</template>
