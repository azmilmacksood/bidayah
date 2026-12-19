# Bidayah native builds

The Android and iOS shells bundle `dist` locally. Both use `com.alqari.bidayah`,
distinct from Mushaf's `com.alqari.quran`. Launcher name: **Bidayah**; web brand:
**Bidayah by Al-Qari**. The npm package and existing storage keys remain
`qaida-al-qari`. Do not add a production `server.url`, mixed content, or
cleartext transport exemptions.

## Toolchain and local commands

- Node 22.12+ and npm; run `npm ci` in `qaida-app`.
- Android: Java 21, Android Studio/SDK platform 36, Build Tools 36.0.0.
  Minimum device version: Android 7 (API 24).
- iOS: macOS, Xcode 26+, command-line tools and Swift Package Manager.
  Minimum device version: iOS 16.4, matching the web bundle's Safari baseline
  and CSS container-query typography. Android requires an updated Chromium
  WebView (111+). CocoaPods is not used.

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
build development artifacts for scoped pull requests and branch pushes,
including `main`, so native compilation is checked before integration.
Manual dispatch supports `development` or `release`.
Tags use **`bidayah-v<package-version>`**, e.g. `bidayah-v1.0.0`, and build signed
store artifacts. They do not use Mushaf's `v*` release tags.
The package version supplies the release marketing version; each workflow's
`github.run_number` supplies its native store build number. Keep those numbers
monotonically increasing if workflows are replaced or builds are made locally.

Create a **new Bidayah upload keystore** and configure these repository secrets:

- `BIDAYAH_ANDROID_KEYSTORE_BASE64`
- `BIDAYAH_ANDROID_KEYSTORE_PASSWORD`
- `BIDAYAH_ANDROID_KEY_ALIAS`
- `BIDAYAH_ANDROID_KEY_PASSWORD`

Register `com.alqari.bidayah` in the Apple developer account and App Store
Connect. Create a Bidayah App Store distribution profile and use separately
configured Bidayah signing credentials:

- `BIDAYAH_IOS_BUILD_CERTIFICATE_BASE64` (distribution certificate + private key, P12)
- `BIDAYAH_IOS_P12_PASSWORD`
- `BIDAYAH_IOS_PROVISION_PROFILE_BASE64`
- `BIDAYAH_IOS_KEYCHAIN_PASSWORD`
- `BIDAYAH_IOS_TEAM_ID`

The iOS helper rejects expired, wildcard, Mushaf, wrong-team, development,
enterprise and ad-hoc profiles. It derives the profile name/UUID instead of
hardcoding a Mushaf profile name. Its focused tests run with
`python scripts/test_ios_signing.py` (`python3` on macOS).
All signing files are ignored and removed by CI, including on build failure.
Never commit signing files or reuse the Mushaf keystore/provisioning profile.

Android publishes an APK or signed AAB artifact (14 days), not directly to Play.
iOS development publishes a simulator ZIP, **not an iPhone-installable IPA**.
iOS release publishes a signed App Store IPA. Physical-device testing requires
Xcode development signing, an appropriate ad-hoc profile, or TestFlight.
App Store Connect upload is **opt-in** on manual release dispatch via
`upload_to_testflight`, requiring separate secrets:

- `BIDAYAH_ASC_API_KEY_ID`
- `BIDAYAH_ASC_API_ISSUER_ID`
- `BIDAYAH_ASC_API_KEY_BASE64` (P8 contents)

No Azure deployment is performed by either native workflow.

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
