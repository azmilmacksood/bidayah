import { test, expect } from '@playwright/test'
import type { Page } from '@playwright/test'
import { lessons } from '../src/data/lessons'
import rawCurriculum from '../src/data/curriculum.json' with { type: 'json' }
import legacyExampleIds from '../src/data/legacy-example-ids.json' with { type: 'json' }
import legacyTanweenExampleIds from '../src/data/legacy-tanween-example-ids.json' with { type: 'json' }
import type { Example } from '../src/lib/learning'

const curriculum: Record<string, Example[]> = rawCurriculum
const availableLessons = lessons.filter(lesson => curriculum[lesson.id].length)
const firstLessonCount = curriculum.fatha.length
const ruleExamples = lessons.filter(lesson => !lesson.practice).flatMap(lesson => curriculum[lesson.id])
const pairedLessonIds = ['idgham-ghunnah', 'idgham-clear', 'meem-idgham', 'meem-ikhfa', 'munfasil']

async function selectLesson(page: Page, title: string) {
  await page.getByRole('button', { name: 'Choose lesson' }).click()
  await page.getByRole('navigation', { name: 'Learning steps' }).getByRole('button').getByText(title, { exact: true }).click()
}

function silentWav(seconds: number) {
  const sampleRate = 16000
  const bytes = sampleRate * seconds * 2
  const buffer = Buffer.alloc(44 + bytes)
  buffer.write('RIFF', 0)
  buffer.writeUInt32LE(36 + bytes, 4)
  buffer.write('WAVEfmt ', 8)
  buffer.writeUInt32LE(16, 16)
  buffer.writeUInt16LE(1, 20)
  buffer.writeUInt16LE(1, 22)
  buffer.writeUInt32LE(sampleRate, 24)
  buffer.writeUInt32LE(sampleRate * 2, 28)
  buffer.writeUInt16LE(2, 32)
  buffer.writeUInt16LE(16, 34)
  buffer.write('data', 36)
  buffer.writeUInt32LE(bytes, 40)
  return buffer
}

test.beforeEach(async ({ page }) => {
  await page.goto('/')
  // Reading regressions start at Fatha; first-run letter activities have their own suite.
  await selectLesson(page, 'Fatha')
  await expect(page.locator('.arabic-word')).toBeVisible()
  await expect.poll(() => page.evaluate(() => localStorage.getItem('qaida-al-qari:v1'))).not.toBeNull()
})

test('the reading screen is quiet: one word, listening and one help action', async ({ page }) => {
  await expect(page).toHaveTitle('Bidayah Al-Qari — Learn Quran, step by step')
  await expect(page.locator('.reader-brand')).toHaveText('Bidayah Al-Qari')
  await expect(page.locator('meta[name="application-name"]')).toHaveAttribute('content', 'Bidayah Al-Qari')
  await expect(page.locator('meta[name="description"]')).toHaveAttribute('content', /^Bidayah Al-Qari:/)
  const brand = page.getByRole('img', { name: 'Bidayah in Arabic', exact: true })
  await expect(brand).toBeVisible()
  expect(await brand.evaluate(image => (image as HTMLImageElement).naturalWidth)).toBeGreaterThan(0)
  await expect(page.getByRole('heading', { name: 'Fatha', exact: true })).toBeVisible()
  await expect(page.locator('.arabic-word')).toHaveText('لَكَ')
  await expect(page.locator('.reader-meaning')).not.toBeVisible()
  await expect(page.locator('.reader-transliteration')).not.toBeVisible()
  await expect(page.locator('main').getByRole('button')).toHaveCount(3)
  const helpBounds = await page.locator('.reader-help').boundingBox()
  const progressBounds = await page.locator('.progress-button').boundingBox()
  expect(progressBounds!.y).toBeGreaterThanOrEqual(helpBounds!.y + helpBounds!.height)
  await expect(page.locator('.reader-counter')).toHaveText(`Word 1 of ${firstLessonCount}`)
  const text = await page.locator('.reader-page').innerText()
  expect(text).not.toMatch(/disclaimer|route|Quran source|recordings may|self-reported|confidence check/i)
  expect(await page.locator('.reader-page p').evaluateAll(elements => elements.every(el => parseFloat(getComputedStyle(el).fontSize) >= 14))).toBe(true)
})

test('one help action reveals transliteration and letter-by-letter joining', async ({ page }) => {
  await page.getByRole('button', { name: 'Help with this word' }).click()
  const dialog = page.getByRole('dialog', { name: 'Let’s read it together' })
  await expect(dialog).toContainText('laka')
  await expect(dialog.locator('.letter-tile')).toHaveCount(2)
  await expect(page.getByLabel('Built 1 of 2 letters')).toHaveText('لَ')
  await page.getByRole('button', { name: 'Add a letter' }).click()
  await expect(page.getByLabel('Built 2 of 2 letters')).toHaveText('لَكَ')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Help with this word' })).toBeFocused()
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.locator('.arabic-word')).toHaveText('مَعَ')
  await page.getByRole('button', { name: 'Help with this word' }).click()
  await expect(page.getByLabel('Built 1 of 2 letters')).toHaveText('مَ')
})

test('read progress, saved practice and current word survive a reload', async ({ page }) => {
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await page.getByRole('button', { name: 'Help with this word' }).click()
  await page.getByRole('button', { name: 'Practise this later' }).click()
  await page.keyboard.press('Escape')
  await page.reload()
  await expect(page.locator('.arabic-word')).toHaveText('مَعَ')
  await page.getByRole('button', { name: 'Choose lesson' }).click()
  await page.getByRole('tab', { name: /Practice/ }).click()
  await page.locator('.review-card').click()
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(state.review).toEqual([])
  expect(state.mastered).toHaveLength(2)
})

