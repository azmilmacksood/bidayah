# Bidayah by Al-Qari

A slow, distraction-free Quran reading companion for children and new students. Separate app, storage and Azure resources; the existing Mushaf app is unchanged.

Visible branding uses **Bidayah by Al-Qari**. Bidayah (بِدَايَة) means "beginning"; the tagline is **Small steps. Beautiful beginnings.** The `qaida-app` directory, package, storage and Azure identifiers stay unchanged, preserving existing progress and deployment compatibility.

## Run and check

Use Node 22.12+ or a supported newer LTS.

```powershell
cd qaida-app
npm ci
npm run dev
npm test
npx tsc --noEmit
npm run lint
npm run build
npx playwright install chromium webkit
npm run test:e2e
```

`dist` is the production web bundle. Browser checks cover desktop Chromium, mobile Chromium and iPhone-emulated WebKit; physical iOS/Android testing is still needed before native release.

## UX analysis: a reading page, not a dashboard

### A gentle alphabet beginning

New learners begin before Fatha: **Alphabet → Mixed alphabet → Letter shapes →
Mixed letter shapes → Match letter names → Match letter shapes**. The first
grid reads right-to-left and shows all 28 letters with distinct transliterated
names. Mixed cards hide the name until tapped. Shape study models start,
middle and end forms using joining strokes, with explicit guidance for the six
letters that cannot join to the next letter. Mixed shapes include all 84 models
in manageable sets of twelve.

Each quiz has seven quiet rounds of four unique letters. Match Arabic to its
transliterated name, then joined forms to standalone Arabic. Pointer-based drag
works with mouse, pen and touch in a Capacitor WebView; tapping both cards or
using Tab and Enter/Space provides the same activity without dragging.
Incorrect matches never advance progress. Continue is always available and
opens the next activity (or Fatha after the final quiz); skipping an unfinished
quiz does not mark it complete.
There is no timer, score penalty or assumed pronunciation assessment.

The heading and selected-letter preview stay in place while only the letter
cards scroll. Mixed cards reserve space for hidden names, avoiding row movement
when tapped. Shape study shows Alone/Start/Middle/End together in a compact
preview. Instructions and joining notes live behind Help rather than taking up
the learning area. Quiz feedback is screen-reader-only during normal matching;
mistakes and completed rounds receive a short, single-line message without a
large notification panel. The counter and next-round controls stay accessible
while equal-height cards scroll. Short landscape places the study preview
beside its grid; quizzes use two full-width rows of four cards, not a text-heavy
side panel.

Alphabet step completion and the current section are included in local
progress and exported backups, separately from the rule-only reading percentage.
Existing saved learners and older backups keep their reading position and can
open letters from Lessons. New installations and an explicit progress reset
begin at Alphabet. All letter activities are bundled and work offline.

The learner is a child or first-time reader, often sharing a phone with a parent. The main task is **look at one word, listen, try, move on**. A teacher needs deeper rule explanations and provenance, but that is a different task and must not compete with the learner's word.

The first interface had a persistent path, a motivation panel, rule cards, difficulty badges, practice sets, progress dots, meaning, audio settings and multiple disclaimers visible together. Even useful information became a distraction. Small print also made the page feel like a tool for adults rather than a calm place to learn.

### Information hierarchy

| Priority | What is visible | Why |
|---|---|---|
| 1: the reading | One large Arabic word or short phrase | The largest, central element is always what the child should read |
| 2: one action | Round emerald **Listen** button | An obvious replay action, without speed/repeat metadata |
| 3: help when needed | One **Help with this word** button | One tap reveals both transliteration and letter building |
| 4: movement | Fixed **Next / Lessons / Back** bottom controls and a small word count | Consistent thumb access; no scroll to continue |
| 5: progress | A compact rule percentage below Help; a scorecard in Lessons | Encourages progress without competing with the reading |
| 6: adult support | Settings, lesson/practice sheets and expandable parent/teacher notes | Available without filling the reading page with qualifications |

