"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { SupabaseSocialQueue } = require("../../automation/social-media/supabase-queue");

function fakeClient() {
  const calls = [];
  return {
    calls,
    rpc: async (name, args) => { calls.push({ name, args }); return { data: { ok: true }, error: null }; }
  };
}

test("enqueue maps fields to server-side RPC and normalizes scheduled time", async () => {
  const client = fakeClient();
  const queue = new SupabaseSocialQueue(client);
  await queue.enqueue({ platform: "Facebook", idempotencyKey: "stable-1", scheduledAt: "2027-01-01T05:00:00+05:00", payload: { draftId: "draft-1" } });
  assert.equal(client.calls[0].name, "social_autopilot_enqueue");
  assert.equal(client.calls[0].args.p_platform, "facebook");
  assert.equal(client.calls[0].args.p_scheduled_at, "2027-01-01T00:00:00.000Z");
});

test("claimDue sends only a batch size; database owns all safety gates", async () => {
  const client = fakeClient();
  const queue = new SupabaseSocialQueue(client);
  await queue.claimDue({ limit: 7 });
  assert.deepEqual(client.calls[0], { name: "social_autopilot_claim_due", args: { p_limit: 7 } });
  assert.equal("publishingEnabled" in client.calls[0].args, false);
  assert.equal("brandIdentityVerified" in client.calls[0].args, false);
});

test("emergency pause and authorized resume call dedicated RPCs", async () => {
  const client = fakeClient();
  const queue = new SupabaseSocialQueue(client);
  await queue.emergencyPause("Stop all posts");
  assert.equal(client.calls[0].name, "social_autopilot_emergency_pause");
  await assert.rejects(queue.resume(), /explicit authorization/);
  await queue.resume({ explicitlyAuthorized: true });
  assert.equal(client.calls[1].name, "social_autopilot_resume");
});

test("RPC errors are surfaced and never treated as success", async () => {
  const client = { rpc: async () => ({ data: null, error: { message: "permission denied", code: "42501" } }) };
  const queue = new SupabaseSocialQueue(client);
  await assert.rejects(queue.getControlState(), error => error.message.includes("permission denied") && error.code === "42501");
});

test("invalid jobs and limits are rejected before calling Supabase", async () => {
  const client = fakeClient();
  const queue = new SupabaseSocialQueue(client);
  await assert.rejects(queue.enqueue({ idempotencyKey: "", scheduledAt: "no-date", payload: {} }), /idempotencyKey/);
  await assert.rejects(queue.claimDue({ limit: 1000 }), /limit/);
  assert.equal(client.calls.length, 0);
});

test("completion and failure operations require the fencing token returned by claim", async () => {
  const client = fakeClient();
  const queue = new SupabaseSocialQueue(client);
  await assert.rejects(queue.markPublished("job-id"), /lease token/);
  await assert.rejects(queue.markFailure("job-id", "timeout"), /lease token/);
  await queue.markPublished("job-id", "claim-token");
  assert.deepEqual(client.calls[0], {
    name: "social_autopilot_mark_published",
    args: { p_job_id: "job-id", p_lease_token: "claim-token" }
  });
});
