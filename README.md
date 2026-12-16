# Daymark

Daymark is a responsive calendar app built with React, TypeScript, and Vite. Its calendar remains the home screen, with appointments, rich-text notes, day tiles, pinned and favorite days, cross-content search, file organization, and account settings.

## Run locally

```bash
npm install
npm run dev
```

## Connect Firebase

1. Register a Firebase web app in your existing Firebase project.
2. Copy `.env.example` to `.env.local` and fill in the web app values from Firebase Console.
3. Enable Email/Password in Authentication and create a Firestore database and Storage bucket.
4. Select your Firebase project with the Firebase CLI and run `firebase deploy --only firestore:rules,storage` to deploy the included rules.
5. Add the same six `VITE_FIREBASE_*` values as repository Actions variables (Settings → Secrets and variables → Actions → Variables) so GitHub Pages builds with Firebase enabled.
6. Restart the local Vite server after changing `.env.local`.

The app stays in clearly labeled local-demo mode until Firebase is configured and a user signs in. Signed-in data is scoped to the user's UID. Review the current Firebase plan and billing requirements for Storage before enabling uploads; plan availability and quotas can change.

## Web platform notes

File uploads support image/PDF selection and request the device camera where the browser supports it. Native document edge detection and the Google ML Kit Document Scanner API require an Android app and are not included in this web project. Sharing uses the browser Web Share API when supported, with a browser fallback.

## Validate

```bash
npm run build
npm run lint
```
