"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluatePublishRequest, createIdempotencyKey } = require("../../automation/social-media/publishing");
const validRequest = { platform: "facebook", brandIdentityVerified: true, accountConnected: true, humanApproved: true, verificationStatus: "verified", containsPersonalData: false, idempotencyKey: "stable-key", publicationDate: "2027-01-01T09:00:00+05:00" };
test("global publishing switch defaults to blocked", () => {
  const result = evaluatePublishRequest(validRequest, {});
  assert.equal(result.allowed, false); assert.ok(result.errors.some(error => error.includes("global safety switch")));
});
test("blocks an unverified Metricool brand or disconnected account", () => {
  assert.equal(evaluatePublishRequest({ ...validRequest, brandIdentityVerified: false }, { SOCIAL_AUTOPILOT_PUBLISHING_ENABLED: "true" }).allowed, false);
  assert.equal(evaluatePublishRequest({ ...validRequest, accountConnected: false }, { SOCIAL_AUTOPILOT_PUBLISHING_ENABLED: "true" }).allowed, false);
});
test("blocks YouTube, student personal data and missing privacy review", () => {
  assert.equal(evaluatePublishRequest({ ...validRequest, platform: "youtube" }, { SOCIAL_AUTOPILOT_PUBLISHING_ENABLED: "true" }).allowed, false);
  assert.equal(evaluatePublishRequest({ ...validRequest, containsPersonalData: true }, { SOCIAL_AUTOPILOT_PUBLISHING_ENABLED: "true" }).allowed, false);
  const { containsPersonalData, ...unchecked } = validRequest;
  assert.equal(evaluatePublishRequest(unchecked, { SOCIAL_AUTOPILOT_PUBLISHING_ENABLED: "true" }).allowed, false);
});
test("requires a timezone on the scheduled publication date", () => {
  const result = evaluatePublishRequest({ ...validRequest, publicationDate: "2027-01-01" }, { SOCIAL_AUTOPILOT_PUBLISHING_ENABLED: "true" });
  assert.equal(result.allowed, false);
  assert.ok(result.errors.some(error => error.includes("timezone")));
});
test("idempotency key is stable for the same publication request", () => {
  const args = { platform: "facebook", contentId: "draft-1", publicationDate: "2027-01-01T09:00:00+05:00" };
  assert.equal(createIdempotencyKey(args), createIdempotencyKey(args));
  assert.throws(() => createIdempotencyKey({ platform: "facebook" }), TypeError);
});
