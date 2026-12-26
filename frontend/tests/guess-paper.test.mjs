import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const component=read("../src/GuessPaper.jsx");
const css=read("../src/guess-paper.css");
const app=read("../src/App.jsx");
const study=read("../src/StudyApp.jsx");
const catalog=read("../src/data/studyCatalog.js");

test("React guess paper workspace is registered and directly reachable",()=>{
 assert.ok(app.includes('path="/study/guess-paper"'));
 assert.ok(study.includes("GuessPaperWorkspace"));
 assert.ok(study.includes('view==="guess-paper"'));
 assert.ok(catalog.includes('id:"guess-paper"'));
 assert.ok(catalog.includes('href:"/study/guess-paper"'));
});

test("guess paper supports bilingual metadata, question editing and ordering",()=>{
 for(const value of ["setLanguage","university","semester","course","moveQuestion","editQuestion","removeQuestion","totalMarks","useQuestionTotal","Load sample"]) assert.ok(component.includes(value));
 assert.ok(component.includes('value="ur"'));
});

test("guess paper supports local save/load and local image handling",()=>{
 assert.ok(component.includes("localStorage.setItem(STORAGE_KEY"));
 assert.ok(component.includes("localStorage.getItem(STORAGE_KEY"));
 assert.ok(component.includes("5*1024*1024"));
 assert.doesNotMatch(component,/fetch\s*\(|createClient|\.insert\s*\(|\.update\s*\(/i);
});

test("guess paper has PDF, Word, image and print export paths",()=>{
 for(const value of ["exportPdf","exportWord","exportImage","window.print","html2canvas","jspdf"]) assert.ok(component.includes(value));
});

test("guess paper uses text rendering and includes academic integrity boundaries",()=>{
 assert.doesNotMatch(component,/dangerouslySetInnerHTML|innerHTML\s*=/i);
 assert.ok(component.includes("does not predict exams"));
 assert.ok(component.includes("no account or server upload"));
});

test("guess paper styles support mobile, focus and reduced motion",()=>{
 assert.ok(css.includes("@media(max-width:760px)"));
 assert.ok(css.includes(":focus-visible"));
 assert.ok(css.includes("prefers-reduced-motion:reduce"));
 assert.ok(css.includes(".guess-paper *{visibility:hidden!important}"));
 assert.ok(!css.includes("body *{visibility:hidden!important}"),"print visibility must not leak into other study tools");
});
