/*
 * AIOU Coaching Firebase client module (non-LMS PWA).
 * Requires firebase/config.js to be copied from config.example.js and filled
 * with the real Firebase Web App settings. Never authorize admin actions here.
 */
const SDK = "https://www.gstatic.com/firebasejs/12.5.0";
const config = window.AIOU_FIREBASE_CONFIG || {};
const required = ["apiKey", "authDomain", "projectId", "appId"];
const missing = required.filter((key) => !config[key]);
let sdkPromise;

async function sdk() {
  if (missing.length) {
    throw new Error("Firebase is not configured. Copy firebase/config.example.js to firebase/config.js and enter the real Web App config.");
  }
  if (!sdkPromise) {
    sdkPromise = Promise.all([
      import(SDK + "/firebase-app.js"),
      import(SDK + "/firebase-auth.js"),
      import(SDK + "/firebase-firestore.js"),
      import(SDK + "/firebase-storage.js"),
      import(SDK + "/firebase-messaging.js"),
      import(SDK + "/firebase-functions.js")
    ]).then(([appApi, authApi, firestore, storage, messaging, functionsApi]) => {
      const app = appApi.getApps().length ? appApi.getApp() : appApi.initializeApp(config);
      const auth = authApi.getAuth(app);
      const db = firestore.getFirestore(app);
      const bucket = storage.getStorage(app);
      if (config.useEmulator) {
        // Local testing only. Never set useEmulator in the deployed config.
        const host = config.emulatorHost || "127.0.0.1";
        authApi.connectAuthEmulator(auth, "http://" + host + ":" + (config.authEmulatorPort || 9099), { disableWarnings: true });
        firestore.connectFirestoreEmulator(db, host, config.firestoreEmulatorPort || 8080);
        storage.connectStorageEmulator(bucket, host, config.storageEmulatorPort || 9199);
      }
      return { app, authApi, auth, firestore, storage, messaging, functionsApi };
    });
  }
  return sdkPromise;
}

