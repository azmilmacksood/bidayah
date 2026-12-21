import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import curriculum from '../src/data/curriculum.json' with { type: 'json' }

async function openTeacher(page: Page) {
  await page.getByRole('button', { name: 'Open settings' }).click()
  await page.getByText('Teacher settings', { exact: true }).click()
}

async function addStudent(page: Page, name: string) {
  await page.getByLabel('New student name').fill(name)
  await page.getByRole('button', { name: 'Add student', exact: true }).click()
  return page.getByRole('combobox', { name: 'Student', exact: true }).inputValue()
}

async function selectLesson(page: Page, title: string) {
  await page.getByRole('button', { name: 'Choose lesson' }).click()
  await page.getByRole('navigation', { name: 'Learning steps' }).getByRole('button').getByText(title, { exact: true }).click()
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  await expect(page.getByRole('heading', { name: 'Alphabet', exact: true })).toBeVisible()
})

test('existing progress is retained and each student resumes their own words, letters and saved practice', async ({ page }) => {
  test.setTimeout(60_000)
  const original = {
    positions: { fatha: 27, 'advanced-words': 3, sentences: 7 },
    mastered: [curriculum.fatha[5].id], review: [curriculum.kasra[2].id], milestones: [10],
    letters: { active: false, step: 'mixed-alphabet', completed: ['alphabet'] },
  }
  await page.evaluate(original => {
    const saved = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    delete saved.teacher
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify({
      ...saved, ...original, version: 4, lesson: 'fatha', settings: { ...saved.settings, theme: 'dark' },
    }))
  }, original)
  await page.reload()
  await expect(page.locator('.reader-counter')).toHaveText('Word 28 of 40')
  await openTeacher(page)
  const section = await page.getByText('Teacher settings', { exact: true }).locator('..').boundingBox()
  for (const name of ['Listening speed', 'Repeat recording']) {
    const control = await page.getByRole('combobox', { name, exact: true }).boundingBox()
    expect(section!.y).toBeGreaterThanOrEqual(control!.y + control!.height)
  }
  const transliteration = await page.getByRole('checkbox', { name: 'Always show transliteration' }).boundingBox()
  expect(section!.y + section!.height).toBeLessThanOrEqual(transliteration!.y)
  await expect(page.getByRole('combobox', { name: 'Student', exact: true })).toHaveValue('default')
  const first = await addStudent(page, 'Student One')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Alphabet', exact: true })).toBeVisible()
  await expect(page.locator('.reader-brand')).toContainText('Student One')
  await expect(page.locator('html')).toHaveClass(/dark/)
  await page.getByRole('button', { name: 'Next letters activity' }).click()
  await selectLesson(page, 'Fatha')
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await page.getByRole('button', { name: 'Help with this word' }).click()
  await page.getByRole('button', { name: 'Practise this later' }).click()
  await page.keyboard.press('Escape')
  await openTeacher(page)
  const second = await addStudent(page, 'Student Two')
  expect(second).not.toBe(first)
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await page.getByRole('button', { name: 'Next letters activity' }).click()
  await page.getByRole('button', { name: 'Next letters activity' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Letter shapes', exact: true })).toBeVisible()
  await openTeacher(page)
  await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption(first)
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await expect(page.locator('.reader-counter')).toHaveText('Word 2 of 40')
  await page.getByRole('button', { name: 'Help with this word' }).click()
  await expect(page.getByRole('button', { name: 'Saved for practice' })).toHaveAttribute('aria-pressed', 'true')
  await page.keyboard.press('Escape')
  await openTeacher(page)
  await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption('default')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await page.reload()
  await expect(page.locator('.reader-counter')).toHaveText('Word 28 of 40')
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(saved).toMatchObject({ version: 5, ...original })
  expect(saved.teacher.progress[first]).toMatchObject({
    positions: { fatha: 1 }, mastered: [curriculum.fatha[0].id], review: [curriculum.fatha[1].id],
    letters: { completed: ['alphabet'] }, milestones: [],
  })
  expect(saved.teacher.progress[second]).toMatchObject({
    mastered: [], review: [], positions: {}, milestones: [],
    letters: { active: true, step: 'letter-shapes', completed: ['alphabet', 'mixed-alphabet'] },
  })
})

test('student backups restore the whole class while reset and legacy import affect only the selected student', async ({ page }) => {
  test.setTimeout(60_000)
  await openTeacher(page)
  const first = await addStudent(page, 'Student One')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await selectLesson(page, 'Fatha')
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await openTeacher(page)
  const second = await addStudent(page, 'Student Two')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await page.getByRole('button', { name: 'Next letters activity' }).click()
  await openTeacher(page)
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup', exact: true }).click()
  const stream = await (await downloadPromise).createReadStream()
  const chunks: Buffer[] = []
  for await (const chunk of stream!) chunks.push(Buffer.from(chunk))
  const backup = JSON.parse(Buffer.concat(chunks).toString('utf8'))
  expect(backup.teacher.students.map((student: { name: string }) => student.name)).toEqual(['My progress', 'Student One', 'Student Two'])
  expect(backup.teacher.activeStudentId).toBe(second)
  expect(backup.teacher.progress[first].positions.fatha).toBe(1)
  await page.getByRole('button', { name: 'Start over for this student', exact: true }).click()
  await page.getByRole('button', { name: 'Clear progress', exact: true }).click()
  const reset = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(reset.letters.completed).toEqual([])
  expect(reset.teacher.progress[first]).toEqual(backup.teacher.progress[first])
  await page.getByLabel('Progress backup file').setInputFiles({
    name: 'class-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(backup)),
  })
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true }).getByRole('status')).toContainText('restored')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Mixed alphabet', exact: true })).toBeVisible()
  await openTeacher(page)
  await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption(first)
  const legacy = { ...backup, version: 4, lesson: 'fatha', letters: { active: false, step: 'alphabet', completed: [] }, positions: { fatha: 9 } }
  delete legacy.teacher
  await page.getByLabel('Progress backup file').setInputFiles({
    name: 'single-learner.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(legacy)),
  })
  await expect(page.getByRole('dialog', { name: 'Settings', exact: true }).getByRole('status')).toContainText('restored')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await expect(page.locator('.reader-counter')).toHaveText('Word 10 of 40')
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(restored.teacher.activeStudentId).toBe(first)
  expect(restored.teacher.students).toEqual(backup.teacher.students)
  expect(restored.teacher.progress[second].letters.completed).toEqual(['alphabet'])
})

