import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const component=read("../src/ImageTools.jsx");
const css=read("../src/image-tools.css");
const app=read("../src/App.jsx");
const study=read("../src/StudyApp.jsx");
const catalog=read("../src/data/studyCatalog.js");

test("React Image Tools are connected to the direct route and Study App navigation",()=>{
 assert.ok(app.includes('path="/study/image-tools" element={<StudyApp initialViewOverride="image-tools"/>}'));
 assert.ok(catalog.includes('href:"/study/image-tools"'));
 assert.ok(study.includes('"image-tools":"image-tools"'));
 assert.ok(study.includes("<ImageToolsWorkspace/>"));
 assert.ok(study.includes('"image-tools"'));
});

test("Image Tools support local image selection, preview and JPG PNG WebP conversion",()=>{
 for(const text of ['type="file"','accept="image/*"','createObjectURL(selected)','new Image()','drawImage(image,0,0,W,H)','toBlob(','image/jpeg','image/png','image/webp','Convert & Download','Preview'])assert.ok(component.includes(text),text);
});

test("Image Tools validate file size and output dimensions before canvas processing",()=>{
 for(const text of ["MAX_FILE_BYTES=20*1024*1024","MAX_DIMENSION=6000","MAX_PIXELS=20_000_000","selected.size>MAX_FILE_BYTES","W>MAX_DIMENSION","W*H>MAX_PIXELS","Number.isInteger(W)"])assert.ok(component.includes(text),text);
});

test("Image Tools stay browser-local and clean up temporary object URLs",()=>{
 assert.ok(component.includes("URL.revokeObjectURL"));
 assert.ok(component.includes("URL.createObjectURL(blob)"));
 assert.ok(!component.includes("fetch("));
 assert.ok(!component.includes("localStorage"));
 assert.ok(!component.includes("XMLHttpRequest"));
 assert.ok(component.includes("not uploaded to a server"));
 assert.ok(component.includes("not exported as an animation"));
});

test("Image Tools have accessible controls and responsive reduced-motion styling",()=>{
 for(const text of ['aria-label="Choose image file"','aria-live="polite"','Keep original aspect ratio','@media(max-width:850px)','@media(max-width:420px)','prefers-reduced-motion'])assert.ok(component.includes(text)||css.includes(text),text);
});
