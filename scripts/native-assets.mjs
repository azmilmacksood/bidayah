import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'

const root = fileURLToPath(new URL('..', import.meta.url))
const android = join(root, 'android', 'app', 'src', 'main', 'res')
const ios = join(root, 'ios', 'App', 'App', 'Assets.xcassets')
const artwork = await readFile(join(root, 'public', 'icon-512.png'))
const background = '#F8F6F0'
const green = '#087F63'

async function writePng(path, image) {
  await image.png().toFile(path)
}

async function centered(size, iconSize, color) {
  const icon = await sharp(artwork).resize(iconSize, iconSize).png().toBuffer()
  return sharp({ create: { width: size, height: size, channels: 4, background: color } })
    .composite([{ input: icon, gravity: 'center' }])
}

for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const directory = join(android, `mipmap-${density}`)
  await mkdir(directory, { recursive: true })
  await writePng(join(directory, 'ic_launcher.png'), sharp(artwork).resize(size, size).flatten({ background: green }))
  const roundMask = Buffer.from(`<svg width="${size}" height="${size}"><circle cx="${size / 2}" cy="${size / 2}" r="${size / 2}" fill="white"/></svg>`)
  // Keep the entire Arabic word inside the round/adaptive safe zone.
  const round = await (await centered(size, Math.round(size * 0.7), green)).png().toBuffer()
  await writePng(join(directory, 'ic_launcher_round.png'), sharp(round).composite([{ input: roundMask, blend: 'dest-in' }]))
  const foregroundSize = Math.round(size * 108 / 48)
  await writePng(join(directory, 'ic_launcher_foreground.png'),
    await centered(foregroundSize, size, { r: 0, g: 0, b: 0, alpha: 0 }))
}

const values = join(android, 'values', 'ic_launcher_background.xml')
await writeFile(values, `<?xml version="1.0" encoding="utf-8"?>\n<resources>\n    <color name="ic_launcher_background">${green}</color>\n</resources>\n`)

// Replace every CLI-template splash, including portrait and landscape densities.
for (const directory of await readdir(android, { withFileTypes: true })) {
  if (!directory.isDirectory() || !directory.name.startsWith('drawable')) continue
  const path = join(android, directory.name, 'splash.png')
  let metadata
  try {
    metadata = await sharp(path).metadata()
  } catch (error) {
    if (error.message.includes('Input file is missing')) continue
    throw error
  }
  const { width, height } = metadata
  const size = Math.round(Math.min(width, height) * 0.22)
  const icon = await sharp(artwork).resize(size).png().toBuffer()
  await writePng(path, sharp({ create: { width, height, channels: 3, background } })
    .composite([{ input: icon, gravity: 'center' }]))
}

await writePng(join(ios, 'AppIcon.appiconset', 'AppIcon-512@2x.png'),
  sharp(artwork).resize(1024, 1024).flatten({ background: green }))
const splashContents = JSON.parse(await readFile(join(ios, 'Splash.imageset', 'Contents.json'), 'utf8'))
for (const image of splashContents.images) {
  await writePng(join(ios, 'Splash.imageset', image.filename), (await centered(2732, 440, background)).flatten({ background }))
}
console.log('Generated Bidayah launcher icons and splash images from public/icon-512.png.')
