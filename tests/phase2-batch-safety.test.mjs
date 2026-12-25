import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";

const config = readFileSync(new URL("../cms/supabase-config.js", import.meta.url), "utf8");
const cms = readFileSync(new URL("../cms/cms.js", import.meta.url), "utf8");

test("batch writes remain disabled by default", () => {
  assert.match(config, /AIOU_CMS_BATCH_WRITES_ENABLED\s*=\s*false/);
});

test("only trusted admin, principal, coordinator or super-admin role can manage batches", () => {
  assert.match(cms, /const hasCoachingBatchWriteRole=\(\)=>accessContext\?\.is_super_admin===true\|\|\['admin','principal','coordinator'\]/);
  assert.match(cms, /const canManageCoachingBatches=\(\)=>window\.AIOU_CMS_BATCH_WRITES_ENABLED===true&&hasCoachingBatchWriteRole\(\)/);
});

test("receptionist is read-only and never receives batch edit controls", () => {
  assert.match(cms, /canViewCoachingBatches=isAdmin\|\|\['admin','principal','coordinator','receptionist'\]/);
  assert.match(cms, /\(canWrite\?'<th>Action<\/th>':''\)/);
  assert.match(cms, /\(canWrite\?'<td><button[^']*data-batch-edit/);
});

test("batch save validates capacity and always restores submit state after failure", () => {
  assert.match(cms, /Number\.isSafeInteger\(capacity\).*capacity<1\|\|capacity>999/);
  assert.match(cms, /catch\(error\)\{\s*message\.textContent='Save failed:'/);
  assert.match(cms, /finally\{\s*submit\.disabled=false;/);
});
