"use strict";

const fs = require("node:fs/promises");
const path = require("node:path");
const crypto = require("node:crypto");

const QUEUE_VERSION = 1;
const TERMINAL_STATES = new Set(["published", "failed", "cancelled"]);

function clone(value) { return JSON.parse(JSON.stringify(value)); }
function isoNow(clock) { return new Date(clock()).toISOString(); }
function validDate(value, field) {
  if (typeof value !== "string" || Number.isNaN(Date.parse(value))) throw new TypeError(`${field} must be a valid date string.`);
}

class FileQueueStore {
  constructor(filePath) {
    if (typeof filePath !== "string" || !filePath.trim()) throw new TypeError("A queue file path is required.");
    this.filePath = path.resolve(filePath);
  }
  async read() {
    try {
      const state = JSON.parse(await fs.readFile(this.filePath, "utf8"));
      if (!state || state.version !== QUEUE_VERSION || !Array.isArray(state.jobs) || typeof state.paused !== "boolean") {
        throw new Error("Queue store has an unsupported or invalid format.");
      }
      return state;
    } catch (error) {
      if (error.code === "ENOENT") return { version: QUEUE_VERSION, paused: true, pauseReason: "Initial safe default", updatedAt: null, jobs: [] };
      throw error;
    }
  }
  async write(state) {
    await fs.mkdir(path.dirname(this.filePath), { recursive: true });
    const tempPath = `${this.filePath}.${process.pid}.${crypto.randomUUID()}.tmp`;
    try {
      await fs.writeFile(tempPath, `${JSON.stringify(state, null, 2)}\n`, { encoding: "utf8", mode: 0o600, flag: "wx" });
      await fs.rename(tempPath, this.filePath);
    } catch (error) {
      await fs.rm(tempPath, { force: true }).catch(() => {});
      throw error;
    }
  }
}

