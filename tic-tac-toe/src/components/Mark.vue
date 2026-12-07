<script setup lang="ts">
import type { Player } from '../game/logic'
import KittyMark from './KittyMark.vue'
import BunnyMark from './BunnyMark.vue'

defineProps<{ player: Player }>()
</script>

<template>
  <KittyMark v-if="player === 'X'" />
  <BunnyMark v-else />
</template>
