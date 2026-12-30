"use strict";

/**
 * Server-only adapter for the AIOU Coaching Supabase queue RPCs.
 * Construct with a Supabase client created using a server-side secret/service-role key.
 * Never import this module into browser code and never expose that key to a client.
 */
class SupabaseSocialQueue {
  constructor(client) {
    if (!client || typeof client.rpc !== "function") throw new TypeError("A Supabase server client with rpc() is required.");
    this.client = client;
  }

  async call(name, args = {}) {
    const { data, error } = await this.client.rpc(name, args);
    if (error) {
      const wrapped = new Error(`Supabase queue operation ${name} failed: ${error.message || "unknown error"}`);
      wrapped.code = error.code;
      throw wrapped;
    }
    return data;
  }

  async enqueue(job) {
    if (!job || typeof job !== "object") throw new TypeError("A queue job is required.");
    if (typeof job.idempotencyKey !== "string" || !job.idempotencyKey.trim()) throw new TypeError("A stable idempotencyKey is required.");
    if (typeof job.scheduledAt !== "string" || Number.isNaN(Date.parse(job.scheduledAt))) throw new TypeError("A valid scheduledAt is required.");
    if (!job.payload || typeof job.payload !== "object" || Array.isArray(job.payload)) throw new TypeError("A JSON object payload is required.");
    return this.call("social_autopilot_enqueue", {
      p_platform: String(job.platform || "").toLowerCase(),
      p_idempotency_key: job.idempotencyKey,
      p_scheduled_at: new Date(job.scheduledAt).toISOString(),
      p_payload: job.payload
    });
  }

  async claimDue({ limit = 10 } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new TypeError("limit must be between 1 and 100.");
    // Publishing, identity and pause gates are checked atomically inside PostgreSQL.
    return this.call("social_autopilot_claim_due", { p_limit: limit });
  }

  async markPublished(id, leaseToken) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("A job id is required.");
    if (typeof leaseToken !== "string" || !leaseToken.trim()) throw new TypeError("A claim lease token is required.");
    return this.call("social_autopilot_mark_published", { p_job_id: id, p_lease_token: leaseToken });
  }

  async markFailure(id, error, leaseToken) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("A job id is required.");
    if (typeof leaseToken !== "string" || !leaseToken.trim()) throw new TypeError("A claim lease token is required.");
    return this.call("social_autopilot_mark_failure", {
      p_job_id: id,
      p_lease_token: leaseToken,
      p_error: String(error && error.message ? error.message : error || "Unknown publishing error").slice(0, 1000)
    });
  }

  async manualRetry(id) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("A job id is required.");
    return this.call("social_autopilot_manual_retry", { p_job_id: id });
  }

  async cancel(id) {
    if (typeof id !== "string" || !id.trim()) throw new TypeError("A job id is required.");
    return this.call("social_autopilot_cancel", { p_job_id: id });
  }

  async emergencyPause(reason = "Emergency pause enabled") {
    return this.call("social_autopilot_emergency_pause", { p_reason: String(reason).slice(0, 300) });
  }

  async resume({ explicitlyAuthorized = false } = {}) {
    if (explicitlyAuthorized !== true) throw new Error("Resume requires explicit authorization.");
    return this.call("social_autopilot_resume", { p_explicitly_authorized: true });
  }

  async getControlState() {
    return this.call("social_autopilot_get_control_state");
  }

  async list({ status = null, limit = 100 } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 500) throw new TypeError("limit must be between 1 and 500.");
    return this.call("social_autopilot_list", { p_status: status, p_limit: limit });
  }
}

module.exports = { SupabaseSocialQueue };
