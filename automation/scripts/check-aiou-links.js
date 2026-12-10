#!/usr/bin/env node
'use strict';

/**
 * Fetches every official AIOU link in lms/aiou-links.js server-side and records
 * whether the page is still reachable.
 *
 * Why a script instead of an in-page fetch: aiou.edu.pk sends no CORS headers,
 * so a static LMS page cannot read those responses from a student's browser.
 * This script runs in Node (or a scheduled workflow), where CORS does not apply,
 * and writes lms/aiou-links-status.json. The dashboard only reads that file.
 *
 * Usage:
 *   node automation/scripts/check-aiou-links.js            # check, exit 1 on a broken link
 *   node automation/scripts/check-aiou-links.js --write     # check and refresh the status file
 *   node automation/scripts/check-aiou-links.js --json      # machine-readable summary on stdout
 */

const fs = require('node:fs');
const path = require('node:path');
const http = require('node:http');
const https = require('node:https');

const REPO_ROOT = path.resolve(__dirname, '..', '..');
const LINKS = require(path.join(REPO_ROOT, 'lms', 'aiou-links.js'));
const STATUS_FILE = path.join(REPO_ROOT, 'lms', 'aiou-links-status.json');
const USER_AGENT = 'AIOU-Coaching-LMS-link-check/1.0 (+https://aioucoaching.blogspot.com/)';
const TIMEOUT_MS = 20000;
const MAX_REDIRECTS = 4;

// A broken certificate chain is a real problem for students, but it is not the
// same as a dead page: browsers may still load it behind a warning, and the
// chain can differ per machine. These are recorded and reported separately.
const TLS_CODES = new Set([
  'UNABLE_TO_VERIFY_LEAF_SIGNATURE',
  'UNABLE_TO_GET_ISSUER_CERT_LOCALLY',
  'SELF_SIGNED_CERT_IN_CHAIN',
  'DEPTH_ZERO_SELF_SIGNED_CERT',
  'CERT_HAS_EXPIRED',
  'CERT_NOT_YET_VALID'
]);

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

function requestOnce(url) {
  return new Promise((resolve) => {
    let target;
    try {
      target = new URL(url);
    } catch {
      return resolve({ error: 'invalid-url' });
    }
    if (target.protocol !== 'http:' && target.protocol !== 'https:') {
      return resolve({ error: 'unsupported-protocol' });
    }
    const lib = target.protocol === 'https:' ? https : http;
    const request = lib.request(
      {
        protocol: target.protocol,
        hostname: target.hostname,
        port: target.port || undefined,
        path: target.pathname + target.search,
        method: 'GET',
        headers: {
          'User-Agent': USER_AGENT,
          Accept: 'text/html,application/pdf;q=0.9,*/*;q=0.8',
          Range: 'bytes=0-2047'
        },
        timeout: TIMEOUT_MS
      },
      (response) => {
        const status = response.statusCode || 0;
        const location = response.headers.location || null;
        response.destroy();
        resolve({ status, location });
      }
    );
    request.on('error', (error) => resolve({ error: error.code || error.message }));
    request.on('timeout', () => {
      request.destroy();
      resolve({ error: 'timeout' });
    });
    request.end();
  });
}

async function follow(url) {
  let current = url;
  for (let hop = 0; hop <= MAX_REDIRECTS; hop += 1) {
    const result = await requestOnce(current);
    if (result.error) return { error: result.error, url: current };
    if (result.status >= 300 && result.status < 400 && result.location) {
      current = new URL(result.location, current).href;
      continue;
    }
    return { status: result.status, url: current };
  }
  return { error: 'too-many-redirects', url: current };
}

async function check(link) {
  const result = await follow(link.url);
  const checkedAt = new Date().toISOString();
  if (result.error && TLS_CODES.has(result.error)) {
    return { id: link.id, state: 'warn', note: result.error, checkedAt, url: link.url };
  }
  if (result.error) {
    return { id: link.id, state: 'broken', note: result.error, checkedAt, url: link.url };
  }
  const ok = result.status >= 200 && result.status < 400;
  return {
    id: link.id,
    state: ok ? 'ok' : 'broken',
    httpStatus: result.status,
    checkedAt,
    url: link.url,
    finalUrl: result.url === link.url ? undefined : result.url
  };
}

async function main() {
  const write = process.argv.includes('--write');
  const asJson = process.argv.includes('--json');

  const results = [];
  for (const link of LINKS.links) {
    const result = await check(link);
    results.push(result);
    if (!asJson) {
      const state = result.state === 'ok' ? 'OK  ' : result.state === 'warn' ? 'WARN' : 'DOWN';
      const extra = result.httpStatus ? 'HTTP ' + result.httpStatus : result.note || '';
      console.log(state + ' ' + result.id + ' — ' + link.url + (extra ? ' (' + extra + ')' : ''));
    }
    await sleep(400);
  }

  const status = {
    schemaVersion: 1,
    checkedAt: new Date().toISOString(),
    checker: 'automation/scripts/check-aiou-links.js',
    links: {}
  };
  for (const result of results) {
    const entry = { state: result.state, checkedAt: result.checkedAt };
    if (result.httpStatus) entry.httpStatus = result.httpStatus;
    if (result.note) entry.note = result.note;
    if (result.finalUrl) entry.finalUrl = result.finalUrl;
    status.links[result.id] = entry;
  }

  if (write) {
    const previous = fs.existsSync(STATUS_FILE) ? fs.readFileSync(STATUS_FILE, 'utf8') : '';
    const next = JSON.stringify(status, null, 2) + '\n';
    if (previous !== next) {
      fs.writeFileSync(STATUS_FILE, next);
      if (!asJson) console.log('\nWrote ' + path.relative(REPO_ROOT, STATUS_FILE));
    } else if (!asJson) {
      console.log('\nStatus file unchanged.');
    }
  }

  const broken = results.filter((result) => result.state === 'broken');
  const warned = results.filter((result) => result.state === 'warn');
  if (asJson) {
    process.stdout.write(JSON.stringify({ checked: results.length, broken: broken.length, warned: warned.length, status }, null, 2) + '\n');
  } else {
    console.log(
      '\n' + results.length + ' link(s) checked: ' +
      (results.length - broken.length - warned.length) + ' OK, ' + warned.length + ' warning(s), ' + broken.length + ' broken.'
    );
    if (warned.length) {
      console.log('Certificate warnings (page may still open behind a browser warning): ' + warned.map((r) => r.id).join(', '));
    }
  }
  if (broken.length) process.exitCode = 1;
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
