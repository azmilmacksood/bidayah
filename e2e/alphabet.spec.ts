import { test, expect } from '@playwright/test'
import type { CDPSession, Page } from '@playwright/test'
import { alphabet } from '../src/data/alphabet'

async function openStep(page: Page, title: string) {
  await page.getByRole('button', { name: 'Choose lesson' }).click()
  await page.getByRole('navigation', { name: 'Learning steps' }).getByRole('button').getByText(title, { exact: true }).click()
  await expect(page.getByRole('heading', { name: title, exact: true })).toBeVisible()
}

async function dragToMatch(page: Page, id: string, touch?: CDPSession) {
  const source = page.locator(`[data-letter-source="${id}"]`)
  const target = page.locator(`[data-match-target="${id}"]`)
  await source.scrollIntoViewIfNeeded()
  const start = (await source.boundingBox())!
  const x = start.x + start.width / 2
  const y = start.y + start.height / 2
  const move = async (tx: number, ty: number) => {
    if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx, y: ty }] })
    else await page.mouse.move(tx, ty, { steps: 6 })
  }
  if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] })
  else { await page.mouse.move(x, y); await page.mouse.down() }
  const bounds = (await page.locator('.alphabet-content').boundingBox())!
  let end = (await target.boundingBox())!
  for (let attempt = 0; attempt < 20; attempt++) {
    const center = end.y + end.height / 2
    if (center > bounds.y + 36 && center < bounds.y + bounds.height - 36) break
    await move(end.x + end.width / 2, center <= bounds.y + 36 ? bounds.y + 8 : bounds.y + bounds.height - 8)
    await page.waitForTimeout(100)
    end = (await target.boundingBox())!
  }
  await move(end.x + end.width / 2, end.y + end.height / 2)
  if (touch) await touch.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  else await page.mouse.up()
  await expect(target).toBeDisabled()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Alphabet', exact: true })).toBeVisible()
})

test('new learners see all 28 letters in RTL order and mixed cards reveal names', async ({ page }) => {
  const cards = page.getByLabel('Arabic alphabet', { exact: true }).getByRole('button')
  await expect(cards).toHaveCount(28)
  expect(await cards.allTextContents()).toEqual(alphabet.map(letter => letter.arabic + letter.name))
  const first = await cards.nth(0).boundingBox()
  const second = await cards.nth(1).boundingBox()
  expect(first!.x).toBeGreaterThan(second!.x)
  await page.getByRole('button', { name: 'Next letters activity' }).click()
  await expect(page.getByRole('heading', { name: 'Mixed alphabet', exact: true })).toBeVisible()
  const mixed = page.getByLabel('Mixed alphabet', { exact: true }).getByRole('button')
  await expect(mixed).toHaveCount(28)
  const order = await mixed.allTextContents()
  expect([...order].sort()).toEqual(alphabet.map(letter => letter.arabic).sort())
  await page.getByRole('button', { name: 'Arabic letter ب', exact: true }).click()
  await expect(page.getByRole('status')).toContainText('Ba')
  await page.getByRole('button', { name: 'Mix again' }).click()
  await expect(page.getByRole('status')).toHaveText('Tap a letter to reveal its name')
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mixed alphabet', exact: true })).toBeVisible()
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(state.letters.completed).toEqual(['alphabet'])
  expect(state.mastered).toEqual([])
})