Default meaning is off, transliteration is off, and there is no sidebar, marketing hero, timer, streak, pronunciation score, group of twenty tiles or confidence question on the reading page. Earlier saved preferences migrate to the quieter meaning-off default without discarding progress.

### Two short flows

**Learning:** open the app at the last example → listen or read → Next. The last example advances straight into the next lesson, starting at its first example; there is no confirmation screen between lessons. Only the end of the final section offers a practice-again choice. New 10% rule-completion milestones receive a short congratulations sheet with encouragement and one continue button.

**Getting unstuck:** Help → choose any word in a multiword example → tap Add a letter to watch its letters join → close and try again. Each word has its own builder and Restart action; switching words preserves their individual partial progress. There is no need to build the first words before working on the last one. A tricky example can be saved here and revisited from Lessons → Practice.

Next records a word as read, not as correctly pronounced. There is no microphone or automated recitation assessment.

### A rule-only scorecard

Directly below Help, a quiet **“N% done”** control shows completion and opens the full scorecard in Lessons. There is no competing footer progress bar. It counts distinct current rule examples read out of **1,000**, across the **25 rule lessons**. Repeating an example cannot inflate the score. **Mixed words and Sentences are extra practice and do not count toward the percentage or milestones.**

Percentages round down, so 100% requires every rule example. New 10%, 20%, through 100% milestones show encouraging congratulations. Celebrated milestones are saved with progress and backups, so rereading or reloading does not repeat them. Existing backups without milestone history still import. This measures reading completion, not pronunciation accuracy.

### Match Mushaf al-Qari, not a new theme

The palette and interaction direction come from the existing reader:

- Stone-200 outer background, stone-100 reader surround, white paper, stone-900 dark reading background.
- Emerald-500 circular playback, emerald navigation accents and system UI typography. Arabic uses the requested Uthman Taha Quran appearance through KFGQPC Hafs Uthmanic Script.
- Rounded paper boundary, restrained controls, light/device/dark appearance and native modal sheets for secondary tasks.
- Right-to-left navigation: Next is on the left; left arrow key advances; swiping right advances, matching `quran-app/src/components/MushafViewer.tsx`.
- Controls stay visible instead of auto-hiding: beginners should not have to discover how to bring their controls back.

The play control has its own fixed layout slot instead of following the text height. Sentence font size depends on the reading-size setting and available viewport space, never the number of letters in an example. Arabic scales to the reading slot with breathing room for vowel marks, preventing needless overflow on short words. There are no visible reading-area scrollbars. Words wrap naturally onto multiple lines; unusually long readings remain accessible by touch, wheel or keyboard within the text area without moving playback or navigation. Each new example starts at the top.

### Mobile and accessibility

The reader occupies the viewport, with safe-area-aware chrome on all four sides. The reading area, play, help and navigation remain visible at 320×568, 390×844 and 667×375. Multiline text can scroll inside the reading area while controls stay anchored. Short landscape uses a compact side-by-side arrangement instead of requiring portrait lock.

Primary controls have at least 44px touch targets and text labels. There is visible keyboard focus, a skip link, native dialog focus trapping and focus return, keyboard-operable lesson tabs, screen-reader word-position announcements, correct Arabic language/direction, reduced-motion support and scalable Arabic text. Source notes are not removed: they are readable, expandable adult information, not repeated fine print.

### Android and iPhone packaging

Capacitor 8 Android and iOS projects bundle the self-contained `dist` folder locally under the separate identifier **`com.alqari.bidayah`**. Platform icons and splash artwork use the Bidayah Arabic icon. There is no production remote `server.url`.

- `viewport-fit=cover`, `env(safe-area-inset-*)` and dynamic viewport units account for notches and home indicators.
- No browser-only routing/server dependency; bundled lessons work in a WebView.
- The root mounts `useNativeApp` once. Android Back closes the current sheet before using WebView history or minimizing the app.
- Native backgrounding suspends the detached audio player; returning never autoplays. External HTTPS sources open in the native browser.
- Swipes ignore controls, multi-touch and cancelled gestures. There is no invisible edge overlay.
- LocalStorage backups must be exported/imported when moving from the website to a separately installed app.