test('every lesson opens its examples, including reading-only boundary rules', async ({ page }) => {
  test.setTimeout(60_000)
  for (const lesson of availableLessons) {
    await selectLesson(page, lesson.title)
    await expect(page.getByRole('heading', { name: lesson.title, exact: true })).toBeVisible()
    const unit = curriculum[lesson.id][0].words.length > 1 ? 'Example' : 'Word'
    await expect(page.locator('.reader-counter')).toHaveText(`${unit} 1 of ${curriculum[lesson.id].length}`)
    await page.getByRole('button', { name: 'Next word', exact: true }).click()
    await expect(page.locator('.reader-counter')).toHaveText(`${unit} 2 of ${curriculum[lesson.id].length}`)
  }
  await page.getByRole('button', { name: 'Help with these words' }).click()
  await page.getByText('For parents & teachers', { exact: true }).click()
  await expect(page.getByRole('dialog').locator('a[href^="https://quran.com/"]')).toHaveAttribute('href', /^https:\/\/quran.com\/\d+\/\d+$/)
  await page.keyboard.press('Escape')
  await page.getByRole('button', { name: 'Choose lesson' }).click()
  await expect(page.getByRole('navigation', { name: 'Learning steps' }).locator('button:disabled')).toHaveCount(0)
})

test('the reported an-i word plays its own logical-position clip, not al-ahillati', async ({ page, browserName }) => {
  await selectLesson(page, 'Fatha + kasra')
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.locator('.arabic-word')).toHaveText('عَنِ')
  const clips: string[] = []
  await page.evaluate(() => {
    const target = window as Window & { qaidaTestClip?: string }
    window.Audio = new Proxy(window.Audio, {
      construct(ctor, args) {
        target.qaidaTestClip = args[0]
        return Reflect.construct(ctor, args)
      },
    })
  })
  await page.route('https://audio.qurancdn.com/**', async route => {
    clips.push(route.request().url())
    await route.fulfill({ contentType: 'audio/wav', body: silentWav(2) })
  })
  await page.getByRole('button', { name: 'Listen to word recording' }).click()
  await expect.poll(() => page.evaluate(() => (window as Window & { qaidaTestClip?: string }).qaidaTestClip)).toBe('https://audio.qurancdn.com/wbw/002_189_002.mp3')
  // WebKit's native media loader bypasses Playwright's HTTP routes.
  if (browserName !== 'webkit') {
    await expect.poll(() => clips.length).toBe(1)
    expect(clips).toEqual(['https://audio.qurancdn.com/wbw/002_189_002.mp3'])
  }
})

test('audio stops when opening a sheet and errors stay clear and short', async ({ page }) => {
  await page.evaluate(() => {
    const target = window as Window & { qaidaTestAudio?: HTMLAudioElement }
    window.Audio = new Proxy(window.Audio, {
      construct(ctor, args) {
        const audio = Reflect.construct(ctor, args) as HTMLAudioElement
        target.qaidaTestAudio = audio
        return audio
      },
    })
  })
  await page.route('https://audio.qurancdn.com/**', route => route.fulfill({ contentType: 'audio/wav', body: silentWav(8) }))
  await page.getByRole('button', { name: 'Listen to word recording' }).click()
  await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible()
  await page.getByRole('button', { name: 'Open settings' }).click()
  await expect.poll(() => page.evaluate(() => (window as Window & { qaidaTestAudio?: HTMLAudioElement }).qaidaTestAudio?.paused)).toBe(true)
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Listen to word recording' })).toBeVisible()
  await page.evaluate(() => { HTMLMediaElement.prototype.play = () => Promise.reject(new Error('Playback unavailable')) })
  await page.getByRole('button', { name: 'Listen to word recording' }).click()
  await expect(page.getByRole('alert')).toHaveText('Couldn’t play. Check your connection, then try again.')
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.getByRole('alert')).not.toBeVisible()
  await page.unroute('https://audio.qurancdn.com/**')
  await page.route('https://audio.qurancdn.com/**', route => route.fulfill({ contentType: 'audio/wav', body: silentWav(8) }))
  await page.evaluate(() => { HTMLMediaElement.prototype.play = () => new Promise<void>(() => {}) })
  await page.getByRole('button', { name: 'Listen to word recording' }).click()
  await expect(page.getByText('Loading…', { exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Open settings' }).click()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Listen to word recording' })).toBeVisible()
})

test('Mushaf stone theme, reading settings and modal focus persist', async ({ page }) => {
  const font = await page.evaluate(async () => {
    await document.fonts.ready
    return {
      family: getComputedStyle(document.querySelector('.arabic-word')!).fontFamily,
      loaded: [...document.fonts].some(face => face.family.includes('Uthman Taha Quran') && face.status === 'loaded'),
    }
  })
  expect(font.family).toContain('Uthman Taha Quran')
  expect(font.loaded).toBe(true)
  await page.getByRole('button', { name: 'Open settings' }).click()
  await page.getByRole('button', { name: 'Light', exact: true }).click()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim())).toBe('#f5f5f4')
  await page.getByRole('button', { name: 'Dark', exact: true }).click()
  expect(await page.evaluate(() => getComputedStyle(document.documentElement).getPropertyValue('--canvas').trim())).toBe('#1c1917')
  await page.getByRole('button', { name: 'Extra large', exact: true }).click()
  await page.getByLabel('Always show transliteration').check()
  await page.getByLabel('Listening speed').selectOption('0.65')
  await page.getByLabel('Repeat recording').selectOption('3')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Open settings' })).toBeFocused()
  await expect(page.locator('.reader-transliteration')).toHaveText('laka')
  await page.reload()
  await expect(page.locator('html')).toHaveClass(/dark/)
  const settings = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!).settings)
  expect(settings).toMatchObject({ speed: 0.65, repeat: 3, fontSize: 104, autoTransliteration: true })
})

