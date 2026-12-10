<script setup lang="ts">
import { computed, ref } from 'vue'
import type { Case } from '../game/cases'
import type { CaseState, Verdict } from '../game/engine'

const props = defineProps<{
  case: Case
  state: CaseState
  accuse: (culprit: string, answers: number[]) => Verdict
  nextCase: Case | null
}>()
defineEmits<{ close: []; open: [id: string]; back: [] }>()

/** 0 = pick the culprit, 1..n = deductions, then the result. */
const step = ref(props.state.solved ? -1 : 0)
const culprit = ref<string | null>(null)
const answers = ref<number[]>([])
const verdict = ref<Verdict | null>(null)

const total = props.case.deductions.length
const deduction = computed(() => props.case.deductions[step.value - 1])
const culpritChar = computed(() => props.case.characters.find((c) => c.id === props.case.culprit)!)

function pick(id: string) {
  culprit.value = id
  step.value = 1
}

function answer(i: number) {
  answers.value[step.value - 1] = i
  if (step.value < total) step.value++
  else {
    verdict.value = props.accuse(culprit.value!, answers.value)
    step.value = verdict.value.correct ? -1 : -2
  }
}

function retry() {
  culprit.value = null
  answers.value = []
  verdict.value = null
  step.value = 0
}
</script>

<template>
  <div class="backdrop" @click.self="$emit('close')">
    <div class="modal" role="dialog" aria-modal="true" aria-labelledby="accuse-title">
      <button class="x" aria-label="關閉" @click="$emit('close')">×</button>

      <!-- Step 0: who did it -->
      <template v-if="step === 0">
        <h2 id="accuse-title">🔎 兇手是誰？</h2>
        <p class="hint">想清楚再指認。指認錯誤會影響破案評價。</p>
        <div class="people">
          <button v-for="c in props.case.characters" :key="c.id" class="person" @click="pick(c.id)">
            <span class="avatar" :style="{ background: c.color }" aria-hidden="true">{{ c.avatar }}</span>
            <strong>{{ c.name }}</strong>
            <small>{{ c.role }}</small>
          </button>
        </div>
      </template>

      <!-- Steps 1..n: how and why -->
      <template v-else-if="step > 0 && deduction">
        <p class="progress">推理 {{ step }} / {{ total }}</p>
        <h2 id="accuse-title">{{ deduction.ask }}</h2>
        <div class="choices">
          <button v-for="(text, i) in deduction.choices" :key="i" class="choice" @click="answer(i)">{{ text }}</button>
        </div>
        <button class="link" @click="retry">← 重新選兇手</button>
      </template>

      <!-- Wrong -->
      <template v-else-if="step === -2 && verdict">
        <h2 id="accuse-title">🤔 推理有誤……</h2>
        <p class="wrong" data-testid="verdict">
          {{ verdict.total }} 個推理裡，答對了 {{ verdict.right }} 個。<br />
          嫌疑人們露出了困惑的表情。再回去調查看看吧。
        </p>
        <div class="buttons">
          <button class="ghost" @click="$emit('close')">繼續調查</button>
          <button class="primary" @click="retry">再推理一次</button>
        </div>
      </template>

      <!-- Solved: the reveal -->
      <template v-else-if="step === -1">
        <h2 id="accuse-title">✨ 真相只有揭開的那一刻</h2>
        <p class="stars" data-testid="stars" :aria-label="`破案評價 ${props.state.stars} 顆星`">
          {{ '★'.repeat(props.state.stars) }}{{ '☆'.repeat(3 - props.state.stars) }}
        </p>
        <ol class="story">
          <li v-for="(line, i) in props.case.reveal" :key="'r' + i" class="me" :style="{ '--i': i }">{{ line }}</li>
          <li v-for="(line, i) in props.case.confession" :key="'c' + i" class="them" :style="{ '--i': props.case.reveal.length + i }">
            <span class="avatar sm" :style="{ background: culpritChar.color }" aria-hidden="true">{{ culpritChar.avatar }}</span>
            <span><b>{{ culpritChar.name }}</b>{{ line }}</span>
          </li>
        </ol>
        <p class="summary">線索 {{ props.state.clues.length }}/{{ props.case.clues.length }} · 指認錯誤 {{ props.state.wrong }} 次</p>
        <div class="buttons">
          <button class="ghost" @click="$emit('back')">案件列表</button>
          <button v-if="props.nextCase" class="primary" @click="$emit('open', props.nextCase.id)">下一個案件 →</button>
        </div>
      </template>
    </div>
  </div>
