<script setup lang="ts">
import { computed, ref } from 'vue'
import { CASES, SCENE, type Case } from '../game/cases'
import { aiStatus, useCase } from '../composables/useCase'
import ChatPane from './ChatPane.vue'
import Notebook from './Notebook.vue'
import Accuse from './Accuse.vue'

const props = defineProps<{ case: Case }>()
const emit = defineEmits<{ back: []; open: [id: string] }>()

const game = useCase(props.case)
const { state, contact, pending } = game

const showNotes = ref(false)
const showAccuse = ref(false)

const contacts = computed(() => [
  { id: SCENE, name: '現場調查', role: '調查現場與證物', avatar: '📍', color: '#7d7a6e' },
  ...props.case.characters,
])
const current = computed(() => contacts.value.find((x) => x.id === contact.value)!)
const nextCase = computed(() => CASES.find((c) => c.no === props.case.no + 1) ?? null)

function restart() {
  if (confirm('要從頭開始調查這個案件嗎？目前的線索和對話都會清除。')) {
    game.reset()
    showNotes.value = false
  }
}
</script>

<template>
  <div class="layout">
    <header class="top">
      <button class="icon" aria-label="回到案件列表" @click="emit('back')">‹</button>
      <div class="title">
        <small>FILE {{ String(props.case.no).padStart(2, '0') }}</small>
        <strong>{{ props.case.title }}</strong>
      </div>
      <button class="tool" data-testid="notebook" @click="showNotes = true">
        📒 <span>線索</span> <b>{{ state.clues.length }}/{{ props.case.clues.length }}</b>
      </button>
      <button class="tool accent" @click="showAccuse = true">
        🔎 <span>{{ state.solved ? '真相' : '指認兇手' }}</span>
      </button>
    </header>

    <nav class="contacts" aria-label="聊天對象">
      <button
        v-for="p in contacts"
        :key="p.id"
        class="contact"
        :class="{ on: contact === p.id }"
        :aria-current="contact === p.id ? 'true' : undefined"
        :aria-label="`${p.name}，${p.role}`"
        @click="contact = p.id"
      >
        <span class="avatar" :style="{ background: p.color }" aria-hidden="true">{{ p.avatar }}</span>
        <span class="who">
          <strong>{{ p.name }}</strong>
          <small>{{ p.role }}</small>
        </span>
        <span v-if="pending(p.id)" class="badge" :title="`還有 ${pending(p.id)} 個問題可以問`">{{ pending(p.id) }}</span>
      </button>
    </nav>

    <ChatPane
      :key="contact"
      class="chat"
      :case="props.case"
      :contact="current"
      :game="game"
      :ai="aiStatus.available"
    />

    <Notebook v-if="showNotes" :case="props.case" :state="state" @close="showNotes = false" @restart="restart" />
    <Accuse
      v-if="showAccuse"
      :case="props.case"
      :state="state"
      :accuse="game.accuse"
      :next-case="nextCase"
      @close="showAccuse = false"
      @open="(id) => { showAccuse = false; emit('open', id) }"
      @back="emit('back')"
    />
  </div>
</template>

<style scoped>
.layout {
  display: grid;
  grid-template-columns: 270px 1fr;
  grid-template-rows: auto 1fr;
  grid-template-areas: 'top top' 'contacts chat';
  height: 100dvh;
  max-width: 1080px;
  margin: 0 auto;
}
.top {
  grid-area: top;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  background: var(--panel);
}
.icon { width: 36px; height: 36px; border-radius: 50%; font-size: 24px; line-height: 1; padding: 0; background: var(--chip); }
.title { flex: 1; min-width: 0; display: grid; }
.title small { font-size: 11px; letter-spacing: 2px; color: var(--accent); font-weight: 700; }
.title strong { font-size: 17px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.tool { padding: 8px 12px; border-radius: 999px; background: var(--chip); font-size: 14px; white-space: nowrap; }
.tool b { color: var(--accent); }
.tool.accent { background: var(--accent); color: var(--on-accent); }

.contacts {
  grid-area: contacts;
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 8px;
  overflow-y: auto;
  border-right: 1px solid var(--line);
  background: var(--panel);
}
.contact {
  position: relative;
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 8px 10px;
  border-radius: 12px;
  background: none;
  text-align: left;
}
.contact:hover { background: var(--chip); }
.contact.on { background: var(--chip-on); }
.avatar {
  flex: none;
  display: grid;
  place-items: center;
  width: 42px;
  height: 42px;
  border-radius: 50%;
  font-size: 22px;
}
.who { display: grid; min-width: 0; }
.who strong { font-size: 15px; }
.who small { color: var(--muted); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.badge {
  margin-left: auto;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  background: var(--accent);
  color: var(--on-accent);
  font-size: 12px;
  font-weight: 700;
  line-height: 20px;
  text-align: center;
}
.chat { grid-area: chat; min-height: 0; }

/* Phones: contacts become a strip of avatars under the header. */
@media (max-width: 760px) {
  .layout {
    grid-template-columns: 1fr;
    grid-template-rows: auto auto 1fr;
    grid-template-areas: 'top' 'contacts' 'chat';
  }
  .tool span { display: none; }
  .contacts {
    flex-direction: row;
    gap: 4px;
    overflow-x: auto;
    border-right: 0;
    border-bottom: 1px solid var(--line);
  }
  .contact { flex-direction: column; gap: 2px; padding: 6px; min-width: 64px; }
  .who small { display: none; }
  .who strong { font-size: 12px; text-align: center; }
  .badge { position: absolute; top: 2px; right: 6px; margin: 0; }
}
</style>
