import { autoSolve, COLORS, generateLevel, levelInfo } from '../../src/game/logic'
import { expect, levelTitle, line, lines, settled, slots, status, tapLines, test } from '../helpers'

const name = (c: string) => COLORS[c].name

test.describe('playing a level', () => {
  test('level 1: a heart, 2 lines of buckets and 5 empty slots', async ({ page }) => {
    await page.goto('/')
    await expect(levelTitle(page)).toHaveText('第 1 關')
    await expect(page.getByText('愛心')).toBeVisible()
    await expect(lines(page)).toHaveCount(2)
    await expect(slots(page)).toHaveCount(5)
    for (const s of await slots(page).all()) await expect(s).toHaveAccessibleName(/：空$/)
    const g = generateLevel(1)
    await expect(line(page, 1)).toHaveAccessibleName(`第 1 排：${name(g.queues[0][0].color)}桶子，要 ${g.queues[0][0].size}`)
  })

  test('tapping a bucket sends it to a slot, where it catches its color', async ({ page }) => {
    await page.goto('/')
    const g = generateLevel(1)
    const q = autoSolve(g)![0]
    const bucket = g.queues[q][0]
    await line(page, q + 1).click()
    await expect(slots(page).first()).toHaveAccessibleName(new RegExp(`^格子 1：${name(bucket.color)}桶子`))
    await settled(page)
    // The bucket filled up and left, or it caught at least some sand.
    const label = (await slots(page).first().getAttribute('aria-label'))!
    const leftToCatch = label.endsWith('空') ? 0 : Number(label.match(/還要 (\d+)/)![1])
    expect(leftToCatch).toBeLessThan(bucket.size)
    // The next bucket in that line moved to the front.
    await expect(line(page, q + 1)).toHaveAccessibleName(`第 ${q + 1} 排：${name(g.queues[q][1].color)}桶子，要 ${g.queues[q][1].size}`)
  })

  test('the sand meter fills as sand is caught', async ({ page }) => {
    await page.goto('/')
    const meter = page.getByRole('progressbar')
    await expect(meter).toHaveAttribute('aria-valuenow', '0')
    await tapLines(page, [autoSolve(generateLevel(1))![0] + 1])
    await expect(meter).not.toHaveAttribute('aria-valuenow', '0')
  })

  test('filling every slot with buckets that catch nothing gets you stuck', async ({ page }) => {
    // Find a level where the front buckets include enough colors that aren't at the bottom yet.
    let found: { level: number; taps: number[] } | undefined
    for (let level = 1; level <= 16 && !found; level++) {
      const g = generateLevel(level)
      const bottom = new Set(g.cols.map((c) => c[0]))
      const queues = g.queues.map((q) => q.slice())
      const taps: number[] = []
      while (taps.length < g.slots.length) {
        const q = queues.findIndex((x) => x.length && !bottom.has(x[0].color))
        if (q < 0) break
        queues[q].shift()
        taps.push(q + 1)
      }
      if (taps.length === g.slots.length) found = { level, taps }
    }
    expect(found).toBeDefined()
    await page.goto(`/?level=${found!.level}`)
    await tapLines(page, found!.taps)
    const dialog = page.getByRole('dialog', { name: '卡住了！' })
    await expect(dialog).toBeVisible()
    await expect(status(page)).toHaveText('格子都滿了，沒有桶子接得到沙')

    // The extra slot gets you going again.
    await dialog.getByRole('button', { name: '＋ 多一個格子' }).click()
    await expect(dialog).toBeHidden()
    await expect(slots(page)).toHaveCount(found!.taps.length + 1)
  })

  test('one extra slot per level', async ({ page }) => {
    await page.goto('/')
    const add = page.getByRole('button', { name: '多一個格子' })
    await add.click()
    await expect(slots(page)).toHaveCount(6)
    await expect(add).toBeDisabled()
    await page.getByRole('button', { name: '重來' }).click()
    await expect(slots(page)).toHaveCount(5)
    await expect(add).toBeEnabled()
  })
})

test.describe('levels', () => {
  test('clearing the picture unlocks the next level', async ({ page }) => {
    await page.goto('/')
    await tapLines(page, autoSolve(generateLevel(1))!.map((q) => q + 1))
    const dialog = page.getByRole('dialog', { name: '過關！' })
    await expect(dialog).toBeVisible()
    await expect(page.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '144')
    await dialog.getByRole('button', { name: '下一關 →' }).click()
    await expect(levelTitle(page)).toHaveText('第 2 關')
    await expect(page.getByText('太陽')).toBeVisible()

    await page.reload()
    await expect(levelTitle(page)).toHaveText('第 2 關')
    await expect(page.getByRole('button', { name: '上一關' })).toBeEnabled()
  })

  test('locked levels cannot be skipped to', async ({ page }) => {
    await page.goto('/')
    await expect(page.getByRole('button', { name: '下一關' })).toBeDisabled()
  })

  test('a later level with 4 lines can be cleared', async ({ page }) => {
    await page.goto('/?level=8')
    await expect(page.getByText('火箭')).toBeVisible()
    await expect(lines(page)).toHaveCount(levelInfo(8).queues)
    await tapLines(page, autoSolve(generateLevel(8))!.map((q) => q + 1))
    await expect(page.getByRole('dialog', { name: '過關！' })).toBeVisible()
    await expect(status(page)).toHaveText('沙畫接完了！')
  })
})