</template>

<style scoped>
.backdrop {
  position: fixed;
  inset: 0;
  z-index: 20;
  display: grid;
  place-items: center;
  padding: 16px;
  background: rgb(0 0 0 / .45);
}
.modal {
  position: relative;
  width: min(560px, 100%);
  max-height: 100%;
  overflow-y: auto;
  padding: 24px 22px 20px;
  border-radius: 20px;
  background: var(--panel);
  box-shadow: 0 20px 60px var(--shadow);
  animation: pop .25s ease-out;
}
.x { position: absolute; top: 12px; right: 12px; width: 34px; height: 34px; border-radius: 50%; font-size: 22px; padding: 0; background: var(--chip); }
h2 { margin: 0 34px 8px 0; font-size: 20px; line-height: 1.4; }
.hint, .progress { margin: 0 0 14px; color: var(--muted); font-size: 13px; }
.progress { color: var(--accent); font-weight: 700; margin-bottom: 4px; }

.people { display: grid; grid-template-columns: repeat(auto-fill, minmax(140px, 1fr)); gap: 10px; }
.person {
  display: grid;
  justify-items: center;
  gap: 4px;
  padding: 14px 8px;
  border-radius: 14px;
  background: var(--chip);
  border: 1.5px solid transparent;
}
.person:hover { border-color: var(--accent); }
.person small { color: var(--muted); font-size: 12px; }
.avatar { display: grid; place-items: center; width: 52px; height: 52px; border-radius: 50%; font-size: 26px; }
.avatar.sm { width: 28px; height: 28px; font-size: 15px; flex: none; }

.choices { display: grid; gap: 8px; margin-top: 10px; }
.choice {
  padding: 12px 14px;
  border-radius: 12px;
  background: var(--chip);
  border: 1.5px solid transparent;
  text-align: left;
  line-height: 1.5;
}
.choice:hover { border-color: var(--accent); }
.link { margin-top: 14px; background: none; color: var(--muted); font-size: 13px; padding: 0; }

.wrong { line-height: 1.7; color: var(--muted); }
.stars { margin: 0 0 10px; font-size: 28px; color: var(--gold); letter-spacing: 4px; }
.story { list-style: none; margin: 0; padding: 0; display: grid; gap: 8px; }
.story li {
  padding: 9px 13px;
  border-radius: 14px;
  line-height: 1.6;
  animation: in .4s ease-out both;
  animation-delay: calc(var(--i) * .35s);
}
.story .me { background: var(--accent); color: var(--on-accent); margin-left: 12%; }
.story .them { display: flex; gap: 8px; background: var(--bubble); margin-right: 12%; }
.story .them b { display: block; font-size: 12px; color: var(--muted); }
.summary { margin: 14px 0 0; color: var(--muted); font-size: 13px; text-align: center; }

.buttons { display: flex; gap: 10px; justify-content: flex-end; margin-top: 18px; }
.buttons button { padding: 10px 18px; border-radius: 999px; }
.primary { background: var(--accent); color: var(--on-accent); }
.ghost { background: var(--chip); }

@keyframes pop { from { transform: scale(.96); opacity: 0; } }
@keyframes in { from { opacity: 0; transform: translateY(8px); } }
</style>
