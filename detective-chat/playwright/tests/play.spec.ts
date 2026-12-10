import {
  accuse, askEverything, askQuestion, CASES, clueCount, expect, openCase, SCENE, talkTo, test,
} from '../helpers'

const [train, manor] = CASES
const solution = (c: typeof train) => c.deductions.map((d) => d.answer)

test.describe('case list', () => {
  test('shows both cases and opens one', async ({ page }) => {
    await page.route('**/api/ai-status', (r) => r.fulfill({ json: { available: false } }))
    await page.goto('/')
    await expect(page.getByRole('heading', { name: '偵探聊天室' })).toBeVisible()
    await expect(page.getByRole('button', { name: /^案件 \d：/ })).toHaveCount(2)
    await expect(page.getByText(/AI 未開啟：打字提問時/)).toBeVisible()
    await page.getByRole('button', { name: `案件 1：${train.title}` }).click()
    await expect(page.getByText(train.intro[0])).toBeVisible()
  })
})

test.describe('investigating', () => {
  test('the scene channel starts with the story, and asking finds a clue', async ({ page }) => {
    await openCase(page, 'train')
    await expect(clueCount(page)).toContainText('0/9')
    await askQuestion(page, '檢查羅振邦桌上的咖啡杯')
    await expect(page.getByText('獲得線索：沒有毒的咖啡杯')).toBeVisible()
    await expect(clueCount(page)).toContainText('1/9')
    // Asked questions disappear and the follow-up unlocks.
    await expect(page.getByRole('button', { name: '🔍 檢查羅振邦桌上的咖啡杯' })).toHaveCount(0)
    await expect(page.getByRole('button', { name: '🔍 再仔細看看那個杯子的杯緣' })).toBeVisible()
  })

  test('talking to a suspect', async ({ page }) => {
    await openCase(page, 'train')
    await talkTo(page, train, 'chen')
    await expect(page.getByText(train.characters[1].greeting)).toBeVisible()
    await askQuestion(page, '你覺得林雅雯是個怎樣的人？')
    await expect(page.getByText('獲得線索：昨晚的爭吵')).toBeVisible()
  })

  test('the notebook lists found clues', async ({ page }) => {
    await openCase(page, 'train')
    await askQuestion(page, '檢查地毯上的污漬')
    await clueCount(page).click()
    const notes = page.getByRole('dialog', { name: '📒 線索筆記' })
    await expect(notes.getByText('地毯上的咖啡漬')).toBeVisible()
    await expect(notes.getByText('已找到 1 / 9 個線索')).toBeVisible()
  })

  test('progress is saved', async ({ page }) => {
    await openCase(page, 'train')
    await askQuestion(page, '檢查地毯上的污漬')
    await page.reload()
    await expect(clueCount(page)).toContainText('1/9')
    await expect(page.getByText('獲得線索：地毯上的咖啡漬')).toBeVisible()
  })
})

test.describe('solving', () => {
  test('a wrong accusation can be retried', async ({ page }) => {
    await openCase(page, 'train')
    await accuse(page, train, 'chen', solution(train))
    await expect(page.getByTestId('verdict')).toContainText('3 個推理裡，答對了 2 個')
    await page.getByRole('button', { name: '再推理一次' }).click()
    await accuse(page, train, 'lin', solution(train), { open: false })
    // One wrong guess caps the rating at two stars.
    await expect(page.getByTestId('stars')).toHaveText('★★☆')
  })

  test('case 1: solve it and get the reveal', async ({ page }) => {
    await openCase(page, 'train')
    await askEverything(page, train)
    await expect(clueCount(page)).toContainText('9/9')
    await accuse(page, train, 'lin', solution(train))
    await expect(page.getByRole('heading', { name: /真相只有揭開的那一刻/ })).toBeVisible()
    await expect(page.getByTestId('stars')).toHaveText('★★★')
    await expect(page.getByText(train.reveal.at(-1)!)).toBeVisible()

    // On to case 2.
    await page.getByRole('button', { name: '下一個案件 →' }).click()
    await expect(page.getByText(manor.intro[0])).toBeVisible()
    await page.getByRole('button', { name: '回到案件列表' }).click()
    await expect(page.getByTestId('solved')).toHaveText('已破案 ★★★')
  })

  test('case 2: solve the locked bell tower', async ({ page }) => {
    await openCase(page, 'manor')
    await askEverything(page, manor)
    await expect(clueCount(page)).toContainText('10/10')
    await accuse(page, manor, 'ye', solution(manor))
    await expect(page.getByTestId('stars')).toHaveText('★★★')
  })
})

