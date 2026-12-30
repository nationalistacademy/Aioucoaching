"use strict";
const crypto = require("node:crypto");
const SUPPORTED_PLATFORMS = new Set(["facebook", "tiktok", "pinterest", "gbp"]);
function evaluatePublishRequest(request, environment = {}) {
  const errors = [];
  if (!request || typeof request !== "object") return { allowed: false, errors: ["Publish request is missing or invalid."] };
  const platform = String(request.platform || "").toLowerCase();
  if (!SUPPORTED_PLATFORMS.has(platform)) errors.push("Platform is not enabled in this release.");
  if (environment.SOCIAL_AUTOPILOT_PUBLISHING_ENABLED !== "true") errors.push("Publishing is disabled by the global safety switch.");
  if (request.brandIdentityVerified !== true) errors.push("The Metricool brand identity has not been verified.");
  if (request.accountConnected !== true) errors.push("The target platform account is not confirmed as connected.");
  if (request.humanApproved !== true) errors.push("Human approval is required.");
  if (request.verificationStatus !== "verified") errors.push("The content does not have verified source status.");
  if (request.containsPersonalData !== false) errors.push("An explicit privacy check confirming no personal data is required.");
  if (typeof request.idempotencyKey !== "string" || !request.idempotencyKey.trim()) errors.push("A stable idempotency key is required.");
  if (typeof request.publicationDate !== "string" || !/T.*(?:Z|[+-]\d{2}:\d{2})$/.test(request.publicationDate) || Number.isNaN(Date.parse(request.publicationDate))) errors.push("A valid publication date with timezone is required.");
  return { allowed: errors.length === 0, errors };
}
function createIdempotencyKey({ platform, contentId, publicationDate }) {
  if (![platform, contentId, publicationDate].every(value => typeof value === "string" && value.trim())) throw new TypeError("platform, contentId and publicationDate are required.");
  return crypto.createHash("sha256").update([platform.toLowerCase(), contentId, publicationDate].join("|")).digest("hex");
}
module.exports = { SUPPORTED_PLATFORMS, evaluatePublishRequest, createIdempotencyKey };