Separate GitHub workflows build Android APK/AAB and iOS simulator/App Store artifacts. At the owner's request, they reuse Mushaf's Android upload key and account-level Apple credentials, while preserving Bidayah's separate app identity and requiring its own Apple provisioning profile. Manual iOS release runs upload to App Store Connect by default; uncheck `upload_to_testflight` for a GitHub-only IPA. See [native builds and store-signing setup](android/NATIVE_BUILD.md) for toolchains, commands and version tags.

Browser automation covers Chromium and iPhone-emulated WebKit. It is not physical-device certification: verify notches, Android Back, audio interruption/resume, HTTPS recordings, rotation and accessibility on actual Android/iPhone devices before store submission. iOS compilation needs macOS/Xcode; signed releases need the owner's Play/App Store accounts and provisioning.

## Store screenshots and publishing material

The [publishing pack](app-store/README.md) contains six scenes for each of two
iPhone sizes, iPad and Android phone/7-inch/10-inch tablet slots, raw captures,
listing copy, store icons, a Play feature graphic and privacy/support drafts.
Regenerate with `npm run screenshots:stores`.

Like Mushaf's generator, the marketing compositions use the real production
UI in isolated Chromium contexts. Windows Playwright WebKit was excluded from
artwork generation after visual checks found missing Quranic vowel marks;
passing its interaction/layout tests does not certify Arabic font rendering.
The iOS workflow's optional `capture_screenshots` development dispatch launches
the actual Capacitor app in iPhone/iPad simulators for native home-screen
captures. Neither method replaces physical-device and accessibility review.

## A gradual course with longer words

The course has **25 rule lessons with 40 distinct Quran examples each**, followed by **200 Mixed words** and **200 Sentences** examples: **1,400 examples in total**. All lessons are selectable. Twenty rule lessons use single-word examples; five rules requiring connected reading use adjacent word pairs instead, with recitation greyed out.

Selection deliberately includes four-, five- and six-letter words, then seven to ten letters in advanced lessons where available. The first fatha/kasra lessons reach five letters; strict kasratayn/dhammatayn examples reach four because longer examples introduce marks that have not yet been taught. Longer words never take priority over a sound teaching sequence.

For rule lessons, the generator samples separate 2–3, 4, 5, 6 and 7+ letter groups, fills up to forty unique spellings, and sorts the selection by written complexity. It does not just take the shortest forty occurrences. The final mixed-word section samples 6, 7, 8, 9 and 10+ letter words. Sentences use complete short Quran verses of 3–8 words, not invented or stitched-together text; a verse is not necessarily a complete grammatical sentence.

Lesson titles use familiar tajweed terms rather than metaphorical English names. Stable lesson IDs preserve existing progress when names change.

1. Fatha.
2. Fatha and kasra.
3. Fatha + kasra + dhamma.
4. Fathatayn.
5. Kasratayn.
6. Dhammatayn.
7. Sukoon.
8. Qalqala — internal sukoon on ق ط ب ج د, without introducing later marks.
9. Shadda.
10. Madd.
11. Heavy and light letters — all seven heavy letters, balanced with light examples.
12. Heavy and light Ra — vowelled Ra: fatha/damma heavy, kasra light.
13. Ghunna Noon.
14. Ghunna Meem.
15. Iqlab.
16. Ikhfa of noon.
17. Idgham with ghunnah — two-word reading; recitation unavailable.
18. Idgham without ghunnah — two-word reading; recitation unavailable.
19. Izhar of noon.
20. Idgham of meem — two-word reading; recitation unavailable.
21. Ikhfa of meem — two-word reading; recitation unavailable.
22. Madd wajib muttasil.
23. Madd jaiz munfasil — two-word reading; recitation unavailable.
24. Madd lazim.
25. Madd arid lis-sukoon.
26. Mixed words — 200 longer words combining learned sounds.
27. Sentences — 200 complete short Quran verses with Sheikh Husary Muallim recitation.

