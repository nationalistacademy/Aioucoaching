import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const study=readFileSync(new URL("../src/StudyApp.jsx",import.meta.url),"utf8");
const catalog=readFileSync(new URL("../src/data/studyCatalog.js",import.meta.url),"utf8");
const bookGuide=readFileSync(new URL("../../academic-library/books/book-finding-guide.html",import.meta.url),"utf8");

test("academic library keeps its existing twelve catalogue entries",()=>{
 assert.equal((catalog.match(/id:"(?:library-home|programme-directory|matric|matric-codes|intermediate|associate|bs|bed|masters|research|diplomas|book-finding)"/g)||[]).length,12);
});

test("academic library supports client-side search and live result count",()=>{
 assert.ok(study.includes("libraryQuery"));
 assert.ok(study.includes("visibleLibrary"));
 assert.ok(study.includes("Search academic library"));
 assert.ok(study.includes("library guides"));
 assert.ok(study.includes("Koi library guide nahi mila"));
});

test("academic library retains official AIOU prospectus and Soft Books guidance",()=>{
 assert.ok(study.includes("https://www.aiou.edu.pk/prospectus"));
 assert.ok(catalog.includes('href:"/academic-library/books/book-finding-guide.html"'));
 assert.ok(bookGuide.includes("https://online.aiou.edu.pk/LIVE_SITE/books%20soft_NSII.asp"));
 assert.ok(study.includes("Course codes aur programme structure"));
});
