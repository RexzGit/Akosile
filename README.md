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

## Project structure

```text
.
├── index.html
├── workspace.html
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

## Personalisation

Open **Appearance** in the workspace sidebar to choose a full-workspace colour theme and font. The selected palette tints the page background, panels, borders, navigation, buttons, charts, decorative effects and focus states; financial status colours remain distinct for clarity. Preferences are stored in the signed-in user's Firestore workspace document and are restored on their next sign-in. The included Readex Pro typeface is listed on [1001 Fonts](https://www.1001fonts.com/readex-pro-font.html) and is licensed under the SIL Open Font License. Other font choices use installed/system font stacks.

## Security notes

- Never commit service-account keys, private credentials or Admin SDK secrets to this repository.
- Keep Firestore rules owner-scoped; do not allow unauthenticated reads or writes.
- Test with two separate accounts to verify that one account cannot read or overwrite another account's workspace.
- Before deploying major schema changes, export a JSON backup and test the change with a non-production account.

## License

MIT
