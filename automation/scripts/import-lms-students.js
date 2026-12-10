#!/usr/bin/env node
'use strict';

/**
 * Creates LMS accounts for the students in a roster export (the AIOU "Students
 * List" .xlsx sheet saved as CSV), using the Supabase Admin API.
 *
 * Why admin rather than the public sign-up endpoint: the project has email
 * confirmation enabled and no SMTP sender, so a self sign-up cannot confirm
 * itself and hits Supabase's per-hour email rate limit almost immediately. The
 * Admin API creates an already-confirmed user without sending mail.
 *
 * Required environment (never commit either value):
 *   SUPABASE_SERVICE_ROLE_KEY      project secret, server-side only
 *   LMS_STUDENT_EMAIL_DOMAIN       the domain the accounts log in with, e.g. students.example.com
 * Optional:
 *   SUPABASE_URL                   defaults to the canonical LMS project
 *
 * Usage:
 *   node automation/scripts/import-lms-students.js --file roster.csv --dry-run
 *   node automation/scripts/import-lms-students.js --file roster.csv --limit 5
 *   node automation/scripts/import-lms-students.js --file roster.csv
 *
 * The roster needs at least a roll number and a name. Column names are matched
 * case-insensitively and accept the export's header text ("RollNo", "Students
 * Name", "Courses", "Region"). Mobile numbers and addresses are ignored: the
 * LMS does not need them, so they are never uploaded.
 *
 * Generated passwords are written to a local CSV under artifacts/ (untracked,
 * git-ignored) for the owner to hand to each student. They are never printed to
 * the console.
 */

const fs = require('node:fs');
const path = require('node:path');
const crypto = require('node:crypto');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DEFAULT_URL = 'https://ktmeipbspavgvgecqzwg.supabase.co';
const OUTPUT_DIR = path.join(REPO_ROOT, 'artifacts');
const PAGE_SIZE = 1000;
const PAUSE_MS = 150;

const args = process.argv.slice(2);
const flag = (name) => args.includes('--' + name);
const value = (name) => {
  const index = args.indexOf('--' + name);
  return index !== -1 && args[index + 1] && !args[index + 1].startsWith('--') ? args[index + 1] : null;
};

const dryRun = flag('dry-run');
const file = value('file');
const limit = Number(value('limit') || 0);
const supabaseUrl = (process.env.SUPABASE_URL || DEFAULT_URL).replace(/\/+$/, '');
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY || '';
const emailDomain = (process.env.LMS_STUDENT_EMAIL_DOMAIN || '').trim().toLowerCase();

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function fail(message) {
  console.error('\n' + message + '\n');
  process.exit(1);
}

/** Minimal RFC 4180 CSV reader: quoted fields, escaped quotes, CRLF. */
function parseCsv(text) {
  const rows = [];
  let row = [];
  let field = '';
  let quoted = false;
  for (let index = 0; index < text.length; index += 1) {
    const char = text[index];
    if (quoted) {
      if (char === '"') {
        if (text[index + 1] === '"') {
          field += '"';
          index += 1;
        } else {
          quoted = false;
        }
      } else {
        field += char;
      }
      continue;
    }
    if (char === '"') {
      quoted = true;
    } else if (char === ',') {
      row.push(field);
      field = '';
    } else if (char === '\n' || char === '\r') {
      if (char === '\r' && text[index + 1] === '\n') index += 1;
      row.push(field);
      if (row.some((cell) => cell.trim() !== '')) rows.push(row);
      row = [];
      field = '';
    } else {
      field += char;
    }
  }
  row.push(field);
  if (row.some((cell) => cell.trim() !== '')) rows.push(row);
  return rows;
}

function normaliseHeader(text) {
  return String(text || '').toLowerCase().replace(/[^a-z]/g, '');
}

const HEADER_ALIASES = {
  roll: ['rollno', 'rollnumber', 'roll', 'registrationno', 'studentid'],
  name: ['studentsname', 'studentname', 'name', 'fullname'],
  course: ['courses', 'course', 'coursecode', 'programme', 'program'],
  region: ['region', 'campus', 'city']
};

function pickColumns(header) {
  const normalised = header.map(normaliseHeader);
  const index = {};
  Object.keys(HEADER_ALIASES).forEach((key) => {
    index[key] = normalised.findIndex((cell) => HEADER_ALIASES[key].includes(cell));
  });
  return index;
}