const AUTH_ERRORS = {
  "invalid-credential": "Email or password is not correct.",
  "wrong-password": "Email or password is not correct.",
  "user-not-found": "Email or password is not correct.",
  "invalid-email": "Enter a valid email address.",
  "missing-email": "Enter your email address.",
  "missing-password": "Enter your password.",
  "weak-password": "Use a password with at least 6 characters.",
  "email-already-in-use": "This email already has an account. Sign in instead.",
  "user-disabled": "This account is disabled. Contact the site admin.",
  "too-many-requests": "Too many attempts. Wait a few minutes and try again.",
  "network-request-failed": "Network problem. Check your connection and try again.",
  "operation-not-allowed": "This sign-in method is not enabled in the Firebase Console.",
  "requires-recent-login": "Sign in again before you do this.",
  "popup-closed-by-user": "Google sign-in was closed before it finished. Try again.",
  "popup-blocked": "The browser blocked the Google sign-in popup. Allow popups for this site and try again.",
  "cancelled-popup-request": "Only one sign-in popup can be open. Close it and try again.",
  "account-exists-with-different-credential": "This email already uses another sign-in method. Sign in with that method first.",
  "unauthorized-domain": "This website domain is not authorized in the Firebase Console. Add it under Authentication > Settings > Authorized domains.",
  "invalid-phone-number": "Enter a valid phone number with country code, for example +923001234567.",
  "missing-phone-number": "Enter your phone number.",
  "invalid-verification-code": "The SMS code is not correct.",
  "missing-verification-code": "Enter the SMS code.",
  "code-expired": "This SMS code expired. Send a new code.",
  "captcha-check-failed": "The reCAPTCHA check failed. Reload the page and try again.",
  "quota-exceeded": "The SMS limit is reached. Wait and try again later.",
  "credential-already-in-use": "This sign-in is already linked to another account."
};
export function friendlyAuthError(error) {
  const code = error && error.code ? String(error.code).replace(/^auth\//, "") : "";
  if (AUTH_ERRORS[code]) {
    const friendly = new Error(AUTH_ERRORS[code]);
    friendly.code = error.code;
    return friendly;
  }
  return error;
}

export async function getCurrentUser() {
  const s = await sdk();
  return new Promise((resolve, reject) => {
    let stop = () => {};
    stop = s.authApi.onAuthStateChanged(s.auth, (user) => { stop(); resolve(user); }, (error) => { stop(); reject(error); });
  });
}

export async function subscribeAuth(callback) {
  const s = await sdk();
  return s.authApi.onAuthStateChanged(s.auth, callback, (error) => {
    console.error("Firebase auth state error", error);
  });
}

export async function signUp(email, password, displayName) {
  const s = await sdk();
  let credential;
  try {
    credential = await s.authApi.createUserWithEmailAndPassword(s.auth, email.trim(), password);
  } catch (error) {
    throw friendlyAuthError(error);
  }
  const name = displayName?.trim() || "";
  if (name) await s.authApi.updateProfile(credential.user, { displayName: name });
  const db = s.firestore.getFirestore(s.app);
  let profileError = null;
  try {
    await s.firestore.setDoc(s.firestore.doc(db, "users", credential.user.uid), {
      displayName: name, email: credential.user.email || email.trim(),
      createdAt: s.firestore.serverTimestamp(), updatedAt: s.firestore.serverTimestamp()
    }, { merge: false });
  } catch (error) {
    // The Auth account exists already. Return it with the error so the page can
    // tell the user instead of pretending sign-up failed completely.
    profileError = error;
  }
  return { user: credential.user, profileError };
}
export async function signIn(email, password) {
  const s = await sdk();
  try {
    return (await s.authApi.signInWithEmailAndPassword(s.auth, email.trim(), password)).user;
  } catch (error) {
    throw friendlyAuthError(error);
  }
}
export async function signOut() {
  const s = await sdk();
  return s.authApi.signOut(s.auth);
}
export async function sendPasswordReset(email) {
  const s = await sdk();
  try {
    return await s.authApi.sendPasswordResetEmail(s.auth, email.trim());
  } catch (error) {
    throw friendlyAuthError(error);
  }
}
// Google and phone sign-in create the users/{uid} document when it is missing.
// The Firestore rules allow only these fields, and they must match the token.
async function ensureUserProfile(user) {
  const s = await sdk();
  const db = s.firestore.getFirestore(s.app);
  const ref = s.firestore.doc(db, "users", user.uid);
  let profileError = null;
  try {
    const snap = await s.firestore.getDoc(ref);
    if (!snap.exists()) {
      const data = {
        displayName: user.displayName || "",
        createdAt: s.firestore.serverTimestamp(),
        updatedAt: s.firestore.serverTimestamp()
      };
      if (user.email) data.email = user.email;
      if (user.phoneNumber) data.phoneNumber = user.phoneNumber;
      if (user.photoURL) data.photoURL = user.photoURL;
      await s.firestore.setDoc(ref, data);
    }
  } catch (error) {
    profileError = error;
  }
  return { profileError };
}
export async function signInWithGoogle() {
  const s = await sdk();
  const provider = new s.authApi.GoogleAuthProvider();
  provider.setCustomParameters({ prompt: "select_account" });
  let result;
  try {
    result = await s.authApi.signInWithPopup(s.auth, provider);
  } catch (error) {
    throw friendlyAuthError(error);
  }
  const { profileError } = await ensureUserProfile(result.user);
  return { user: result.user, profileError };
}
let phoneVerifier = null;
let phoneConfirmation = null;
export function clearPhoneVerification() {
  phoneConfirmation = null;
  if (phoneVerifier) {
    try { phoneVerifier.clear(); } catch (_) {}
    phoneVerifier = null;
  }
}
export async function sendPhoneVerificationCode(phoneNumber, recaptchaContainerId = "recaptcha-container") {
  const s = await sdk();
  const number = String(phoneNumber || "").trim();
  if (!/^\+[1-9]\d{7,14}$/.test(number)) throw new Error(AUTH_ERRORS["invalid-phone-number"]);
  const container = document.getElementById(recaptchaContainerId);
  if (!container) throw new Error("The reCAPTCHA container was not found on the page.");
  clearPhoneVerification();
  try {
    phoneVerifier = new s.authApi.RecaptchaVerifier(s.auth, container, { size: "invisible" });
    phoneConfirmation = await s.authApi.signInWithPhoneNumber(s.auth, number, phoneVerifier);
    return true;
  } catch (error) {
    clearPhoneVerification();
    throw friendlyAuthError(error);
  }
}
export async function confirmPhoneVerificationCode(code) {
  const s = await sdk();
  const value = String(code || "").trim();
  if (!phoneConfirmation) throw new Error("Send the SMS code first.");
  if (!/^\d{6}$/.test(value)) throw new Error("Enter the 6-digit SMS code.");
  let result;
  try {
    result = await phoneConfirmation.confirm(value);
  } catch (error) {
    const name = error && error.code ? String(error.code).replace(/^auth\//, "") : "";
    if (name === "code-expired" || name === "too-many-requests") clearPhoneVerification();
    throw friendlyAuthError(error);
  }
  clearPhoneVerification();
  const { profileError } = await ensureUserProfile(result.user);
  return { user: result.user, profileError };
}
export async function readOwnProfile() {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  const snap = await s.firestore.getDoc(s.firestore.doc(s.firestore.getFirestore(s.app), "users", user.uid));
  return snap.exists() ? { id: snap.id, ...snap.data() } : null;
}
export async function updateOwnProfile({ displayName, photoURL }) {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  const data = { updatedAt: s.firestore.serverTimestamp() };
  if (displayName !== undefined) {
    const name = String(displayName).trim();
    if (name.length > 80) throw new Error("Display name must be 80 characters or less.");
    data.displayName = name;
  }
  if (photoURL !== undefined) {
    const url = String(photoURL).trim();
    if (url && !/^https?:\/\/[^\s]+$/i.test(url)) throw new Error("Photo URL must be a full http:// or https:// link without spaces.");
    if (url.length > 500) throw new Error("Photo URL must be 500 characters or less.");
    data.photoURL = url;
  }
  const db = s.firestore.getFirestore(s.app);
  try {
    await s.firestore.updateDoc(s.firestore.doc(db, "users", user.uid), data);
  } catch (error) {
    const code = error && error.code ? String(error.code).replace(/^firestore\//, "") : "";
    if (code === "not-found") throw new Error("Your profile record was not found, so it could not be saved. Sign out and sign up again, or ask the site admin to check your account.");
    if (code === "permission-denied") throw new Error("Firestore refused the profile update. Check that the Firestore rules are deployed and allow displayName, photoURL and updatedAt.");
    throw error;
  }
  try {
    await s.authApi.updateProfile(user, {
      displayName: data.displayName !== undefined ? data.displayName : (user.displayName || ""),
      photoURL: data.photoURL !== undefined ? (data.photoURL || null) : (user.photoURL || null)
    });
  } catch (_) {
    // The Firestore profile is saved. Auth display name/photo is a mirror only.
  }
  return {
    displayName: data.displayName !== undefined ? data.displayName : (user.displayName || ""),
    photoURL: data.photoURL !== undefined ? data.photoURL : (user.photoURL || "")
  };
}
function loadImageFile(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("Could not read this image. Choose a PNG, JPEG or WebP image.")); };
    img.src = url;
  });
}
export async function uploadOwnProfilePicture(file) {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  if (!(file instanceof Blob)) throw new Error("Choose an image file first.");
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type)) throw new Error("Profile picture must be a PNG, JPEG or WebP image.");
  if (file.size >= 10 * 1024 * 1024) throw new Error("Profile picture must be smaller than 10 MB.");
  const img = await loadImageFile(file);
  const width = img.naturalWidth || img.width, height = img.naturalHeight || img.height;
  if (!width || !height) throw new Error("Could not read this image size. Choose another image.");
  const scale = Math.min(1, 512 / Math.max(width, height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(width * scale));
  canvas.height = Math.max(1, Math.round(height * scale));
  const ctx = canvas.getContext("2d");
  if (!ctx) throw new Error("This browser cannot resize images.");
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
  const blob = await new Promise((resolve) => canvas.toBlob(resolve, "image/png"));
  if (!blob) throw new Error("Could not convert the image to PNG. Try another image.");
  const path = "users/" + user.uid + "/profile_pic.png";
  const storageRef = s.storage.ref(s.storage.getStorage(s.app), path);
  try {
    await s.storage.uploadBytes(storageRef, blob, { contentType: "image/png" });
  } catch (error) {
    const code = error && error.code ? String(error.code).replace(/^storage\//, "") : "";
    if (code === "unauthorized") throw new Error("Storage refused the profile picture. Check that the Storage rules are deployed and allow users/{uid}/profile_pic.png.");
    throw error;
  }
  const photoURL = await s.storage.getDownloadURL(storageRef);
  // updateOwnProfile saves photoURL in Firestore and mirrors it to the Auth profile.
  const saved = await updateOwnProfile({ photoURL });
  return { photoURL: saved.photoURL, path, size: blob.size };
}
export async function listenToNotifications(uid, callback, onError = null) {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  if (uid !== user.uid) throw new Error("You can only listen to your own notifications.");
  const db = s.firestore.getFirestore(s.app);
  const q = s.firestore.query(s.firestore.collection(db, "users", user.uid, "notifications"), s.firestore.limit(50));
  return s.firestore.onSnapshot(q, (snapshot) => {
    const rows = snapshot.docs.map((item) => ({ id: item.id, ...item.data() }));
    rows.sort((a, b) => {
      const at = a.createdAt && typeof a.createdAt.toMillis === "function" ? a.createdAt.toMillis() : 0;
      const bt = b.createdAt && typeof b.createdAt.toMillis === "function" ? b.createdAt.toMillis() : 0;
      return bt - at;
    });
    callback(rows);
  }, (error) => {
    if (typeof onError === "function") onError(error);
    else console.error("Notification listener error", error);
  });
}
export async function markNotificationRead(uid, notificationId) {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  if (uid !== user.uid) throw new Error("You can only mark your own notifications as read.");
  if (!notificationId) throw new Error("Notification ID is missing.");
  const db = s.firestore.getFirestore(s.app);
  try {
    await s.firestore.updateDoc(s.firestore.doc(db, "users", user.uid, "notifications", String(notificationId)), {
      isRead: true, readAt: s.firestore.serverTimestamp()
    });
  } catch (error) {
    const code = error && error.code ? String(error.code).replace(/^firestore\//, "") : "";
    if (code === "permission-denied") throw new Error("Firestore refused this update. Check that the Firestore rules are deployed and allow isRead and readAt.");
    if (code === "not-found") throw new Error("This notification was not found. Refresh the list.");
    throw error;
  }
}
export async function listOwnNotifications(limitCount = 20) {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  const db = s.firestore.getFirestore(s.app);
  const q = s.firestore.query(s.firestore.collection(db, "users", user.uid, "notifications"),
    s.firestore.orderBy("createdAt", "desc"), s.firestore.limit(Math.max(1, Math.min(Number(limitCount) || 20, 50))));
  const result = await s.firestore.getDocs(q);
  return result.docs.map((item) => ({ id: item.id, ...item.data() }));
}
export async function uploadOwnFile(file, onProgress = () => {}) {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in first.");
  if (!(file instanceof File)) throw new Error("Choose a file to upload.");
  if (file.size >= 10 * 1024 * 1024) throw new Error("Maximum file size is 10 MB.");
  const allowed = /^(application\/(pdf|msword|vnd\.openxmlformats-officedocument\.(wordprocessingml\.document|spreadsheetml\.sheet|presentationml\.presentation))|image\/(png|jpeg|webp)|text\/plain)$/i;
  if (!allowed.test(file.type)) throw new Error("File type not allowed. Use PDF, Office document, PNG/JPEG/WebP, or plain text.");
  const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "_").slice(-100) || "upload";
  const path = "users/" + user.uid + "/uploads/" + crypto.randomUUID() + "-" + safeName;
  const storageRef = s.storage.ref(s.storage.getStorage(s.app), path);
  const task = s.storage.uploadBytesResumable(storageRef, file, { contentType: file.type });
  return new Promise((resolve, reject) => {
    task.on("state_changed",
      (snapshot) => onProgress(snapshot.bytesTransferred / Math.max(snapshot.totalBytes, 1)),
      reject,
      () => resolve({ path, name: file.name, size: file.size, contentType: file.type, ref: task.snapshot.ref })
    );
  });
}
export async function getOwnFileDownloadUrl(storageRef) {
  const s = await sdk();
  return s.storage.getDownloadURL(storageRef);
}
export async function enablePushNotifications() {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) throw new Error("Please sign in before enabling notifications.");
  if (!("serviceWorker" in navigator) || !("Notification" in window)) throw new Error("This browser does not support web push notifications.");
  if (!config.vapidKey) throw new Error("Add the Firebase Cloud Messaging Web Push certificate key as vapidKey in firebase/config.js.");
  const permission = await Notification.requestPermission();
  if (permission !== "granted") throw new Error("Notification permission was not granted.");
  const registration = await navigator.serviceWorker.register("./messaging-sw.js", { scope: "./" });
  const messaging = s.messaging.getMessaging(s.app);
  const token = await s.messaging.getToken(messaging, { vapidKey: config.vapidKey, serviceWorkerRegistration: registration });
  if (!token) throw new Error("Firebase did not return a push token.");
  const db = s.firestore.getFirestore(s.app);
  const tokenId = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(token)).then((bytes) =>
    Array.from(new Uint8Array(bytes), (b) => b.toString(16).padStart(2, "0")).join(""));
  await s.firestore.setDoc(s.firestore.doc(db, "users", user.uid, "pushTokens", tokenId), {
    token, platform: "web", updatedAt: s.firestore.serverTimestamp()
  }, { merge: true });
  return true;
}
export async function onForegroundMessage(callback) {
  const s = await sdk();
  return s.messaging.onMessage(s.messaging.getMessaging(s.app), callback);
}
export async function firebaseStatus() {
  if (missing.length) return { configured: false, missing };
  try { const s = await sdk(); return { configured: true, authenticated: !!s.auth.currentUser }; }
  catch (error) { return { configured: false, error: error.message }; }
}

export async function isTrustedAdmin() {
  const s = await sdk(), user = s.auth.currentUser;
  if (!user) return false;
  const result = await s.authApi.getIdTokenResult(user, true);
  return result.claims.admin === true;
}
export async function sendUserNotification(targetUid, title, body, url = "../") {
  const s = await sdk();
  const callable = s.functionsApi.httpsCallable(s.functionsApi.getFunctions(s.app), "sendUserNotification");
  return (await callable({ targetUid, title, body, url })).data;
}
