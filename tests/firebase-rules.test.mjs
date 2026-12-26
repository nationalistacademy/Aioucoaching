/* Firebase emulator rules checks (no dependencies).
   Run the emulators first in another terminal:
     firebase emulators:start --only auth,firestore,storage --project demo-aiou
   Then run:
     npm run test:firebase-rules

   This script uses the Auth emulator to get real ID tokens and calls the
   Firestore and Storage emulator REST endpoints. It never touches a live
   Firebase project. Admin custom-claim rules are not tested here because
   setting claims needs the Admin SDK. */

const PROJECT = 'demo-aiou';
const AUTH = 'http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1';
const FIRESTORE = `http://127.0.0.1:8080/v1/projects/${PROJECT}/databases/(default)/documents`;
const STORAGE = `http://127.0.0.1:9199/v0/b/${PROJECT}.appspot.com/o`;

let passed = 0;
let failed = 0;
function check(name, ok, detail) {
  if (ok) {
    passed++;
    console.log(`PASS ${name}`);
  } else {
    failed++;
    console.log(`FAIL ${name}${detail ? ' :: ' + detail : ''}`);
  }
}

async function signUp(email) {
  const response = await fetch(`${AUTH}/accounts:signUp?key=fake-api-key`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email, password: 'Test-pass-1234', returnSecureToken: true })
  });
  if (!response.ok) throw new Error(`Auth emulator signUp failed for ${email}: HTTP ${response.status}`);
  const body = await response.json();
  return { uid: body.localId, token: body.idToken, email };
}

function fsHeaders(token) {
  const headers = { 'Content-Type': 'application/json' };
  if (token) headers.Authorization = `Bearer ${token}`;
  return headers;
}
async function fsGet(path, token) {
  return fetch(`${FIRESTORE}/${path}`, { headers: fsHeaders(token) });
}
async function fsCreate(collection, docId, fields, token) {
  return fetch(`${FIRESTORE}/${collection}?documentId=${encodeURIComponent(docId)}`, {
    method: 'POST',
    headers: fsHeaders(token),
    body: JSON.stringify({ fields })
  });
}
async function fsPatch(path, fields, mask, token) {
  const params = mask.map((field) => `updateMask.fieldPaths=${encodeURIComponent(field)}`).join('&');
  return fetch(`${FIRESTORE}/${path}?${params}`, {
    method: 'PATCH',
    headers: fsHeaders(token),
    body: JSON.stringify({ fields })
  });
}

async function upload(name, token, contentType, body) {
  return fetch(`${STORAGE}?uploadType=media&name=${encodeURIComponent(name)}`, {
    method: 'POST',
    headers: {
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      'Content-Type': contentType
    },
    body
  });
}
async function download(name, token) {
  return fetch(`${STORAGE}/${encodeURIComponent(name)}?alt=media`, {
    headers: token ? { Authorization: `Bearer ${token}` } : {}
  });
}