class PersistentSocialQueue {
  constructor({ store, clock = () => Date.now(), maxAttempts = 3, baseRetryMs = 60_000, maxRetryMs = 60 * 60 * 1000, leaseMs = 5 * 60 * 1000 } = {}) {
    if (!store || typeof store.read !== "function" || typeof store.write !== "function") throw new TypeError("A read/write queue store is required.");
    if (!Number.isInteger(maxAttempts) || maxAttempts < 1) throw new TypeError("maxAttempts must be a positive integer.");
    this.store = store;
    this.clock = clock;
    this.maxAttempts = maxAttempts;
    this.baseRetryMs = baseRetryMs;
    this.maxRetryMs = maxRetryMs;
    if (!Number.isInteger(leaseMs) || leaseMs < 1) throw new TypeError("leaseMs must be a positive integer.");
    this.leaseMs = leaseMs;
    this.lock = Promise.resolve();
  }
  async transaction(mutator) {
    const run = this.lock.then(async () => {
      const state = await this.store.read();
      const result = await mutator(state);
      state.updatedAt = isoNow(this.clock);
      await this.store.write(state);
      return result === undefined ? undefined : clone(result);
    });
    this.lock = run.catch(() => {});
    return run;
  }
  async enqueue(job) {
    if (!job || typeof job !== "object") throw new TypeError("A queue job is required.");
    if (typeof job.idempotencyKey !== "string" || !job.idempotencyKey.trim()) throw new TypeError("A stable idempotencyKey is required.");
    validDate(job.scheduledAt, "scheduledAt");
    if (!job.payload || typeof job.payload !== "object") throw new TypeError("A job payload is required.");
    return this.transaction(state => {
      const existing = state.jobs.find(item => item.idempotencyKey === job.idempotencyKey);
      if (existing) return { job: existing, duplicate: true };
      const now = isoNow(this.clock);
      const created = {
        id: job.id || crypto.randomUUID(), idempotencyKey: job.idempotencyKey,
        platform: String(job.platform || "").toLowerCase(), scheduledAt: new Date(job.scheduledAt).toISOString(),
        payload: clone(job.payload), status: "queued", attempts: 0, maxAttempts: this.maxAttempts,
        nextAttemptAt: new Date(job.scheduledAt).toISOString(), lastError: null,
        createdAt: now, updatedAt: now, publishedAt: null
      };
      state.jobs.push(created);
      return { job: created, duplicate: false };
    });
  }
  async list({ status } = {}) {
    const state = await this.store.read();
    return clone(state.jobs.filter(job => !status || job.status === status));
  }
  async getControlState() {
    const state = await this.store.read();
    return { paused: state.paused, pauseReason: state.pauseReason || null, updatedAt: state.updatedAt || null };
  }
  async emergencyPause(reason = "Emergency pause enabled") {
    return this.transaction(state => {
      state.paused = true;
      state.pauseReason = String(reason).slice(0, 300);
      return { paused: true, pauseReason: state.pauseReason };
    });
  }
  async resume({ explicitlyAuthorized = false } = {}) {
    if (explicitlyAuthorized !== true) throw new Error("Resume requires explicit authorization.");
    return this.transaction(state => {
      state.paused = false;
      state.pauseReason = null;
      return { paused: false };
    });
  }
  async claimDue({ limit = 10, publishingEnabled = false, brandIdentityVerified = false, accountConnected = false, leaseMs = this.leaseMs } = {}) {
    if (!Number.isInteger(limit) || limit < 1 || limit > 100) throw new TypeError("limit must be between 1 and 100.");
    if (!Number.isInteger(leaseMs) || leaseMs < 1) throw new TypeError("leaseMs must be a positive integer.");
    return this.transaction(state => {
      if (state.paused || publishingEnabled !== true || brandIdentityVerified !== true || accountConnected !== true) return [];
      const now = this.clock();
      for (const job of state.jobs.filter(item => item.status === "processing" && item.leaseUntil && Date.parse(item.leaseUntil) <= now)) {
        job.leaseUntil = null;
        job.updatedAt = isoNow(this.clock);
        job.lastError = job.lastError || "Processing lease expired; job returned to queue.";
        if (job.attempts >= job.maxAttempts) job.status = "failed";
        else { job.status = "queued"; job.nextAttemptAt = isoNow(this.clock); }
      }
      const due = state.jobs.filter(job => job.status === "queued" && Date.parse(job.nextAttemptAt) <= now)
        .sort((a, b) => Date.parse(a.nextAttemptAt) - Date.parse(b.nextAttemptAt)).slice(0, limit);
      for (const job of due) { job.status = "processing"; job.attempts += 1; job.leaseUntil = new Date(now + leaseMs).toISOString(); job.updatedAt = isoNow(this.clock); }
      return due;
    });
  }
  async markPublished(id) {
    return this.transaction(state => {
      const job = state.jobs.find(item => item.id === id);
      if (!job || job.status !== "processing") throw new Error("Only a processing job can be marked published.");
      job.status = "published"; job.publishedAt = isoNow(this.clock); job.updatedAt = job.publishedAt; job.lastError = null; job.leaseUntil = null;
      return job;
    });
  }
  async markFailure(id, error) {
    return this.transaction(state => {
      const job = state.jobs.find(item => item.id === id);
      if (!job || job.status !== "processing") throw new Error("Only a processing job can be failed.");
      job.lastError = String(error && error.message ? error.message : error || "Unknown publishing error").slice(0, 1000);
      job.leaseUntil = null;
      job.updatedAt = isoNow(this.clock);
      if (job.attempts >= job.maxAttempts) job.status = "failed";
      else {
        const delay = Math.min(this.baseRetryMs * (2 ** Math.max(0, job.attempts - 1)), this.maxRetryMs);
        job.status = "queued";
        job.nextAttemptAt = new Date(this.clock() + delay).toISOString();
      }
      return job;
    });
  }
  async manualRetry(id) {
    return this.transaction(state => {
      const job = state.jobs.find(item => item.id === id);
      if (!job || !["failed", "cancelled"].includes(job.status)) throw new Error("Only failed or cancelled jobs can be manually retried.");
      job.status = "queued"; job.attempts = 0; job.nextAttemptAt = isoNow(this.clock); job.leaseUntil = null;
      job.lastError = null; job.updatedAt = isoNow(this.clock);
      return job;
    });
  }
  async cancel(id) {
    return this.transaction(state => {
      const job = state.jobs.find(item => item.id === id);
      if (!job || TERMINAL_STATES.has(job.status) || job.status === "processing") throw new Error("This job cannot be cancelled in its current state.");
      job.status = "cancelled"; job.updatedAt = isoNow(this.clock); return job;
    });
  }
}

module.exports = { FileQueueStore, PersistentSocialQueue };
