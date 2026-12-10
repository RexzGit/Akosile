# Akosile

**Akosile** is a personal resale, inventory and cash-flow workspace built with vanilla HTML, CSS and JavaScript, Firebase Authentication and Cloud Firestore.

## Features

- Google sign-in and a private workspace for each account
- Inventory tracking, sales, expenses and deal-profit calculations
- USD / NGN display with exchange-rate lookup
- Monthly profit planning and CSV / JSON exports
- Cloud sync with Firestore and local offline caching
- Workspace appearance preferences: colour themes and font choices, synced to the signed-in account
- Responsive layout for desktop and mobile screens
- Theme-aware animated particle background with soft glow, constellation links, cursor parallax and click ripples

## Project structure

```text
.
├── index.html
├── workspace.html
├── particles.js
├── particles.css
├── reference-ui.css
├── akosile-redesign.css
├── firestore.rules
├── README.md
└── LICENSE
```

## Local development

Serve the files over HTTP(S); Firebase Authentication does not work reliably from a `file://` URL.

```bash
python3 -m http.server 8000
```

Then open `http://localhost:8000`.

## Firebase setup

1. Create a Firebase project and register a Web app.
2. Enable Google under **Authentication → Sign-in method**.
3. Create a Cloud Firestore database.
4. Add the deployed website hostname under **Authentication → Settings → Authorized domains**.
5. Copy the Firebase Web app configuration into the configuration block near the top of the Firebase module in **both** `index.html` and `workspace.html`.
6. Publish the rules in `firestore.rules` to **Firestore Database → Rules** (or deploy them with the Firebase CLI).

The rules restrict each signed-in user to the document at `users/{their Firebase Auth UID}`. Do not replace them with open test-mode rules in a deployed app. The Firebase Web API key is a public project identifier; Firestore Security Rules and Authentication are what protect workspace data.

### Firebase CLI (optional)

After installing and logging into the Firebase CLI, from the project directory run:

```bash
firebase deploy --only firestore:rules
```

If you use this command, make sure your Firebase CLI project alias points to the same project ID configured in both HTML files.

## Backups

Use **Backups & Export** in the workspace to export CSV or a full JSON backup. The workspace also keeps a small number of in-app restore points, but those are not a substitute for downloading periodic backups.

## Interface design

The landing page uses a clean white layout, while the signed-in workspace uses a dark, near-black interface. Both pages share the Google Fonts, Fontshare and 1001 Fonts declarations in `akosile-redesign.css`; the workspace appearance panel retains its 23 selectable font families and saved preferences.

## Personalisation

Open **Appearance** in the workspace sidebar to choose a full-workspace colour theme and one of 23 web fonts. The selected palette tints the page background, panels, borders, navigation, buttons, charts, decorative effects and focus states; financial status colours remain distinct for clarity. Preferences are stored in the signed-in user's Firestore workspace document and are restored on their next sign-in. Typography includes eight 1001 Fonts families (Readex Pro, Moqarin, BlockBlueprint, Transcity, Runiga, Mileast, Qilka and Graen Metal, plus Dystopian Canticle), three Fontshare families (Satoshi, General Sans and Cabinet Grotesk), and eleven Google Fonts families. Moqarin, BlockBlueprint, Transcity, Runiga, Mileast, Qilka and Graen Metal are marked free for personal use only; Dystopian Canticle is listed under the SIL Open Font License. This project is intended for private personal use by the owner and friends. The 1001 Fonts files are requested from the provider rather than copied into this repository. Fontshare states its families are free for personal and commercial use under either its ITF Free Font License or the SIL Open Font License; Google Fonts families are open-licensed. Always re-check each font's licence before using the project in a commercial context.

The workspace background uses a lightweight, framework-free adaptation inspired by [React Bits' Particles component](https://reactbits.dev/). It keeps the existing vanilla JavaScript architecture and does not add a React dependency. Particle colours follow the active workspace accent; the effect includes depth, twinkle, cursor parallax, connecting lines and click ripples, and respects reduced-motion settings.

## Security notes

- Never commit service-account keys, private credentials or Admin SDK secrets to this repository.
- Keep Firestore rules owner-scoped; do not allow unauthenticated reads or writes.
- Test with two separate accounts to verify that one account cannot read or overwrite another account's workspace.
- Before deploying major schema changes, export a JSON backup and test the change with a non-production account.

## License

MIT

## Browser QA

A GitHub Actions workflow at `.github/workflows/site-smoke.yml` runs browser checks on desktop, tablet and mobile layouts. It checks horizontal overflow, the landing-page reveal, the full-screen slat layer, the reduced-motion path, the workspace layout, and uncaught browser exceptions. Screenshots and a JSON summary are uploaded as the `akosile-browser-smoke-results` workflow artifact.

To run the same checks locally from the repository root:

```bash
npm init -y
npm install --no-save playwright
npx playwright install chromium
node tests/site-smoke.mjs
```

For deeper visual review, share the public deployed URL or configure a Vercel Preview Deployment for a pull-request branch. Use a separate staging Firebase project and dummy records for authenticated end-to-end testing; never share a production password or commit service-account credentials.

See [SECURITY.md](SECURITY.md) for Firestore rule publishing, App Check setup, API-key restrictions and hosting response headers.
