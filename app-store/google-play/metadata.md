# Google Play Console - Bidayah

Copy TXT file contents into the corresponding console fields.

| Field | Value/file |
|---|---|
| App name (30 max) | `app-name.txt` |
| Default language | English (United States) |
| Short description (80 max) | `short-description.txt` |
| Full description (4000 max) | `full-description.txt` |
| Release notes (500 max per language) | `release-notes.txt` |
| Application ID | `com.alqari.bidayah` |
| App or game | App |
| Category | Education |
| Suggested tags | Education, Language education, Reference (choose available relevant tags) |
| Price | Proposed: Free; owner confirms before first publication |
| Ads | No ads are implemented |
| App access | All functionality available without signing in |
| In-app purchases/subscriptions | None implemented |
| Contact email | Proposed existing Al-Qari address: `info@alqari.no`; owner confirms |
| Website | Optional; omit until a Bidayah page is public |
| Privacy policy | Required: the live, owner-approved Bidayah privacy URL |
| Account deletion URL | No account creation is implemented; answer the account questions accordingly |

## Upload files

- App icon: `icon-512.png`. Google Play requires a separate listing upload;
  it does not take this image from the AAB.
- Feature graphic: `feature-graphic.png`, 1024 x 500, opaque.
- Six images from each appropriate `../screenshots/android-*` folder:
  phone, 7-inch tablet and 10-inch tablet.
- Production bundle: the **signed release AAB** from the Bidayah Android
  release workflow. The package ID remains different from Mushaf's even
  though the owner has approved reusing its signing/upload key.

## App content forms

Use the reviewed inventory/checklist in `../submission-checklist.md`.
Complete Data Safety, target audience, ads, content rating, app access and any
account-specific declarations. The audience includes beginner learners and
children with parent/teacher guidance: do not misdeclare an adults-only audience
to avoid Families requirements. The console computes the IARC rating.

If enrolling in Play App Signing, confirm whether the shared key is serving as
an upload key or an app-signing key and follow the console's new-app process.
Do not alter Mushaf's existing key enrolment. Existing personal developer
accounts may have closed-testing/production-access requirements; follow the
requirements shown for this new app and account.

No Play Console upload, testing-track release or production rollout is
performed by generating this pack.
