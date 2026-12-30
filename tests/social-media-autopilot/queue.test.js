"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs/promises");
const os = require("node:os");
const path = require("node:path");
const { FileQueueStore, PersistentSocialQueue } = require("../../automation/social-media/queue");

async function fixture(t, options = {}) {
  const dir = await fs.mkdtemp(path.join(os.tmpdir(), "aiou-social-queue-"));
  t.after(() => fs.rm(dir, { recursive: true, force: true }));
  let now = Date.parse("2027-01-01T00:00:00.000Z");
  const clock = () => now;
  const store = new FileQueueStore(path.join(dir, "queue.json"));
  const queue = new PersistentSocialQueue({ store, clock, baseRetryMs: 1000, maxRetryMs: 4000, ...options });
  return { queue, store, advance: ms => { now += ms; } };
}
const job = (idempotencyKey = "post-1") => ({ platform: "facebook", idempotencyKey, scheduledAt: "2027-01-01T00:00:00.000Z", payload: { contentId: "draft-1" } });

test("queue persists jobs across new queue instances and deduplicates idempotency keys", async t => {
  const f = await fixture(t);
  assert.equal((await f.queue.enqueue(job())).duplicate, false);
  const second = new PersistentSocialQueue({ store: f.store, clock: () => Date.parse("2027-01-01T00:00:00.000Z") });
  assert.equal((await second.enqueue(job())).duplicate, true);
  assert.equal((await second.list()).length, 1);
});
test("emergency pause persists and blocks due-job claims", async t => {
  const f = await fixture(t); await f.queue.enqueue(job()); await f.queue.emergencyPause("Owner requested stop");
  assert.equal((await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true })).length, 0);
  assert.equal((await f.queue.getControlState()).paused, true);
  await assert.rejects(f.queue.resume(), /explicit authorization/);
});
test("claims are blocked until all live-publishing identity gates are true", async t => {
  const f = await fixture(t); await f.queue.enqueue(job()); await f.queue.resume({ explicitlyAuthorized: true });
  assert.equal((await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: false, accountConnected: true })).length, 0);
  assert.equal((await f.queue.claimDue({ publishingEnabled: false, brandIdentityVerified: true, accountConnected: true })).length, 0);
  const claimed = await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true });
  assert.equal(claimed.length, 1); assert.equal(claimed[0].attempts, 1);
});
test("failure schedules bounded exponential retries and then stops", async t => {
  const f = await fixture(t, { maxAttempts: 2 }); await f.queue.enqueue(job()); await f.queue.resume({ explicitlyAuthorized: true });
  let [claimed] = await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true });
  let failed = await f.queue.markFailure(claimed.id, "temporary error");
  assert.equal(failed.status, "queued"); assert.equal(Date.parse(failed.nextAttemptAt), Date.parse("2027-01-01T00:00:01.000Z"));
  assert.equal((await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true })).length, 0);
  f.advance(1000); [claimed] = await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true });
  failed = await f.queue.markFailure(claimed.id, "still failing"); assert.equal(failed.status, "failed");
  assert.equal((await f.queue.manualRetry(claimed.id)).attempts, 0);
});
test("successful processing becomes terminal and cannot be retried", async t => {
  const f = await fixture(t); await f.queue.enqueue(job()); await f.queue.resume({ explicitlyAuthorized: true });
  const [claimed] = await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true });
  assert.equal((await f.queue.markPublished(claimed.id)).status, "published");
  await assert.rejects(f.queue.manualRetry(claimed.id), /failed or cancelled/);
});
test("invalid queue input is rejected", async t => {
  const f = await fixture(t);
  await assert.rejects(f.queue.enqueue({ ...job(), idempotencyKey: "" }), /idempotencyKey/);
  await assert.rejects(f.queue.enqueue({ ...job(), scheduledAt: "tomorrow" }), /scheduledAt/);
});
test("expired processing leases recover jobs after a worker restart", async t => {
  const f = await fixture(t, { leaseMs: 1000 });
  await f.queue.enqueue(job());
  await f.queue.resume({ explicitlyAuthorized: true });
  const [first] = await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true });
  assert.equal(first.attempts, 1);
  f.advance(1000);
  const [recovered] = await f.queue.claimDue({ publishingEnabled: true, brandIdentityVerified: true, accountConnected: true });
  assert.equal(recovered.id, first.id);
  assert.equal(recovered.attempts, 2);
  assert.equal(recovered.status, "processing");
});
