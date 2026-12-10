# Security and deployment checklist

## What the repository now enforces

- Firestore access is scoped to the signed-in Firebase UID at `users/{uid}`.
- The workspace document is limited to the fields emitted by the current app.
- Currency, exchange-rate, appearance, forecast, list-size and restore-point fields have server-side bounds.
- Collection listing and document deletion are denied. The current client reads the user's exact document and does not need to enumerate the collection.
- The client validates and normalises item and expense records before using stored data.
- Optional usage counters are stored in browser storage only; this version does not send them to an analytics endpoint.

**Important:** committing `firestore.rules` to GitHub does not publish those rules to Firebase. The new rules must be published in the Firebase project before they protect live data.

## Publish the Firestore rules

1. Open the Firebase Console and select the project used by À𐌊Ọ𐌔Í𐌋Ẹ.
2. Open **Firestore Database → Rules**.
3. Review the repository's `firestore.rules`, then publish that exact version.
4. Sign in to the website and test loading, adding, editing, selling, deleting, restoring and syncing a record.
5. Confirm a second test account cannot read or write the first account's `users/{uid}` document.

You can also deploy through the Firebase CLI with `firebase deploy --only firestore:rules`, but only after checking that the CLI is pointed at the correct Firebase project. Do not run that command against a project you have not verified.

## Add Firebase App Check (recommended)

Firebase API keys in a web app are project identifiers, not passwords. Firebase documents that authorization is handled by Authentication, Security Rules and App Check. App Check adds an attestation layer that helps reject requests from clients that are not recognised as your app.

For this web app:

1. In Firebase Console, open **Security → App Check** and register the production web app.
2. Use the web provider recommended for a new integration, reCAPTCHA Enterprise. Register the real production hostname(s); do not add localhost to the production reCAPTCHA key.
3. Keep enforcement off while integrating the App Check client SDK and verifying valid traffic.
4. Add the resulting public site key to the client initialization using Firebase's App Check SDK, before Firestore is initialized. Do not put service-account credentials or private keys in the HTML.
5. Monitor App Check metrics, then enforce it for Cloud Firestore once legitimate production traffic is verified. Set up the documented debug provider separately for local development/CI if those environments need to call protected Firebase services.

App Check is not enabled by this repository change because it requires a site key registered to the actual production domain. Enforcing it before the client is configured can block legitimate users.

Official guidance:
- https://firebase.google.com/docs/app-check
- https://firebase.google.com/docs/app-check/web/recaptcha-enterprise-provider
- https://firebase.google.com/docs/app-check/enable-enforcement?platform=web

## Restrict the Firebase API key

The API key visible in `index.html` and `workspace.html` is expected for a Firebase web client; it is not a secret credential. In Google Cloud Console, review the key's API restrictions and HTTP-referrer restrictions. Allow only the production domain and any deliberately used preview domains, and only the Firebase APIs the app needs. Test sign-in and Firestore sync after changing restrictions because an overly narrow allow-list can break the app.

Official guidance: https://firebase.google.com/docs/projects/api-keys

## Hosting security headers

The current HTML includes HTTPS-upgrade and referrer-policy metadata. When the hosting provider is known, configure response headers at the host as well. At minimum, consider:

- `Strict-Transport-Security` after confirming HTTPS works for every production route and subdomain.
- `X-Content-Type-Options: nosniff`.
- `Referrer-Policy: strict-origin-when-cross-origin`.
- A restrictive `Permissions-Policy` (for example, disable camera, microphone and geolocation because the app does not need them).
- A Content Security Policy delivered as an HTTP response header, including an appropriate `frame-ancestors` directive.

Do not copy a generic strict CSP without testing it. This app loads Firebase modules, Google Fonts, Fontshare, 1001 Fonts, GSAP and OGL from external origins, so the CSP must explicitly account for the providers actually used and should be tested on both landing and workspace pages.

## Browser QA

A GitHub Actions workflow runs the Playwright smoke suite on pushes to `main` and `feat/**`, and on pull requests targeting `main`. It checks desktop, tablet and mobile widths, horizontal overflow, landing reveal visibility, slat positioning, reduced-motion behaviour, and uncaught browser exceptions. Screenshots and a JSON results file are retained as workflow artifacts for 14 days.

These are browser smoke checks, not a full penetration test or a complete test of Google sign-in, billing quotas, Firestore rules, or every logged-in user flow. Keep separate staging Firebase data for deeper authenticated tests. Never commit production passwords, service-account keys or private credentials.
