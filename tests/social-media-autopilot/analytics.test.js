"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { normalizeMetrics } = require("../../automation/social-media/analytics");
test("keeps unavailable metrics null instead of converting them to zero", () => {
  const result = normalizeMetrics({ impressions: 100, likes: 10, comments: 2, shares: null, saves: 1 });
  assert.equal(result.videoViews, null); assert.equal(result.shares, null); assert.equal(result.engagementRate, null);
});
test("calculates engagement rate only when all required metrics exist", () => {
  const result = normalizeMetrics({ impressions: 100, likes: 10, comments: 2, shares: 3, saves: 5 });
  assert.equal(result.engagementRate, 20);
});
test("rejects negative or invalid numeric metrics as unavailable", () => {
  const result = normalizeMetrics({ impressions: -1, likes: "unknown" });
  assert.equal(result.impressions, null); assert.equal(result.likes, null); assert.equal(result.engagementRate, null);
});
