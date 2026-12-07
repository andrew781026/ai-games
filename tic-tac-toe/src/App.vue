<script setup lang="ts">
import { computed, ref } from 'vue'
import { useGame } from './composables/useGame'
import { NAMES } from './names'
import Board from './components/Board.vue'
import Controls from './components/Controls.vue'
import Scoreboard from './components/Scoreboard.vue'
import Confetti from './components/Confetti.vue'
import SettingsPanel from './components/SettingsPanel.vue'

const showSettings = ref(false)

const {
  board, current, mode, difficulty, humanPlays, thinking, scores,
  winner, draw, over, aiPlayer, play, reset, resetScores,
} = useGame()

const humanWon = computed(
  () => !!winner.value && (mode.value === 'pvp' || winner.value.player === humanPlays.value),
)

const status = computed(() => {
  if (winner.value) {
    const name = NAMES[winner.value.player]
    if (mode.value === 'cpu' && !humanWon.value) return `${name} (the computer) wins! Try again? 🥺`
    return `${name} wins! 🎉`
  }
  if (draw.value) return "It's a tie, everyone's a winner ✿"
  if (thinking.value) return `${NAMES[current.value]} is thinking`
  if (mode.value === 'cpu') return `Your turn, ${NAMES[current.value]} ♡`
  return `${NAMES[current.value]}'s turn ♡`
})

const labels = computed(() =>
  mode.value === 'cpu'
    ? { [humanPlays.value]: 'you', [aiPlayer.value]: 'cpu' } as Record<'X' | 'O', string>
    : { X: '', O: '' },
)

const locked = computed(
  () => over.value || thinking.value || (mode.value === 'cpu' && current.value !== humanPlays.value),
)

// Bump the key per game so confetti replays on each win.
const gameKey = computed(() => `${scores.X}-${scores.O}-${scores.draw}`)
</script>

<template>
  <main class="app">
    <header>
      <button class="gear" aria-label="Open settings" @click="showSettings = true">⚙️</button>
      <h1><span class="k">Kitty</span> <span class="vs">vs</span> <span class="b">Bunny</span></h1>
      <p class="sub">a very cute tic-tac-toe</p>
    </header>

    <Scoreboard :scores="scores" :current="current" :over="over" :labels="labels" />

    <p class="status" :class="{ win: winner, lose: winner && !humanWon }" aria-live="polite">
      {{ status }}<span v-if="thinking" class="dots"><i>.</i><i>.</i><i>.</i></span>
    </p>

    <Board
      :board="board"
      :win-line="winner?.line ?? null"
      :preview="locked ? null : current"
      :locked="locked"
      :draw="draw"
      @play="play"
    />

    <Controls
      v-model:mode="mode"
      v-model:difficulty="difficulty"
      v-model:human-plays="humanPlays"
      @new-game="reset"
      @reset-scores="resetScores"
    />

    <Confetti v-if="humanWon" :key="gameKey" />

    <Transition name="sheet">
      <SettingsPanel v-if="showSettings" @close="showSettings = false" />
    </Transition>
  </main>
</template>
