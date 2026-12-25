/* Copy to config.js and fill values from Firebase Console > Project settings > Web app.
 * Firebase web config is client-visible; never put service-account credentials here.
 * This file is a template only and does not initialize Firebase.
 *
 * Local emulator test only: set useEmulator: true and use the demo values below.
 * Never set useEmulator in the deployed config.
 *   apiKey: "demo-key", authDomain: "demo-aiou.firebaseapp.com", projectId: "demo-aiou",
 *   appId: "1:1:web:demo", storageBucket: "demo-aiou.appspot.com", useEmulator: true
 */
self.AIOU_FIREBASE_CONFIG = Object.freeze({
  apiKey: "",
  authDomain: "",
  projectId: "",
  storageBucket: "",
  messagingSenderId: "",
  appId: "",
  vapidKey: "",
  useEmulator: false,
  emulatorHost: "127.0.0.1",
  authEmulatorPort: 9099,
  firestoreEmulatorPort: 8080,
  storageEmulatorPort: 9199
});