test('right-to-left keys, swipes and lesson tabs follow the Mushaf reader', async ({ page }) => {
  await expect(page.getByRole('heading', { name: 'Fatha', exact: true })).toBeVisible()
  await page.locator('main').focus()
  await page.keyboard.press('ArrowLeft')
  await expect(page.locator('.reader-counter')).toHaveText(`Word 2 of ${firstLessonCount}`)
  await page.keyboard.press('ArrowRight')
  await expect(page.locator('.reader-counter')).toHaveText(`Word 1 of ${firstLessonCount}`)
  await page.locator('main').evaluate(el => {
    const start = new Event('touchstart', { bubbles: true })
    Object.defineProperty(start, 'touches', { value: [{ clientX: 80, clientY: 200 }] })
    el.dispatchEvent(start)
    const end = new Event('touchend', { bubbles: true })
    Object.defineProperty(end, 'touches', { value: [] })
    Object.defineProperty(end, 'changedTouches', { value: [{ clientX: 220, clientY: 200 }] })
    el.dispatchEvent(end)
  })
  await expect(page.locator('.reader-counter')).toHaveText(`Word 2 of ${firstLessonCount}`)
  await page.getByRole('button', { name: 'Choose lesson' }).click()
  await page.getByRole('tab', { name: 'Lessons', exact: true }).focus()
  await page.keyboard.press('ArrowRight')
  await expect(page.getByRole('tab', { name: 'Practice', exact: true })).toBeFocused()
  await expect(page.getByRole('tabpanel', { name: 'Practice', exact: true })).toBeVisible()
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: 'Choose lesson' })).toBeFocused()
})

test('cancelled gestures, multi-touch and button touches never turn a page', async ({ page }) => {
  await page.locator('main').evaluate(el => {
    const send = (target: Element, type: string, touches: { clientX: number; clientY: number }[], changedTouches = touches) => {
      const event = new Event(type, { bubbles: true })
      Object.defineProperties(event, { touches: { value: touches }, changedTouches: { value: changedTouches } })
      target.dispatchEvent(event)
    }
    const first = { clientX: 80, clientY: 200 }
    const last = { clientX: 220, clientY: 200 }
    send(el, 'touchstart', [first])
    send(el, 'touchcancel', [])
    send(el, 'touchend', [], [last])
    send(el, 'touchstart', [first, last])
    send(el, 'touchend', [], [last])
    send(el, 'touchstart', [first])
    send(el.querySelector('button')!, 'touchstart', [first])
    send(el, 'touchend', [], [last])
  })
  await expect(page.locator('.reader-counter')).toHaveText(`Word 1 of ${firstLessonCount}`)
})

test('invalid backups and corrupt storage never silently overwrite progress', async ({ page }) => {
  await page.getByRole('button', { name: 'Open settings' }).click()
  await page.locator('input[type=file]').setInputFiles({ name: 'bad.json', mimeType: 'application/json', buffer: Buffer.from('{"version":2,"lesson":"invalid"}') })
  await expect(page.getByRole('alert')).toContainText('Backup not imported')
  await page.keyboard.press('Escape')
  await page.evaluate(() => localStorage.setItem('qaida-al-qari:v1', '{"broken": true}'))
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('It has not been overwritten')
  await selectLesson(page, 'Fatha')
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  expect(await page.evaluate(() => localStorage.getItem('qaida-al-qari:v1'))).toBe('{"broken": true}')
})

