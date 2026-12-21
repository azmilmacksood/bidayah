import assert from 'node:assert/strict'
import { mkdir, readFile, stat, writeFile } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { chromium, expect } from '@playwright/test'
import sharp from 'sharp'
import { preview } from 'vite'

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..')
const output = path.join(root, 'app-store')
const curriculum = JSON.parse(await readFile(path.join(root, 'src/data/curriculum.json'), 'utf8'))
const listing = JSON.parse(await readFile(path.join(output, 'listing.json'), 'utf8'))
const nativeCaptures = JSON.parse(await readFile(path.join(output, 'native-ios/capture-details.json'), 'utf8'))
for (const capture of nativeCaptures) {
  assert(['iphone-native-home.png', 'ipad-native-home.png'].includes(capture.file), 'Unexpected native capture filename')
  const filename = path.join(output, 'native-ios', capture.file)
  const metadata = await sharp(filename).metadata()
  assert.equal(metadata.format, 'png')
  assert((await sharp(filename).stats()).isOpaque, 'Native capture must be opaque')
  capture.width = metadata.width
  capture.height = metadata.height
}
const ruleExamples = Object.entries(curriculum).filter(([id]) => !['advanced-words', 'sentences'].includes(id)).flatMap(([, examples]) => examples)
const ruleLessonCount = Object.keys(curriculum).filter(id => !['advanced-words', 'sentences'].includes(id)).length
const sentenceIndex = curriculum.sentences.findIndex(example => example.reference === '112:1')
assert(sentenceIndex >= 0, 'The screenshot verse must be in the actual curriculum')
assert.equal(ruleExamples.length, ruleLessonCount * 40)
for (const [field, maximum] of Object.entries({ name: 30, subtitle: 30, shortDescription: 80, promotionalText: 170, keywords: 100, description: 4000, whatsNew: 500, reviewNotes: 4000 })) {
  assert(listing[field]?.length > 0 && listing[field].length <= maximum, `${field} exceeds its store limit (${maximum})`)
}

