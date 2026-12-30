import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const tutor=read("../src/TutorWorkspace.jsx");
const app=read("../src/App.jsx");
const css=read("../src/tutor-workspace.css");

test("tutor discovery workspace is reachable at /tutor",()=>{
 assert.ok(app.includes('path="/tutor"'));
 assert.ok(app.includes("TutorWorkspace"));
});

test("tutor preview only presents source-observed authoring capabilities",()=>{
 for(const text of ["Create a learning course","Create a practice quiz","set_quiz_question_key","lms/admin.html"]) assert.ok(tutor.includes(text));
});

test("unverified tutor permissions remain visibly gated",()=>{
 for(const text of ["Assigned learner roster","Tutor-to-course or tutor-to-batch","Permission and scope checklist","No staff account or database connected"]) assert.ok(tutor.includes(text));
});

test("tutor preview does not connect auth, database or mutation actions",()=>{
 assert.doesNotMatch(tutor,/createClient|signInWithPassword|localStorage|fetch\s*\(|\.insert\s*\(|\.update\s*\(|\.delete\s*\(|dangerouslySetInnerHTML/i);
});

test("tutor preview has responsive and reduced-motion styles",()=>{
 assert.ok(css.includes("@media(max-width:760px)"));
 assert.ok(css.includes("@media(prefers-reduced-motion:reduce)"));
});
