import assert from 'node:assert/strict'
import { access, readFile, readdir } from 'node:fs/promises'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'
import sharp from 'sharp'
import ts from 'typescript'

const root = fileURLToPath(new URL('..', import.meta.url))
const text = path => readFile(join(root, path), 'utf8')
const appId = 'com.alqari.bidayah'
const compiled = ts.transpileModule(await text('capacitor.config.ts'), {
  compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2023 },
}).outputText
const { default: config } = await import(`data:text/javascript;base64,${Buffer.from(compiled).toString('base64')}`)
assert.equal(config.appId, appId)
assert.equal(config.appName, 'Bidayah')
assert.equal(config.webDir, 'dist')
assert.equal(config.android?.allowMixedContent, false)
assert.equal(config.android?.minWebViewVersion, 111)
assert.equal(config.ios?.contentInset, 'never', 'CSS owns safe-area spacing')
assert.equal(config.ios?.scrollEnabled, false, 'The native outer WebView must not scroll or bounce')
assert.equal(config.server?.url, undefined, 'Production builds must bundle local web assets')
assert.notEqual(config.server?.cleartext, true)
assert.equal(config.server?.allowNavigation, undefined, 'External sites must not load in the app WebView')
assert.ok(!config.server?.iosScheme || config.server.iosScheme === 'capacitor', 'Preserve the supported iOS local scheme')

const manifest = await text('android/app/src/main/AndroidManifest.xml')
assert.match(manifest, /android:label="@string\/app_name"/)
assert.match(manifest, /android:label="@string\/title_activity_main"/)
const strings = await text('android/app/src/main/res/values/strings.xml')
for (const key of ['app_name', 'title_activity_main']) {
  assert.match(strings, new RegExp(`<string name="${key}">Bidayah</string>`))
}
assert.match(manifest, /android:icon="@mipmap\/ic_launcher"/)
assert.match(manifest, /android:roundIcon="@mipmap\/ic_launcher_round"/)
assert.match(manifest, /android:theme="@style\/AppTheme.NoActionBarLaunch"/)
assert.match(manifest, /android:usesCleartextTraffic="false"/)
assert.doesNotMatch(manifest, /RECORD_AUDIO|READ_EXTERNAL_STORAGE|WRITE_EXTERNAL_STORAGE/)
const androidBuild = await text('android/app/build.gradle')
assert.match(androidBuild, new RegExp(`applicationId "${appId.replaceAll('.', '\\.')}"`))
const project = await text('ios/App/App.xcodeproj/project.pbxproj')
for (const [, version] of project.matchAll(/IPHONEOS_DEPLOYMENT_TARGET = ([^;]+);/g)) assert.equal(version, '16.4')
assert.equal([...project.matchAll(/ASSETCATALOG_COMPILER_APPICON_NAME = AppIcon;/g)].length, 2)
assert.equal([...project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)].length, 2)
for (const [, identifier] of project.matchAll(/PRODUCT_BUNDLE_IDENTIFIER = ([^;]+);/g)) assert.equal(identifier, appId)
const plist = await text('ios/App/App/Info.plist')
assert.match(plist, /<key>CFBundleDisplayName<\/key>\s*<string>Bidayah<\/string>/)
assert.match(plist, /<key>CFBundleName<\/key>\s*<string>Bidayah<\/string>/)
assert.doesNotMatch(plist, /NSAllowsArbitraryLoads|NSMicrophoneUsageDescription|NSSpeechRecognitionUsageDescription/)
assert.match(plist, /<key>UIApplicationSceneManifest<\/key>/, 'iOS 27 requires scene-based startup')
assert.match(plist, /<key>UIApplicationSupportsMultipleScenes<\/key>\s*<false\/>/)
assert.match(plist, /<key>UIWindowSceneSessionRoleApplication<\/key>/)
assert.match(plist, /<key>UISceneDelegateClassName<\/key>\s*<string>\$\(PRODUCT_MODULE_NAME\)\.SceneDelegate<\/string>/)
assert.doesNotMatch(plist, /UIMainStoryboardFile|UISceneStoryboardFile/, 'SceneDelegate creates the only bridge window')
const appDelegate = await text('ios/App/App/AppDelegate.swift')
assert.match(appDelegate, /configurationForConnecting connectingSceneSession: UISceneSession/)
assert.match(appDelegate, /config\.delegateClass = SceneDelegate\.self/)
const sceneDelegate = await text('ios/App/App/SceneDelegate.swift')
assert.match(sceneDelegate, /class SceneDelegate: UIResponder, UIWindowSceneDelegate/)
assert.match(sceneDelegate, /UIWindow\(windowScene: windowScene\)/)
assert.match(sceneDelegate, /rootViewController = CAPBridgeViewController\(\)/)
for (const callback of ['willConnectTo: session, options: connectionOptions', 'openURLContexts: URLContexts', 'continue: userActivity']) {
  assert.ok(sceneDelegate.includes(`SceneDelegateProxy.shared.scene(scene, ${callback})`), `Missing scene forwarding: ${callback}`)
}
assert.equal([...project.matchAll(/SceneDelegate\.swift in Sources/g)].length, 2, 'The scene delegate must compile into the App target')
const swift = await text('ios/App/CapApp-SPM/Package.swift')
assert.doesNotMatch(swift, /path: "[^"]*\\/, 'Run scripts/normalize-ios-paths.mjs after syncing on Windows')