const devices = [
  { id: 'iphone', label: 'iPhone - Dynamic Island, medium', engine: 'chromium', width: 402, height: 874, scale: 3 },
  { id: 'iphone-large', label: 'iPhone - Dynamic Island, large', engine: 'chromium', width: 440, height: 956, scale: 3 },
  { id: 'ipad', label: 'iPad - 13-inch', engine: 'chromium', width: 1032, height: 1376, scale: 2 },
  { id: 'android-phone', label: 'Android phone', engine: 'chromium', width: 432, height: 768, scale: 2.5 },
  { id: 'android-tablet-7', label: 'Android tablet - 7-inch', engine: 'chromium', width: 600, height: 960, scale: 2 },
  { id: 'android-tablet', label: 'Android tablet - 10-inch', engine: 'chromium', width: 800, height: 1280, scale: 2 },
]
const scenes = [
  { id: '01-a-gentler-beginning', heading: ['Small steps.', 'Beautiful beginnings.'], pill: 'A gentler way to begin', lesson: 'fatha' },
  { id: '02-one-sound-at-a-time', heading: ['One sound.', 'One clear next step.'], pill: `${ruleLessonCount} gradual rule lessons`, lesson: 'fatha', action: async page => {
    await page.getByRole('button', { name: 'Choose lesson' }).click()
    await expect(page.getByRole('navigation', { name: 'Learning steps' })).toBeVisible()
  } },
  { id: '03-build-any-word', heading: ['Choose a word.', 'Build it letter by letter.'], pill: 'Help exactly where you need it', lesson: 'sentences', position: sentenceIndex, action: async page => {
    await page.getByRole('button', { name: 'Help with these words' }).click()
    await page.getByRole('button', { name: /^Build word 4:/ }).click()
    await page.getByRole('button', { name: 'Add a letter', exact: true }).click()
    await expect(page.getByRole('group', { name: 'Letter builder for word 4', exact: true })).toBeVisible()
    await expect(page.getByLabel('Built 2 of 3 letters', { exact: true })).toBeVisible()
    await page.getByRole('group', { name: 'Choose a word to build', exact: true }).scrollIntoViewIfNeeded()
    await expect(page.getByRole('group', { name: 'Choose a word to build', exact: true })).toBeInViewport({ ratio: 1 })
    await expect(page.getByRole('button', { name: 'Add a letter', exact: true })).toBeInViewport({ ratio: 1 })
  } },
  { id: '04-grow-into-verses', heading: ['From little words', 'to whole verses.'], pill: '200 mixed words. 200 verses.', lesson: 'sentences', position: sentenceIndex },
  { id: '05-celebrate-small-steps', heading: ['Every small step', 'deserves a smile.'], pill: 'Encouragement, not pressure', lesson: 'sukoon', position: 0, mastered: Math.ceil(ruleExamples.length / 10) - 1, action: async page => {
    await page.getByRole('button', { name: 'Next word', exact: true }).click()
    await expect(page.getByRole('dialog', { name: '10% complete!', exact: true })).toBeVisible()
  } },
  { id: '06-your-reading-comfort', heading: ['A calmer screen.', 'Your reading comfort.'], pill: 'Light, dark and larger text', lesson: 'fatha', dark: true, action: async page => {
    await page.getByRole('button', { name: 'Open settings' }).click()
    await page.getByRole('button', { name: 'Extra large', exact: true }).click()
    await expect(page.getByRole('dialog')).toBeVisible()
  } },
]
const xml = value => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;')
const svg = (width, height, body) => Buffer.from(`<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}">${body}</svg>`)
const font = "Arial, Helvetica, sans-serif"
function background(width, height) {
  return `<defs><linearGradient id="bg" x2="0" y2="1"><stop stop-color="#f0fdf7"/><stop offset="1" stop-color="#d9f5e7"/></linearGradient><linearGradient id="wave"><stop stop-color="#a7dfc4"/><stop offset="1" stop-color="#54ba91"/></linearGradient></defs>
    <rect width="${width}" height="${height}" fill="url(#bg)"/>
    <path d="M0 ${height * .81} Q${width * .3} ${height * .71} ${width * .6} ${height * .83} T${width} ${height * .79} V${height} H0Z" fill="#c7ead8"/>
    <path d="M0 ${height * .9} Q${width * .35} ${height * .8} ${width * .65} ${height * .92} T${width} ${height * .86} V${height} H0Z" fill="url(#wave)" opacity=".7"/>`
}
async function frame(capture, targetHeight) {
  const metadata = await sharp(capture).metadata()
  const bezel = Math.max(8, Math.round(targetHeight * .006))
  const height = Math.round(targetHeight)
  const screenHeight = height - bezel * 2
  const screenWidth = Math.round(screenHeight * metadata.width / metadata.height)
  const width = screenWidth + bezel * 2
  const radius = Math.round(width * .035)
  const screen = await sharp(capture).resize(screenWidth, screenHeight)
    .composite([{ input: svg(screenWidth, screenHeight, `<rect width="${screenWidth}" height="${screenHeight}" rx="${radius}" fill="white"/>`), blend: 'dest-in' }]).png().toBuffer()
  const input = await sharp(svg(width, height, `<rect x="1" y="1" width="${width - 2}" height="${height - 2}" rx="${radius + bezel}" fill="#173c32" stroke="#376c59" stroke-width="2"/>`))
    .composite([{ input: screen, left: bezel, top: bezel }]).png().toBuffer()
  return { input, width, height }
}
async function marketingScreenshot(capture, device, scene) {
  const width = device.width * device.scale
  const height = device.height * device.scale
  const tablet = device.width >= 600
  const headingSize = width * (tablet ? .055 : .068)
  const pillSize = width * (tablet ? .025 : .032)
  const image = await frame(capture, height * .72)
  const body = `${background(width, height)}
    <g font-family="${font}" text-anchor="middle" fill="#064e3b">
      <text x="${width / 2}" y="${height * .049}" font-size="${width * .024}" font-weight="700" letter-spacing="3">${xml(listing.name.toUpperCase())}</text>
      ${scene.heading.map((line, index) => `<text x="${width / 2}" y="${height * (.103 + index * .045)}" font-size="${headingSize}" font-weight="700">${xml(line)}</text>`).join('')}
      <rect x="${width * .12}" y="${height * .174}" width="${width * .76}" height="${height * .035}" rx="${height * .013}" fill="#087f63"/>
      <text x="${width / 2}" y="${height * .197}" font-size="${pillSize}" font-weight="600" fill="white">${xml(scene.pill)}</text>
    </g>`
  return sharp(svg(width, height, body)).composite([{ input: image.input, left: Math.round((width - image.width) / 2), top: Math.round(height * .24) }])
    .flatten({ background: '#d9f5e7' }).removeAlpha().png({ compressionLevel: 9 }).toBuffer()
}
async function verifyImage(filename, width, height, maximum = 8 * 1024 * 1024, alpha = false) {
  const metadata = await sharp(filename).metadata()
  assert.equal(metadata.width, width, `${filename}: wrong width`)
  assert.equal(metadata.height, height, `${filename}: wrong height`)
  assert.equal(metadata.hasAlpha, alpha, `${filename}: wrong alpha-channel format`)
  assert((await sharp(filename).stats()).isOpaque, `${filename}: transparency is not allowed`)
  assert((await stat(filename)).size < maximum, `${filename}: file is too large`)
}
async function exportCopy() {
  for (const [store, fields] of Object.entries({
    apple: { 'app-name': 'name', subtitle: 'subtitle', keywords: 'keywords', 'promotional-text': 'promotionalText', description: 'description', 'whats-new': 'whatsNew', 'review-notes': 'reviewNotes' },
    'google-play': { 'app-name': 'name', 'short-description': 'shortDescription', 'full-description': 'description', 'release-notes': 'whatsNew' },
  })) {
    await mkdir(path.join(output, store), { recursive: true })
    for (const [filename, field] of Object.entries(fields)) await writeFile(path.join(output, store, `${filename}.txt`), `${listing[field]}\n`)
  }
}
await exportCopy()
const server = await preview({ root, logLevel: 'error', preview: { host: '127.0.0.1', port: 4187, strictPort: true } })
let browser
const manifest = {
  generated: new Date().toISOString(),
  captureMethod: 'Real Bidayah production web UI rendered in isolated Playwright Chromium contexts, matching the Mushaf generator. Not native-device screenshots. Windows WebKit was excluded because it dropped Quranic vowel marks in visual checks. Device frames and captions are marketing compositions, not hardware captures. Progress uses demonstration data; the user preview and its saved progress are untouched.',
  screenshots: [],
  nativeScreenshots: nativeCaptures,
  nativeProvenance: 'native-ios/README.md',
  listingLengths: Object.fromEntries(Object.entries(listing).map(([field, value]) => [field, value.length])),
}
let featureCapture
try {
  browser = await chromium.launch()
  for (const device of devices) {
    await mkdir(path.join(output, 'screenshots', device.id), { recursive: true })
    await mkdir(path.join(output, 'raw', device.id), { recursive: true })
    for (const scene of scenes) {
      const context = await browser.newContext({
        viewport: { width: device.width, height: device.height }, deviceScaleFactor: device.scale,
        isMobile: true, hasTouch: true, colorScheme: scene.dark ? 'dark' : 'light',
        reducedMotion: 'reduce', locale: 'en-US',
      })
      try {
        await context.addInitScript(state => localStorage.setItem('qaida-al-qari:v1', JSON.stringify(state)), {
          version: 4, lesson: scene.lesson, positions: { [scene.lesson]: scene.position ?? 0 },
          mastered: ruleExamples.slice(0, scene.mastered ?? 0).map(example => example.id),
          review: [], milestones: [],
          settings: { theme: scene.dark ? 'dark' : 'light', fontSize: 84, speed: .85, repeat: 1, autoTransliteration: false, showMeaning: false, reducedMotion: true },
        })
        const page = await context.newPage()
        const errors = []
        page.on('pageerror', error => errors.push(error.message))
        await page.goto('http://127.0.0.1:4187/', { waitUntil: 'networkidle' })
        await expect(page.locator('.reader-brand')).toHaveText(listing.name)
        await expect(page.locator('.arabic-word')).toBeVisible()
        await page.evaluate(() => document.fonts.ready)
        if (scene.action) await scene.action(page)
        await page.evaluate(() => document.fonts.ready)
        await expect(page.getByRole('alert')).toHaveCount(0)
        assert.deepEqual(errors, [], `Page errors in ${device.id}/${scene.id}`)
        const bounds = await page.evaluate(() => ({ width: innerWidth, height: innerHeight, scrollWidth: document.documentElement.scrollWidth, scrollHeight: document.documentElement.scrollHeight }))
        assert(bounds.scrollWidth <= bounds.width && bounds.scrollHeight <= bounds.height, `Page overflows in ${device.id}/${scene.id}`)
        const capture = await page.screenshot({ fullPage: false, scale: 'device', animations: 'disabled' })
        const rawFile = path.join(output, 'raw', device.id, `${scene.id}.png`)
        await sharp(capture).flatten({ background: '#f5f5f4' }).removeAlpha().png({ compressionLevel: 9 }).toFile(rawFile)
        const relative = `screenshots/${device.id}/${scene.id}.png`
        const filename = path.join(output, relative)
        await writeFile(filename, await marketingScreenshot(capture, device, scene))
        await verifyImage(filename, device.width * device.scale, device.height * device.scale)
        await verifyImage(rawFile, device.width * device.scale, device.height * device.scale)
        manifest.screenshots.push({ device: device.id, label: device.label, scene: scene.id, file: relative, raw: `raw/${device.id}/${scene.id}.png`, width: device.width * device.scale, height: device.height * device.scale, engine: device.engine })
        if (device.id === 'android-phone' && scene === scenes[0]) featureCapture = capture
        console.log(`Created ${relative}`)
      } finally {
        await context.close()
      }
    }
  }
  const canonicalIcon = path.join(root, 'ios/App/App/Assets.xcassets/AppIcon.appiconset/AppIcon-512@2x.png')
  await sharp(canonicalIcon).resize(512, 512).flatten({ background: '#087f63' }).ensureAlpha(1).png().toFile(path.join(output, 'google-play/icon-512.png'))
  await sharp(canonicalIcon).flatten({ background: '#087f63' }).removeAlpha().png().toFile(path.join(output, 'apple/icon-1024.png'))
  await verifyImage(path.join(output, 'google-play/icon-512.png'), 512, 512, 1024 * 1024, true)
  await verifyImage(path.join(output, 'apple/icon-1024.png'), 1024, 1024)
  const phone = await frame(featureCapture, 446)
  const icon = await sharp(canonicalIcon).resize(88, 88).png().toBuffer()
  const feature = svg(1024, 500, `${background(1024, 500)}
    <g font-family="${font}" fill="#064e3b"><text x="66" y="218" font-size="44" font-weight="700">${xml(listing.name)}</text>
    <text x="66" y="276" font-size="30" font-weight="700">Small steps.</text><text x="66" y="317" font-size="30" font-weight="700">Beautiful beginnings.</text>
    <text x="66" y="362" font-size="21">A gentler path into Quran reading.</text>
    <rect x="66" y="391" width="360" height="48" rx="24" fill="#087f63"/><text x="246" y="422" text-anchor="middle" font-size="21" font-weight="600" fill="white">Read. Listen. Build.</text></g>`)
  await sharp(feature).composite([{ input: icon, left: 66, top: 66 }, { input: phone.input, left: 1024 - phone.width - 80, top: 27 }])
    .flatten({ background: '#d9f5e7' }).removeAlpha().png({ compressionLevel: 9 }).toFile(path.join(output, 'google-play/feature-graphic.png'))
  await verifyImage(path.join(output, 'google-play/feature-graphic.png'), 1024, 500)
  const thumbs = await Promise.all(manifest.screenshots.map(async (image, index) => ({
    input: await sharp(path.join(output, image.file)).resize(220, 360, { fit: 'contain', background: '#f0fdf7' }).png().toBuffer(),
    left: index % 6 * 240 + 10, top: Math.floor(index / 6) * 400 + 32,
  })))
  const labels = devices.map((device, index) => `<text x="12" y="${index * 400 + 24}" font-family="${font}" font-size="20" font-weight="700" fill="#064e3b">${xml(device.label)}</text>`).join('')
  await sharp(svg(1440, devices.length * 400, `<rect width="100%" height="100%" fill="#f0fdf7"/>${labels}`))
    .composite(thumbs).jpeg({ quality: 90 }).toFile(path.join(output, 'contact-sheet.jpg'))
  await writeFile(path.join(output, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n')
  const sections = devices.map(device => `<section id="${device.id}"><h2>${xml(device.label)}</h2><p>${device.width * device.scale} x ${device.height * device.scale} pixels. ${device.engine === 'webkit' ? 'WebKit' : 'Chromium'} web-rendered previews.</p><div class="grid">${manifest.screenshots.filter(image => image.device === device.id).map(image => `<article><a href="${image.file}"><img loading="lazy" src="${image.file}" alt="${xml(scenes.find(scene => scene.id === image.scene).heading.join(' '))}"></a><p><a download href="${image.file}">Branded PNG</a> &middot; <a download href="${image.raw}">Raw UI PNG</a></p></article>`).join('')}</div></section>`).join('')
  const nativeSection = `<section id="native-ios"><h2>Actual iPhone and iPad Simulator captures</h2><p>Installed Capacitor app, captured with Apple iOS Simulator on iOS 26.2. Arabic vowel marks and home-screen layout were visually checked. These are not physical-device tests. <a href="native-ios/README.md">Build provenance and scope</a>.</p><div class="grid">${nativeCaptures.map(capture => `<article><a href="native-ios/${capture.file}"><img loading="lazy" src="native-ios/${capture.file}" alt="${xml(capture.device)} native home screen"></a><p>${xml(capture.device)}<br>${capture.width} x ${capture.height}<br><a download href="native-ios/${capture.file}">Native Simulator PNG</a></p></article>`).join('')}</div></section>`
  await writeFile(path.join(output, 'index.html'), `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Bidayah store publishing pack</title><style>body{margin:0;background:#f5f5f4;color:#173c32;font:16px/1.6 Arial,sans-serif}main{max-width:1450px;margin:auto;padding:32px 24px}h1{font-size:clamp(28px,5vw,48px);line-height:1.15}a{color:#087f63}nav{display:flex;flex-wrap:wrap;gap:12px}nav a{padding:10px 16px;border:1px solid #bad9ca;border-radius:30px;text-decoration:none;background:white}.notice{background:#e2f2e9;padding:16px 22px;border-radius:16px}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(180px,1fr));gap:18px}article{min-width:0;background:white;border-radius:14px;overflow:hidden;border:1px solid #d6e5dc}article img{width:100%;display:block}article p{padding:0 12px;font-size:14px}section{margin-top:54px}.feature{max-width:740px;width:100%;border-radius:16px}footer{margin-top:40px}</style></head><body><main><p>${xml(listing.name.toUpperCase())}</p><h1>Small steps.<br>Beautiful beginnings.</h1><p>36 screenshot compositions, raw UI captures, store artwork and ready-to-copy listing fields.</p><p class="notice">Real app UI, web-rendered like the Mushaf Al-Qari pack. These are not captures from native devices. Verify against the signed builds before submission. Progress shown is demonstration data.</p><nav>${devices.map(device => `<a href="#${device.id}">${xml(device.label)}</a>`).join('')}<a href="README.md">Submission guide</a></nav><h2>Google Play feature graphic</h2><a href="google-play/feature-graphic.png"><img class="feature" src="google-play/feature-graphic.png" alt="Bidayah Play Store feature graphic"></a>${sections}<footer><a href="apple/metadata.md">Apple listing</a> &middot; <a href="google-play/metadata.md">Google Play listing</a> &middot; <a href="submission-checklist.md">Submission checklist</a> &middot; <a href="manifest.json">Asset dimensions and capture details</a></footer></main></body></html>`)
  const galleryFile = path.join(output, 'index.html')
  const gallery = await readFile(galleryFile, 'utf8')
  await writeFile(galleryFile, gallery.replace('</nav>', '<a href="#native-ios">Native iOS captures</a></nav>').replace('<footer>', `${nativeSection}<footer>`))
  console.log(`Verified ${manifest.screenshots.length} branded screenshots, raw captures, ${nativeCaptures.length} native captures, icons, feature graphic and listing-field limits.`)
} finally {
  await browser?.close()
  await new Promise((resolve, reject) => server.httpServer.close(error => error ? reject(error) : resolve()))
}
