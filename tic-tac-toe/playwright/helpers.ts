import { test as base, expect, type Locator, type Page } from '@playwright/test'

/**
 * Use this `test` in every spec. At the end of each test (pass or fail) it waits
 * for pop-in animations to finish, then attaches a full-page "screenshot".
 * Playwright's built-in `screenshot: 'on'` fires before animations settle,
 * so this takes the place of it.
 */
export const test = base.extend<{ finalScreenshot: void }>({
  finalScreenshot: [
    async ({ page }, use, testInfo) => {
      await use()
      if (page.isClosed()) return
      await page.waitForTimeout(600)
      const path = testInfo.outputPath('screenshot.png')
      await page.screenshot({ path, fullPage: true })
      await testInfo.attach('screenshot', { path, contentType: 'image/png' })
    },
    { auto: true },
  ],
})
export { expect }

/** Board cell 1–9, counted left-to-right, top-to-bottom. */
export function cell(page: Page, n: number): Locator {
  const row = Math.floor((n - 1) / 3) + 1
  const col = ((n - 1) % 3) + 1
  return page.getByRole('button', { name: new RegExp(`^Row ${row}, column ${col},`) })
}

/** Click the given cells in order. */
export async function play(page: Page, ...cells: number[]) {
  for (const n of cells) await cell(page, n).click()
}

/** Assert who is in a cell: 'Kitty', 'Bunny' or 'empty'. */
export async function expectCell(page: Page, n: number, who: 'Kitty' | 'Bunny' | 'empty') {
  await expect(cell(page, n)).toHaveAccessibleName(new RegExp(`, ${who}$`))
}

export const status = (page: Page) => page.locator('.status')

export const score = (page: Page, who: 'kitty' | 'bunny' | 'tie') =>
  page.locator(`.score.${who} strong`)

export const marks = (page: Page, who: 'Kitty' | 'Bunny' | 'empty') =>
  page.getByRole('button', { name: new RegExp(`^Row \\d, column \\d, ${who}$`) })

/** Pick a radio option by name: a mode, difficulty or side. */
export const choose = (page: Page, name: RegExp) => page.getByRole('radio', { name }).click()

/** Make Math.random always return 0, so the Easy computer always takes the first empty cell. */
export const fixRandom = (page: Page) =>
  page.addInitScript(() => {
    Math.random = () => 0
  })
