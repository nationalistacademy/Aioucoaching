import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { calculateExpression } from "../src/data/calculatorMath.js";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const source = fs.readFileSync(path.join(root, "src/Calculator.jsx"), "utf8");
const catalog = fs.readFileSync(path.join(root, "src/data/studyCatalog.js"), "utf8");

test("calculator evaluates arithmetic with operator precedence", () => {
  assert.equal(calculateExpression("2+3*4"), 14);
  assert.equal(calculateExpression("10/2"), 5);
  assert.equal(calculateExpression("8-3-2"), 3);
});
test("calculator supports unary signs, decimals and percentages", () => {
  assert.equal(calculateExpression("-2*3"), -6);
  assert.equal(calculateExpression("2*-3"), -6);
  assert.equal(calculateExpression(".5+1.25"), 1.75);
  assert.equal(calculateExpression("50%*200"), 100);
});
test("calculator rejects invalid input and division by zero", () => {
  for (const expression of ["", "2/0", "1..2", "2+@", "2+", "*2", "2 3"]) {
    assert.throws(() => calculateExpression(expression));
  }
});
test("calculator uses a safe extracted parser without eval", () => {
  assert.match(source, /calculateExpression/);
  assert.match(source, /calculatorMath\.js/);
  assert.doesNotMatch(source, /eval\s*\(|new Function/);
});
test("calculator decimal key passes a valid decimal character", () => {
  assert.match(source, /\["\."\s*,\s*"\."\s*,\s*""\]/);
});
test("calculator exposes accessible display, live hint and keyboard-ready controls", () => {
  assert.match(source, /aria-label="Calculator display"/);
  assert.match(source, /aria-live="polite"/);
  assert.match(source, /type="button"/);
  assert.match(source, /addEventListener\("keydown"/);
});
test("calculator is registered once and routes into the Study App", () => {
  assert.equal((catalog.match(/id:"calculator"/g) || []).length, 1);
  assert.match(catalog, /\/study\/calculator/);
});
test("calculator styles support mobile and reduced motion", () => {
  const css = fs.readFileSync(path.join(root, "src/calculator.css"), "utf8");
  assert.match(css, /@media\(max-width:360px\)/);
  assert.match(css, /@media\(prefers-reduced-motion:reduce\)/);
});
