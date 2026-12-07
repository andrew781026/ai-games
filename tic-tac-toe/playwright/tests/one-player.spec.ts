import { expect, test } from '@playwright/test'
import { choose, expectCell, fixRandom, marks, play, score, status } from '../helpers'

// "Vs Computer" is the default mode: you are Kitty and the computer is Bunny.
test.describe('1 player vs computer', () => {
  test('the computer replies after your move', async ({ page }) => {
    await page.goto('/')
    await expect(status(page)).toHaveText(/Your turn, Kitty/)

    await play(page, 5)
    await expect(status(page)).toHaveText(/Bunny is thinking/)
    await expect(status(page)).toHaveText(/Your turn, Kitty/)
    await expect(marks(page, 'Kitty')).toHaveCount(1)
    await expect(marks(page, 'Bunny')).toHaveCount(1)
  })

  test('the board is locked while the computer is thinking', async ({ page }) => {
    await page.goto('/')
    await play(page, 5)
    await expect(status(page)).toHaveText(/is thinking/)
    const empty = marks(page, 'empty')
    await expect(empty).toHaveCount(8)
    for (const c of await empty.all()) await expect(c).toBeDisabled()
  })

  test('playing as Bunny lets the computer move first', async ({ page }) => {
    await page.goto('/')
    await choose(page, /Bunny/)
    await expect(marks(page, 'Kitty')).toHaveCount(1)
    await expect(marks(page, 'Bunny')).toHaveCount(0)
    await expect(status(page)).toHaveText(/Your turn, Bunny/)
  })

  test('Hard: the computer takes the center and blocks your line', async ({ page }) => {
    await page.goto('/')
    await choose(page, /Hard/)

    // Against a corner opening, the center is the only reply that doesn't lose.
    await play(page, 1)
    await expectCell(page, 5, 'Bunny')
    await expect(status(page)).toHaveText(/Your turn/)

    // Threaten the top row; the computer has to block at 3.
    await play(page, 2)
    await expectCell(page, 3, 'Bunny')
  })

  test('Hard: the computer never loses', async ({ page }) => {
    await page.goto('/')
    await choose(page, /Hard/)
    const s = status(page)

    for (let move = 0; move < 5; move++) {
      await expect(s).toHaveText(/Your turn|wins|tie/)
      if (/wins|tie/.test((await s.textContent()) ?? '')) break
      await marks(page, 'empty').first().click()
      await expect(s).not.toHaveText(/Your turn/)
    }

    await expect(s).toHaveText(/computer\) wins|tie/)
    await expect(score(page, 'kitty')).toHaveText('0')
  })

  test('Easy: you can beat the computer', async ({ page }) => {
    await fixRandom(page) // Easy now always takes the first empty cell.
    await page.goto('/')
    await choose(page, /Easy/)

    await play(page, 5)
    await expectCell(page, 1, 'Bunny')
    await play(page, 3)
    await expectCell(page, 2, 'Bunny')
    await play(page, 7) // diagonal 3-5-7

    await expect(status(page)).toHaveText(/Kitty wins!/)
    await expect(score(page, 'kitty')).toHaveText('1')
    await expect(page.locator('.confetti')).toBeVisible()
  })

  test('Easy: the computer can beat you', async ({ page }) => {
    await fixRandom(page)
    await page.goto('/')
    await choose(page, /Easy/)

    await play(page, 9)
    await expectCell(page, 1, 'Bunny')
    await play(page, 8)
    await expectCell(page, 2, 'Bunny')
    await play(page, 5) // the computer completes the top row with 3

    await expect(status(page)).toHaveText(/Bunny \(the computer\) wins!/)
    await expect(score(page, 'bunny')).toHaveText('1')
    await expect(page.locator('.confetti')).toHaveCount(0)
  })
})
