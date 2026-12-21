# Bidayah Al-Qari

A calm Quran-reading companion for children and new learners, from Arabic
letter recognition to words and short verses. Practise one example at a time
with listening, letter building and guidance for parents and teachers.

**[Open Bidayah](https://bidayah.alqari.no/)**

*Small steps. Beautiful beginnings.*

## Screenshots

Phone-sized web previews. Select an image to view it full size.

<p align="center">
  <a href="app-store/screenshots/iphone/01-a-gentler-beginning.png"><img src="app-store/screenshots/iphone/01-a-gentler-beginning.png" width="32%" alt="Small steps, beautiful beginnings: focused word practice"></a>
  <a href="app-store/screenshots/iphone/03-build-any-word.png"><img src="app-store/screenshots/iphone/03-build-any-word.png" width="32%" alt="Choose a word and build it letter by letter"></a>
  <a href="app-store/screenshots/iphone/04-grow-into-verses.png"><img src="app-store/screenshots/iphone/04-grow-into-verses.png" width="32%" alt="From little words to whole verses: mixed words and verse practice"></a>
</p>

## What you can do

- Learn the alphabet and joined letter shapes through study cards and matching activities.
- Work through 25 rule lessons, followed by mixed words and complete short Quran verses.
- Listen to word recordings and Husary Muallim verse recitation, with speed and repeat controls.
- Reveal transliteration, meanings, source text and step-by-step letter building when needed.
- Save difficult examples, resume reading and keep separate local student profiles with backup export/import.
- Choose light, dark or device appearance and adjust reading size on desktop or mobile.

Reading completion is not pronunciation assessment. There is no microphone or
automated recitation scoring; connected tajweed and stopping need a qualified
teacher. Two-word rule excerpts are reading-only because separate word clips
do not model joined recitation.

## Quick start

Install **Node.js 22.12+ and npm**, then run from the repository root:

```sh
npm ci
npm run dev
```

Open the local URL printed by Vite. No account, API key or backend setup is
needed for local development.

### Development commands

| Command | Purpose |
| --- | --- |
| `npm test` | Check the bundled curriculum and learning logic |
| `npm run lint` | Run ESLint |
| `npm run build` | Type-check and create the production bundle in `dist` |
| `npm run preview` | Serve the built bundle locally |
| `npm run curriculum:generate` | Regenerate curriculum from Quran.com; requires internet |

For browser interaction and layout checks:

```sh
npx playwright install chromium webkit
npm run test:e2e
```

Linux environments may need `npx playwright install --with-deps chromium webkit`.
Browser emulation does not replace physical Android/iPhone testing.

## Project layout and guides

React, TypeScript and Vite power the web app; Capacitor wraps the same built
assets for Android and iOS.

| Path | Contents |
| --- | --- |
| `src/` | Learning screens, components, hooks and local progress storage |
| `src/data/` | Alphabet, lessons, bundled curriculum and source provenance |
| `public/` | Quran font, app artwork and web hosting configuration |
| `scripts/` | Curriculum generation, checks and native/store tooling |
| `e2e/` | Playwright browser tests |
| `android/`, `ios/` | Native projects |
| `app-store/` | Listing copy, screenshots and submission material |

See the [native build guide](android/NATIVE_BUILD.md) for platform prerequisites,
synchronization, signing and release instructions. The
[publishing pack](app-store/README.md) and
[submission checklist](app-store/submission-checklist.md) cover store assets
and owner review; their presence does not imply store availability.
The [web workflow](.github/workflows/deploy-qaida-app.yml) defines PR checks and
production publication from `main`. Changes to `main` require a pull request;
collaborator approval is not required.

## Privacy and offline use

Student profiles, preferences and progress stay on the device; there is no
login or cloud progress sync. Export a backup before clearing browser/app data
or moving between devices or the website and an installed app.

Lesson text and the font are bundled, but recordings and external source links
need internet. The website does not provide offline installation. Audio and web
hosting providers receive normal network request information.
See the repository's [privacy draft](app-store/policies/privacy.html) and
[support draft](app-store/policies/support.html) for details; publishing copy
requires owner review.

## Sources and attribution

Quran text, meanings, transliterations and recording references come from
[Quran.com](https://api-docs.quran.com/). Complete-verse practice uses
**Mahmoud Khalil Al-Husary (Muallim)** recordings. Learning cards simplify
recitation annotations; original text and verse links remain available in Help.
Selection and audio policies are recorded in
[curriculum provenance](src/data/provenance.json).

The bundled **KFGQPC Hafs Uthmanic Script** font is distributed unchanged.
Preserve its [copyright and license notice](public/fonts/LICENSE.txt);
do not subset, convert or modify the font.