test.describe('AI free questions', () => {
  test('offered to suspects, but not in the scene channel', async ({ page }) => {
    await openCase(page, 'train', { ai: true })
    await talkTo(page, train, 'du')
    await expect(page.getByRole('textbox', { name: '自由提問' })).toBeVisible()
    await talkTo(page, train, SCENE)
    await expect(page.getByRole('textbox', { name: '自由提問' })).toHaveCount(0)
  })

  test('without an API key, typing is matched to the closest scripted question', async ({ page }) => {
    let called = false
    await page.route('**/api/ask', (r) => { called = true; return r.abort() })
    await openCase(page, 'train', { ai: false })
    await talkTo(page, train, 'du')
    const box = page.getByRole('textbox', { name: '自由提問' })
    await expect(box).toHaveAttribute('placeholder', '想問杜美玲什麼？')

    await box.fill('14:10 的時候包廂裡有誰？')
    await page.getByRole('button', { name: '送出' }).click()
    await expect(page.getByText('14:10 的時候包廂裡有誰？')).toBeVisible()
    await expect(page.getByText('獲得線索：14:10 的包廂')).toBeVisible()
    await expect(box).toHaveValue('')
    // That scripted question is now used up.
    await expect(page.getByRole('button', { name: '💬 14:10 左右，三號包廂裡有誰？' })).toHaveCount(0)

    // Something off-script gets a shrug.
    await box.fill('你喜歡吃什麼？')
    await page.getByRole('button', { name: '送出' }).click()
    await expect(page.getByText(/不太清楚|想不起來|不知道該怎麼回答/)).toBeVisible()
    expect(called).toBe(false)
  })

  test('a free question gets an in-character answer and can unlock a clue', async ({ page }) => {
    let sent: Record<string, unknown> | undefined
    await page.route('**/api/ask', async (r) => {
      sent = r.request().postDataJSON()
      await r.fulfill({ json: { reply: ['那時候包廂裡只有林小姐一個人。'], clue: 'alone' } })
    })
    await openCase(page, 'train', { ai: true })
    await talkTo(page, train, 'du')
    await page.getByRole('textbox', { name: '自由提問' }).fill('羅先生離開座位時，包廂裡還有誰？')
    await page.getByRole('button', { name: '送出' }).click()

    await expect(page.getByText('羅先生離開座位時，包廂裡還有誰？')).toBeVisible()
    await expect(page.getByText('那時候包廂裡只有林小姐一個人。')).toBeVisible()
    await expect(page.getByText('獲得線索：14:10 的包廂')).toBeVisible()
    expect(sent).toMatchObject({ caseId: 'train', charId: 'du', clues: [] })
    // The scripted question for the same clue still works, without giving it twice.
    await askQuestion(page, '14:10 左右，三號包廂裡有誰？')
    await expect(page.getByText('獲得線索：14:10 的包廂')).toHaveCount(1)
  })

  test('an AI error is shown and the question is kept', async ({ page }) => {
    await page.route('**/api/ask', (r) => r.fulfill({ status: 429, json: { error: '問太快了，稍等一下再問' } }))
    await openCase(page, 'train', { ai: true })
    await talkTo(page, train, 'chen')
    const box = page.getByRole('textbox', { name: '自由提問' })
    await box.fill('你昨天晚上在哪？')
    await page.getByRole('button', { name: '送出' }).click()
    await expect(page.getByRole('alert')).toHaveText('問太快了，稍等一下再問')
    await expect(box).toHaveValue('你昨天晚上在哪？')
  })
})
