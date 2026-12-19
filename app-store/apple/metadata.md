# App Store Connect - Bidayah

Copy the contents of the named TXT file, not this guide's headings.

| Field | Value/file |
|---|---|
| Platform | iOS (iPhone and iPad) |
| Primary language | English (U.S.) |
| App name (30 max) | `app-name.txt` |
| Subtitle (30 max) | `subtitle.txt` |
| Promotional text (170 max) | `promotional-text.txt` |
| Description (4000 max) | `description.txt` |
| Keywords (100 max) | `keywords.txt` |
| What's New | `whats-new.txt` (if requested for this version) |
| Bundle ID | `com.alqari.bidayah` |
| Suggested SKU | `bidayah-alqari-ios` - confirm unique in the account |
| Version | `1.0.0` |
| Primary category | Education |
| Optional secondary category | Reference |
| Price | Proposed: Free; owner confirms storefronts and availability |
| In-app purchases/subscriptions | None implemented |
| App review sign-in | Not required |
| App review notes | `review-notes.txt` |
| Copyright | Owner must supply the correct year and legal rights holder |
| Privacy Policy URL | Required: the publicly hosted, owner-approved Bidayah policy |
| Support URL | Required: a publicly hosted Bidayah support page, not a local file or mailto URL |
| Marketing URL | Optional; omit until a Bidayah landing page is live |
| Support email | Proposed existing Al-Qari address: `info@alqari.no`; owner confirms |
| App review contact | Owner supplies their private contact details in the console |

Upload the medium and large iPhone sets and the 13-inch iPad set from the
parent guide. The 1024px icon reference matches the native AppIcon catalog;
Apple reads the icon from the signed IPA.

## Review and compliance

- Complete Apple's current age-rating questionnaire truthfully. Do not copy
  Mushaf's AI-related age-rating answers: Bidayah has no AI or speech recognition.
  The store computes the final rating; no rating is guaranteed by this pack.
- Do not select Kids Category on the assumption that educational content alone
  meets its rules. The current app has externally opened teacher/source links
  without a parental gate. Review the Kids rules and network services first.
- App Privacy: use the actual data inventory in `../submission-checklist.md`.
  Local-only progress is not developer collection, but external audio/hosting
  requests and provider logging require review before claiming "Data Not Collected".
- The app uses standard platform HTTPS, not custom cryptography. Verify the
  submitted build's export-compliance answers and any applicable exemption
  with the account owner; do not copy Mushaf's answers without review.
- An App Store distribution IPA is not a directly installable test build.
  Use TestFlight or appropriately signed development/ad-hoc builds for device QA.
- Publishing still requires the Bidayah provisioning profile, app record,
  live public URLs, owner declarations, device QA and review submission.

No TestFlight or App Store submission is performed by generating this pack.
