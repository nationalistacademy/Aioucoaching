"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { evaluateContentDraft } = require("../../automation/social-media/content");
const validDraft = { platform: "facebook", text: "A short original study tip.", originalityConfirmed: true, requiresFactualVerification: false, humanApproved: true, containsPersonalData: false };
test("accepts a reviewed original evergreen draft", () => assert.equal(evaluateContentDraft(validDraft).approvedForReview, true));
test("blocks unverified factual claims and personal data", () => {
  assert.equal(evaluateContentDraft({ ...validDraft, requiresFactualVerification: true }).approvedForReview, false);
  assert.equal(evaluateContentDraft({ ...validDraft, containsPersonalData: true }).approvedForReview, false);
  const { containsPersonalData, ...unchecked } = validDraft;
  assert.equal(evaluateContentDraft(unchecked).approvedForReview, false);
});
test("blocks unsupported platforms and missing human approval", () => {
  assert.equal(evaluateContentDraft({ ...validDraft, platform: "youtube" }).approvedForReview, false);
  assert.equal(evaluateContentDraft({ ...validDraft, humanApproved: false }).approvedForReview, false);
});
test("enforces platform character limits", () => assert.equal(evaluateContentDraft({ ...validDraft, platform: "pinterest", text: "x".repeat(501) }).approvedForReview, false));
