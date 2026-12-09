<script setup lang="ts">
import { CASES } from '../game/cases'
import { aiStatus, loadState } from '../composables/useCase'

defineEmits<{ open: [id: string] }>()

const progress = CASES.map((c) => {
  const s = loadState(c)
  return { solved: s.solved, stars: s.stars, clues: s.clues.length, total: c.clues.length, started: s.asked.length > 0 }
})
</script>

<template>
  <main class="home">
    <header>
      <div class="logo" aria-hidden="true">🕵️</div>
      <h1>偵探聊天室</h1>
      <p>在聊天室裡問話、調查現場、收集線索，找出真兇。</p>
    </header>

    <ul class="cases">
      <li v-for="(c, i) in CASES" :key="c.id">
        <button class="case" :aria-label="`案件 ${c.no}：${c.title}`" @click="$emit('open', c.id)">
          <span class="no">FILE {{ String(c.no).padStart(2, '0') }}</span>
          <strong>{{ c.title }}</strong>
          <span class="tagline">{{ c.tagline }}</span>
          <span class="meta">
            <span>難度 {{ '◆'.repeat(c.difficulty) }}{{ '◇'.repeat(3 - c.difficulty) }}</span>
            <span>嫌疑人 {{ c.characters.length }} 位</span>
            <span v-if="progress[i].solved" class="solved" data-testid="solved">
              已破案 {{ '★'.repeat(progress[i].stars) }}{{ '☆'.repeat(3 - progress[i].stars) }}
            </span>
            <span v-else-if="progress[i].started" class="started">調查中 · 線索 {{ progress[i].clues }}/{{ progress[i].total }}</span>
          </span>
        </button>
      </li>
    </ul>

    <p class="ai" :class="{ on: aiStatus.available }">
      <template v-if="!aiStatus.checked">檢查 AI 自由提問…</template>
      <template v-else-if="aiStatus.available">✨ AI 自由提問已開啟：除了選項，也可以自己打字問嫌疑人。</template>
      <template v-else>AI 未開啟：打字提問時，會找最接近的問題來回答。設定 Anthropic API 金鑰就能讓 AI 扮演嫌疑人。</template>
    </p>
  </main>
</template>

<style scoped>
.home {
  max-width: 620px;
  margin: 0 auto;
  padding: 40px 18px;
}
header { text-align: center; }
.logo { font-size: 48px; }
h1 { margin: 6px 0 4px; font-size: 32px; letter-spacing: 2px; }
header p { margin: 0; color: var(--muted); }

.cases { list-style: none; padding: 0; margin: 28px 0 0; display: grid; gap: 14px; }
.case {
  display: grid;
  gap: 6px;
  width: 100%;
  padding: 18px 20px;
  text-align: left;
  border-radius: 16px;
  background: var(--panel);
  border: 1px solid var(--line);
  box-shadow: 0 6px 20px var(--shadow);
}
.case:hover { border-color: var(--accent); transform: translateY(-1px); }
.no { font-size: 12px; letter-spacing: 2px; color: var(--accent); font-weight: 700; }
.case strong { font-size: 20px; }
.tagline { color: var(--muted); font-size: 14px; line-height: 1.5; }
.meta { display: flex; flex-wrap: wrap; gap: 6px 14px; margin-top: 4px; font-size: 13px; color: var(--muted); }
.solved { color: var(--good); font-weight: 700; }
.started { color: var(--accent); }

.ai {
  margin-top: 22px;
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--chip);
  color: var(--muted);
  font-size: 13px;
  text-align: center;
}
.ai.on { color: var(--text); }
</style>
