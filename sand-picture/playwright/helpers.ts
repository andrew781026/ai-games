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

export const lines = (page: Page) => page.getByTestId('line')
export const line = (page: Page, n: number): Locator => lines(page).nth(n - 1)
export const slots = (page: Page) => page.getByTestId('slot')
export const status = (page: Page) => page.locator('.status')
export const levelTitle = (page: Page) => page.getByTestId('level')

/** Wait until no sand is draining. */
export const settled = (page: Page) => expect(page.locator('.play')).not.toHaveAttribute('data-busy')

/** Tap lines (1-based) in order, letting the sand settle after each tap. */
export async function tapLines(page: Page, taps: number[]) {
  for (const q of taps) {
    await settled(page)
    await line(page, q).click()
  }
  await settled(page)
}
