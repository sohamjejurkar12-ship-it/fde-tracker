
# FDE Mastery Tracker

A personal progress tracker for a 24-month Forward Deployed Engineer and AI agent learning roadmap. It installs like an app on laptop and phone, works offline and syncs between devices.

## Features

- **Daily logger** with a focus timer and one-click templates
- **Planner** for upcoming work
- **Session history** of everything you log
- **Roadmap** in four phases, plus skill tracking
- **Analytics** on hours, streaks and progress
- **Settings** for start date, daily target, goal hours and theme
- **Backups**: JSON export and import, plus CSV export
- **Sync** across devices with Google sign-in

## Tech stack

React, TypeScript, Vite, Firebase (Authentication, Firestore, Hosting) and a service worker for offline use.

## Run locally

```bash
npx pnpm@10.18.0 install
npx pnpm@10.18.0 dev
```

Signing in during development uses your real data.

## Test

```bash
npx pnpm@10.18.0 check
npx pnpm@10.18.0 exec vitest run client
```

## Deploy

```bash
npx pnpm@10.18.0 build:app
npx -y firebase-tools deploy --only hosting,firestore:rules
```

Before deploying, make sure `hosting.public` in `firebase.json` is set to `dist/public`.

## Use your own Firebase project

1. Enable Google sign-in and create a Firestore database.
2. Replace the config in `client/src/lib/useCloudSync.ts`.
3. Change the project ID in `.firebaserc`.

## Data and privacy

Data is stored in your browser and, once you sign in, in your Firestore database. The rules in `firestore.rules` let each user read and write only their own record. Synced data is limited to 1 MB per user.
