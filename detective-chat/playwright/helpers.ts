import { test as base, expect, type Locator, type Page } from '@playwright/test'
import { generateLevel, pour, solve, type Move, type State } from '../src/game/logic'

/**
 * Use this `test` in every spec. At the end of each test (pass or fail) it waits
 * for animations to finish, then attaches a full-page "screenshot".
 */
export const test = base.extend<{ finalScreenshot: void }>({
  finalScreenshot: [
    async ({ page }, use, testInfo) => {
      await use()
      if (page.isClosed()) return
      await page.waitForTimeout(800)
      const path = testInfo.outputPath('screenshot.png')
      await page.screenshot({ path, fullPage: true })
      await testInfo.attach('screenshot', { path, contentType: 'image/png' })
    },
    { auto: true },
  ],
})
export { expect }

import { CASES, SCENE, type Case } from '../src/game/cases'
export { CASES, SCENE }

/** Open a case with message delays turned off. */
export async function openCase(page: Page, id: string, opts: { ai?: boolean } = {}) {
  // The AI box only shows when the dev server says Claude is available; tests decide that themselves.
  await page.route('**/api/ai-status', (r) => r.fulfill({ json: { available: !!opts.ai } }))
  await page.goto(`/?fast#/case/${id}`)
}

export const contactName = (c: Case, id: string) => (id === SCENE ? '現場調查' : c.characters.find((x) => x.id === id)!.name)

/** Switch to a contact in the sidebar. */
export const talkTo = (page: Page, c: Case, id: string) =>
  page.getByRole('navigation', { name: '聊天對象' }).getByRole('button', { name: new RegExp(`^${contactName(c, id)}，`) }).click()

/** Click a suggested question and wait for the reply to finish. */
export async function askQuestion(page: Page, text: string) {
  await page.getByRole('button', { name: new RegExp(`^(💬|🔍) ${text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`) }).click()
  await expect(page.locator('section.pane')).not.toHaveAttribute('data-busy')
}

/** Ask every scripted question in the case, contact by contact, until nothing is left. */
export async function askEverything(page: Page, c: Case) {
  const contacts = [SCENE, ...c.characters.map((x) => x.id)]
  for (let round = 0; round < 4; round++) {
    for (const id of contacts) {
      await talkTo(page, c, id)
      const chips = page.getByRole('group', { name: /可以(問|調查)/ }).getByRole('button')
      while (await chips.count()) {
        await chips.first().click()
        await expect(page.locator('section.pane')).not.toHaveAttribute('data-busy')
      }
    }
  }
}

/** Accuse someone and answer every deduction with the given choice indexes. */
export async function accuse(page: Page, c: Case, culprit: string, answers: number[], { open = true } = {}) {
  if (open) await page.getByRole('button', { name: /指認兇手/ }).click()
  const dialog = page.getByRole('dialog')
  await dialog.getByRole('button', { name: new RegExp(c.characters.find((x) => x.id === culprit)!.name) }).click()
  for (const [i, a] of answers.entries()) await dialog.getByRole('button', { name: c.deductions[i].choices[a], exact: true }).click()
}

export const clueCount = (page: Page) => page.getByTestId('notebook')
