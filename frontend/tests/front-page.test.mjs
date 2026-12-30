import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const component=read("../src/FrontPage.jsx");
const css=read("../src/front-page.css");
const app=read("../src/App.jsx");
const study=read("../src/StudyApp.jsx");
const catalog=read("../src/data/studyCatalog.js");

test("AIOU Front Page Generator is connected to its direct React route and Study App",()=>{
 assert.ok(app.includes('path="/study/front-page" element={<StudyApp initialViewOverride="front-page"/>}'));
 assert.ok(catalog.includes('href:"/study/front-page"'));
 assert.ok(study.includes('"front-page":"front-page"'));
 assert.ok(study.includes("<FrontPageWorkspace/>"));
 assert.ok(study.includes('"front-page"'));
});

test("front page keeps the legacy assignment fields and four assignment choices",()=>{
 for(const field of ["courseName","courseCode","assignmentNo","studentName","rollNo","semester"])assert.ok(component.includes(field),field);
 assert.ok(component.includes("[1,2,3,4]"));
 assert.ok(component.includes("Live Preview")||component.includes("LIVE PREVIEW"));
 assert.ok(component.includes("Course Code:"));
 assert.ok(component.includes("SUBMITTED TO: ALLAMA IQBAL OPEN UNIVERSITY"));
});

test("front page export escapes user text and remains browser-local",()=>{
 assert.ok(component.includes("replace(/[&<>"));
 assert.ok(component.includes("Download editable HTML"));
 assert.ok(component.includes("window.print()"));
 assert.ok(!component.includes("fetch("));
 assert.ok(!component.includes("localStorage"));
 assert.ok(!component.includes("innerHTML"));
});

test("front page has responsive A4 print styling and integrity note",()=>{
 assert.ok(css.includes("@page{size:A4;margin:0}"));
 assert.ok(css.includes("@media print"));
 assert.ok(css.includes("@media(max-width:850px)"));
 assert.ok(component.includes("not an official AIOU-issued form"));
});
