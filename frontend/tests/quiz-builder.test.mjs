import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const component=read("../src/QuizBuilder.jsx");
const css=read("../src/quiz-builder.css");
const catalog=read("../src/data/studyCatalog.js");
const app=read("../src/App.jsx");
const study=read("../src/StudyApp.jsx");
const parser=read("../src/data/quizParser.js");

test("React quiz builder is reachable from the Study App",()=>{
 assert.ok(app.includes('path="/study/*"'));
 assert.ok(catalog.includes('id:"quiz-generator"'));
 assert.ok(component.includes("Practice Quiz Builder"));
 assert.ok(study.includes("QuizBuilder"));
 assert.ok(study.includes("Quiz builder"));
 assert.ok(study.includes('view==="quiz"'));
});

test("quiz builder validates six fields and A-D answer keys",()=>{
 assert.ok(component.includes("parseQuestionLines"));
 assert.ok(parser.includes("cells.length!==6"));
 assert.ok(parser.includes("letters.indexOf(cells[5].toUpperCase())"));
 assert.ok(component.includes("invalid.length"));
});

test("quiz builder supports sample load, attempt, score and retry",()=>{
 for(const text of ["Load sample questions","Start practice quiz","Submit answers","PRACTICE RESULT","Try again","Create another quiz"]) assert.ok(component.includes(text));
 assert.ok(component.includes("Math.round(score/questions.length*100)"));
});

test("quiz builder renders user content as React text, without HTML injection or network access",()=>{
 assert.doesNotMatch(component,/dangerouslySetInnerHTML|innerHTML|fetch\s*\(|createClient|localStorage|\.insert\s*\(|\.update\s*\(/i);
});

test("quiz builder communicates independent revision and academic integrity",()=>{
 assert.ok(component.includes("does not provide official AIOU questions"));
 assert.ok(component.includes("self-assessment"));
});

test("quiz builder is responsive, keyboard-visible and reduced-motion aware",()=>{
 assert.ok(css.includes("@media(max-width:620px)"));
 assert.ok(css.includes(":focus-visible"));
 assert.ok(css.includes("prefers-reduced-motion:reduce"));
});

test("question parser accepts valid rows and rejects malformed answer keys",async()=>{
 const {parseQuestionLines}=await import("../src/data/quizParser.js");
 const rows=parseQuestionLines("Capital? | A | B | C | D | c\nBroken row");
 assert.deepEqual(rows[0],{q:"Capital?",options:["A","B","C","D"],answer:2});
 assert.equal(rows[1].error,2);
 assert.equal(parseQuestionLines("Q | A | B | C | D | X")[0].error,1);
 assert.equal(parseQuestionLines("Q | A | B | C | D | A")[0].answer,0);
});