test('the last word opens the next lesson automatically without a confirmation', async ({ page }) => {
  for (let i = 0; i < firstLessonCount; i++) await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.getByRole('heading', { name: 'Fatha + kasra', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await expect(page.locator('.reader-counter')).toHaveText(`Word 1 of ${curriculum.kasra.length}`)
  const state = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(state.mastered).toHaveLength(firstLessonCount)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Fatha + kasra', exact: true })).toBeVisible()
})

test('automatic progression includes reading-only rules and extended practice and ends only at the last example', async ({ page }) => {
  for (const [current, next] of [['ikhfa', 'idgham-ghunnah'], ['idgham-clear', 'izhar'], ['izhar', 'meem-idgham'], ['meem-ikhfa', 'muttasil'], ['muttasil', 'munfasil'], ['arid', 'advanced-words'], ['advanced-words', 'sentences'], ['sentences', null]]) {
    const currentLesson = lessons.find(lesson => lesson.id === current)!
    await page.evaluate(({ current, next, position }) => {
      const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
      state.lesson = current
      state.positions[current] = position
      if (next) state.positions[next] = 9
      localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
    }, { current: current!, next, position: curriculum[current!].length - 1 })
    await page.reload()
    await expect(page.getByRole('heading', { name: currentLesson.title, exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Next word', exact: true }).click()
    if (next) {
      await expect(page.getByRole('heading', { name: lessons.find(lesson => lesson.id === next)!.title, exact: true })).toBeVisible()
      const unit = curriculum[next][0].words.length > 1 ? 'Example' : 'Word'
      await expect(page.locator('.reader-counter')).toHaveText(`${unit} 1 of ${curriculum[next].length}`)
      await expect(page.getByRole('dialog')).not.toBeVisible()
    } else {
      await expect(page.getByRole('heading', { name: 'You reached the last word.' })).toBeVisible()
    }
  }
})

test('phone sizes and landscape keep the word, play, help and navigation in view', async ({ page }) => {
  const longest = curriculum.iqlab.reduce((index, item, i, examples) => item.words[0].text.length > examples[index].words[0].text.length ? i : index, 0)
  await page.evaluate(position => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.lesson = 'iqlab'
    state.positions.iqlab = position
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, longest)
  await page.reload()
  await page.getByRole('button', { name: 'Open settings' }).click()
  await page.getByRole('button', { name: 'Extra large', exact: true }).click()
  await page.keyboard.press('Escape')
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 667, height: 375 }]) {
    await page.setViewportSize(viewport)
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    expect(await page.locator('.reader-script').evaluate(el => el.scrollWidth <= el.clientWidth + 1)).toBe(true)
    for (const selector of ['.arabic-word', '.reader-play', '.reader-help', '.reader-toolbar']) {
      const bounds = await page.locator(selector).boundingBox()
      expect(bounds, selector).not.toBeNull()
      expect(bounds!.y, `${selector} top at ${JSON.stringify(viewport)}`).toBeGreaterThanOrEqual(0)
      expect(bounds!.y + bounds!.height, `${selector} bottom at ${JSON.stringify(viewport)}`).toBeLessThanOrEqual(viewport.height + 1)
    }
    const word = await page.locator('.arabic-word').boundingBox()
    const help = await page.locator('.reader-help').boundingBox()
    if (viewport.height > 500) expect(word!.y + word!.height).toBeLessThanOrEqual(help!.y)
  }
})

test('letter decomposition retains vowel marks, long-vowel signs and standalone hamza', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const modulePath = '/src/lib/learning.ts'
    const { splitLetters, describeLetter } = await import(modulePath)
    return { first: splitLetters('لَكَ'), shadda: splitLetters('رَبِّ'), smallWaw: splitLetters('لَهُۥ'), hamza: splitLetters('شَطْـَٔهُۥ'), sound: describeLetter('بُ') }
  })
  expect(result.first).toEqual(['لَ', 'كَ'])
  expect(result.shadda).toEqual(['رَ', 'بِّ'])
  expect(result.smallWaw).toEqual(['لَ', 'هُۥ'])
  expect(result.hamza).toEqual(['شَ', 'طْ', 'ءَ', 'هُۥ'])
  expect(result.sound).toEqual({ name: 'Ba', sound: 'bu', marks: 'damma' })
})