function cleanCell(cell) {
  return String(cell === undefined || cell === null ? '' : cell).replace(/\s+/g, ' ').trim();
}

function readRoster(csvPath) {
  if (!fs.existsSync(csvPath)) fail('Roster file not found: ' + csvPath);
  const rows = parseCsv(fs.readFileSync(csvPath, 'utf8'));
  if (rows.length < 2) fail('Roster file has no data rows: ' + csvPath);
  const columns = pickColumns(rows[0]);
  if (columns.roll === -1) fail('Roster has no roll-number column. Expected one of: ' + HEADER_ALIASES.roll.join(', '));
  if (columns.name === -1) fail('Roster has no name column. Expected one of: ' + HEADER_ALIASES.name.join(', '));

  const seen = new Set();
  const students = [];
  for (const row of rows.slice(1)) {
    const roll = cleanCell(row[columns.roll]).replace(/\s+/g, '');
    const name = cleanCell(row[columns.name]);
    if (!roll || !name) continue;
    if (seen.has(roll)) continue;
    seen.add(roll);
    students.push({
      roll,
      // Names in the export are "SURNAME,GIVEN NAME"; keep the export order but
      // make it readable in the LMS header.
      name: name.includes(',') ? name.split(',').map((part) => cleanCell(part)).filter(Boolean).reverse().join(' ') : name,
      rawName: name,
      course: columns.course === -1 ? '' : cleanCell(row[columns.course]),
      region: columns.region === -1 ? '' : cleanCell(row[columns.region])
    });
  }
  return students;
}

function emailFor(roll) {
  // Roll numbers are the stable identifier in every AIOU export; the local part
  // stays the roll number so staff can read it back from any screen.
  const local = roll.toLowerCase().replace(/[^a-z0-9._-]/g, '');
  return local + '@' + emailDomain;
}

function newPassword() {
  // 18 base64url characters (~108 bits) — long enough to survive a typo-free
  // hand-off via WhatsApp, short enough to retype.
  return crypto.randomBytes(14).toString('base64url');
}

async function api(pathAndQuery, options) {
  const response = await fetch(supabaseUrl + pathAndQuery, Object.assign({}, options, {
    headers: Object.assign({
      apikey: serviceKey,
      Authorization: 'Bearer ' + serviceKey,
      'Content-Type': 'application/json'
    }, (options && options.headers) || {})
  }));
  const text = await response.text();
  let body = null;
  try { body = text ? JSON.parse(text) : null; } catch { body = text; }
  return { ok: response.ok, status: response.status, body };
}

async function listExistingUsers() {
  const byEmail = new Map();
  for (let page = 1; page <= 50; page += 1) {
    const result = await api('/auth/v1/admin/users?per_page=' + PAGE_SIZE + '&page=' + page, { method: 'GET' });
    if (!result.ok) fail('Could not list existing auth users (HTTP ' + result.status + '): ' + JSON.stringify(result.body));
    const users = (result.body && result.body.users) || [];
    for (const user of users) {
      if (user.email) byEmail.set(user.email.toLowerCase(), user);
    }
    if (users.length < PAGE_SIZE) break;
  }
  return byEmail;
}

async function createUser(student, password) {
  for (let attempt = 1; attempt <= 3; attempt += 1) {
    const result = await api('/auth/v1/admin/users', {
      method: 'POST',
      body: JSON.stringify({
        email: student.email,
        password,
        email_confirm: true,
        user_metadata: {
          full_name: student.name,
          roll_no: student.roll,
          course_code: student.course || null,
          region: student.region || null,
          provisioned_by: 'automation/scripts/import-lms-students.js'
        }
      })
    });
    if (result.ok && result.body && result.body.id) return { ok: true, user: result.body };
    if (result.status === 429 && attempt < 3) {
      await sleep(2000 * attempt);
      continue;
    }
    return { ok: false, status: result.status, body: result.body };
  }
  return { ok: false, status: 429, body: 'rate limited' };
}

async function upsertProfile(userId, student) {
  const result = await api('/rest/v1/profiles?on_conflict=id', {
    method: 'POST',
    headers: { Prefer: 'resolution=merge-duplicates,return=minimal' },
    body: JSON.stringify({
      id: userId,
      full_name: student.name,
      student_id: student.roll
    })
  });
  return result.ok ? { ok: true } : { ok: false, status: result.status, body: result.body };
}

