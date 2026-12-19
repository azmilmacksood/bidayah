# Bidayah submission checklist

## Prepared

- English store text, review notes and individual paste-ready TXT fields.
- Six scenes for each of six device slots: 36 branded PNGs plus 36 raw captures.
- Full-square 512px Play icon, 1024px Apple reference icon and 1024 x 500 feature graphic.
- Capture/dimension/copy-length manifest, contact sheet and HTML gallery.
- Actual native iPhone/iPad Simulator home captures with build provenance;
  correct vowel marks visually confirmed on both.
- Proposed Bidayah-specific privacy and support HTML.
- Separate Android/iOS projects and pipelines, with approved shared credentials.

## Owner actions before submission

1. Register/select `com.alqari.bidayah` separately in Play Console, Apple
   Developer and App Store Connect. Keep Mushaf's records unchanged.
2. In Apple Developer, create an **App Store Connect distribution profile**
   for the Bidayah App ID, selecting the existing Al-Qari Apple Distribution
   certificate. Download it and set its base64 contents as repository secret
   `BIDAYAH_IOS_PROVISION_PROFILE_BASE64`. Do not send certificate/private-key
   contents or profile files in chat. The other signing secrets are reused.
3. Confirm the shared App Store Connect API key can access Bidayah's new app.
4. Approve privacy/support wording, confirm `info@alqari.no` covers Bidayah,
   host both HTML files publicly, and record their working HTTPS URLs.
   The existing Mushaf policy describes different AI/speech features and is
   not a substitute. No Bidayah site/domain is claimed live by this pack.
5. Confirm the legal copyright owner, storefront availability, pricing,
   private review-contact information and legal/trader declarations.
6. Confirm permission/terms for bundled Quran text, translations,
   transliteration, the unchanged KFGQPC font and externally streamed recordings.
   Attribution is not a substitute for any required publishing permission.
7. Review third-party processing and complete App Privacy/Data Safety using
   actual deployed hosting and audio-provider practices.
8. Complete target-audience and content-rating questionnaires truthfully.
   For child-directed distribution, review Apple Kids/Google Families rules,
   third-party services and parental-gate requirements before choosing categories.
9. Run signed release workflows. Use Android internal/closed testing and
   Apple TestFlight or correctly signed device builds. Do not treat simulator
   compilation or browser emulation as real-device verification.
10. Compare these web-rendered screenshots with the final native builds.
    Replace any differing UI with native captures; do not upload the contact sheet.
11. Upload signed store builds, artwork and metadata; resolve console checks,
    submit for review and choose the intended release method. Store approval
    and any account-specific testing requirements remain with the owner.

## App data inventory for privacy forms

| Feature | Actual implementation | Declaration consideration |
|---|---|---|
| Progress/settings/saved examples | Device-local storage, no app account or developer sync backend | Not transmitted by Bidayah; do not claim remote backup |
| Progress backup/import | User-controlled JSON file | User chooses where to save/share it |
| Word audio | HTTPS requests to `audio.qurancdn.com` | Provider receives IP/request metadata; review logging/retention/purpose |
| Full-verse audio | HTTPS requests to `mirrors.quranicaudio.com` | Same review required; no promise of provider zero-logging |
| Lesson text and font | Bundled locally in native apps | Quran.com API calls are curriculum-build-time, not student text API requests |
| Website hosting | Depends on the eventual deployed host | Host receives normal request metadata; confirm policies/configuration |
| External links | Quran.com, source/font/tajweed references, native system browser | Independent services; review children/external-link requirements |
| Microphone, camera, contacts, location | Not requested | No voice recording or automated pronunciation assessment |
| Ads, analytics, tracking, AI, chat, user posts | Not implemented | Do not copy Mushaf's AI/speech/analytics declarations |
| Support email | User-initiated email outside the app | Mailbox operator processes voluntarily supplied messages; confirm retention |

**Do not blindly select "no data collected".** Local progress does not leave
the app, but current third-party audio/logging and hosting practices must be
reviewed against each store's collection/sharing definitions and exemptions.
This is an implementation inventory and submission draft, not legal certification.

## Native device QA

- iPhone and iPad: safe areas, orientation changes, bottom controls, text
  wrapping, Arabic marks, VoiceOver and enlarged system text.
- Android phone and 7/10-inch tablets: Back handling, edge-to-edge/system bars,
  orientation, TalkBack and current WebView.
- Listen, stop, repeat, slow playback, incoming call/background interruption,
  reconnecting after offline use, and teacher/source links.
- Independent builders for the first/middle/last words; sheet close and focus.
- Settings, saved practice, export/import, app restart and upgrade persistence.
- Rule-only percentages and one-time 10% celebrations; practice does not count.
- Offline bundled reading/help and understandable audio-network failures.

## Official console references

Checked 19 December 2026; recheck when submitting.

- Apple screenshot specifications:
  https://developer.apple.com/help/app-store-connect/reference/app-information/screenshot-specifications/
- Apple metadata and screenshot review (2.3) and Kids Category (1.3):
  https://developer.apple.com/app-store/review/guidelines/
- Apple App Privacy:
  https://developer.apple.com/app-store/app-privacy-details/
- Google preview assets:
  https://support.google.com/googleplay/android-developer/answer/9866151
- Google main store listing:
  https://support.google.com/googleplay/android-developer/answer/9859152
- Google Data Safety:
  https://support.google.com/googleplay/android-developer/answer/10787469
- Google Families requirements:
  https://support.google.com/googleplay/android-developer/answer/9893335