async function main() {
  // Fail fast with a clear message when emulators are not running.
  try {
    const probe = await fetch(`${AUTH}/accounts:lookup?key=fake-api-key`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({})
    });
    if (probe.status >= 500) throw new Error('Auth emulator returned HTTP ' + probe.status);
  } catch (error) {
    console.error('Emulators are not reachable on ports 9099/8080/9199.');
    console.error('Start them first: firebase emulators:start --only auth,firestore,storage --project ' + PROJECT);
    console.error('Details: ' + error.message);
    process.exit(2);
  }

  const seed = Date.now();
  const userA = await signUp(`student-a-${seed}@test.local`);
  const userB = await signUp(`student-b-${seed}@test.local`);
  const now = { timestampValue: new Date().toISOString() };

  // ---------- Firestore: announcements ----------
  const announcementId = `rule-test-${seed}`;
  const seedAnnouncement = await fsCreate('announcements', announcementId, {
    title: { stringValue: 'Rule test announcement' }
  }, 'owner');
  check('owner seeds a public announcement', seedAnnouncement.ok, `HTTP ${seedAnnouncement.status}`);

  const publicRead = await fsGet(`announcements/${announcementId}`, userA.token);
  check('signed-in user can read a public announcement', publicRead.status === 200, `HTTP ${publicRead.status}`);
  const anonRead = await fsGet(`announcements/${announcementId}`, '');
  check('anonymous client can read a public announcement', anonRead.status === 200, `HTTP ${anonRead.status}`);

  const clientWrite = await fsCreate('announcements', `client-write-${seed}`, {
    title: { stringValue: 'Should not be allowed' }
  }, userA.token);
  check('non-admin cannot create an announcement', !clientWrite.ok, `HTTP ${clientWrite.status}`);

  // ---------- Firestore: users and own data ----------
  const createOwn = await fsCreate('users', userA.uid, {
    displayName: { stringValue: 'Student A' },
    email: { stringValue: userA.email },
    createdAt: now,
    updatedAt: now
  }, userA.token);
  check('user can create their own profile with allowed fields', createOwn.ok, `HTTP ${createOwn.status}`);

  const createWrongEmail = await fsCreate('users', `wrong-email-${seed}`, {
    displayName: { stringValue: 'Mismatch' },
    email: { stringValue: 'other@example.com' },
    createdAt: now,
    updatedAt: now
  }, userA.token);
  check('user cannot create a profile with a different email than their token', !createWrongEmail.ok, `HTTP ${createWrongEmail.status}`);

  const createPhoneOnEmailUser = await fsCreate('users', `phone-mismatch-${seed}`, {
    displayName: { stringValue: 'Mismatch' },
    email: { stringValue: userB.email },
    phoneNumber: { stringValue: '+923001234567' },
    createdAt: now,
    updatedAt: now
  }, userB.token);
  check('email user cannot claim a phone number that is not in the token', !createPhoneOnEmailUser.ok, `HTTP ${createPhoneOnEmailUser.status}`);

  const readOwn = await fsGet(`users/${userA.uid}`, userA.token);
  check('user can read their own profile', readOwn.status === 200, `HTTP ${readOwn.status}`);

  const readOther = await fsGet(`users/${userA.uid}`, userB.token);
  check('student B cannot read student A profile', readOther.status === 403, `HTTP ${readOther.status}`);

  const updateOwn = await fsPatch(`users/${userA.uid}`, {
    displayName: { stringValue: 'Student A Updated' }
  }, ['displayName'], userA.token);
  check('user can update displayName on their own profile', updateOwn.ok, `HTTP ${updateOwn.status}`);

  const forbiddenField = await fsPatch(`users/${userA.uid}`, {
    role: { stringValue: 'admin' }
  }, ['role'], userA.token);
  check('user cannot add an unknown field such as role', forbiddenField.status === 403, `HTTP ${forbiddenField.status}`);

  const writeOther = await fsPatch(`users/${userA.uid}`, {
    displayName: { stringValue: 'Hijacked' }
  }, ['displayName'], userB.token);
  check('student B cannot update student A profile', writeOther.status === 403, `HTTP ${writeOther.status}`);

  // ---------- Firestore: private data and notifications ----------
  const privateOwn = await fsCreate('users/' + userA.uid + '/private', `note-${seed}`, {
    text: { stringValue: 'Private note' }
  }, userA.token);
  check('user can write their own private data', privateOwn.ok, `HTTP ${privateOwn.status}`);

  const privateOther = await fsGet(`users/${userA.uid}/private/note-${seed}`, userB.token);
  check('student B cannot read student A private data', privateOther.status === 403, `HTTP ${privateOther.status}`);

  const seedNotification = await fsCreate(`users/${userA.uid}/notifications`, `n-${seed}`, {
    title: { stringValue: 'Welcome' },
    isRead: { booleanValue: false }
  }, 'owner');
  check('owner seeds a notification', seedNotification.ok, `HTTP ${seedNotification.status}`);

  const clientNotification = await fsCreate(`users/${userA.uid}/notifications`, `client-${seed}`, {
    title: { stringValue: 'Forged' }
  }, userA.token);
  check('client cannot create its own notification', !clientNotification.ok, `HTTP ${clientNotification.status}`);

  const markRead = await fsPatch(`users/${userA.uid}/notifications/n-${seed}`, {
    readAt: now,
    isRead: { booleanValue: true }
  }, ['readAt', 'isRead'], userA.token);
  check('user can mark their notification read', markRead.ok, `HTTP ${markRead.status}`);

  const rewriteNotification = await fsPatch(`users/${userA.uid}/notifications/n-${seed}`, {
    title: { stringValue: 'Changed body' }
  }, ['title'], userA.token);
  check('user cannot rewrite notification content', rewriteNotification.status === 403, `HTTP ${rewriteNotification.status}`);

  // ---------- Firestore: unknown collections ----------
  const unknownRead = await fsGet(`secretCollection/${seed}`, userA.token);
  check('unknown collection read is denied', unknownRead.status === 403, `HTTP ${unknownRead.status}`);
  const unknownWrite = await fsCreate('secretCollection', `doc-${seed}`, {
    value: { stringValue: 'nope' }
  }, userA.token);
  check('unknown collection write is denied', unknownWrite.status === 403, `HTTP ${unknownWrite.status}`);

  // ---------- Storage ----------
  const okUpload = await upload(`users/${userA.uid}/uploads/note.pdf`, userA.token, 'application/pdf', Buffer.from('%PDF-1.4 test'));
  check('owner can upload an allowed PDF inside their folder', okUpload.ok, `HTTP ${okUpload.status}`);

  const badType = await upload(`users/${userA.uid}/uploads/run.exe`, userA.token, 'application/x-msdownload', Buffer.from('MZ'));
  check('owner cannot upload a disallowed file type', badType.status === 403, `HTTP ${badType.status}`);

  const tooBig = await upload(`users/${userA.uid}/uploads/big.txt`, userA.token, 'text/plain', Buffer.alloc(10 * 1024 * 1024 + 1, 65));
  check('owner cannot upload a file over 10 MB', tooBig.status === 403, `HTTP ${tooBig.status}`);

  const anonUpload = await upload(`users/${userA.uid}/uploads/anon.txt`, '', 'text/plain', Buffer.from('anon'));
  check('anonymous upload is denied', anonUpload.status === 403, `HTTP ${anonUpload.status}`);

  await upload(`users/${userB.uid}/uploads/b.pdf`, userB.token, 'application/pdf', Buffer.from('%PDF-1.4 b'));
  const crossRead = await download(`users/${userB.uid}/uploads/b.pdf`, userA.token);
  check('student A cannot read student B upload', crossRead.status === 403, `HTTP ${crossRead.status}`);

  const ownRead = await download(`users/${userA.uid}/uploads/note.pdf`, userA.token);
  check('owner can read their own upload', ownRead.status === 200, `HTTP ${ownRead.status}`);

  const profilePic = await upload(`users/${userA.uid}/profile_pic.png`, userA.token, 'image/png', Buffer.from('png'));
  check('owner can upload a profile picture', profilePic.ok, `HTTP ${profilePic.status}`);

  const profilePicWrongType = await upload(`users/${userA.uid}/profile_pic.png`, userA.token, 'image/jpeg', Buffer.from('jpg'));
  check('profile picture path rejects non-PNG content', profilePicWrongType.status === 403, `HTTP ${profilePicWrongType.status}`);

  const profilePicOther = await upload(`users/${userA.uid}/profile_pic.png`, userB.token, 'image/png', Buffer.from('png'));
  check('student B cannot upload student A profile picture', profilePicOther.status === 403, `HTTP ${profilePicOther.status}`);

  const profilePicRead = await download(`users/${userA.uid}/profile_pic.png`, userA.token);
  check('owner can read their profile picture', profilePicRead.status === 200, `HTTP ${profilePicRead.status}`);

  console.log(`\n${passed} passed, ${failed} failed`);
  console.log('Not covered here: admin custom-claim rules (needs the Admin SDK) and push sending.');
  process.exit(failed ? 1 : 0);
}

main().catch((error) => {
  console.error('Rule test crashed: ' + error.message);
  process.exit(1);
});
