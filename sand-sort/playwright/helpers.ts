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

/** Bucket n, counted from 1. */
export const bucket = (page: Page, n: number): Locator =>
  page.getByRole('button', { name: new RegExp(`^第 ${n} 桶：`) })

export const buckets = (page: Page) => page.getByRole('button', { name: /^第 \d+ 桶：/ })

/** A bucket's sand as the data-sand attribute writes it: colors bottom → top, comma separated. */
export const sandText = (b: State[number]) => b.join(',')

export async function expectSand(page: Page, state: State) {
  await expect(buckets(page)).toHaveCount(state.length)
  for (const [i, b] of state.entries()) {
    await expect(bucket(page, i + 1)).toHaveAttribute('data-sand', sandText(b))
  }
}

/** Pour bucket `from` into `to` (0-based) and wait for the sand to land. */
export async function pourInto(page: Page, state: State, m: Move): Promise<State> {
  const next = pour(state, m.from, m.to).state
  await bucket(page, m.from + 1).click()
  await bucket(page, m.to + 1).click()
  await expect(bucket(page, m.to + 1)).toHaveAttribute('data-sand', sandText(next[m.to]))
  await expect(page.locator('.board')).not.toHaveAttribute('data-pouring')
  return next
}

/** Solve the level with the same solver the game uses. */
export async function solveLevel(page: Page, level: number) {
  let s = generateLevel(level)
  for (const m of solve(s)!) s = await pourInto(page, s, m)
  return s
}

export { generateLevel, solve }
export const status = (page: Page) => page.locator('.status')
export const moves = (page: Page) => page.getByTestId('moves')
export const levelTitle = (page: Page) => page.getByTestId('level')
