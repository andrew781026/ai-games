<script setup lang="ts">
const SHAPES = ['♥', '★', '✿', '♡', '✦']
const COLORS = ['var(--kitty)', 'var(--bunny)', 'var(--mint)', 'var(--peach)', 'var(--lavender)']

const pieces = Array.from({ length: 36 }, (_, i) => ({
  char: SHAPES[i % SHAPES.length],
  style: {
    left: `${Math.random() * 100}%`,
    color: COLORS[i % COLORS.length],
    fontSize: `${14 + Math.random() * 18}px`,
    animationDelay: `${Math.random() * 0.6}s`,
    animationDuration: `${1.8 + Math.random() * 1.4}s`,
    '--drift': `${(Math.random() - 0.5) * 160}px`,
    '--spin': `${(Math.random() - 0.5) * 720}deg`,
  },
}))
</script>

<template>
  <div class="confetti" aria-hidden="true">
    <span v-for="(p, i) in pieces" :key="i" :style="p.style">{{ p.char }}</span>
  </div>
</template>