test('valid backups replace state and the previous UI migrates to a quieter default', async ({ page }) => {
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  await page.getByRole('button', { name: 'Open settings' }).click()
  const downloadPromise = page.waitForEvent('download')
  await page.getByRole('button', { name: 'Export backup' }).click()
  expect((await downloadPromise).suggestedFilename()).toBe('bidayah-progress.json')
  const invalid = { ...saved, settings: { ...saved.settings, fontSize: '84' } }
  await page.locator('input[type=file]').setInputFiles({ name: 'invalid-types.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(invalid)) })
  await expect(page.getByRole('alert')).toContainText('Saved settings contain invalid values')
  const valid = { ...saved, version: 1, positions: { fatha: 7 }, settings: { ...saved.settings, theme: 'dark', showMeaning: true } }
  await page.locator('input[type=file]').setInputFiles({ name: 'valid-backup.json', mimeType: 'application/json', buffer: Buffer.from(JSON.stringify(valid)) })
  await expect(page.getByRole('status')).toContainText('restored')
  await page.keyboard.press('Escape')
  await expect(page.locator('html')).toHaveClass(/dark/)
  const restoredPosition = Math.max(0, curriculum.fatha.findIndex(example => example.id === legacyExampleIds.fatha[7]))
  await expect(page.locator('.reader-counter')).toHaveText(`Word ${restoredPosition + 1} of ${firstLessonCount}`)
  await expect(page.locator('.reader-meaning')).not.toBeVisible()
})

test('old paired progress returns to its restored lesson without losing settings or saved IDs', async ({ page }) => {
  const legacyId = legacyExampleIds['meem-ikhfa'][0]
  await page.evaluate(id => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.version = 2
    state.lesson = 'meem-ikhfa'
    state.positions = { 'meem-ikhfa': 19 }
    state.mastered = [id]
    state.review = [id]
    state.settings.theme = 'dark'
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, legacyId)
  await page.reload()
  await expect(page.getByRole('heading', { name: 'Ikhfa of meem', exact: true })).toBeVisible()
  await expect(page.getByRole('alert')).not.toBeVisible()
  await expect(page.locator('html')).toHaveClass(/dark/)
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(restored).toMatchObject({ version: 5, lesson: 'meem-ikhfa', mastered: [legacyId], review: [legacyId], milestones: [] })
})

test('version 3 tanween progress migrates by word ID and keeps replaced examples in backups', async ({ page }) => {
  for (const lesson of ['fathatayn', 'kasratayn', 'dammatayn'] as const) {
    const previousIds = legacyTanweenExampleIds[lesson]
    const newIds = curriculum[lesson].map(example => example.id)
    const movedPosition = previousIds.findIndex((id, index) => newIds.includes(id) && newIds.indexOf(id) !== index)
    const oldPosition = movedPosition >= 0 ? movedPosition : previousIds.findIndex(id => newIds.includes(id))
    const retiredId = previousIds.find(id => !newIds.includes(id))
    expect(oldPosition).toBeGreaterThanOrEqual(0)
    expect(retiredId).toBeTruthy()
    await page.evaluate(({ lesson, oldPosition, retiredId }) => {
      const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
      state.version = 3
      state.lesson = lesson
      state.positions = { [lesson]: oldPosition }
      state.mastered = [retiredId]
      state.review = [retiredId]
      localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
    }, { lesson, oldPosition, retiredId })
    await page.reload()
    await expect(page.getByRole('alert')).not.toBeVisible()
    const newPosition = newIds.indexOf(previousIds[oldPosition])
    await expect(page.locator('.reader-counter')).toHaveText(`Word ${newPosition + 1} of 40`)
    const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
    expect(restored).toMatchObject({ version: 5, lesson, mastered: [retiredId], review: [retiredId] })
    await page.reload()
    await expect(page.locator('.reader-counter')).toHaveText(`Word ${newPosition + 1} of 40`)
    await page.evaluate(({ lesson, position }) => {
      const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
      state.version = 3
      state.positions = { [lesson]: position }
      localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
    }, { lesson, position: previousIds.indexOf(retiredId!) })
    await page.reload()
    await expect(page.getByRole('alert')).not.toBeVisible()
    await expect(page.locator('.reader-counter')).toHaveText('Word 1 of 40')
    const replacement = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
    expect(replacement.mastered).toEqual([retiredId])
    expect(replacement.review).toEqual([retiredId])
  }
})

test('existing version 3 reading positions restore without a false saved-progress banner', async ({ page }) => {
  const positions = { fatha: 39, kasra: 27, 'advanced-words': 26, sentences: 195 }
  const mastered = curriculum.fatha.slice(0, 37).map(example => example.id)
  await page.evaluate(({ positions, mastered }) => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.version = 3
    state.lesson = 'sentences'
    state.positions = positions
    state.mastered = mastered
    state.review = [mastered[0]]
    state.settings.theme = 'dark'
    state.letters = { active: true, step: 'letter-shapes', completed: ['alphabet', 'mixed-alphabet'] }
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, { positions, mastered })
  await page.reload()
  await expect(page.getByRole('alert')).not.toBeVisible()
  await expect(page.getByRole('heading', { name: 'Letter shapes', exact: true })).toBeVisible()
  const restored = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(restored).toMatchObject({
    version: 5, lesson: 'sentences', positions, mastered, review: [mastered[0]],
    settings: { theme: 'dark' }, letters: { active: true, step: 'letter-shapes', completed: ['alphabet', 'mixed-alphabet'] },
  })
  await page.reload()
  await expect(page.getByRole('alert')).not.toBeVisible()
  await selectLesson(page, 'Sentences')
  await expect(page.locator('.reader-counter')).toHaveText('Example 196 of 200')
})

test('a protected saved-progress warning recovers only when the saved record becomes valid', async ({ page }) => {
  const saved = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  const invalid = JSON.stringify({ ...saved, positions: { fatha: -1 } })
  await page.evaluate(raw => localStorage.setItem('qaida-al-qari:v1', raw), invalid)
  await page.reload()
  await expect(page.getByRole('alert')).toContainText('Saved word position is invalid')
  await page.evaluate(() => window.dispatchEvent(new Event('focus')))
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('qaida-al-qari:v1'))).toBe(invalid)
  await page.evaluate(() => {
    localStorage.removeItem('qaida-al-qari:v1')
    window.dispatchEvent(new Event('focus'))
  })
  await expect(page.getByRole('alert')).toBeVisible()
  expect(await page.evaluate(() => localStorage.getItem('qaida-al-qari:v1'))).toBeNull()
  const restored = {
    ...saved, lesson: 'sentences', positions: { fatha: 39, sentences: 195 },
    mastered: [curriculum.fatha[0].id], review: [curriculum.kasra[0].id],
  }
  await page.evaluate(state => {
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
    window.dispatchEvent(new StorageEvent('storage', { key: 'qaida-al-qari:v1' }))
  }, restored)
  await expect(page.getByRole('alert')).not.toBeVisible()
  await expect(page.getByRole('heading', { name: 'Sentences', exact: true })).toBeVisible()
  await expect(page.locator('.reader-counter')).toHaveText('Example 196 of 200')
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await page.reload()
  await expect(page.locator('.reader-counter')).toHaveText('Example 197 of 200')
  const actual = await page.evaluate(() => JSON.parse(localStorage.getItem('qaida-al-qari:v1')!))
  expect(actual.mastered).toContain(restored.mastered[0])
  expect(actual.review).toEqual(restored.review)
})

test('heavy/light lessons follow Madd and show the right quiet cue for both sound types', async ({ page }) => {
  const progression = ['madd', 'heavy-light', 'ra-heavy-light', 'noon-shadda']
  for (const id of progression.slice(0, -1)) {
    await page.evaluate(id => {
      const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
      state.lesson = id
      state.positions[id] = 39
      localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
    }, id)
    await page.reload()
    await page.getByRole('button', { name: 'Next word', exact: true }).click()
    const next = progression[progression.indexOf(id) + 1]
    await expect(page.getByRole('heading', { name: lessons.find(lesson => lesson.id === next)!.title, exact: true })).toBeVisible()
    await expect(page.locator('.reader-counter')).toHaveText('Word 1 of 40')
  }
  for (const id of ['heavy-light', 'ra-heavy-light']) {
    for (const heavy of [true, false]) {
      const position = curriculum[id].findIndex(example => example.isHeavy === heavy)
      expect(position).toBeGreaterThanOrEqual(0)
      await page.evaluate(({ id, position }) => {
        const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
        state.lesson = id
        state.positions[id] = position
        localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
      }, { id, position })
      await page.reload()
      await expect(page.locator('.reader-lesson > p')).toHaveText(id === 'ra-heavy-light'
        ? `${heavy ? 'Heavy' : 'Light'} Ra.` : heavy ? 'Find the heavy letters.' : 'Keep these letters light.')
      await expect(page.locator('.arabic-word')).toHaveText(curriculum[id][position].words[0].text)
      await expect(page.getByRole('button', { name: 'Listen to word recording' })).toBeEnabled()
      await page.getByRole('button', { name: 'Help with this word' }).click()
      await page.getByText('How to read this sound', { exact: true }).click()
      await expect(page.getByRole('dialog')).toContainText(lessons.find(lesson => lesson.id === id)!.instruction)
      await page.keyboard.press('Escape')
    }
  }
})