The first six lessons strictly exclude sukoon, shadda and long vowels except the supporting alif of fathatayn. Noon/meem shadda and the two types of idgham are separate steps. Difficulty ordering is an orthographic heuristic, not a teacher-certified reading assessment.

Fathatayn, kasratayn and dhammatayn exclude the last written word of every
verse. Each stores the full verse's word count so this is checked even without
the generation cache. Non-final placement does not guarantee that an isolated
word recording models connected tanween; a teacher should model the continued
an/in/un endings. Qalqala follows Sukoon, covering all five letters with a quiet
internal consonant and no new shadda, tanween or madd marks.

After natural Madd, the two sound-weight lessons each contain twenty heavy and
twenty light examples, graded from easier to harder spellings. The general
contrast covers all seven heavy letters and avoids Ra and the special lam of
Allah. Ra practice uses one internally vowelled Ra in each word, excluding
sukoon and stopping exceptions. Both avoid nasal shadda, advanced madd and
disconnected opening letters. One short cue replaces the usual reading prompt;
full teaching guidance remains in Help.

Settings → **Teacher settings**, below listening speed/repetition and above the
transliteration switch, has a student selector and an add-student field.
Existing progress is retained as **My progress**. A new student starts at
Alphabet with no completed examples, saved words or milestones, using the
current display/listening preferences. Switching students restores their own
letters, lesson, position, completion, practice list, milestones and settings.
The selected name replaces the brand's secondary text, without adding another
row to the reading screen. Names are local only; a nickname is enough.

Version 5 saves the current learner and inactive student snapshots together in
one localStorage record. It upgrades versions 1–4 without discarding progress.
Backups include every student; restoring one replaces the complete roster.
Older single-learner backups replace only the selected student's progress.
Starting over also affects only the selected student. Backups have a 10 MB
import limit; actual on-device storage capacity depends on the browser.

The version 4 migration maps version 3 tanween positions by stable example ID,
not the reshuffled index. If a selected example was replaced, its lesson starts
at the first suitable word. Historical completed/saved IDs remain in backups;
only current examples count toward rule completion. Alphabet progress,
preferences and unchanged reading positions are preserved.
When loading fails, saving stays blocked and the original record is left
untouched. The app retries on focus or a storage update and restores only a
valid existing record, clearing a stale warning without resetting progress.
Unreadable student lists or missing inactive progress also block saving;
adding students, exporting incomplete data and resetting are disabled until
the record is recovered or a valid backup is imported.

## Text and audio correctness

`src/data/curriculum.json` bundles 1,400 examples with verse references, word positions, source Uthmani text, simplified learning spelling, contextual transliteration, meaning and word-recording locations. Each source token contains one written word; API entries that combine multiple written words are excluded. Multiword examples contain adjacent words from the same verse, and sentence examples contain the complete verse. Pause and small recitation annotation signs are removed from learning cards; original text remains in Help → For parents & teachers. Content is rendered as text, never raw HTML.

```powershell
npm run curriculum:generate
npm test
```

The generator retrieves Quran.com text and tajweed annotations for 6,236 verses, checks token alignment and excludes incompatible verses. The ignored `.corpus` cache holds the downloaded source and audio availability checks. `provenance.json` records exclusions and the audio mapping policy. Delete `.corpus/audio-status.json` before generation to refresh all selected recording checks.

### Fixed: a displayed word played the following word

The legacy API's `audio_url` can count pause/rub symbols in its index, unlike logical word positions. For Quran 2:189, **عَنِ** is logical word 2, but the API points at `002_189_003.mp3`, which plays **ٱلْأَهِلَّةِ**.