function writeCredentials(rows) {
  if (!rows.length) return null;
  fs.mkdirSync(OUTPUT_DIR, { recursive: true });
  const stamp = new Date().toISOString().slice(0, 10);
  const file = path.join(OUTPUT_DIR, 'lms-student-credentials-' + stamp + '.csv');
  const header = 'roll_no,full_name,email,temporary_password,region';
  const body = rows.map((row) => [
    row.roll, row.name, row.email, row.password, row.region || ''
  ].map((cell) => '"' + String(cell).replace(/"/g, '""') + '"').join(',')).join('\n');
  fs.writeFileSync(file, header + '\n' + body + '\n', { mode: 0o600 });
  return file;
}

async function main() {
  if (!file) fail('Pass the roster file: --file artifacts/lms-students-roster.csv');
  const students = readRoster(path.resolve(REPO_ROOT, file));
  const queue = limit > 0 ? students.slice(0, limit) : students;

  console.log('Roster: ' + students.length + ' unique student(s) in ' + path.relative(REPO_ROOT, path.resolve(REPO_ROOT, file)));
  if (limit > 0) console.log('Limiting this run to ' + queue.length + ' student(s) (--limit ' + limit + ').');

  if (!emailDomain) {
    fail(
      'Set LMS_STUDENT_EMAIL_DOMAIN to the domain these accounts log in with (for example students.example.com).\n' +
      'Supabase rejects sign-in identities on a domain that does not exist, so this value decides every student\'s email.'
    );
  }
  queue.forEach((student) => { student.email = emailFor(student.roll); });
  const bad = queue.filter((student) => !/^[^@\s]+@[^@\s]+\.[a-z]{2,}$/.test(student.email));
  if (bad.length) fail('These roll numbers do not produce a valid email: ' + bad.map((s) => s.roll).join(', '));

  if (dryRun) {
    console.log('\nDry run — nothing is created. First five logins that would be provisioned:');
    queue.slice(0, 5).forEach((student) => console.log('  ' + student.roll + '  ' + student.name + '  ' + student.email));
    console.log('\n' + queue.length + ' account(s) would be created or have their profile refreshed.');
    return;
  }

  if (!serviceKey) fail('Set SUPABASE_SERVICE_ROLE_KEY (server-side secret) before running the real import.');
  if (!/^sb_secret_|^eyJ/.test(serviceKey)) {
    console.warn('Warning: SUPABASE_SERVICE_ROLE_KEY does not look like a Supabase secret or service-role key.');
  }

  const existing = await listExistingUsers();
  console.log('Existing auth users: ' + existing.size);

  const created = [];
  const skipped = [];
  const failed = [];
  const credentials = [];

  for (let index = 0; index < queue.length; index += 1) {
    const student = queue[index];
    const known = existing.get(student.email.toLowerCase());

    if (known) {
      const profile = await upsertProfile(known.id, student);
      skipped.push(student.roll + (profile.ok ? ' (profile refreshed)' : ' (profile refresh failed)'));
      if (!profile.ok) failed.push({ roll: student.roll, reason: 'profile ' + profile.status });
      continue;
    }

    const password = newPassword();
    const result = await createUser(student, password);
    if (!result.ok) {
      failed.push({ roll: student.roll, reason: 'auth ' + result.status });
      console.error('FAILED ' + student.roll + ' — HTTP ' + result.status + ' ' + JSON.stringify(result.body).slice(0, 200));
      continue;
    }
    const profile = await upsertProfile(result.user.id, student);
    if (!profile.ok) failed.push({ roll: student.roll, reason: 'profile ' + profile.status });
    credentials.push({ roll: student.roll, name: student.name, email: student.email, password, region: student.region });
    created.push(student.roll);
    if ((index + 1) % 25 === 0) console.log('  … ' + (index + 1) + '/' + queue.length);
    await sleep(PAUSE_MS);
  }

  const credentialsFile = writeCredentials(credentials);
  console.log('\nCreated: ' + created.length + ' · already existed: ' + skipped.length + ' · failed: ' + failed.length);
  if (failed.length) failed.forEach((row) => console.log('  failed ' + row.roll + ': ' + row.reason));
  if (credentialsFile) {
    console.log('Temporary passwords written to ' + path.relative(REPO_ROOT, credentialsFile) + ' (untracked; hand each row to its student, then delete the file).');
  }
  if (failed.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
