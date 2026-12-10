<script setup lang="ts">
import type { Case } from '../game/cases'
import type { CaseState } from '../game/engine'

const props = defineProps<{ case: Case; state: CaseState }>()
defineEmits<{ close: []; restart: [] }>()

const found = () => props.case.clues.filter((c) => props.state.clues.includes(c.id))
</script>

<template>
  <div class="backdrop" @click.self="$emit('close')">
    <aside class="drawer" role="dialog" aria-modal="true" aria-labelledby="notes-title">
      <header>
        <h2 id="notes-title">📒 線索筆記</h2>
        <button class="x" aria-label="關閉" @click="$emit('close')">×</button>
      </header>
      <p class="count">已找到 {{ state.clues.length }} / {{ props.case.clues.length }} 個線索</p>
      <ul v-if="found().length" class="clues">
        <li v-for="c in found()" :key="c.id">
          <span class="icon" aria-hidden="true">{{ c.icon }}</span>
          <div>
            <strong>{{ c.title }}</strong>
            <p>{{ c.text }}</p>
          </div>
        </li>
      </ul>
      <p v-else class="none">還沒有線索。先到「現場調查」看看，或找嫌疑人問話吧。</p>
      <ul class="locked" aria-label="還沒找到的線索">
        <li v-for="n in props.case.clues.length - state.clues.length" :key="n">？？？</li>
      </ul>
      <button class="restart" @click="$emit('restart')">↺ 從頭開始調查</button>
    </aside>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 10;
  background: rgb(0 0 0 / .35);
  display: flex;
  justify-content: flex-end;
}
.drawer {
  width: min(400px, 100%);
  height: 100%;
  overflow-y: auto;
  padding: 18px;
  background: var(--panel);
  box-shadow: -10px 0 30px var(--shadow);
  animation: slide .25s ease-out;
}
header { display: flex; align-items: center; justify-content: space-between; }
h2 { margin: 0; font-size: 20px; }
.x { width: 34px; height: 34px; border-radius: 50%; font-size: 22px; background: var(--chip); padding: 0; }
.count { color: var(--muted); font-size: 13px; margin: 6px 0 14px; }
.clues, .locked { list-style: none; margin: 0; padding: 0; display: grid; gap: 10px; }
.clues li {
  display: flex;
  gap: 12px;
  padding: 12px;
  border-radius: 12px;
  background: var(--clue-bg);
  border: 1px solid var(--line);
}
.icon { font-size: 24px; }
.clues p { margin: 4px 0 0; font-size: 14px; line-height: 1.5; color: var(--muted); }
.locked { margin-top: 10px; }
.locked li {
  padding: 10px 12px;
  border-radius: 12px;
  border: 1px dashed var(--line);
  color: var(--muted);
  font-size: 13px;
}
.none { color: var(--muted); }
.restart { margin-top: 18px; padding: 10px 14px; border-radius: 999px; background: var(--chip); width: 100%; }
@keyframes slide { from { transform: translateX(30px); opacity: 0; } }
</style>
