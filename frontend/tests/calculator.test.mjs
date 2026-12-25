import test from "node:test";import assert from "node:assert/strict";import fs from "node:fs";import path from "node:path";import {fileURLToPath} from "node:url";
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),"..");
const source=fs.readFileSync(path.join(root,"src/Calculator.jsx"),"utf8");
const catalog=fs.readFileSync(path.join(root,"src/data/studyCatalog.js"),"utf8");
test("calculator uses a safe tokenizer and arithmetic parser without eval",()=>{assert.match(source,/function tokenize/);assert.match(source,/calculateExpression/);assert.doesNotMatch(source,/eval\s*\(|new Function/);});
test("calculator exposes accessible display, live hint and keyboard-ready controls",()=>{assert.match(source,/aria-label="Calculator display"/);assert.match(source,/aria-live="polite"/);assert.match(source,/type="button"/);assert.match(source,/addEventListener\("keydown"/);});
test("calculator is registered once and routes into the Study App",()=>{assert.equal((catalog.match(/id:"calculator"/g)||[]).length,1);assert.match(catalog,/\/study\/calculator/);});
test("calculator styles support mobile and reduced motion",()=>{const css=fs.readFileSync(path.join(root,"src/calculator.css"),"utf8");assert.match(css,/@media\(max-width:360px\)/);assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);});
