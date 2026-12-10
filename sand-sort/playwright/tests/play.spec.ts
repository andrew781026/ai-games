import { canPour, isComplete, pour, top, type Move } from '../../src/game/logic'
import {
  bucket, buckets, expect, expectSand, generateLevel, levelTitle, moves, pourInto, solve, solveLevel, status, test,
} from '../helpers'

test.describe('playing a level', () => {
  test('level 1 starts with 3 colors in 5 buckets', async ({ page }) => {
    await page.goto('/')
    await expect(levelTitle(page)).toHaveText('第 1 關')
    await expectSand(page, generateLevel(1))
    await expect(bucket(page, 5)).toHaveAccessibleName('第 5 桶：空的')
    await expect(moves(page)).toHaveText('0')
  })

  test('tap one bucket then another to pour the sand', async ({ page }) => {
    await page.goto('/')
    const start = generateLevel(1)
    const m = solve(start)![0]
    await bucket(page, m.from + 1).click()
    await expect(bucket(page, m.from + 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(status(page)).toHaveText('要倒進哪一桶？')

    await bucket(page, m.to + 1).click()
    await expectSand(page, pour(start, m.from, m.to).state)
    await expect(moves(page)).toHaveText('1')
    await expect(bucket(page, m.from + 1)).toHaveAttribute('aria-pressed', 'false')
  })

  test('sand only lands on the same color', async ({ page }) => {
    await page.goto('/')
    const start = generateLevel(1)
    // Find two filled buckets whose top colors differ.
    let pair: Move | undefined
    for (let a = 0; a < start.length && !pair; a++)
      for (let b = 0; b < start.length && !pair; b++)
        if (start[a].length && start[b].length && !canPour(start, a, b) && top(start[a]) !== top(start[b])) pair = { from: a, to: b }

    await bucket(page, pair!.from + 1).click()
    await bucket(page, pair!.to + 1).click()
    // Nothing moved; the second tap just picks up that bucket instead.
    await expectSand(page, start)
    await expect(moves(page)).toHaveText('0')
    await expect(bucket(page, pair!.to + 1)).toHaveAttribute('aria-pressed', 'true')
    await expect(bucket(page, pair!.from + 1)).toHaveAttribute('aria-pressed', 'false')
  })

  test('an empty bucket cannot be picked up', async ({ page }) => {
    await page.goto('/')
    await bucket(page, 5).click()
    await expect(bucket(page, 5)).toHaveAttribute('aria-pressed', 'false')
  })

  test('undo and restart', async ({ page }) => {
    await page.goto('/')
    const start = generateLevel(1)
    const [m1, m2] = solve(start)!
    let s = await pourInto(page, start, m1)
    const afterOne = s
    s = await pourInto(page, s, m2)
    await expect(moves(page)).toHaveText('2')

    await page.getByRole('button', { name: '復原' }).click()
    await expectSand(page, afterOne)
    await expect(moves(page)).toHaveText('1')

    await page.getByRole('button', { name: '重來' }).click()
    await expectSand(page, start)
    await expect(moves(page)).toHaveText('0')
    await expect(page.getByRole('button', { name: '復原' })).toBeDisabled()
  })

  test('one extra bucket per level', async ({ page }) => {
    await page.goto('/')
    const add = page.getByRole('button', { name: '加一個桶子' })
    await add.click()
    await expect(buckets(page)).toHaveCount(6)
    await expect(bucket(page, 6)).toHaveAccessibleName('第 6 桶：空的')
    await expect(add).toBeDisabled()
  })

  test('hint points at a useful pour', async ({ page }) => {
    await page.goto('/')
    await page.getByRole('button', { name: '提示' }).click()
    await expect(status(page)).toHaveText(/^提示：把第 \d+ 桶倒進第 \d+ 桶$/)
    const [, from, to] = (await status(page).textContent())!.match(/第 (\d+) 桶倒進第 (\d+) 桶/)!.map(Number)
    expect(canPour(generateLevel(1), from - 1, to - 1)).toBe(true)
    await expect(bucket(page, from)).toHaveClass(/hint-from/)
    await expect(bucket(page, to)).toHaveClass(/hint-to/)
  })

  test('color marks can be turned on', async ({ page }) => {
    await page.goto('/')
    const layers = page.locator('.layer i')
    await expect(layers).toHaveCount(0)
    await page.getByRole('button', { name: '顏色符號' }).click()
    await expect(layers).toHaveCount(12)
  })
})

test.describe('levels', () => {
  test('solving a level unlocks the next one', async ({ page }) => {
    await page.goto('/')
    const end = await solveLevel(page, 1)
    for (const b of end) expect(b.length === 0 || isComplete(b)).toBe(true)

    const dialog = page.getByRole('dialog', { name: '過關！' })
    await expect(dialog).toBeVisible()
    await expect(dialog).toContainText('新紀錄')
    await dialog.getByRole('button', { name: '下一關 →' }).click()

    await expect(levelTitle(page)).toHaveText('第 2 關')
    await expectSand(page, generateLevel(2))

    // Progress survives a reload, and you can go back to level 1 to see your best.
    await page.reload()
    await expect(levelTitle(page)).toHaveText('第 2 關')
    await page.getByRole('button', { name: '上一關' }).click()
    await expect(levelTitle(page)).toHaveText('第 1 關')
    await expect(page.getByTestId('best')).toHaveText(String(solve(generateLevel(1))!.length))
  })

  test('locked levels cannot be skipped to', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: '下一關' })).toBeDisabled()
    await expect(page.getByRole('button', { name: '上一關' })).toBeDisabled()
  })

  test('?level= opens a harder level', async ({ page }) => {
    await page.goto('/?level=10')
    await expect(levelTitle(page)).toHaveText('第 10 關')
    await expect(page.getByText('6 種顏色')).toBeVisible()
    await expectSand(page, generateLevel(10))
  })

  test('a mid-size level can be solved all the way', async ({ page }) => {
    await page.goto('/?level=7')
    await solveLevel(page, 7)
    await expect(page.getByRole('dialog', { name: '過關！' })).toBeVisible()
  })
})
