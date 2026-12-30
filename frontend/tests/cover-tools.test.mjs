import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=p=>readFileSync(new URL(p,import.meta.url),"utf8");
const component=read("../src/CoverTools.jsx");
const css=read("../src/cover-tools.css");
const study=read("../src/StudyApp.jsx");
const app=read("../src/App.jsx");
const pkg=JSON.parse(read("../package.json"));
const catalog=read("../src/data/studyCatalog.js");

test("both React cover tools are connected to direct routes and Study App navigation",()=>{
 for(const route of ["/study/cover-page","/study/cover-sheet"])assert.ok(catalog.includes(route));
 assert.ok(study.includes('"cover-page":"cover-page"'));
 assert.ok(study.includes('"cover-sheet":"cover-sheet"'));
 assert.ok(study.includes("<CoverPageWorkspace/>"));
 assert.ok(study.includes("<CoverSheetWorkspace/>"));
 assert.ok(app.includes('path="/study/cover-page" element={<StudyApp initialViewOverride="cover-page"/>}'));
 assert.ok(app.includes('path="/study/cover-sheet" element={<StudyApp initialViewOverride="cover-sheet"/>}'));
 assert.ok(study.includes("initialViewOverride||initialView()"));
 assert.ok(study.includes('"cover-page","cover-sheet"'));
});

test("cover page keeps six template choices, customizable fields and A4 live preview",()=>{
 assert.equal((component.match(/id:"(?:waves|circles|bands|frame|minimal|gradient)"/g)||[]).length,6);
 for(const text of ["Student name","Student ID","Programme","Course code","Course title","Main colour","Second colour","Table line colour","Font size","Row height","Live A4 preview","Download editable HTML","Print / Save PDF"])assert.ok(component.includes(text),text);
 assert.ok(component.includes("cover-page-paper"));
 assert.ok(component.includes("setLogo(String(reader.result))"));
});

test("cover sheet retains Urdu student/tutor sections and 12-question marks grid",()=>{
 for(const text of ["یہ حصہ طالب علم پُر کریں","یہ حصہ ٹیوٹر پُر کریں گے","مقررہ تاریخ","روانگی کی تاریخ","sheet-marks","length:12","sheetRows.map","sheetBlankMarks","data.tutorPhone","data.studentPhone"])assert.ok(component.includes(text),text);
 assert.ok(component.includes("cover-sheet-paper"));
 assert.ok(component.includes("not an official AIOU-issued form"));
});

test("cover exports escape user-entered text and avoid network or server persistence",()=>{
 assert.ok(component.includes("esc(v)"));
 assert.ok(component.includes("Download editable HTML"));
 assert.ok(component.includes("window.print()"));
 for(const format of ["Download PDF","Download PNG","Download JPG"])assert.ok(component.includes(format));
 assert.ok(!component.includes("fetch("));
 assert.ok(!component.includes("localStorage"));
 assert.ok(css.includes("@media print"));
 assert.ok(css.includes("@page{size:A4"));
});

test("cover page and sheet support raster and PDF exports with pinned libraries",()=>{
 assert.equal(pkg.dependencies.html2canvas,"1.4.1");
 assert.equal(pkg.dependencies.jspdf,"2.5.1");
 assert.ok(component.includes("exportRaster(paperRef"));
 assert.ok(component.includes("exportPdf(paperRef"));
 for(const format of ["Download PDF","Download PNG","Download JPG"])assert.ok(component.includes(format));
});
