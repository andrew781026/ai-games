<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { findCase } from './game/cases'
import { checkAi } from './composables/useCase'
import Home from './components/Home.vue'
import CaseView from './components/CaseView.vue'

// `#/case/train` opens a case; anything else shows the case list.
const hash = ref(location.hash)
window.addEventListener('hashchange', () => { hash.value = location.hash })
const open = computed(() => findCase(hash.value.match(/^#\/case\/([\w-]+)/)?.[1] ?? ''))

const go = (id: string | null) => { location.hash = id ? `#/case/${id}` : '' }

onMounted(checkAi)
</script>

<template>
  <CaseView v-if="open" :key="open.id" :case="open" @back="go(null)" @open="go" />
  <Home v-else @open="go" />
</template>
