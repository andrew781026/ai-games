<script setup lang="ts">
import { onMounted, onUnmounted, ref } from 'vue'
import { settings, THEMES, TRACKS } from '../settings'
import { playPlace, playWin } from '../game/sound'

const emit = defineEmits<{ close: [] }>()
const panel = ref<HTMLElement>()

const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') emit('close') }
onMounted(() => {
  window.addEventListener('keydown', onKey)
  panel.value?.querySelector<HTMLElement>('button')?.focus()
})
onUnmounted(() => window.removeEventListener('keydown', onKey))

let flip = false
function testSfx() {
  flip = !flip
  playPlace(flip ? 'X' : 'O')
}
</script>

<template>
  <div class="backdrop" @click.self="emit('close')">
    <section ref="panel" class="settings" role="dialog" aria-modal="true" aria-labelledby="settings-title">
      <header class="settings-head">
        <h2 id="settings-title">⚙️ Settings</h2>
        <button class="close" aria-label="Close settings" @click="emit('close')">✕</button>
      </header>

      <h3>🎨 Background</h3>
      <div class="swatches" role="radiogroup" aria-label="Background color">
        <button
          v-for="t in THEMES" :key="t.value"
          class="swatch" :class="{ on: settings.theme === t.value }"
          role="radio" :aria-checked="settings.theme === t.value"
          @click="settings.theme = t.value"
        >
          <span class="chip" :style="{ background: t.swatch }" />
          <span class="name">{{ t.label }}</span>
        </button>
      </div>

      <h3>🔔 Sound effects</h3>
      <div class="row">
        <label class="toggle">
          <input v-model="settings.sfxOn" type="checkbox" />
          <span class="track"><span class="knob" /></span>
          <span>{{ settings.sfxOn ? 'On' : 'Off' }}</span>
        </label>
        <button class="btn mini" :disabled="!settings.sfxOn || settings.muted" @click="testSfx">▶ Test</button>
      </div>
      <label class="slider">
        <span>Volume</span>
        <input
          v-model.number="settings.sfxVolume" type="range" min="0" max="1" step="0.05"
          :disabled="!settings.sfxOn" @change="playWin()"
        />
        <output>{{ Math.round(settings.sfxVolume * 100) }}%</output>
      </label>

      <h3>🎵 Music</h3>
      <div class="pills small" role="radiogroup" aria-label="Background music">
        <button
          v-for="t in TRACKS" :key="t.value"
          class="pill" :class="{ on: settings.music === t.value }"
          role="radio" :aria-checked="settings.music === t.value"
          @click="settings.music = t.value"
        >{{ t.label }}</button>
      </div>
      <label class="slider">
        <span>Volume</span>
        <input
          v-model.number="settings.musicVolume" type="range" min="0" max="1" step="0.05"
          :disabled="settings.music === 'none'"
        />
        <output>{{ Math.round(settings.musicVolume * 100) }}%</output>
      </label>

      <p v-if="settings.muted" class="note">
        🔇 Everything is muted right now.
        <button class="link" @click="settings.muted = false">Unmute</button>
      </p>
    </section>
  </div>
</template>
