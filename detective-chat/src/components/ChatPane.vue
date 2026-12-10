<script setup lang="ts">
import { nextTick, ref, watch } from 'vue'
import { SCENE, type Case } from '../game/cases'
import type { useCase } from '../composables/useCase'

const props = defineProps<{
  case: Case
  contact: { id: string; name: string; role: string; avatar: string; color: string; greeting?: string }
  game: ReturnType<typeof useCase>
  ai: boolean
}>()

const { messages, questions, typing, waitingFor, busy, error, ask, askFree } = props.game
const isScene = props.contact.id === SCENE
const draft = ref('')
const list = ref<HTMLElement>()

const clueText = (id?: string) => props.case.clues.find((c) => c.id === id)?.text ?? ''

async function scrollDown() {
  await nextTick()
  list.value?.scrollTo({ top: list.value.scrollHeight, behavior: 'smooth' })
}
watch(() => [messages.value.length, typing.value, waitingFor.value], scrollDown, { immediate: true })

async function send() {
  if (await askFree(draft.value)) draft.value = ''
}
</script>

<template>
  <section class="pane" :aria-label="`與${contact.name}的對話`" :data-busy="busy ? '' : undefined">
    <header class="who">
      <span class="avatar" :style="{ background: contact.color }" aria-hidden="true">{{ contact.avatar }}</span>
      <div>
        <strong>{{ contact.name }}</strong>
        <small>{{ contact.role }}</small>
      </div>
    </header>

    <ol ref="list" class="messages" aria-live="polite">
      <li v-if="contact.greeting" class="msg them">
        <span class="avatar sm" :style="{ background: contact.color }" aria-hidden="true">{{ contact.avatar }}</span>
        <p>{{ contact.greeting }}</p>
      </li>
      <li v-for="m in messages" :key="m.id" class="msg" :class="m.kind" :data-testid="`msg-${m.kind}`">
        <template v-if="m.kind === 'them'">
          <span class="avatar sm" :style="{ background: contact.color }" aria-hidden="true">{{ contact.avatar }}</span>
          <p>{{ m.text }}<span v-if="m.ai" class="ai-tag" title="這段回答由 AI 扮演">AI</span></p>
        </template>
        <div v-else-if="m.kind === 'clue'" class="card">
          <strong>{{ m.text }}</strong>
          <span>{{ clueText(m.clue) }}</span>
        </div>
        <p v-else>{{ m.text }}</p>
      </li>
      <li v-if="waitingFor && waitingFor.to === contact.id" class="msg me"><p>{{ waitingFor.text }}</p></li>
      <li v-if="typing === contact.id" class="msg them typing" aria-label="對方輸入中">
        <span class="avatar sm" :style="{ background: contact.color }" aria-hidden="true">{{ contact.avatar }}</span>
        <p><i /><i /><i /></p>
      </li>
    </ol>

    <footer class="composer">
      <div v-if="questions.length" class="chips" role="group" :aria-label="isScene ? '可以調查的地方' : '可以問的問題'">
        <button v-for="q in questions" :key="q.id" class="chip" :disabled="busy" @click="ask(q.id)">
          {{ isScene ? '🔍' : '💬' }} {{ q.ask }}
        </button>
      </div>
      <p v-else class="empty">
        {{ isScene ? '這裡暫時沒有可以調查的了。找到新線索後再回來看看。' : '目前沒有其他問題可以問。找到新線索後再回來問問看。' }}
      </p>

      <form v-if="!isScene" class="free" @submit.prevent="send">
        <input
          v-model="draft"
          :placeholder="ai ? `自己問${contact.name}（AI 回答）` : `想問${contact.name}什麼？`"
          aria-label="自由提問"
          maxlength="200"
          :disabled="busy"
        />
        <button type="submit" :disabled="busy || !draft.trim()">送出</button>
      </form>
      <p v-if="error" class="error" role="alert">{{ error }}</p>
    </footer>
  </section>
</template>

<style scoped>
.pane {
  display: flex;
  flex-direction: column;
  min-height: 0;
  background: var(--bg);
}
.who {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 16px;
  border-bottom: 1px solid var(--line);
}
.who div { display: grid; }
.who small { color: var(--muted); font-size: 12px; }
.avatar {
  display: grid;
  place-items: center;
  flex: none;
  width: 36px;
  height: 36px;
  border-radius: 50%;
  font-size: 19px;
}
.avatar.sm { width: 30px; height: 30px; font-size: 16px; align-self: flex-end; }

.messages {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  list-style: none;
  margin: 0;
  padding: 16px;
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.msg { display: flex; gap: 8px; max-width: 82%; animation: in .22s ease-out both; }
.msg p {
  margin: 0;
  padding: 9px 13px;
  border-radius: 16px;
  line-height: 1.55;
  white-space: pre-wrap;
}
.msg.them p { background: var(--bubble); border-bottom-left-radius: 4px; }
.msg.me { align-self: flex-end; }
.msg.me p { background: var(--accent); color: var(--on-accent); border-bottom-right-radius: 4px; }
.msg.note { align-self: center; max-width: 92%; }
.msg.note p { background: none; color: var(--muted); font-size: 14px; text-align: center; padding: 2px 8px; }
.msg.clue { align-self: center; max-width: 92%; }
.card {
  display: grid;
  gap: 4px;
  padding: 10px 14px;
  border-radius: 12px;
  border: 1.5px dashed var(--accent);
  background: var(--clue-bg);
  font-size: 14px;
}
.card strong { color: var(--accent); }
.ai-tag {
  margin-left: 6px;
  padding: 0 5px;
  border-radius: 4px;
  font-size: 10px;
  font-weight: 700;
  vertical-align: 2px;
  background: var(--chip);
  color: var(--muted);
}
.typing p { display: flex; gap: 4px; align-items: center; height: 38px; }
.typing i {
  width: 7px;
  height: 7px;
  border-radius: 50%;
  background: var(--muted);
  animation: dot 1s infinite;
}
.typing i:nth-child(2) { animation-delay: .15s; }
.typing i:nth-child(3) { animation-delay: .3s; }

.composer {
  padding: 10px 12px 12px;
  border-top: 1px solid var(--line);
  background: var(--panel);
}
.chips { display: flex; flex-wrap: wrap; gap: 6px; max-height: 148px; overflow-y: auto; }
.chip {
  padding: 8px 12px;
  border-radius: 999px;
  background: var(--chip);
  border: 1px solid var(--line);
  font-size: 14px;
  text-align: left;
}
.chip:not(:disabled):hover { border-color: var(--accent); }
.empty { margin: 4px 0; color: var(--muted); font-size: 13px; }
.free { display: flex; gap: 8px; margin-top: 8px; }
.free input {
  flex: 1;
  min-width: 0;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid var(--line);
  background: var(--bg);
  color: var(--text);
  font: inherit;
}
.free button { padding: 0 16px; border-radius: 999px; background: var(--accent); color: var(--on-accent); }
.error { margin: 6px 0 0; color: var(--bad); font-size: 13px; }

@keyframes in { from { opacity: 0; transform: translateY(6px); } }
@keyframes dot { 50% { opacity: .3; transform: translateY(-3px); } }
</style>
