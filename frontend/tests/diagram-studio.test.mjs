import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
const read=path=>readFileSync(new URL(path,import.meta.url),"utf8");
const component=read("../src/DiagramStudio.jsx");
const css=read("../src/diagram-studio.css");
const app=read("../src/App.jsx");
const catalog=read("../src/data/studyCatalog.js");
const study=read("../src/StudyApp.jsx");

test("Diagram Studio has a direct React route and catalogue mapping",()=>{
 assert.ok(app.includes('path="/study/diagram"'));
 assert.ok(catalog.includes('id:"diagram"'));
 assert.ok(catalog.includes('return "/study/diagram"'));
 assert.ok(study.includes("Diagram Studio"));
});

test("Diagram Studio supports editable nodes, flowcharts and mind maps",()=>{
 for(const value of ["setMode","flowchart","mindmap","addNode","updateNode","removeNode","setNodes"]) assert.ok(component.includes(value));
});

test("Diagram Studio supports explicit connections and safe text rendering",()=>{
 for(const value of ["addEdge","setEdges","markerEnd","<text","XMLSerializer"]) assert.ok(component.includes(value));
 assert.doesNotMatch(component,/dangerouslySetInnerHTML|innerHTML\s*=/i);
});

test("Diagram Studio exports SVG and PNG locally without network or AI calls",()=>{
 for(const value of ["exportSvg","exportPng","image/svg+xml","image/png","URL.createObjectURL"]) assert.ok(component.includes(value));
 assert.doesNotMatch(component,/fetch\s*\(|createClient|deepseek|workers\.dev|api\.openai/i);
});

test("Diagram Studio provides responsive, focus-visible and reduced-motion styles",()=>{
 assert.ok(css.includes("@media(max-width:900px)"));
 assert.ok(css.includes("@media(max-width:560px)"));
 assert.ok(css.includes(":focus-visible"));
 assert.ok(css.includes("prefers-reduced-motion:reduce"));
});