test('invalid student data is never overwritten and name entry remains usable on compact screens', async ({ page }) => {
  await openTeacher(page)
  const longName = 'A very long student nickname '.repeat(3).slice(0, 80).trim()
  const id = await addStudent(page, longName)
  await addStudent(page, longName.toUpperCase())
  await expect(page.getByRole('alert')).toContainText('already exists')
  const selector = page.getByRole('combobox', { name: 'Student', exact: true })
  await expect(selector).toHaveValue(id)
  await expect(selector.getByRole('option')).toHaveCount(2)
  for (const viewport of [{ width: 320, height: 568 }, { width: 667, height: 375 }]) {
    await page.setViewportSize(viewport)
    await page.getByRole('button', { name: 'Add student', exact: true }).scrollIntoViewIfNeeded()
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    for (const element of [selector, page.getByLabel('New student name'), page.getByRole('button', { name: 'Add student', exact: true })]) {
      const bounds = await element.boundingBox()
      expect(bounds!.width).toBeGreaterThanOrEqual(44)
      expect(bounds!.height).toBeGreaterThanOrEqual(44)
      expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(viewport.width + 1)
    }
  }
  const valid = await page.evaluate(() => localStorage.getItem('qaida-al-qari:v1')!)
  const broken = JSON.parse(valid)
  delete broken.teacher.progress.default
  await page.getByLabel('Progress backup file').setInputFiles({
    name: 'missing-student-progress.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(broken)),
  })
  await expect(page.getByRole('alert').last()).toContainText('Saved student progress is missing')
  expect(await page.evaluate(() => localStorage.getItem('qaida-al-qari:v1'))).toBe(valid)
  await page.evaluate(raw => localStorage.setItem('qaida-al-qari:v1', raw), JSON.stringify(broken))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('It has not been overwritten')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  expect(await page.evaluate(() => localStorage.getItem('qaida-al-qari:v1'))).toBe(JSON.stringify(broken))
  await page.evaluate(raw => {
    localStorage.setItem('qaida-al-qari:v1', raw)
    window.dispatchEvent(new Event('focus'))
  }, valid)
  await expect(page.getByRole('alert')).not.toBeVisible()
  await expect(page.locator('.reader-brand')).toContainText(longName)
  await openTeacher(page)
  await expect(page.getByRole('combobox', { name: 'Student', exact: true })).toHaveValue(id)
})

test('switching students resets an unfinished matching round even when both are on the same quiz', async ({ page }) => {
  test.setTimeout(60_000)
  await openTeacher(page)
  const first = await addStudent(page, 'Student One')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await selectLesson(page, 'Match letter names')
  await openTeacher(page)
  await addStudent(page, 'Student Two')
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await selectLesson(page, 'Match letter names')
  const source = page.locator('[data-letter-source]').first()
  const id = await source.getAttribute('data-letter-source')
  await source.click()
  await page.locator(`[data-match-target="${id}"]`).click()
  await expect(page.locator('.match-done')).toHaveCount(2)
  await openTeacher(page)
  await page.getByRole('combobox', { name: 'Student', exact: true }).selectOption(first)
  await page.getByRole('button', { name: 'Close Settings' }).click()
  await expect(page.getByRole('heading', { name: 'Match letter names', exact: true })).toBeVisible()
  await expect(page.locator('.match-done')).toHaveCount(0)
  await expect(page.locator('[data-letter-source]:disabled')).toHaveCount(0)
})
