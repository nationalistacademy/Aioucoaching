import test from "node:test";
import assert from "node:assert/strict";
import {calculateMarks,calculateGpa,buildStudyPlan,buildAssignmentPlan} from "../src/matric-to-master-utils.js";

test("marks estimate validates bounds and calculates percentage bands",()=>{
  assert.deepEqual(calculateMarks("100","75"),{percentage:75,grade:"A"});
  assert.equal(calculateMarks("0","0"),null);
  assert.equal(calculateMarks("100","101"),null);\n  assert.equal(calculateMarks("100",""),null);
  assert.equal(calculateMarks("100","0").grade,"F");
});
test("weighted GPA uses credit hours and rejects invalid values",()=>{
  assert.equal(calculateGpa([{point:4,credit:3},{point:2,credit:1}]),3.5);
  assert.equal(calculateGpa([{point:4,credit:0}]),null);
  assert.equal(calculateGpa([{point:4.1,credit:3}]),null);\n  assert.equal(calculateGpa([{point:"",credit:3}]),null);
  assert.equal(calculateGpa([]),null);
});
test("study plan creates bounded one-hour subject blocks",()=>{
  assert.deepEqual(buildStudyPlan(3,"English, Urdu").map(x=>x.subject),["English","Urdu","English"]);
  assert.equal(buildStudyPlan(17,"English"),null);
  assert.equal(buildStudyPlan(2," , "),null);
});
test("assignment plan estimates daily target and validates inputs",()=>{
  assert.deepEqual(buildAssignmentPlan(7,1500),{days:7,target:1500,daily:215});
  assert.equal(buildAssignmentPlan(0,1500),null);
  assert.equal(buildAssignmentPlan(7,0),null);
});
test("component uses React text rendering and does not inject user text as HTML",async()=>{
  const fs=await import("node:fs/promises");
  const source=await fs.readFile(new URL("../src/MatricToMaster.jsx",import.meta.url),"utf8");
  assert.match(source,/\{item\.subject\}/);
  assert.match(source,/\{step\}/);
  assert.doesNotMatch(source,/dangerouslySetInnerHTML|\.innerHTML/);
});