test('paired rules show both words with recitation disabled and Help still works', async ({ page }) => {
  const requested: string[] = []
  await page.route('https://audio.qurancdn.com/**', async route => {
    requested.push(route.request().url())
    await route.abort()
  })
  for (const id of pairedLessonIds) {
    await selectLesson(page, lessons.find(lesson => lesson.id === id)!.title)
    await expect(page.locator('.arabic-word > span')).toHaveCount(2)
    const listen = page.getByRole('button', { name: 'Recitation unavailable for joined words' })
    await expect(listen).toBeDisabled()
    await listen.evaluate((button: HTMLButtonElement) => button.click())
    await expect(page.getByText('Audio unavailable', { exact: true })).toBeVisible()
    await page.getByRole('button', { name: 'Help with these words' }).click()
    await expect(page.locator('.help-pronunciation')).toContainText(curriculum[id][0].words.map(word => word.transliteration).join(' '))
    await expect(page.locator('.letter-tile')).not.toHaveCount(0)
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Next word', exact: true }).click()
    await expect(page.locator('.reader-counter')).toHaveText('Example 2 of 40')
  }
  expect(requested).toEqual([])
})

test('mixed words and sentences have long practice sections and do not change rule percentage', async ({ page }) => {
  for (const id of ['advanced-words', 'sentences']) {
    await selectLesson(page, lessons.find(lesson => lesson.id === id)!.title)
    await expect(page.locator('.reader-counter')).toContainText('of 200')
    await page.getByRole('button', { name: 'Next word', exact: true }).click()
    await expect(page.getByRole('button', { name: '0% done. View progress', exact: true })).toBeVisible()
  }
  await expect(page.getByRole('button', { name: 'Listen to Husary Muallim' })).toBeEnabled()
  await page.getByRole('button', { name: '0% done. View progress', exact: true }).click()
  await expect(page.getByRole('progressbar', { name: 'Lesson completion', exact: true })).toHaveAttribute('aria-valuenow', '0')
  await expect(page.getByText(`0 of ${ruleExamples.length} examples completed`, { exact: true })).toBeVisible()
})

test('paired and sentence practice remain usable on compact phones and in landscape', async ({ page }) => {
  const size = (example: Example) => example.words.reduce((sum, word) => sum + word.text.length, 0)
  const pair = pairedLessonIds.flatMap(id => curriculum[id].map((example, position) => ({ id, position, size: size(example) }))).sort((a, b) => b.size - a.size)[0]
  const sentence = curriculum.sentences.reduce((position, example, index, examples) => size(example) > size(examples[position]) ? index : position, 0)
  for (const { id, position } of [pair, { id: 'sentences', position: sentence }]) {
    await page.evaluate(({ id, position }) => {
      const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
      state.lesson = id
      state.positions[id] = position
      state.settings.fontSize = 104
      localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
    }, { id, position })
    await page.reload()
    await expect(page.getByRole('heading', { name: lessons.find(lesson => lesson.id === id)!.title, exact: true })).toBeVisible()
    await page.evaluate(async () => { await document.fonts.ready })
    for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 667, height: 375 }]) {
      await page.setViewportSize(viewport)
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
      expect(await page.locator('.reader-script').evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
      for (const selector of ['.reader-script', '.reader-play', '.reader-help', '.reader-toolbar']) {
        const bounds = await page.locator(selector).boundingBox()
        expect(bounds!.y, `${id} ${selector} top`).toBeGreaterThanOrEqual(0)
        expect(bounds!.y + bounds!.height, `${id} ${selector} bottom`).toBeLessThanOrEqual(viewport.height + 1)
      }
      const helpBounds = await page.locator('.reader-help').boundingBox()
      const percentage = await page.locator('.progress-button').boundingBox()
      expect(helpBounds!.y + helpBounds!.height).toBeLessThanOrEqual(percentage!.y)
      expect(percentage!.y + percentage!.height).toBeLessThanOrEqual(viewport.height)
      if (viewport.height > 500) {
        const word = await page.locator('.reader-script').boundingBox()
        const help = await page.locator('.reader-help').boundingBox()
        expect(word!.y + word!.height).toBeLessThanOrEqual(help!.y)
      }
    }
  }
})

