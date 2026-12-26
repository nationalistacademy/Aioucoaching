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
