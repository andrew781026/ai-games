import { computed, reactive, ref, shallowRef, watch } from 'vue'
import { SCENE, type Case } from '../game/cases'
import {
  accuse as accuseEngine, addAiExchange, ask as askEngine, askTyped, available, newState, pendingFor,
  type CaseState, type ChatMsg, type Verdict,
} from '../game/engine'

const key = (id: string) => `detective-chat:${id}`

export function loadState(c: Case): CaseState {
  try {
    const raw = localStorage.getItem(key(c.id))
    if (raw) {
      const s = JSON.parse(raw) as CaseState
      if (Array.isArray(s.asked) && Array.isArray(s.clues) && s.chats) return s
    }
  } catch { /* storage unavailable or corrupt */ }
  return newState(c)
}

/** How long each kind of message takes to "arrive". `?fast` skips the wait (handy in tests). */
const FAST = new URLSearchParams(location.search).has('fast')
const delayFor = (m: ChatMsg) => (FAST ? 0 : m.kind === 'them' ? 650 : m.kind === 'note' ? 450 : m.kind === 'clue' ? 350 : 120)

export function useCase(c: Case) {
  const state = reactive(loadState(c)) as CaseState
  watch(state, (s) => {
    try { localStorage.setItem(key(c.id), JSON.stringify(s)) } catch { /* ignore */ }
  }, { deep: true })

  const contact = ref<string>(SCENE)
  /** Messages with an id above this are still "being typed". */
  const shownUpTo = ref(state.nextId - 1)
  const typing = ref<string | null>(null)
  /** My free-text question while the AI is answering. */
  const waitingFor = shallowRef<{ to: string; text: string } | null>(null)
  const error = ref('')
  const busy = computed(() => shownUpTo.value < state.nextId - 1 || !!waitingFor.value)

  const messages = computed(() => (state.chats[contact.value] ?? []).filter((m) => m.id <= shownUpTo.value))
  const questions = computed(() => available(c, state, contact.value))
  const pending = (to: string) => pendingFor(c, state, to)

  let timer: ReturnType<typeof setTimeout> | undefined
  /** Reveal new messages one by one, showing "typing…" before a reply. */
  function play(to: string, msgs: ChatMsg[]) {
    clearTimeout(timer)
    const queue = msgs.slice()
    const next = () => {
      const m = queue.shift()
      if (!m) { typing.value = null; return }
      typing.value = m.kind === 'them' ? to : null
      timer = setTimeout(() => {
        shownUpTo.value = m.id
        next()
      }, delayFor(m))
    }
    next()
  }

  function ask(qid: string) {
    if (busy.value) return
    error.value = ''
    const to = contact.value
    play(to, askEngine(c, state, qid))
  }

  /** A typed question: Claude answers when the server has AI, otherwise it is matched to the script. */
  async function askFree(text: string): Promise<boolean> {
    const question = text.trim()
    if (!question || busy.value || contact.value === SCENE) return false
    error.value = ''
    const to = contact.value
    if (!aiStatus.available) {
      play(to, askTyped(c, state, to, question))
      return true
    }
    const history = state.chats[to]
      .filter((m) => m.kind === 'me' || m.kind === 'them')
      .map((m) => ({ kind: m.kind, text: m.text }))
    waitingFor.value = { to, text: question }
    typing.value = to
    try {
      const res = await fetch('/api/ask', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ caseId: c.id, charId: to, question, history, clues: state.clues }),
      })
      const data = await res.json()
      if (!res.ok) throw new Error(data.error ?? '問不到回答')
      const msgs = addAiExchange(c, state, to, question, data.reply, data.clue)
      // My own line is already on screen; reveal the rest.
      shownUpTo.value = msgs[0].id
      waitingFor.value = null
      play(to, msgs.slice(1))
      return true
    } catch (err) {
      waitingFor.value = null
      typing.value = null
      error.value = err instanceof Error ? err.message : '問不到回答'
      return false
    }
  }

  function accuse(culprit: string, answers: number[]): Verdict {
    return accuseEngine(c, state, culprit, answers)
  }

  function reset() {
    clearTimeout(timer)
    Object.assign(state, newState(c))
    shownUpTo.value = state.nextId - 1
    typing.value = null
    waitingFor.value = null
    contact.value = SCENE
  }

  return {
    state, contact, messages, questions, pending, typing, waitingFor, busy, error,
    ask, askFree, accuse, reset,
  }
}

/** Ask the dev server whether Claude can play the characters. */
export const aiStatus = reactive({ checked: false, available: false })
export async function checkAi() {
  if (aiStatus.checked) return
  try {
    const res = await fetch('/api/ai-status')
    aiStatus.available = res.ok && (await res.json()).available === true
  } catch {
    aiStatus.available = false
  }
  aiStatus.checked = true
}
