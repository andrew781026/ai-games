import type Anthropic from '@anthropic-ai/sdk'
import { describe, expect, it } from 'vitest'
import { CASES } from '../src/game/cases.ts'
import { askCharacter, systemPrompt } from './aiPlugin.ts'

/** A stand-in client that records the request and returns a canned parsed reply. */
function fakeClient(parsed: unknown, stop_reason = 'end_turn') {
  const calls: Record<string, unknown>[] = []
  const client = {
    beta: { messages: { parse: async (params: Record<string, unknown>) => { calls.push(params); return { parsed_output: parsed, stop_reason } } } },
  } as unknown as Anthropic
  return { client, calls }
}

const body = (over: Partial<Parameters<typeof askCharacter>[1]> = {}) => ({
  caseId: 'train', charId: 'du', question: '14:10 包廂裡有誰？', history: [], clues: [], ...over,
})

describe('systemPrompt', () => {
  const train = CASES[0]
  it('tells the character only about clues they may give', () => {
    const p = systemPrompt(train, train.characters.find((c) => c.id === 'du')!)
    expect(p).toContain('id「alone」')
    expect(p).not.toContain('id「carpet」')
  })

  it("keeps other characters' secrets out", () => {
    const p = systemPrompt(train, train.characters.find((c) => c.id === 'du')!)
    expect(p).not.toContain('她是兇手')
  })
})

describe('askCharacter', () => {
  it('passes through a reply and an allowed clue', async () => {
    const { client, calls } = fakeClient({ reply: ['只有林小姐一個人。'], clue: 'alone' })
    expect(await askCharacter(client, body())).toEqual({ reply: ['只有林小姐一個人。'], clue: 'alone' })
    expect(calls[0]).toMatchObject({ model: 'claude-opus-5-5', fallbacks: 'default' })
  })

  it('drops a clue this character may not give', async () => {
    const { client } = fakeClient({ reply: ['地毯上有毒。'], clue: 'carpet' })
    expect((await askCharacter(client, body())).clue).toBeNull()
  })

  it('handles a refusal in character', async () => {
    const { client } = fakeClient(null, 'refusal')
    const r = await askCharacter(client, body())
    expect(r.clue).toBeNull()
    expect(r.reply[0]).toContain('沉默')
  })

  it('turns chat history into alternating turns that start with the player', async () => {
    const { client, calls } = fakeClient({ reply: ['好的。'], clue: null })
    await askCharacter(client, body({
      history: [
        { kind: 'them', text: '您好。' }, // a greeting before the player spoke is dropped
        { kind: 'me', text: 'A' },
        { kind: 'them', text: 'B1' },
        { kind: 'them', text: 'B2' },
      ],
    }))
    const msgs = calls[0].messages as { role: string; content: string }[]
    expect(msgs.map((m) => m.role)).toEqual(['user', 'assistant', 'user'])
    expect(msgs[1].content).toBe('B1\nB2')
    expect(msgs[2].content).toContain('偵探：14:10 包廂裡有誰？')
  })

  it('rejects unknown characters and empty questions', async () => {
    const { client } = fakeClient({ reply: ['x'], clue: null })
    await expect(askCharacter(client, body({ charId: 'nobody' }))).rejects.toThrow()
    await expect(askCharacter(client, body({ question: '   ' }))).rejects.toThrow()
  })
})
