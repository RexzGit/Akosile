# FlipLedger

**FlipLedger** is a dark-themed luxury resale & inventory accounting web application built with vanilla HTML/CSS/JavaScript and Firebase (Authentication & Cloud Firestore).

## Features
- **Landing & Auth (`index.html`)**: Interactive hero showcase, live FX rate ticker (powered by Frankfurter API), and Firebase email/password authentication.
- **Operations Workspace (`workspace.html`)**:
  - Inventory & batch tracking with real-time profit, margin, and ROI calculations
  - Multi-currency conversion & live exchange rates
  - Sales ledger editing & deal profitability analysis
  - Monthly revenue target tracking & CSV exports
  - Cloud sync with Firebase Firestore + local fallback

## Project Structure
```text
flipledger/
├── index.html          # Landing page & authentication entry point
├── workspace.html      # Main inventory & financial workspace
├── .gitignore          # Standard ignore rules
├── LICENSE             # MIT License
└── README.md           # Project documentation
```

## Quick Start (Local Development)
Because FlipLedger uses ES modules (`type="module"`) and Firebase Auth, serve it over HTTP rather than opening `file://` directly:

```bash
# Using Python
python3 -m http.server 8000

# Or using Node.js (npx)
npx serve .
```
Then open `http://localhost:8000` in your browser.

## Deploying to GitHub Pages
1. Push this repository to GitHub (e.g. `username/flipledger`).
2. Go to **Settings → Pages** in your GitHub repository.
3. Under **Build and deployment**, select **Deploy from a branch**, choose `main` and `/ (root)`, and click **Save**.
4. **Important — Firebase Authorized Domains**: In your [Firebase Console](https://console.firebase.google.com/) under **Authentication → Settings → Authorized domains**, add `<your-username>.github.io` so sign-in and sign-up work on your live GitHub Pages URL.

## License
MIT