for (const path of ['android/app/src/main/assets/capacitor.config.json', 'ios/App/App/capacitor.config.json']) {
  try {
    await access(join(root, path))
  } catch (error) {
    if (error.code === 'ENOENT') continue
    throw error
  }
  const generated = JSON.parse(await text(path))
  // Capacitor discovers native Swift plugin classes during iOS sync.
  delete generated.packageClassList
  assert.deepEqual(generated, config, `${path} is stale; sync the native project again`)
}

const artwork = await readFile(join(root, 'public', 'icon-512.png'))
const androidResources = join(root, 'android', 'app', 'src', 'main', 'res')
const green = '#087F63'
const background = '#F8F6F0'
function sameArtwork(actual, expected, message) {
  assert.equal(actual.length, expected.length, message)
  // Compositing transparent PNG edges can round a color channel by one level.
  assert.equal(actual.findIndex((value, index) => Math.abs(value - expected[index]) > 1), -1, message)
}
async function splashArtwork(size) {
  const resized = await sharp(artwork).resize(size).png().toBuffer()
  return sharp(resized).flatten({ background }).ensureAlpha().raw().toBuffer()
}
for (const [density, size] of Object.entries({ mdpi: 48, hdpi: 72, xhdpi: 96, xxhdpi: 144, xxxhdpi: 192 })) {
  const directory = join(androidResources, `mipmap-${density}`)
  const icon = await sharp(join(directory, 'ic_launcher.png')).metadata()
  assert.equal(icon.width, size)
  assert.equal(icon.height, size)
  sameArtwork(await sharp(join(directory, 'ic_launcher.png')).ensureAlpha().raw().toBuffer(),
    await sharp(artwork).resize(size, size).flatten({ background: green }).ensureAlpha().raw().toBuffer(), `${density}: launcher must use Bidayah artwork`)
  const round = await sharp(join(directory, 'ic_launcher_round.png')).metadata()
  assert.equal(round.width, size)
  assert.equal(round.height, size)
  assert.equal(round.hasAlpha, true)
  const foregroundSize = Math.round(size * 108 / 48)
  const foreground = await sharp(join(directory, 'ic_launcher_foreground.png')).metadata()
  assert.equal(foreground.width, foregroundSize)
  assert.equal(foreground.height, foregroundSize)
  assert.equal(foreground.hasAlpha, true)
  const offset = (foregroundSize - size) / 2
  sameArtwork(await sharp(join(directory, 'ic_launcher_foreground.png'))
    .extract({ left: offset, top: offset, width: size, height: size }).ensureAlpha().raw().toBuffer(),
  await sharp(artwork).resize(size, size).ensureAlpha().raw().toBuffer(), `${density}: Arabic artwork must be centered inside the adaptive-icon safe zone`)
}
for (const filename of ['ic_launcher.xml', 'ic_launcher_round.xml']) {
  const adaptive = await text(`android/app/src/main/res/mipmap-anydpi-v26/${filename}`)
  assert.match(adaptive, /@color\/ic_launcher_background/)
  assert.match(adaptive, /@mipmap\/ic_launcher_foreground/)
}
const theme = await text('android/app/src/main/res/values/styles.xml')
assert.match(theme, /name="windowSplashScreenAnimatedIcon">@mipmap\/ic_launcher_foreground</)
assert.match(theme, /name="postSplashScreenTheme">@style\/AppTheme.NoActionBar</)
for (const directory of await readdir(androidResources, { withFileTypes: true })) {
  if (!directory.isDirectory() || !directory.name.startsWith('drawable')) continue
  if (!(await readdir(join(androidResources, directory.name))).includes('splash.png')) continue
  const path = join(androidResources, directory.name, 'splash.png')
  const splash = await sharp(path).metadata()
  const size = Math.round(Math.min(splash.width, splash.height) * 0.22)
  const cropped = await sharp(path).trim({ background, threshold: 0 }).toBuffer({ resolveWithObject: true })
  assert.equal(cropped.info.width, size, `${directory.name}: splash artwork width`)
  assert.equal(cropped.info.height, size, `${directory.name}: splash artwork height`)
  assert(Math.abs(Math.abs(cropped.info.trimOffsetLeft) - (splash.width - size) / 2) <= 1, `${directory.name}: horizontally centered splash`)
  assert(Math.abs(Math.abs(cropped.info.trimOffsetTop) - (splash.height - size) / 2) <= 1, `${directory.name}: vertically centered splash`)
  sameArtwork(await sharp(cropped.data).ensureAlpha().raw().toBuffer(),
    await splashArtwork(size), `${directory.name}: branded splash artwork`)
}
const assets = join(root, 'ios', 'App', 'App', 'Assets.xcassets')
const iconContents = JSON.parse(await readFile(join(assets, 'AppIcon.appiconset', 'Contents.json'), 'utf8'))
assert.equal(iconContents.images.length, 1)
assert.equal(iconContents.images[0].size, '1024x1024')
const iconPath = join(assets, 'AppIcon.appiconset', iconContents.images[0].filename)
const icon = await sharp(iconPath).metadata()
assert.equal(icon.width, 1024)
assert.equal(icon.height, 1024)
assert.equal(icon.hasAlpha, false, 'App Store icons must be opaque')
sameArtwork(await sharp(iconPath).ensureAlpha().raw().toBuffer(),
  await sharp(artwork).resize(1024, 1024).flatten({ background: green }).ensureAlpha().raw().toBuffer(), 'App Store icon must use the Bidayah artwork')