The app now follows [Quran.com's own playback implementation](https://github.com/quran/quran.com-frontend-next/blob/4e2473e7fc659554f493234833f2466146a0c5b4/src/components/dls/QuranWord/playWordAudio.ts): derive the CDN path from the padded chapter, verse and logical word position. **عَنِ** plays `002_189_002.mp3`. This is applied to every example, not patched for one word. A regression test checks the actual browser playback request, and the reported pair was independently compared using local speech transcription.

Every playable single-word recording also has an HTTP 200/audio-content-type check. Availability alone is not treated as proof of the spoken word; the word-location mapping is the semantic check. Two-word rule excerpts remain greyed out in both the button and playback hook.

Sentence examples use the **complete matching verse recording by Mahmoud Khalil Al-Husary (Muallim)**, verified as reciter 12 in Quran.com's reciter catalog. The generator retains the catalog's full-verse audio URL, verifies its verse filename and audio availability, and bundles it with the example. There is no runtime reciter lookup, no fallback to another voice, and no concatenation of individual word clips. Speed, repetition, Stop, sheet/background interruption and navigation apply to these recordings too. The web media policy explicitly allows the catalog's HTTPS recording host. Playback needs internet; offline text and letter building are unaffected.

Iqlab, ikhfa and izhar retain examples with the triggering letter inside the same word. Within-word tajweed checks require the actual triggering letter pair inside the same annotated span and written word, not just class membership somewhere in that word. This prevents a final tanween annotation from misclassifying an unrelated internal noon. When no suitable single-word examples exist, the generator selects adjacent words sharing the actual boundary annotation. Munfasil separately requires a final madd letter followed by the next word's hamza. Muttasil requires madd before hamza in the same word. Natural madd checks exclude vowelled waw/ya, so words such as هُوَ are not misclassified as long vowels.

Letter building keeps marks with their base letters, small waw/ya with the preceding letter, and represents standalone hamza carried on tatweel as hamza. Tiles are written components, not individually pronounced syllables.

**Teacher review remains necessary before classroom use.** The alphabet introduction teaches visual recognition and matching, not an assessment of articulation. Articulation, connected tajweed, stopping, tanween endings and recitation-route madd counts need a qualified teacher. Adjacent word clips are not continuous recitation; source verse links are available in Help. These boundaries live in adult notes, not across the child's reading page.

Sources: [Quran.com API](https://api-docs.quran.com/), [annotated Uthmani text](https://api.quran.com/api/v4/quran/verses/uthmani_tajweed), [Hafs tajweed reference](https://mushafshamil.com/en/tajweed/). Recordings/transliterations/meanings remain attributable to their providers.

### Uthman Taha Quran typography

The reading page, Help, letter tiles and saved words all use the bundled **KFGQPC Hafs Uthmanic Script** font (`UthmanicHafs1Ver18.ttf`), matching the requested Uthman Taha Quran style. It is the unchanged font distributed by Quran.com's frontend; its embedded license permits use, copying and distribution without sale or modification. The full notice, source and SHA-256 are in `public/fonts/LICENSE.txt`. Do not subset, convert or alter the font. All characters in the selected learning and source text were checked against its character map; none need fallback glyphs.

The font is preloaded from the app itself, with no Google Fonts request. It stays available in a future packaged WebView without an external font service.

The app icon uses **بِدَايَة** in the same Quran typeface, with Mushaf al-Qari's emerald gradient and rounded-square treatment. Consistent 512px, 192px, Apple touch and favicon PNGs are bundled; lettering is rasterized with the original font, not substituted with platform-dependent SVG text.

## Data and privacy

The `qaida-al-qari:v1` storage key contains a validated, versioned student book (currently version 5), independent of Mushaf storage. Student names/nicknames and learning records stay on the device and in exported backups; there is no developer-operated student database. Version 1/2 backups migrate using `legacy-example-ids.json` to restore the current word by identity when still selected, not by its old numerical position. Older paired-rule backups can return to their restored lessons. Old read/saved IDs remain in backups, even when their exercises are no longer displayed, but only current rule examples count toward completion. Milestone history defaults to empty only for older backups where it is absent. Settings offers full-student-book backup export/import and a confirmed reset of the selected student. Invalid saved data is not silently overwritten. No login, microphone, analytics or learner API is used. Recordings and external Quran links need internet; text and the font are bundled, but there is no offline-install claim.

## Isolated Azure publication

Default resources: **rg-qaida-alqari**, Static Web App **qaida-alqari**, **Free** SKU, West Europe. There is no backend, speech key, database or reuse of another app's deployment token.

With an authenticated Azure CLI for the intended subscription:

```powershell
az login
az account list --output table
az account set --subscription <subscription-id>
cd qaida-app
npm ci
.\scripts\deploy-azure.ps1 -SubscriptionId <subscription-id>
```

The script refuses to silently switch subscriptions; checks curriculum/build/lint; provisions the separate resource group; uploads `dist`; and verifies the returned public URL. It reuses only Bidayah's own Free app, rejects unrelated group resources, and refuses to change an existing paid plan. Required permissions include creating the group and app. Errors explain if provisioned resources remain after an upload failure.

### GitHub deployment - the same pattern as quran.alqari.no

The GitHub workflow builds and checks affected PRs without deploying them.
Affected `main` pushes and manual runs of **Build and deploy Bidayah by Al-Qari**
deploy the production artifact using `Azure/static-web-apps-deploy@v1`, just as
the Quran workflow does. There is no `deploy` checkbox or new
federated-identity setup.

Azure resources are created **once, locally**, using the intended subscription
account and the CLI script above. GitHub only publishes subsequent iterations:
it does not sign in to the subscription, create resource groups, or provision
Static Web Apps.

After local setup, save the site's deployment token as the repository secret
**`BIDAYAH_AZURE_STATIC_WEB_APPS_API_TOKEN`**. Obtain it from **Manage deployment
token** on Bidayah's own Azure Static Web App. Transfer it directly to the
GitHub secret without printing it or saving it in source control. The workflow
uses only this site-specific token and needs no subscription-level credentials.
If it is missing, publication fails explicitly with a
**Website not published** summary rather than reporting a successful deployment.
Never reuse `QURAN_AZURE_STATIC_WEB_APPS_API_TOKEN` or
`ALQARI_AZURE_STATIC_WEB_APPS_API_TOKEN`: each uploads to its existing app,
regardless of the workflow name, and would overwrite that site's content.

If Bidayah's Azure resource does not exist yet, create a **Static Web App**
in the intended subscription, using the separate resource group
`rg-qaida-alqari`, name `qaida-alqari`, Free plan, and deployment source **Other**.
The authenticated CLI script above is an alternative way to create it.
Provisioning a new resource is a one-time Azure account operation; the
site-specific deployment token only publishes to an existing resource.

### Custom domain - bidaya.alqari.no

The requested web address is **https://bidaya.alqari.no** (without the final
`h` in the subdomain); the app name remains Bidayah.

1. In Bidayah's Azure Static Web App, copy its actual default hostname.
   Do not copy Quran's `orange-forest-06e91030f.7.azurestaticapps.net`.
2. At the DNS provider for `alqari.no`, add a **CNAME** with host **`bidaya`**
   targeting Bidayah's default `*.azurestaticapps.net` hostname.
3. In Bidayah's **Custom domains**, add `bidaya.alqari.no` and complete Azure's
   validation. Add any verification record shown by Azure if requested.
   Wait for the domain and managed HTTPS certificate to become active.
4. Run the workflow and verify that `https://bidaya.alqari.no` serves Bidayah,
   not the Quran or landing-page app. The workflow separately verifies the
   default Azure URL and reports it in its summary.

The website's DNS/custom-domain setup is separate from Apple signing and
TestFlight. No existing Al-Qari/Quran app, deployment token or DNS record needs
to change. `public/staticwebapp.config.json` supplies security headers, static
asset caching and SPA fallback.
