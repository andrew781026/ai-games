import { describe, expect, it } from 'vitest'
import { CASES, SCENE } from './cases'
import {
  accuse, addAiExchange, aiCluesFor, ask, available, judge, newState, rate, reachableClues,
} from './engine'

const train = CASES.find((c) => c.id === 'train')!

describe.each(CASES)('case $title', (c) => {
  const clueIds = new Set(c.clues.map((x) => x.id))
  const people = new Set(c.characters.map((x) => x.id))

  it('questions point at real contacts and clues', () => {
    const ids = new Set<string>()
    for (const q of c.questions) {
      expect(ids.has(q.id), `duplicate ${q.id}`).toBe(false)
      ids.add(q.id)
      expect(q.to === SCENE || people.has(q.to), q.id).toBe(true)
      for (const r of [...(q.requires ?? []), ...(q.gives ?? [])]) expect(clueIds.has(r), `${q.id}: ${r}`).toBe(true)
      expect(q.answer.length).toBeGreaterThan(0)
    }
  })

  it('AI clue rules point at real characters and clues', () => {
    for (const a of c.aiClues) {
      expect(people.has(a.by), a.by).toBe(true)
      expect(clueIds.has(a.clue), a.clue).toBe(true)
    }
  })

  it('every clue can be found by asking the scripted questions', () => {
    expect(reachableClues(c)).toEqual(clueIds)
  })

  it('the culprit is a character and every deduction has a valid answer', () => {
    expect(people.has(c.culprit)).toBe(true)
    for (const d of c.deductions) expect(d.choices[d.answer]).toBeDefined()
  })

  it('the solution is accepted', () => {
    expect(judge(c, c.culprit, c.deductions.map((d) => d.answer)).correct).toBe(true)
  })
})

describe('asking', () => {
  it('starts with the intro in the scene channel', () => {
    const s = newState(train)
    expect(s.chats[SCENE].map((m) => m.text)).toEqual(train.intro)
  })

  it('a question adds my line, the answer, and any clue card', () => {
    const s = newState(train)
    const msgs = ask(train, s, 't-s1')
    expect(msgs[0]).toMatchObject({ kind: 'me', text: '檢查羅振邦桌上的咖啡杯' })
    expect(msgs.at(-1)).toMatchObject({ kind: 'clue', clue: 'clean-cup' })
    expect(s.clues).toEqual(['clean-cup'])
  })

  it('locked questions appear once you have their clues, and asked ones disappear', () => {
    const s = newState(train)
    const ids = () => available(train, s, SCENE).map((q) => q.id)
    expect(ids()).not.toContain('t-s2')
    ask(train, s, 't-s1')
    expect(ids()).toContain('t-s2')
    expect(ids()).not.toContain('t-s1')
  })

  it('cannot ask a locked question', () => {
    const s = newState(train)
    expect(ask(train, s, 't-s2')).toEqual([])
  })

  it('the same clue from two people is only given once', () => {
    const s = newState(train)
    ask(train, s, 't-c1')
    const again = ask(train, s, 't-l4')
    expect(again.some((m) => m.kind === 'clue')).toBe(false)
    expect(s.clues).toEqual(['debt'])
  })
})

describe('AI exchanges', () => {
  it('accepts a clue the character is allowed to give', () => {
    const s = newState(train)
    expect(aiCluesFor(train, s, 'du').map((a) => a.clue)).toContain('alone')
    const msgs = addAiExchange(train, s, 'du', '14:10 誰在包廂？', ['只有林小姐。'], 'alone')
    expect(msgs.map((m) => m.kind)).toEqual(['me', 'them', 'clue'])
    expect(s.clues).toContain('alone')
  })

  it('ignores clues the character cannot give', () => {
    const s = newState(train)
    addAiExchange(train, s, 'lin', '兇手是誰？', ['我不知道。'], 'carpet')
    expect(s.clues).toEqual([])
  })
})

describe('accusing', () => {
  it('a wrong accusation counts against you', () => {
    const s = newState(train)
    const v = accuse(train, s, 'chen', [1, 2])
    expect(v).toEqual({ correct: false, right: 2, total: 3 })
    expect(s.wrong).toBe(1)
    expect(s.solved).toBe(false)
  })

  it('stars depend on wrong guesses and clues found', () => {
    const s = newState(train)
    expect(rate(train, s)).toBe(2) // no wrong guesses but few clues
    s.clues = train.clues.map((c) => c.id)
    expect(rate(train, s)).toBe(3)
    s.wrong = 2
    expect(rate(train, s)).toBe(1)
  })

  it('solving keeps the best stars', () => {
    const s = newState(train)
    s.clues = train.clues.map((c) => c.id)
    accuse(train, s, 'lin', [1, 2])
    expect(s).toMatchObject({ solved: true, stars: 3 })
  })
})

describe('typed questions without AI', () => {
  it('match the closest scripted question, even when worded differently', async () => {
    const { matchQuestion } = await import('./engine')
    const s = newState(train)
    expect(matchQuestion(train, s, 'du', '14:10 的時候包廂裡有誰？')?.id).toBe('t-d3')
    expect(matchQuestion(train, s, 'chen', '你跟羅振邦有什麼糾紛')?.id).toBe('t-c1')
    expect(matchQuestion(train, s, 'chen', '林雅雯是怎樣的人')?.id).toBe('t-c3')
    expect(matchQuestion(train, s, 'du', '今天天氣如何')).toBeNull()
  })

  it('a match answers from the script with what I typed, and gives its clue', async () => {
    const { askTyped } = await import('./engine')
    const s = newState(train)
    const msgs = askTyped(train, s, 'du', '14:10 的時候包廂裡有誰？')
    expect(msgs[0]).toMatchObject({ kind: 'me', text: '14:10 的時候包廂裡有誰？' })
    expect(s.asked).toContain('t-d3')
    expect(s.clues).toContain('alone')
  })

  it('no match gets a shrug and asks nothing', async () => {
    const { askTyped, SHRUGS } = await import('./engine')
    const s = newState(train)
    const msgs = askTyped(train, s, 'chen', '你喜歡吃什麼？')
    expect(msgs.map((m) => m.kind)).toEqual(['me', 'them'])
    expect(SHRUGS).toContain(msgs[1].text)
    expect(s.asked).toEqual([])
  })

  it('never matches a question that is still locked', async () => {
    const { matchQuestion } = await import('./engine')
    const s = newState(train)
    expect(matchQuestion(train, s, 'lin', '昨晚羅董為什麼對你大吼？')).toBeNull()
  })
})