assert.match(plist, /<key>UILaunchStoryboardName<\/key>\s*<string>LaunchScreen<\/string>/)
assert.match(await text('ios/App/App/Base.lproj/LaunchScreen.storyboard'), /image="Splash"/)
const splashContents = JSON.parse(await readFile(join(assets, 'Splash.imageset', 'Contents.json'), 'utf8'))
assert.deepEqual(splashContents.images.map(image => image.scale).sort(), ['1x', '2x', '3x'])
for (const image of splashContents.images) {
  const path = join(assets, 'Splash.imageset', image.filename)
  const splash = await sharp(path).metadata()
  assert.equal(splash.width, 2732)
  assert.equal(splash.height, 2732)
  assert.equal((await sharp(path).stats()).isOpaque, true)
  const cropped = await sharp(path).trim({ background, threshold: 0 }).toBuffer({ resolveWithObject: true })
  assert.equal(cropped.info.width, 440)
  assert.equal(cropped.info.height, 440)
  assert.equal(cropped.info.trimOffsetLeft, -1146)
  assert.equal(cropped.info.trimOffsetTop, -1146)
  sameArtwork(await sharp(cropped.data).ensureAlpha().raw().toBuffer(),
    await splashArtwork(440), `${image.scale}: branded iOS splash artwork`)
}

const pkg = JSON.parse(await text('package.json'))
assert.ok(swift.includes(`exact: "${pkg.dependencies['@capacitor/ios']}"`), 'Sync the iOS Swift package after updating Capacitor')
const lock = JSON.parse(await text('package-lock.json'))
assert.equal(lock.version, pkg.version, 'Package and lockfile versions must match')
assert.equal(lock.packages[''].version, pkg.version, 'Root lockfile package version must match')
assert.match(androidBuild, new RegExp(`versionName = \\(project\\.findProperty\\('bidayahVersionName'\\) \\?: '${pkg.version.replaceAll('.', '\\.')}'\\)`),
  'Android default marketing version must match package.json')
const marketingVersions = [...project.matchAll(/MARKETING_VERSION = ([^;]+);/g)]
assert.equal(marketingVersions.length, 2, 'Both iOS configurations need a marketing version')
for (const [, version] of marketingVersions) assert.equal(version, pkg.version, 'iOS marketing version must match package.json')
for (const name of ['core', 'android', 'ios']) {
  assert.equal(pkg.dependencies[`@capacitor/${name}`], pkg.dependencies['@capacitor/core'])
  assert.equal(lock.packages[`node_modules/@capacitor/${name}`].version, pkg.dependencies['@capacitor/core'])
}
console.log(`Native identity, WebView compatibility, safe areas, launcher/adaptive/App Store icons, all splash assets, and Capacitor versions verified (${appId}).`)