test('sentence recordings use Husary Muallim for the exact full verse, never stitched word clips', async ({ page }) => {
  const position = curriculum.sentences.findIndex(example => example.words.length === 8)
  const example = curriculum.sentences[position]
  await page.evaluate(position => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.lesson = 'sentences'
    state.positions.sentences = position
    state.settings.repeat = 2
    state.settings.speed = 0.85
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, position)
  await page.reload()
  await page.evaluate(() => {
    const target = window as Window & { qaidaTestClips?: HTMLAudioElement[] }
    target.qaidaTestClips = []
    window.Audio = new Proxy(window.Audio, {
      construct(ctor, args) {
        const audio = Reflect.construct(ctor, args) as HTMLAudioElement
        audio.play = () => {
          audio.dispatchEvent(new Event('playing'))
          return Promise.resolve()
        }
        target.qaidaTestClips!.push(audio)
        return audio
      },
    })
  })
  const listen = page.getByRole('button', { name: 'Listen to Husary Muallim' })
  await expect(listen).toBeEnabled()
  await expect(page.getByText('Audio unavailable', { exact: true })).not.toBeVisible()
  await listen.click()
  await expect(page.getByRole('button', { name: 'Stop recording' })).toBeVisible()
  await page.evaluate(() => (window as Window & { qaidaTestClips?: HTMLAudioElement[] }).qaidaTestClips![0].dispatchEvent(new Event('ended')))
  await expect.poll(() => page.evaluate(() => (window as Window & { qaidaTestClips?: HTMLAudioElement[] }).qaidaTestClips!.length)).toBe(2)
  const recordings = await page.evaluate(() => (window as Window & { qaidaTestClips?: HTMLAudioElement[] }).qaidaTestClips!.map(audio => ({ src: audio.src, speed: audio.playbackRate })))
  expect(recordings).toEqual([{ src: example.recitation!.audio, speed: 0.85 }, { src: example.recitation!.audio, speed: 0.85 }])
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Listen to Husary Muallim' })).toBeVisible()
  expect(await page.evaluate(() => (window as Window & { qaidaTestClips?: HTMLAudioElement[] }).qaidaTestClips!.every(audio => audio.paused))).toBe(true)
})

test('sentence text wraps at a consistent font size while the play control stays fixed', async ({ page }) => {
  const positions = [0, curriculum.sentences.findIndex(example => example.words.length === 8)]
  for (const viewport of [{ width: 320, height: 568 }, { width: 390, height: 844 }, { width: 667, height: 375 }]) {
    await page.setViewportSize(viewport)
    const measurements: { font: number; playY: number }[] = []
    for (const position of positions) {
      await page.evaluate(position => {
        const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
        state.lesson = 'sentences'
        state.positions.sentences = position
        localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
      }, position)
      await page.reload()
      await expect(page.getByRole('button', { name: 'Listen to Husary Muallim' })).toBeVisible()
      await page.evaluate(async () => { await document.fonts.ready })
      const font = await page.locator('.arabic-word').evaluate(element => parseFloat(getComputedStyle(element).fontSize))
      expect(font).toBeGreaterThanOrEqual(28)
      measurements.push({ font, playY: (await page.locator('.reader-play').boundingBox())!.y })
      const script = page.locator('.reader-script')
      expect(await script.evaluate(element => element.scrollWidth <= element.clientWidth + 1)).toBe(true)
      await script.evaluate(element => { element.scrollTop = element.scrollHeight })
      const lastWord = await page.locator('.arabic-word > span').last().boundingBox()
      const scriptBounds = await script.boundingBox()
      const playBounds = await page.locator('.reader-play').boundingBox()
      expect(lastWord!.y + lastWord!.height).toBeLessThanOrEqual(scriptBounds!.y + scriptBounds!.height + 1)
      if (viewport.height > 500) expect(scriptBounds!.y + scriptBounds!.height).toBeLessThanOrEqual(playBounds!.y)
      if (position === positions[1]) {
        const lines = await page.locator('.arabic-word > span').evaluateAll(words => new Set(words.map(word => Math.round(word.getBoundingClientRect().y))).size)
        expect(lines).toBeGreaterThan(1)
      }
    }
    expect(measurements[1].font).toBeCloseTo(measurements[0].font, 2)
    expect(measurements[1].playY).toBeCloseTo(measurements[0].playY, 0)
  }
})

test('short words fit completely without reading-area scrollbars at every text size', async ({ page }) => {
  for (const viewport of [{ width: 320, height: 568 }, { width: 692, height: 974 }]) {
    await page.setViewportSize(viewport)
    for (const fontSize of [64, 84, 104]) {
      await page.evaluate(fontSize => {
        const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
        state.lesson = 'kasra'
        state.positions.kasra = 1
        state.settings.fontSize = fontSize
        localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
      }, fontSize)
      await page.reload()
      await expect(page.locator('.arabic-word')).toHaveText('عَنِ')
      await page.evaluate(async () => { await document.fonts.ready })
      const reading = page.getByRole('region', { name: 'Arabic reading', exact: true })
      expect(await reading.evaluate(element => element.scrollHeight <= element.clientHeight + 1)).toBe(true)
      expect(await reading.evaluate(element => Math.abs(element.getBoundingClientRect().width - element.clientWidth))).toBeLessThanOrEqual(1)
      const bounds = await reading.boundingBox()
      const word = await page.locator('.arabic-word').boundingBox()
      expect(word!.y).toBeGreaterThanOrEqual(bounds!.y)
      expect(word!.y + word!.height).toBeLessThanOrEqual(bounds!.y + bounds!.height)
    }
  }
})

