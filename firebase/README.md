# AIOU Coaching Firebase (non-LMS PWA)

This folder adds Firebase Web SDK scaffolding for the public study-tools companion app. It does not redesign, cache, or authorize any LMS route.

## Included
- `config.example.js`: empty template; copy to `config.js` and fill from Firebase Console.
- `client.js`: modular SDK helpers for email/password Auth, profile creation, profile picture upload, password reset, notification reads, real-time notification listener, mark-as-read, private uploads, and FCM token registration.
- `index.html`: responsive account, upload and notifications starter UI.
- `messaging-sw.js`: background notification worker, separate from the root PWA worker.
- Root `firestore.rules` and `storage.rules`: deny-by-default starter rules.
- Root `firebase.json` and `functions/index.js`: Cloud Function sender restricted to a trusted `admin: true` custom claim.

## Sign-in methods (Firebase project `aioucoaching`)

The app uses project `aioucoaching` and Web App ID `1:974474959349:web:b61f429c04b9cb332e28bc`.

- **Email/password**: sign up, sign in, password reset.
- **Google**: `Continue with Google` uses a popup and creates the `users/{uid}` profile on first sign-in.
- **Phone**: enter the number in full international form (for example `+923001234567`). Firebase sends an SMS code. An invisible reCAPTCHA runs on the page. The profile stores `phoneNumber` instead of `email`.

Setup steps (one time, in Firebase Console for project `aioucoaching`):

1. Authentication > Sign-in method: enable **Email/Password**, **Google** and **Phone**.
2. For Phone, add a test phone number if you want to test without real SMS.
3. Authentication > Settings > Authorized domains: keep `localhost` and add the production host of this page (domain only, no `https://` and no port).
4. `firebase.json` has an `auth` block for Email/Password and Google. After login, apply it with `firebase deploy --only auth --project aioucoaching`. The CLI cannot enable Phone; do that in the Console.
5. Redeploy the Firestore rules so profiles for phone users are allowed: `firebase deploy --only firestore:rules --project aioucoaching`.

Web config: copy `config.example.js` to `config.js` (ignored by Git) and fill these values from Firebase Console > Project settings > Your apps > Web app:

```js
projectId: "aioucoaching",
appId: "1:974474959349:web:b61f429c04b9cb332e28bc",
authDomain: "aioucoaching.firebaseapp.com",
apiKey: "<Web API key from the same Console page>",
storageBucket: "<Storage bucket shown on the same page>",
```

The API key is public client config, not a secret. Still, do not commit `config.js`. Phone sign-in does not work on `file://`; serve the page over HTTP or HTTPS.

## Configure
1. Register the actual web app and authorized production origin(s) in Firebase Console.
2. Copy `config.example.js` to `config.js`; fill actual web app values and the FCM VAPID public key. The local config is ignored by Git.
3. Enable Email/Password, Google and Phone in Authentication (see the section above), create Firestore and Storage, and review/deploy the root security rules.
4. Install Functions dependencies with `npm --prefix functions install`, then deploy after selecting the correct project: `firebase deploy --only firestore:rules,storage,functions`.
5. Grant the `admin: true` custom claim only through a trusted Admin SDK environment after verifying the operator identity. Never set it from a browser or user profile.
6. Test in a non-production Firebase project: two users, cross-user read denial, unauthorized writes, upload restrictions, token ownership, and admin-only sender denial for non-admin users.
7. Add App Check where practical and review the rules before production.

## Emulator rules tests

The emulator ports are set in the root `firebase.json` (Auth 9099, Firestore 8080, Storage 9199, UI 4000). Use a demo project ID so nothing reaches the live project.

1. Install the Firebase CLI and Java, then start the emulators from the repository root:

   ```bash
   firebase emulators:start --only auth,firestore,storage --project demo-aiou
   ```

2. In a second terminal, run the rule checks:

   ```bash
   npm run test:firebase-rules
   ```

3. The script signs up two test users in the Auth emulator and checks Firestore and Storage rules through the local REST endpoints. It prints PASS/FAIL for each case. It stops with exit code 2 when the emulators are not running. It never touches a live project and needs no Firebase config or API key.

## Test the page (sign up, sign in, profile form) with the emulators

1. Start the emulators from the repository root (needs Firebase CLI and Java 25+):

   ```bash
   firebase emulators:start --only auth,firestore,storage --project demo-aiou
   ```

2. Create `firebase/config.js` (ignored by Git) with demo values and the emulator switch:

   ```js
   self.AIOU_FIREBASE_CONFIG = Object.freeze({
     apiKey: "demo-key",
     authDomain: "demo-aiou.firebaseapp.com",
     projectId: "demo-aiou",
     storageBucket: "demo-aiou.appspot.com",
     messagingSenderId: "1",
     appId: "1:1:web:demo",
     vapidKey: "",
     useEmulator: true
   });
   ```

   Keep `useEmulator: false` (or remove it) in the real config. The page connects to Auth 9099, Firestore 8080 and Storage 9199 on `127.0.0.1`.

3. Serve the `firebase/` folder over HTTP, for example `npx serve firebase` or the VS Code Live Server extension. Open `index.html` from that server, not with `file://`. Sign up with any fake email and a password of 6+ characters, then edit display name and photo URL and click **Save profile**.

4. Check the result in the Emulator Suite UI at http://127.0.0.1:4000: the Auth tab shows the user, and the Firestore tab shows `users/<uid>` with `displayName`, `photoURL`, `createdAt` and `updatedAt`. The Storage tab is empty unless you upload a file.

The script does not test admin custom-claim rules (those need the Admin SDK) or the push sender. Review the emulator UI at http://127.0.0.1:4000 for extra checks.

## Security boundaries
- Admin rules require a trusted custom claim (`admin: true`) set server-side with the Admin SDK. Never trust a client-editable role.
- Push tokens are registered by the signed-in user's client. The callable `sendUserNotification` function targets one user per call and requires a trusted `admin: true` custom claim. Never put server credentials in browser code.
- Uploads are limited to 10 MB and an allow-list. The profile picture is fixed at `users/{uid}/profile_pic.png`, PNG only, under 5 MB. MIME checks are not malware scanning.
- Firebase Storage download URLs are bearer links; keep them private.
- These rules intentionally exclude LMS data, enrollment, quizzes, scores and staff/student authorization. Do not point LMS pages at this module without separate security design and tests.
- Never commit service-account JSON, private keys or Cloudflare API tokens.

## Notification sender behavior

The callable function writes an in-app notification under the target user's own notification collection and sends FCM to that user's registered browser tokens. It validates input lengths and rejects absolute/external URLs. Invalid/stale registration tokens are removed. This starter intentionally sends to one UID per call; bulk campaigns need separate authorization, rate limits, audit logging and consent handling.
