import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const model = JSON.parse(readFileSync(new URL("../data/portal-access-model.json", import.meta.url), "utf8"));
const roles = new Map(model.roles.map((role) => [role.id, role]));
const privileged = new Set(["manage_portal_configuration", "manage_role_assignments", "review_audit_events", "manage_all_content", "manage_security_policy"]);

test("registry is a proposal and uses the least-privileged learner signup default", () => {
  assert.equal(model.status, "proposal");
  assert.equal(model.principles.signupDefaultRole, "learner");
  assert.deepEqual(model.principles.selfServiceAssignableRoles, ["learner"]);
});

test("canonical role identifiers are unique and every role has capabilities", () => {
  assert.equal(roles.size, model.roles.length);
  for (const role of model.roles) {
    assert.match(role.id, /^[a-z][a-z0-9_]+$/);
    assert.ok(role.label.length > 0);
    assert.ok(Array.isArray(role.capabilities) && role.capabilities.length > 0);
  }
});

test("learner cannot receive staff or security-administration capabilities", () => {
  const learner = roles.get("learner");
  assert.ok(learner);
  for (const capability of learner.capabilities) {
    assert.equal(privileged.has(capability), false, capability);
  }
  assert.equal(model.principles.roleSource.includes("client"), false);
});

test("legacy role mappings remain explicitly non-automatic", () => {
  assert.equal(model.legacyRoleMapping.status, "manual_review_required");
  assert.ok(model.legacyRoleMapping.notes.some((note) => note.includes("documentation only")));
  assert.equal(model.legacyRoleMapping.cmsRoles.accountant, null);
  assert.equal(model.legacyRoleMapping.cmsRoles.staff, null);
});

test("Portal and LMS remain separate Supabase projects", () => {
  assert.equal(model.dataBoundaries.portalProject.projectRef, "rumigitmputjpemgwpza");
  assert.equal(model.dataBoundaries.lmsProject.projectRef, "tjfqkawhojobdartjoki");
  assert.notEqual(model.dataBoundaries.portalProject.projectRef, model.dataBoundaries.lmsProject.projectRef);
  assert.ok(model.dataBoundaries.prohibited.includes("pointing the LMS browser client at the Portal project"));
});

test("catalogue cannot be marked verified without provenance fields", () => {
  assert.equal(model.catalogueVerification.defaultState, "unverified");
  assert.deepEqual(
    [...model.catalogueVerification.verifiedRequires].sort(),
    ["checked_at", "issuer", "reviewer_id", "source_url"].sort()
  );
  assert.equal(model.catalogueVerification.allowedStates.includes("verified"), true);
});
