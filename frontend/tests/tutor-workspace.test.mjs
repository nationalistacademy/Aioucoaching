import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const tutor=read("../src/TutorWorkspace.jsx");
const app=read("../src/App.jsx");
const css=read("../src/tutor-workspace.css");

test("tutor discovery workspace is reachable at /tutor",()=>{
 assert.match(app,/path="\/tutor"/);
 assert.match(app,/TutorWorkspace/);
});

test("tutor preview only presents source-observed authoring capabilities",()=>{
 assert.match(tutor,/Create a learning course/);
 assert.match(tutor,/Create a practice quiz/);
 assert.match(tutor,/set_quiz_question_key/);
 assert.match(tutor,/lms\/admin\.html/);
});

test("unverified tutor permissions remain visibly gated",()=>{
 assert.match(tutor,/Assigned learner roster/);
 assert.match(tutor,/Tutor-to-course or tutor-to-batch/);
 assert.match(tutor,/Permission and scope checklist/);
 assert.match(tutor,/No staff account or database connected/);
});

test("tutor preview does not connect auth, database or mutation actions",()=>{
 assert.doesNotMatch(tutor,/@supabase\\/|createClient|signInWithPassword|localStorage|fetch\\(|\\.insert\\(|\\.update\\(|\\.delete\\(/i);
 assert.doesNotMatch(tutor,/dangerouslySetInnerHTML/);
});

test("tutor preview has responsive and reduced-motion styles",()=>{
 assert.match(css,/@media\(max-width:760px\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
