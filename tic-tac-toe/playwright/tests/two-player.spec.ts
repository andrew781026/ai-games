import { expect, test } from '@playwright/test'
import { cell, choose, expectCell, marks, play, score, status } from '../helpers'

test.describe('2 players', () => {
  test.beforeEach(async ({ page }) => {
    await page.goto('/')
    await choose(page, /2 Players/)
    await expect(status(page)).toHaveText(/Kitty's turn/)
  })

  test('turns alternate between Kitty and Bunny', async ({ page }) => {
    await play(page, 5)
    await expectCell(page, 5, 'Kitty')
    await expect(status(page)).toHaveText(/Bunny's turn/)

    await play(page, 1)
    await expectCell(page, 1, 'Bunny')
    await expect(status(page)).toHaveText(/Kitty's turn/)
  })

  test('a filled cell cannot be played again', async ({ page }) => {
    await play(page, 5)
    await expect(cell(page, 5)).toBeDisabled()
    await expect(status(page)).toHaveText(/Bunny's turn/)
  })

  test('Kitty wins with the top row', async ({ page }) => {
    await play(page, 1, 4, 2, 5, 3)
    await expect(status(page)).toHaveText(/Kitty wins!/)
    await expect(score(page, 'kitty')).toHaveText('1')
    await expect(page.locator('.cell.winning')).toHaveCount(3)
    for (const n of [1, 2, 3]) await expect(cell(page, n)).toHaveClass(/winning/)
    // The game is over, so the remaining empty cells are locked.
    for (const n of [6, 7, 8, 9]) await expect(cell(page, n)).toBeDisabled()
  })

  test('Bunny wins with the middle column', async ({ page }) => {
    await play(page, 1, 2, 3, 5, 4, 8)
    await expect(status(page)).toHaveText(/Bunny wins!/)
    await expect(score(page, 'bunny')).toHaveText('1')
    await expect(score(page, 'kitty')).toHaveText('0')
  })

  test('a full board with no line is a tie', async ({ page }) => {
    // X O X / X O O / O X X
    await play(page, 1, 2, 3, 5, 4, 6, 8, 7, 9)
    await expect(status(page)).toHaveText(/It's a tie/)
    await expect(score(page, 'tie')).toHaveText('1')
    await expect(page.locator('.board')).toHaveClass(/sleepy/)
  })

  test('New Game clears the board and Reset Scores zeroes the scores', async ({ page }) => {
    await play(page, 1, 4, 2, 5, 3)
    await expect(score(page, 'kitty')).toHaveText('1')

    await page.getByRole('button', { name: /New Game/ }).click()
    await expect(marks(page, 'empty')).toHaveCount(9)
    await expect(status(page)).toHaveText(/Kitty's turn/)
    await expect(score(page, 'kitty')).toHaveText('1')

    await page.getByRole('button', { name: /Reset Scores/ }).click()
    await expect(score(page, 'kitty')).toHaveText('0')
  })

  test('scores are remembered after a reload', async ({ page }) => {
    await play(page, 1, 4, 2, 5, 3)
    await expect(score(page, 'kitty')).toHaveText('1')
    await page.reload()
    await expect(score(page, 'kitty')).toHaveText('1')
  })
})