test('shape study models all positions and explains the six non-joining letters', async ({ page }) => {
  await openStep(page, 'Letter shapes')
  await page.getByRole('button', { name: 'Ba, ب', exact: true }).click()
  await expect(page.locator('.letter-form-grid .font-arabic')).toHaveText(['بـ', 'ـبـ', 'ـب'])
  expect(await page.locator('.letter-form-grid').getAttribute('dir')).toBe('rtl')
  for (const letter of alphabet.filter(item => !item.joinsNext)) {
    await page.getByRole('button', { name: `${letter.name}, ${letter.arabic}`, exact: true }).click()
    await expect(page.locator('.letter-form-grid .font-arabic')).toHaveText([
      letter.arabic, `ـ${letter.arabic}`, `ـ${letter.arabic}`,
    ])
    await expect(page.locator('.letter-shapes-detail')).toContainText('does not join to the next letter')
  }
  await openStep(page, 'Mixed letter shapes')
  const shapes = page.getByLabel('Mixed letter shapes', { exact: true }).getByRole('button')
  const seen = new Set<string>()
  for (let set = 0; set < 7; set++) {
    await expect(shapes).toHaveCount(12)
    const labels = await shapes.evaluateAll(elements => elements.map(element => element.getAttribute('aria-label')!))
    for (const label of labels) {
      expect(seen.has(label)).toBe(false)
      seen.add(label)
    }
    await shapes.first().click()
    await expect(page.getByRole('status')).not.toHaveText('Tap a shape to reveal its letter')
    if (set < 6) await page.getByRole('button', { name: 'More shapes' }).click()
  }
  expect(seen.size).toBe(84)
  await expect(page.getByRole('button', { name: 'More shapes' })).toBeDisabled()
})

test('wrong matches do not advance and both quizzes cover all letters before reading', async ({ page }) => {
  test.setTimeout(90_000)
  for (const [title, shapes] of [['Match letter names', false], ['Match letter shapes', true]] as const) {
    await openStep(page, title)
    const continueButton = page.getByRole('button', { name: 'Next letters activity' })
    await expect(continueButton).toBeDisabled()
    const seen = new Set<string>()
    for (let round = 0; round < 7; round++) {
      const sources = page.locator('[data-letter-source]')
      const ids = await sources.evaluateAll(elements => elements.map(element => element.getAttribute('data-letter-source')!))
      expect(new Set(ids).size).toBe(4)
      if (round === 0) {
        await sources.nth(0).click()
        await page.locator(`[data-match-target="${ids[1]}"]`).click()
        await expect(page.getByRole('status')).toHaveText('Not quite. Try another match.')
        await expect(page.locator('.match-done')).toHaveCount(0)
        await expect(continueButton).toBeDisabled()
      }
      for (const id of ids) {
        expect(seen.has(id)).toBe(false)
        seen.add(id)
        const letter = alphabet.find(item => item.id === id)!
        const target = page.locator(`[data-match-target="${id}"]`)
        await expect(target).toHaveText(shapes ? letter.arabic : letter.name)
        await page.locator(`[data-letter-source="${id}"]`).click()
        await target.click()
      }
      await expect(page.locator('.match-done')).toHaveCount(8)
      if (round < 6) {
        await expect(continueButton).toBeDisabled()
        await page.getByRole('button', { name: 'Next four letters' }).click()
      }
    }
    expect(seen.size).toBe(28)
    await expect(continueButton).toBeEnabled()
    await expect(page.getByRole('status')).toHaveText('Beautiful work! You matched all 28 letters.')
  }
  await page.getByRole('button', { name: 'Next letters activity' }).click()
  await expect(page.getByRole('heading', { name: 'Fatha', exact: true })).toBeVisible()
  await expect(page.locator('.arabic-word')).toHaveText('لَكَ')
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(state.letters.active).toBe(false)
  expect(state.letters.completed).toEqual(['name-quiz', 'shape-quiz'])
  expect(state.mastered).toEqual([])
})

test('mouse dragging and keyboard selection match without triggering reader navigation', async ({ page }) => {
  await openStep(page, 'Match letter shapes')
  const sources = page.locator('[data-letter-source]')
  const id = await sources.first().getAttribute('data-letter-source')
  await dragToMatch(page, id!)
  await expect(page.locator('.alphabet-drag')).toHaveCount(0)
  const remaining = page.locator('[data-letter-source]:enabled').first()
  const nextId = await remaining.getAttribute('data-letter-source')
  await remaining.focus()
  await page.keyboard.press('Enter')
  await page.locator(`[data-match-target="${nextId}"]`).focus()
  await page.keyboard.press('Space')
  await expect(page.locator(`[data-match-target="${nextId}"]`)).toBeDisabled()
  await page.keyboard.press('ArrowLeft')
  await expect(page.getByRole('heading', { name: 'Match letter shapes', exact: true })).toBeVisible()
})

