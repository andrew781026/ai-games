import { SCENE, type AiClue, type Case, type Question } from './cases'

export interface ChatMsg {
  id: number
  /** me = the player, them = the character, note = narration, clue = a clue card. */
  kind: 'me' | 'them' | 'note' | 'clue'
  text: string
  clue?: string
  /** Written by the AI rather than the script. */
  ai?: boolean
}

export interface CaseState {
  asked: string[]
  clues: string[]
  /** Chat history per contact (character id or SCENE). */
  chats: Record<string, ChatMsg[]>
  /** Wrong accusations so far. */
  wrong: number
  solved: boolean
  stars: number
  nextId: number
}

export function newState(c: Case): CaseState {
  const chats: Record<string, ChatMsg[]> = { [SCENE]: [] }
  for (const ch of c.characters) chats[ch.id] = []
  const s: CaseState = { asked: [], clues: [], chats, wrong: 0, solved: false, stars: 0, nextId: 1 }
  for (const line of c.intro) push(s, SCENE, { kind: 'note', text: line })
  return s
}

function push(s: CaseState, to: string, m: Omit<ChatMsg, 'id'>): ChatMsg {
  const msg = { ...m, id: s.nextId++ }
  ;(s.chats[to] ??= []).push(msg)
  return msg
}

const hasAll = (s: CaseState, ids: string[] = []) => ids.every((id) => s.clues.includes(id))

/** Questions you can ask this contact now: not yet asked, and you have the clues they need. */
export const available = (c: Case, s: CaseState, to: string): Question[] =>
  c.questions.filter((q) => q.to === to && !s.asked.includes(q.id) && hasAll(s, q.requires))

/** Contacts with something new to ask. */
export const pendingFor = (c: Case, s: CaseState, to: string) => available(c, s, to).length

/** Add a clue (once) and return the clue card message, if it was new. */
export function giveClue(c: Case, s: CaseState, to: string, id: string): ChatMsg | null {
  const clue = c.clues.find((x) => x.id === id)
  if (!clue || s.clues.includes(id)) return null
  s.clues.push(id)
  return push(s, to, { kind: 'clue', clue: id, text: `${clue.icon} 獲得線索：${clue.title}` })
}

/**
 * Ask a scripted question. Mutates the state and returns the new messages in order,
 * so the UI can reveal them one at a time. `said` replaces the question text with what the player typed.
 */
export function ask(c: Case, s: CaseState, qid: string, said?: string): ChatMsg[] {
  const q = c.questions.find((x) => x.id === qid)
  if (!q || s.asked.includes(qid) || !hasAll(s, q.requires)) return []
  s.asked.push(qid)
  const out: ChatMsg[] = [push(s, q.to, { kind: 'me', text: said ?? q.ask })]
  const kind = q.to === SCENE ? 'note' : 'them'
  for (const line of q.answer) out.push(push(s, q.to, { kind, text: line }))
  for (const id of q.gives ?? []) {
    const m = giveClue(c, s, q.to, id)
    if (m) out.push(m)
  }
  return out
}

/** Overlapping pairs of characters, ignoring spaces and punctuation: a cheap similarity for Chinese text. */
function bigrams(text: string): Set<string> {
  const t = text.replace(/[\s\p{P}\p{S}]/gu, '')
  const out = new Set<string>()
  for (let i = 0; i < t.length - 1; i++) out.add(t.slice(i, i + 2))
  return out
}

/** How alike two questions read, 0..1 (Dice coefficient of character pairs). */
export function similarity(a: string, b: string): number {
  const x = bigrams(a), y = bigrams(b)
  if (!x.size || !y.size) return 0
  let both = 0
  for (const g of x) if (y.has(g)) both++
  return (2 * both) / (x.size + y.size)
}

/** Without AI: the scripted question (available now, to this contact) that best matches what the player typed. */
export function matchQuestion(c: Case, s: CaseState, to: string, text: string, min = 0.25): Question | null {
  let best: Question | null = null
  let score = min
  for (const q of available(c, s, to)) {
    const v = similarity(text, q.ask)
    if (v >= score) { best = q; score = v }
  }
  return best
}

/** What a character says to a question they have no scripted answer for. */
export const SHRUGS = [
  '……這個我不太清楚。你要不要換個方式問？',
  '我想不起來有這回事。',
  '這跟案子有關嗎？我不知道該怎麼回答你。',
]

/** Without AI: answer a typed question from the script, or with a shrug if nothing matches. */
export function askTyped(c: Case, s: CaseState, to: string, text: string): ChatMsg[] {
  const q = matchQuestion(c, s, to, text)
  if (q) return ask(c, s, q.id, text)
  const shrug = SHRUGS[(s.chats[to]?.length ?? 0) % SHRUGS.length]
  return [push(s, to, { kind: 'me', text }), push(s, to, { kind: to === SCENE ? 'note' : 'them', text: shrug })]
}

/** Clues this character may still hand over to the AI player. */
export const aiCluesFor = (c: Case, s: CaseState, who: string): AiClue[] =>
  c.aiClues.filter((a) => a.by === who && !s.clues.includes(a.clue) && hasAll(s, a.requires))

/** Record a free-text exchange played by the AI. Only clues the character may give are accepted. */
export function addAiExchange(
  c: Case, s: CaseState, who: string, question: string, reply: string[], clue: string | null,
): ChatMsg[] {
  const out: ChatMsg[] = [push(s, who, { kind: 'me', text: question })]
  for (const line of reply) out.push(push(s, who, { kind: 'them', text: line, ai: true }))
  if (clue && aiCluesFor(c, s, who).some((a) => a.clue === clue)) {
    const m = giveClue(c, s, who, clue)
    if (m) out.push(m)
  }
  return out
}

export interface Verdict {
  correct: boolean
  /** How many parts (culprit + each deduction) were right. */
  right: number
  total: number
}

export function judge(c: Case, culprit: string, answers: number[]): Verdict {
  let right = culprit === c.culprit ? 1 : 0
  c.deductions.forEach((d, i) => { if (answers[i] === d.answer) right++ })
  const total = c.deductions.length + 1
  return { correct: right === total, right, total }
}

/** 3★: no wrong guesses and most clues found; 2★: at most one wrong guess; else 1★. */
export function rate(c: Case, s: CaseState): number {
  const found = s.clues.length / c.clues.length
  if (s.wrong === 0 && found >= 0.7) return 3
  if (s.wrong <= 1) return 2
  return 1
}

/** Apply an accusation. Returns the verdict; on success the case is marked solved. */
export function accuse(c: Case, s: CaseState, culprit: string, answers: number[]): Verdict {
  const v = judge(c, culprit, answers)
  if (v.correct) {
    s.solved = true
    s.stars = Math.max(s.stars, rate(c, s))
  } else {
    s.wrong++
  }
  return v
}

/** Every clue the scripted questions can reach (used by tests to prove each case is solvable). */
export function reachableClues(c: Case): Set<string> {
  const s = newState(c)
  for (let changed = true; changed;) {
    changed = false
    for (const to of [SCENE, ...c.characters.map((ch) => ch.id)]) {
      for (const q of available(c, s, to)) { ask(c, s, q.id); changed = true }
    }
  }
  return new Set(s.clues)
}
