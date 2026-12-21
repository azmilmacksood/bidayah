# Bidayah by Al-Qari - publishing pack

Prepared 19 December 2026. **Artwork and copy are prepared; this is not a claim
that either store has approved or published the app.**

Open `index.html` for the gallery. `contact-sheet.jpg` is a review overview,
not an image to upload to a store. `listing.json` is the canonical English
listing copy; each console field is also exported as a separate `.txt` file.

## Upload artwork

Each screenshot folder contains six numbered images, in recommended order:
gentle beginning, gradual lessons, independent word building, full verses,
milestone encouragement and reading comfort.

| Console slot | Folder | Pixels |
|---|---|---|
| Apple iPhone Dynamic Island, medium | `screenshots/iphone/` | 1206 x 2622 |
| Apple iPhone Dynamic Island, large | `screenshots/iphone-large/` | 1320 x 2868 |
| Apple iPad 13-inch | `screenshots/ipad/` | 2064 x 2752 |
| Google Play phone | `screenshots/android-phone/` | 1080 x 1920 |
| Google Play 7-inch tablet | `screenshots/android-tablet-7/` | 1200 x 1920 |
| Google Play 10-inch tablet | `screenshots/android-tablet/` | 1600 x 2560 |

Both iPhone sets are included because Apple's current specification lists the
medium Dynamic Island display as required and also accepts a separate large
display set. Use the slot names currently shown in your console.

- Google Play icon: `google-play/icon-512.png`, 512 x 512, full square,
  32-bit RGBA with a fully opaque alpha channel.
- Google Play feature graphic: `google-play/feature-graphic.png`, 1024 x 500.
- Apple icon reference: `apple/icon-1024.png`, 1024 x 1024. App Store Connect
  takes the app icon from the uploaded build's AppIcon catalog.
- All supplied screenshot and feature PNGs are opaque RGB, without alpha.
  Dimensions, byte limits and copy limits are checked by the generator.
- Matching unframed captures are in `raw/<device>/`. Choose the branded or raw
  set; do not upload both versions of the same scene.

### Capture provenance - important

Like the existing Mushaf Al-Qari generator, this pack captures the real app
with Playwright Chromium and composites branded device frames and captions.
**These are web-rendered
device previews, not screenshots captured from installed native apps.**
The manifest records this distinction. Windows WebKit captures were rejected
after visual inspection showed missing Quranic vowel marks; Chromium renders
the supplied font correctly. Compare these images with the signed builds
and replace them with native captures if their rendering or the console's
requirements differ. Do not describe them as physical-device verification.

Two **actual installed Capacitor app captures** are also included in
`native-ios/`: iPhone 17 Pro Max (1320 x 2868) and iPad Pro 13-inch M5
(2064 x 2752), using Apple iOS Simulator 26.2. Both show the logo, correctly
rendered Quranic vowel marks, safe-area spacing and visible home controls.
See `native-ios/README.md` for the exact build/run. This confirms that the
observed missing-vowel issue is not reproduced on these native home screens;
it does not certify every lesson, audio playback or physical devices.

The progress celebration is genuine app behavior with seeded demonstration
progress. Every capture has isolated storage; the user's live preview,
reading position and progress are untouched. No recitation is fabricated.

## Copy and review material

- `apple/metadata.md`: App Store Connect field map and `.txt` copy files.
- `google-play/metadata.md`: Play Console field map and `.txt` copy files.
- `submission-checklist.md`: credentials, forms, age targeting, data inventory,
  launch blockers, device checks and references.
- `policies/privacy.html`: proposed host-ready Bidayah privacy policy.
- `policies/support.html`: proposed host-ready support/FAQ page.

**Owner review is required** for privacy wording, audience declarations,
content rights, legal copyright owner, public URLs and contact details.
`info@alqari.no` is the existing public Al-Qari support address from Mushaf's
publishing material; confirm it is also monitored for Bidayah.
The policy/support files have not been hosted. Do not paste a guessed Bidayah
domain, a local URL or Mushaf's app-specific privacy policy into either store.

## Builds and signing

Bundle/package ID: `com.alqari.bidayah`. Version: `1.0.0`.
Minimum iOS: 16.4; minimum Android: 7/API 24 with WebView 111+.
See `../android/NATIVE_BUILD.md` for exact build/release instructions.

At the owner's request, signing reuses Mushaf's existing Android upload key,
Apple distribution certificate/team and App Store Connect API credentials.
The apps remain distinct. Apple still needs a distribution profile explicitly
for `com.alqari.bidayah`, using the shared certificate:
`BIDAYAH_IOS_PROVISION_PROFILE_BASE64`. Never substitute Mushaf's profile.

Native workflows produce signed store artifacts only on an explicit release
dispatch or Bidayah release tag. Google Play upload is not automated; manual
iOS releases upload to Apple by default, with an explicit checkbox to opt out.
Development builds and tags do not upload to Apple.
Do not upload a debug APK or simulator ZIP as the
production store build.

## Regeneration

From this repository root:

```text
npm run screenshots:stores
```

Requires the existing Playwright Chromium browser. If missing,
install it with `npx playwright install chromium`.
The generator temporarily serves the production bundle on 127.0.0.1:4187 and
closes its server/browser processes on completion. It does not call audio
providers or modify the live app preview. Do not manually edit generated
screenshots or TXT fields; edit `listing.json` or the generator and regenerate.

The iOS workflow also has an explicit `capture_screenshots` development option
to launch the actual Capacitor app in iPhone and iPad simulators and upload
native home-screen PNGs. These are separate from the six-scene web compositions.

App preview videos, Android TV/Wear/Automotive assets and Apple Watch assets
are not included: they are optional or not applicable to this app.
No award, rating, download count or unsupported learning outcome is claimed.
