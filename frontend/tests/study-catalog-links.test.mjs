import test from "node:test";
import assert from "node:assert/strict";
import {tools,library,getToolHref,getLibraryHref} from "../src/data/studyCatalog.js";

test("React-migrated tool cards use their registered React workspace routes",()=>{
  const expected={
    "quiz-generator":"/study/quiz",
    writer:"/study/assignment",
    "report-builder":"/study/report",
    "cover-page":"/study/cover-page",
    "cover-sheet":"/study/cover-sheet",
    "front-page":"/study/front-page",
    "image-tools":"/study/image-tools",
    "pdf-tools":"/study/pdf-tools",
    calculator:"/study/calculator",
    "guess-paper":"/study/guess-paper",
    "bs-bba":"/study/bs-bba-guess-paper",
    "course-advisor":"/study/course-advisor",
    "solved-builder":"/study/solved-assignment",
    diagram:"/study/diagram",
    bulk:"/study/bulk-downloader",
    humanizer:"/study/text-clarity",
    "matric-master":"/study/matric-to-master"
  };
  for(const item of tools){
    assert.equal(getToolHref(item),expected[item.id]||item.href, item.id);
  }
});

test("legacy tool cards retain their own original destinations",()=>{
  const migrated=new Set([
    "quiz-generator","writer","report-builder","cover-page","cover-sheet",
    "front-page","image-tools","pdf-tools","calculator","guess-paper",
    "bs-bba","course-advisor","solved-builder","diagram","bulk","humanizer",
    "matric-master"
  ]);
  for(const item of tools){
    if(!migrated.has(item.id)) assert.equal(getToolHref(item),item.href,item.id);
  }
});

test("each academic library card retains its dedicated guide URL",()=>{
  for(const item of library) assert.equal(getLibraryHref(item),item.href,item.id);
});

test("book-finding card opens the guide first, not a bypass to the external book portal",()=>{
  const item=library.find(entry=>entry.id==="book-finding");
  assert.ok(item);
  assert.equal(getLibraryHref(item),"/academic-library/books/book-finding-guide.html");
});

import {readFileSync} from "node:fs";
import {fileURLToPath} from "node:url";
import {dirname,resolve} from "node:path";
const here=dirname(fileURLToPath(import.meta.url));
const appSource=readFileSync(resolve(here,"../src/App.jsx"),"utf8");
const studyAppSource=readFileSync(resolve(here,"../src/StudyApp.jsx"),"utf8");

test("every React tool destination is covered by an explicit route or the study wildcard",()=>{
  const explicitRoutes=[...appSource.matchAll(/<Route path="([^"]+)"\s+element=/g)].map(match=>match[1]);
  const hasStudyFallback=explicitRoutes.includes("/study/*");
  assert.ok(hasStudyFallback,"App.jsx must keep the /study/* fallback route");
  for(const item of tools){
    const href=getToolHref(item);
    if(!href.startsWith("/study/")) continue;
    assert.ok(explicitRoutes.includes(href)||hasStudyFallback, `Missing route coverage for ${item.id}: ${href}`);
  }
});

test("StudyApp direct-entry view mapping includes every route rendered inside StudyApp",()=>{
  const routes=["/study/quiz","/study/assignment","/study/report","/study/cover-page","/study/cover-sheet","/study/front-page","/study/image-tools","/study/pdf-tools","/study/calculator","/study/guess-paper","/study/solved-assignment","/study/bulk-downloader","/study/text-clarity","/study/matric-to-master"];
  const mapMatch=studyAppSource.match(/function initialView\(\)\{([\s\S]*?)\nfunction readStore/);
  assert.ok(mapMatch,"initialView mapping must remain discoverable");
  const mapBody=mapMatch[1];
  for(const route of routes){
    const segment=route.split("/").pop();
    assert.ok(mapBody.includes(`${segment}:`)||mapBody.includes(`${segment}":`), `Direct URL does not select the expected view: ${route}`);
  }
});

test("standalone React workspaces keep their dedicated route components",()=>{
  const required=["/study/diagram","/study/bulk-downloader","/study/text-clarity","/study/matric-to-master","/study/bs-bba-guess-paper","/study/course-advisor"];
  const explicitRoutes=[...appSource.matchAll(/<Route path="([^"]+)"\s+element=/g)].map(match=>match[1]);
  for(const route of required) assert.ok(explicitRoutes.includes(route), `Missing dedicated workspace route: ${route}`);
});


const styleSource=readFileSync(resolve(here,"../src/styles.css"),"utf8");
const htmlSource=readFileSync(resolve(here,"../index.html"),"utf8");

test("application shell uses logical positioning so RTL direction mirrors the desktop sidebar",()=>{
  assert.match(styleSource,/\.sidebar\s*\{[^}]*inset-block:\s*0;[^}]*inset-inline-start:\s*0;/);
  assert.match(styleSource,/\.main-area\s*\{[^}]*margin-inline-start:\s*258px;/);
  assert.match(styleSource,/\.main-area\s*\{[^}]*margin-inline-start:\s*0;/);
  assert.match(styleSource,/\.study-card-main\{[^}]*padding-inline-end:\s*22px;/);
  assert.match(styleSource,/\.study-star\{[^}]*inset-inline-end:\s*12px;/);
});

test("mobile navigation and keyboard access keep explicit scroll and focus affordances",()=>{
  assert.match(styleSource,/\.nav-list\s*\{[^}]*overflow-x:\s*auto;/);
  assert.match(styleSource,/a:focus-visible, button:focus-visible\s*\{[^}]*outline:/);
  assert.match(appSource,/className="skip-link" href="#main-content"/);
  assert.match(appSource,/id="main-content"/);
});

test("preview document declares its current English language instead of falsely claiming Urdu RTL",()=>{
  assert.match(htmlSource,/<html lang="en">/);
});
