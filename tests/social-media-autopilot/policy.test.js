"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { isOfficialAIOUUrl, evaluateResearchItem } = require("../../automation/social-media/policy");
test("accepts HTTPS official AIOU hosts only", () => {
  assert.equal(isOfficialAIOUUrl("https://www.aiou.edu.pk/examination"), true);
  assert.equal(isOfficialAIOUUrl("https://enrollment.aiou.edu.pk/"), true);
  assert.equal(isOfficialAIOUUrl("http://aiou.edu.pk/"), false);
  assert.equal(isOfficialAIOUUrl("https://aiou.edu.pk.example.com/"), false);
  assert.equal(isOfficialAIOUUrl("https://example.com/aiou.edu.pk"), false);
});
test("community-only research remains unverified", () => {
  const result = evaluateResearchItem({ title: "Student community lead", sources: [{ type: "community", url: "https://example.com/post", checkedAt: "2026-12-30" }] }, { today: "2026-12-31" });
  assert.equal(result.status, "unverified"); assert.equal(result.publishable, false);
});
test("dated official source can verify a non-conflicting item", () => {
  const result = evaluateResearchItem({ title: "Official examination notice", sources: [{ type: "official", url: "https://www.aiou.edu.pk/examination", checkedAt: "2026-12-30" }] }, { today: "2026-12-31" });
  assert.equal(result.status, "verified"); assert.equal(result.publishable, true);
});
test("community-labelled and malformed-date sources cannot verify", () => {
  const mislabeled = evaluateResearchItem({ sources: [{ type: "community", url: "https://www.aiou.edu.pk/examination", checkedAt: "2026-12-30" }] }, { today: "2026-12-31" });
  assert.equal(mislabeled.status, "unverified");
  const malformed = evaluateResearchItem({ sources: [{ type: "official", url: "https://www.aiou.edu.pk/", checkedAt: "2026-02-31" }] }, { today: "2026-12-31" });
  assert.equal(malformed.status, "unverified");
});
test("conflicts and expired notices fail closed", () => {
  assert.equal(evaluateResearchItem({ conflict: true }, { today: "2026-12-31" }).status, "needs_follow_up");
  assert.equal(evaluateResearchItem({ expiresOn: "2026-12-30", sources: [] }, { today: "2026-12-31" }).status, "rejected");
});