test('each word has an independent builder and the last word can be chosen immediately', async ({ page }) => {
  const length = (word: Example['words'][number]) => [...word.text.replace(/[\p{M}ـ]/gu, '')].length
  const position = curriculum.sentences.findIndex(example => example.words.length === 3 && example.words.every(word => length(word) >= 3))
  expect(position).toBeGreaterThanOrEqual(0)
  await selectLesson(page, 'Sentences')
  await page.evaluate(position => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.positions.sentences = position
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, position)
  await page.reload()
  await page.getByRole('button', { name: 'Help with these words' }).click()
  const choices = page.getByRole('group', { name: 'Choose a word to build', exact: true })
  const first = page.getByRole('group', { name: 'Letter builder for word 1', exact: true })
  const last = page.getByRole('group', { name: 'Letter builder for word 3', exact: true })
  await choices.getByRole('button', { name: /^Build word 3:/ }).click()
  await expect(first).not.toBeVisible()
  await expect(last.getByLabel(/^Built 1 of/)).toBeVisible()
  await last.getByRole('button', { name: 'Add a letter', exact: true }).click()
  await expect(last.getByLabel(/^Built 2 of/)).toBeVisible()
  await choices.getByRole('button', { name: /^Build word 1:/ }).click()
  await expect(first.getByLabel(/^Built 1 of/)).toBeVisible()
  await first.getByRole('button', { name: 'Add a letter', exact: true }).click()
  await expect(first.getByLabel(/^Built 2 of/)).toBeVisible()
  await choices.getByRole('button', { name: /^Build word 3:/ }).click()
  await expect(last.getByLabel(/^Built 2 of/)).toBeVisible()
  await last.getByRole('button', { name: 'Restart letter building', exact: true }).click()
  await expect(last.getByLabel(/^Built 1 of/)).toBeVisible()
  await choices.getByRole('button', { name: /^Build word 1:/ }).click()
  await expect(first.getByLabel(/^Built 2 of/)).toBeVisible()
  await page.setViewportSize({ width: 320, height: 568 })
  for (const button of await choices.getByRole('button').all()) {
    const bounds = await button.boundingBox()
    expect(bounds!.width).toBeGreaterThanOrEqual(44)
    expect(bounds!.height).toBeGreaterThanOrEqual(44)
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
  }
})

test('rule percentage celebrates a new 10 percent milestone once and survives reloads', async ({ page }) => {
  const firstId = curriculum.fatha[0].id
  const before = ruleExamples.filter(example => example.id !== firstId).slice(0, Math.ceil(ruleExamples.length / 10) - 1).map(example => example.id)
  await page.evaluate(mastered => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.mastered = mastered
    state.milestones = []
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, before)
  await page.reload()
  await expect(page.getByRole('button', { name: '9% done. View progress', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.getByRole('dialog', { name: '10% complete!', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Keep going', exact: true }).click()
  await expect(page.locator('.reader-counter')).toHaveText('Word 2 of 40')
  await page.evaluate(id => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.mastered = state.mastered.filter((read: string) => read !== id)
    state.positions.fatha = 0
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, firstId)
  await page.reload()
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.getByRole('button', { name: '10% done. View progress', exact: true })).toBeVisible()
  await expect(page.getByRole('dialog')).not.toBeVisible()
  await page.getByRole('button', { name: '10% done. View progress', exact: true }).click()
  await expect(page.getByRole('progressbar', { name: 'Lesson completion', exact: true })).toHaveAttribute('aria-valuenow', '10')
})

test('100 percent requires every rule example, not mixed-word or sentence practice', async ({ page }) => {
  const mastered = ruleExamples.filter(example => example.id !== curriculum.fatha[0].id).map(example => example.id)
  await page.evaluate(mastered => {
    const state = JSON.parse(localStorage.getItem('qaida-al-qari:v1')!)
    state.mastered = mastered
    state.milestones = [10, 20, 30, 40, 50, 60, 70, 80, 90]
    localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state))
  }, mastered)
  await page.reload()
  await expect(page.getByRole('button', { name: '99% done. View progress', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Next word', exact: true }).click()
  await expect(page.getByRole('dialog', { name: '100% complete!', exact: true })).toBeVisible()
  await expect(page.getByRole('heading', { name: 'You did it!', exact: true })).toBeVisible()
  await page.getByRole('button', { name: 'Keep practising', exact: true }).click()
  await page.getByRole('button', { name: '100% done. View progress', exact: true }).click()
  await expect(page.getByText('25 of 25 lessons completed', { exact: true })).toBeVisible()
  await expect(page.getByText(`${ruleExamples.length} of ${ruleExamples.length} examples completed`, { exact: true })).toBeVisible()
})

test('phone controls and settings provide 44 pixel touch targets without horizontal clipping', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 })
  for (const button of await page.getByRole('button').all()) {
    const bounds = await button.boundingBox()
    expect(bounds!.width).toBeGreaterThanOrEqual(44)
    expect(bounds!.height).toBeGreaterThanOrEqual(44)
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
    expect(bounds!.y + bounds!.height).toBeLessThanOrEqual(568)
  }
  await page.getByRole('button', { name: 'Open settings', exact: true }).click()
  const dialog = page.getByRole('dialog', { name: 'Settings', exact: true })
  await expect(dialog.getByRole('checkbox', { name: 'Reduce motion', exact: true })).toHaveCount(0)
  for (const target of await dialog.locator('button, label:has(input[type=checkbox])').all()) {
    await target.scrollIntoViewIfNeeded()
    const bounds = await target.boundingBox()
    expect(bounds!.width).toBeGreaterThanOrEqual(44)
    expect(bounds!.height).toBeGreaterThanOrEqual(44)
    expect(bounds!.x).toBeGreaterThanOrEqual(0)
    expect(bounds!.x + bounds!.width).toBeLessThanOrEqual(320)
  }
  await page.getByRole('button', { name: 'Close Settings', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Open settings', exact: true })).toBeFocused()
})
