# Bidayah native builds

The Android and iOS shells bundle `dist` locally. Both use `com.alqari.bidayah`,
distinct from Mushaf's `com.alqari.quran`. Launcher name: **Bidayah**; web brand:
**Bidayah Al-Qari**. The npm package and existing storage keys remain
`qaida-al-qari`. Do not add a production `server.url`, mixed content, or
cleartext transport exemptions.

Capacitor's `appName`, both Android label resources, and iOS
`CFBundleDisplayName` / `CFBundleName` must remain **Bidayah**.
`native:check` verifies those names after synchronization. Store listing titles
and the in-app brand use **Bidayah Al-Qari**.

## Toolchain and local commands

- Node 22.12+ and npm; run `npm ci` at this repository root.
- Android: Java 21, Android Studio/SDK platform 36, Build Tools 36.0.0.
  Minimum device version: Android 7 (API 24).
- iOS: macOS, stable Xcode 27.2, command-line tools and Swift Package Manager.
  Minimum device version: iOS 16.4, matching the web bundle's Safari baseline
  and CSS container-query typography. Android requires an updated Chromium
  WebView (111+). CocoaPods is not used.

Capacitor 8.5 supplies the iOS scene lifecycle required by SDK 27. The App
target compiles `SceneDelegate.swift`, declares its single scene in
`Info.plist`, and creates the Capacitor bridge window in that delegate.
Do not restore a main/scene storyboard entry: it would create a second bridge.
URL opens and universal links are forwarded through `SceneDelegateProxy`.
See the [Capacitor migration guide](https://capacitorjs.com/docs/updating/8-5).

```text
npm run native:assets
npm run native:check
npm run android:sync
npm run android:open
npm run ios:sync
npm run ios:open
```

`native:sync` builds and synchronizes both platforms. `ios:sync` and
`native:sync` normalize a Capacitor 8 Windows-generated Swift package path
issue. Use these scripts rather than bare `cap sync` on Windows.
`native:assets` regenerates every launcher/splash PNG from the existing
`public/icon-512.png` artwork; it never changes the public artwork.
After web changes, sync again before opening/building a native project.
On Windows, Android's wrapper is `android\gradlew.bat assembleDebug`;
on macOS/Linux use `bash ./gradlew assembleDebug` from `android`.

## Pipelines, versions and signing

The separate `build-bidayah-android.yml` and `build-bidayah-ios.yml` workflows
in `azmilmacksood/bidayah` build development artifacts for pull requests and branch pushes,
including `main`, so native compilation is checked before integration.
Manual dispatch supports `development` or `release`.
The iOS workflow uses GitHub's `xcode-27` Apple silicon runner and explicitly
selects stable Xcode 27.2, not the newest installed release candidate. It checks
both device and simulator SDKs are 27 or newer, then verifies `DTSDKName` in the
compiled app before exporting or uploading. The selected SDKs are recorded in
the run summary. This changes the build SDK, not the minimum supported iOS 16.4.
An existing TestFlight/App Store build cannot be upgraded in place: run a new
manual release with `upload_to_testflight` enabled and select the new processed
build in App Store Connect. Record and test that exact build on physical devices.
The current app version is **1.2.0**. Package/lockfile versions, the Android
default version name and both Xcode marketing versions are kept aligned by
`native:check`. Native store build numbers remain managed by CI.
Tags use **`bidayah-v<package-version>`**, e.g. `bidayah-v1.2.0`, and build signed
store artifacts. They do not use Mushaf's `v*` release tags.
The package version supplies the release marketing version. Both workflows use
the repository variable `NATIVE_BUILD_NUMBER_OFFSET` plus `github.run_number`
for store build numbers, validated as decimal integers by
`scripts/native-build-number.sh`. Set the offset to **1000** for this migration:
run 1 produces build 1001, above the source repository counters. Missing,
negative, non-integer and overflowing values fail explicitly. The maximum is
2100000000 (Android's limit). Never lower the offset; check the last uploaded
build in each store before replacing a workflow or building locally.

Migration verification uses manual `build_type: release` for Android and
`build_type: release`, `upload_to_testflight: false`, `capture_screenshots: false`
for iOS. These produce signed GitHub artifacts without submitting to either
store. Do not create a release tag just to verify migration.

At the owner's request, Bidayah reuses Mushaf Al-Qari's existing Android upload
key and account-level Apple credentials. Neither Mushaf's workflows nor its app
identity are changed. Configure these secrets in this independent repository:

- `ANDROID_KEYSTORE_BASE64`
- `ANDROID_KEYSTORE_PASSWORD`
- `ANDROID_KEY_ALIAS`
- `ANDROID_KEY_PASSWORD`

Register `com.alqari.bidayah` in the Apple developer account and App Store
Connect. Reuse the existing Apple distribution certificate, private key and
team, but create a **Bidayah-specific App Store distribution profile** selecting
that certificate. Apple's Mushaf profile is bound to `com.alqari.quran` and
cannot sign `com.alqari.bidayah`. The workflow uses:

- `IOS_BUILD_CERTIFICATE_BASE64` (shared distribution certificate + private key, P12)
- `IOS_P12_PASSWORD` (shared)
- `BIDAYAH_IOS_PROVISION_PROFILE_BASE64` (**new**, app-specific profile)
- `IOS_KEYCHAIN_PASSWORD` (shared password, separate ephemeral CI keychain)
- `IOS_TEAM_ID` (shared)

The iOS helper rejects expired, wildcard, Mushaf, wrong-team, development,
enterprise and ad-hoc profiles. It derives the profile name/UUID instead of
hardcoding a Mushaf profile name. Its focused tests run with
`python scripts/test_ios_signing.py` (`python3` on macOS).
All signing files are ignored and removed by CI, including on build failure.
Never commit signing files. Reusing the signing key does not merge the apps:
their package/bundle IDs, release tags, artifacts and store records stay separate.
Never substitute Mushaf's provisioning profile or change Bidayah's bundle ID.

Android publishes an APK or signed AAB artifact (14 days), not directly to Play.
iOS development publishes a simulator ZIP, **not an iPhone-installable IPA**.
iOS release publishes a signed App Store IPA. Physical-device testing requires
Xcode development signing, an appropriate ad-hoc profile, or TestFlight.
App Store Connect upload is **enabled by default on manual release runs** via
`upload_to_testflight`. Uncheck it only when you want an IPA saved in GitHub
without sending a build to Apple. Development runs and release tags do not
upload to Apple. Saving the IPA artifact is explicitly labelled as separate
from the Apple upload, and the run summary reports which actually occurred.
Upload uses the existing shared account secrets (the API key
must have access to Bidayah's new App Store Connect record):

- `ASC_API_KEY_ID`
- `ASC_API_ISSUER_ID`
- `ASC_API_KEY_BASE64` (P8 contents)

No Azure deployment is performed by either native workflow.

### Native iOS screenshot check

Manually run the iOS workflow with `build_type: development` and
`capture_screenshots: true`. It boots CI-owned iPhone Pro Max and 13-inch iPad
simulators, installs/launches the built Capacitor app, captures the actual
home screens and uploads `bidayah-ios-native-screenshots`. Device/runtime
details accompany the PNGs. No distribution profile is needed for simulators.
These are native simulator captures, not physical-device tests or the
six-scene branded compositions in `app-store/`.

## Artwork and Mushaf configuration parity

The Android manifest uses `ic_launcher` / `ic_launcher_round`. Five density
sets include the regular, round and adaptive-foreground artwork. Both adaptive
XML resources point to the Bidayah foreground and green background. The launch
theme explicitly references that foreground, and all bundled portrait and
landscape splash images carry Bidayah, not the Capacitor template logo.

Xcode's Debug and Release settings both select the `AppIcon` catalog. Its
referenced 1024px PNG is opaque and uses the Bidayah artwork. `Info.plist`
selects `LaunchScreen`, whose storyboard uses the branded `Splash` catalog at
1x, 2x and 3x. `native:check` follows these references, checks image content
against the canonical web icon, and verifies adaptive safe-zone placement and
splash dimensions/centering instead of only checking filenames.
CI also inspects the actual APK's app ID, launcher label and embedded
Capacitor configuration, and the built iOS app's Info.plist, compiled icon/splash
asset catalog and launch storyboard before uploading development artifacts.

Like Mushaf, the iOS outer WebView has native scrolling disabled and
`contentInset: 'never'`; the web UI owns safe-area spacing and inner lesson
sheets. Bidayah deliberately keeps HTTPS-only remote media, local bundled
content, and the supported default `capacitor` URL scheme. Mushaf's mixed-
content allowance, HTTPS custom iOS scheme, microphone/speech permissions and
background-audio entitlement are not copied because Bidayah does not need them.

## Root integration

`App.tsx` mounts `src/hooks/useNativeApp.ts` once. The implemented integration:

- Android Back dispatches a cancelable `cancel` event to the last open
  `dialog[open]`, invoking `Modal.tsx`'s existing React `onCancel` without
  coupling to sheet state. Otherwise it navigates WebView history or minimizes
  the app, preserving progress.
- `onBackButton?: () => boolean`: optional override for non-dialog UI.
  Return `true` when consumed or `false` to use the dialog/history fallback.
- `onPause` sets root `nativeActive` to `false`; `onResume` restores it to
  `true`. `WordPractice.suspended` receives `modalOpen || !nativeActive`,
  stopping detached `new Audio()` playback through the existing audio
  player's suspension cleanup, not through a DOM audio-element query.
- `onError` updates root `nativeError`, rendered as a visible `role="alert"`.
  Without an error callback, errors are logged with a `[Bidayah native]`
  prefix. Listener-removal failures after unmount also use console
  diagnostics without calling an unmounted UI's error callback.

The hook opens external HTTPS anchor links in the native browser, blocks
external HTTP navigation, and cleans up its own listeners on unmount.
It is a no-op on the web. It requests no microphone/storage permission and
does not enable background playback. Verify safe areas, Back behavior,
audio interruption and HTTPS audio playback on real Android/iPhone devices.