test('touch dragging works on mobile without a competing swipe or page scroll', async ({ page, browserName, context }) => {
  test.skip(browserName !== 'chromium', 'CDP provides actual touchscreen input in Chromium.')
  await openStep(page, 'Match letter names')
  const source = page.locator('[data-letter-source]').first()
  const id = await source.getAttribute('data-letter-source')
  const session = await context.newCDPSession(page)
  await dragToMatch(page, id!, session)
  await page.setViewportSize({ width: 320, height: 568 })
  const secondId = await page.locator('[data-letter-source]:enabled').first().getAttribute('data-letter-source')
  await dragToMatch(page, secondId!, session)
  await expect(page.getByRole('heading', { name: 'Match letter names', exact: true })).toBeVisible()
  await expect(page.locator('.alphabet-drag')).toHaveCount(0)
  await session.detach()
})

test('cancelling a drag keeps the quiz playable and letters completion survives backup import', async ({ page }) => {
  await openStep(page, 'Match letter names')
  const source = page.locator('[data-letter-source]').first()
  await source.scrollIntoViewIfNeeded()
  const start = (await source.boundingBox())!
  const outside = (await page.locator('h1').boundingBox())!
  await page.mouse.move(start.x + start.width / 2, start.y + start.height / 2)
  await page.mouse.down()
  await page.mouse.move(outside.x + outside.width / 2, outside.y + outside.height / 2, { steps: 6 })
  await page.mouse.up()
  await expect(page.locator('.match-done')).toHaveCount(0)
  await expect(page.locator('.alphabet-drag')).toHaveCount(0)
  const id = await source.getAttribute('data-letter-source')
  await source.click()
  await page.locator(`[data-match-target="${id}"]`).click()
  await expect(page.locator('.match-done')).toHaveCount(2)
  await page.getByRole('button', { name: 'Open settings' }).click()
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  data.letters = { active: true, step: 'letter-shapes', completed: ['alphabet', 'mixed-alphabet'] }
  await page.getByLabel('Progress backup file').setInputFiles({
    name: 'letters-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  })
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true }).getByRole('status')).toContainText('Your progress and settings have been restored')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Letter shapes', exact: true })).toBeVisible()
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(restored.letters).toEqual(data.letters)
})

test('old saved readers stay at their word and invalid alphabet backups are rejected', async ({ page }) => {
  await page.evaluate(() => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    delete state.letters
    state.lesson = 'kasra'
    state.positions = { kasra: 3 }
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  })
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Fatha + kasra', exact: true })).toBeVisible()
  await expect(page.locator('.reader-counter')).toHaveText('Word 4 of 40')
  await openStep(page, 'Alphabet')
  await page.getByRole('button', { name: 'Open settings' }).click()
  const data = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  data.letters.completed = ['unknown-step']
  await page.getByLabel('Progress backup file').setInputFiles({
    name: 'bad-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(data)),
  })
  await expect(page.getByRole('alert')).toContainText('Saved alphabet progress is invalid')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await openStep(page, 'Fatha + kasra')
  await expect(page.locator('.reader-counter')).toHaveText('Word 4 of 40')
})

test('letters remain usable at small portrait and landscape sizes in dark mode', async ({ page }) => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }]) {
    await page.setViewportSize(viewport)
    await openStep(page, 'Match letter shapes')
    await page.getByRole('button', { name: 'Open settings' }).click()
    await page.getByRole('button', { name: 'Dark', exact: true }).click()
    await page.getByRole('button', { name: 'Extra large', exact: true }).click()
    await page.getByRole('button', { name: 'Close Settings' }).click()
    await expect(page.locator('html')).toHaveClass(/dark/)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    const footer = await page.locator('.reader-toolbar').boundingBox()
    expect(footer!.y + footer!.height).toBeLessThanOrEqual(viewport.height + 1)
    await page.locator('[data-match-target]').last().scrollIntoViewIfNeeded()
    const last = await page.locator('[data-match-target]').last().boundingBox()
    expect(last!.y + last!.height).toBeLessThanOrEqual(footer!.y + 1)
  }
})
