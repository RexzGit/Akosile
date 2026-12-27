# Akosile pre-launch review — owner and legal review required

This checklist records what was visible in the repository during the 27 December 2026 review. It is not a legal opinion, certification, or claim that the application complies with every law or accessibility standard.

## Confirmed from the current implementation

- Google sign-in is provided through Firebase Authentication.
- Workspace records are stored in a Firestore document associated with the authenticated Firebase UID. The current `firestore.rules` restricts reads and writes to the matching UID and denies other paths.
- Workspace records can include inventory, expenses, currency/rate details, preferences, forecast inputs and up to three recovery snapshots.
- The app stores consent choice, currency preference and optional usage counters in browser storage. Optional counters are local to the browser and are not sent to an analytics server by the current implementation.
- Firestore offline persistence may use IndexedDB. The sign-out flow attempts to terminate Firestore and clear its IndexedDB persistence.
- Frankfurter supplies public USD/NGN reference-rate data. Google Fonts, Fontshare, 1001Fonts and jsDelivr are referenced for fonts or interface libraries.
- CSV/JSON export and restore tools are present.
- No in-app payment, subscription or purchase flow was identified in the inspected pages. No refund workflow is currently presented.
- The README currently describes the product as intended for private personal use by its owner and friends.

## Before inviting the public

### Operator and privacy operations
- [ ] Add the operator's legal name or business entity and a monitored privacy/support email.
- [ ] Confirm who is the data controller/operator and where that operator is established.
- [ ] Define a practical process for access, correction, export and deletion requests.
- [ ] Implement or document account deletion and deletion of associated Firestore records; current app UI does not provide a dedicated account-deletion workflow and Firestore rules currently deny document deletion.
- [ ] Define retention periods for account/workspace records, local counters, backups and operational logs.
- [ ] Confirm Firebase project region, provider terms, data-processing terms, subprocessors and any cross-border transfers.
- [ ] Confirm which privacy and consumer-protection laws apply to the operator and intended users, including whether Nigeria's Data Protection Act and NDPC requirements apply, and whether additional rules apply to users in other countries.
- [ ] Review the privacy notice and consent/storage behaviour against the actual deployed production configuration, not only this source snapshot.

### Cookies, browser storage and third parties
- [ ] Verify exactly which cookies, localStorage keys and IndexedDB stores are created by Firebase Authentication, Firestore and the application in supported browsers.
- [ ] Confirm whether the optional local usage counters need a consent choice or whether the current local-only implementation should be simplified further.
- [ ] Ensure the consent interface explains that third-party service requests can expose ordinary connection metadata to those providers.
- [ ] Confirm whether any additional production analytics, monitoring, error reporting, advertising or embedded services have been enabled outside the inspected HTML.

### Accessibility and forms
- [ ] Test every route and modal using keyboard only, including visible focus, logical focus order, Escape-to-close behaviour and focus return after closing dialogs.
- [ ] Test with VoiceOver on iOS/macOS and NVDA or another desktop screen reader.
- [ ] Check text and control contrast against WCAG 2.2 AA targets; automated colour checks do not replace manual testing.
- [ ] Test form labels, required fields, error messages, validation announcements and keyboard operation at mobile and desktop widths.
- [ ] Check chart descriptions, interactive sliders, canvas-based effects and decorative illustrations with assistive technology.
- [ ] Verify reduced-motion behaviour and ensure animation never blocks task completion.

### Images, fonts and intellectual property
- [ ] Create an asset register for every logo, screenshot, illustration, icon, font and external library used by the landing page and workspace.
- [ ] Verify the licence and permitted commercial/web-embedding use for the embedded Aesthetic Bingo font and each 1001Fonts font (including Moqarin and other custom families).
- [ ] Retain licence evidence and attribution requirements for any third-party assets.
- [ ] Confirm that screenshots, product imagery, brand marks and marketplace logos are owned, licensed or used with permission.
- [ ] Remove or replace any asset whose rights cannot be verified.

### Claims, money and customer support
- [ ] Verify every advertised capability and numerical claim against the deployed product.
- [ ] Keep marketplace fees clearly labelled as examples or editable assumptions unless a current authoritative source supports the exact claim.
- [ ] Keep USD/NGN rates labelled as reference estimates, with date/source/fallback status visible; do not imply they are guaranteed bank or CBN transaction rates.
- [ ] Explain calculation assumptions and make clear that outputs are estimates, not financial, tax or legal advice.
- [ ] Add a monitored contact/support route before public launch.
- [ ] If payments or subscriptions are introduced, publish pricing, billing, cancellation, refund, tax and dispute information before accepting payment.

## Questions to take to a lawyer

1. Which privacy and consumer-protection laws apply based on the operator's location and the countries where Akosile will be offered?
2. What disclosures, lawful bases, consent wording and data-subject request process are required for Google sign-in, Firestore storage, local browser storage and third-party font/API requests?
3. What data-processing agreements, provider terms, retention periods and cross-border transfer safeguards are required for the Firebase project and other providers?
4. What is the required process and timeframe for account closure and deletion of Firestore records, backups and related data?
5. Are the current draft terms, estimate disclaimers, marketplace references and liability wording suitable and enforceable in the relevant jurisdictions?
6. Are any additional rules triggered if users are under 18, or if Akosile is marketed to resellers who trade regulated or age-restricted goods?
7. What trademark, copyright, font-licensing and attribution permissions are needed for the current assets and marketplace references?
8. What additional terms, tax disclosures, cancellation rights and refund obligations would apply if paid features are introduced?

## Important implementation note

The privacy and terms modals in `index.html` and `workspace.html` are labelled as drafts. They intentionally identify missing operator contact and deletion/retention procedures rather than inventing them. Do not describe the site as legally compliant or launch-ready until the owner checklist and legal review are complete.
