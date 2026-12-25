import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const workspace=read("../src/StudentWorkspace.jsx");
const app=read("../src/App.jsx");
const styles=read("../src/styles.css");

test("student workspace is reachable through React routes",()=>{
  assert.match(app,/path="\/student"/);
  assert.match(app,/StudentWorkspace/);
});

test("student preview clearly labels sample content and pending backend connection",()=>{
  assert.match(workspace,/Sample content only/);
  assert.match(workspace,/No account or database connected/);
  assert.match(workspace,/illustrative tasks/);
  assert.match(workspace,/Course content connection pending/);
  assert.match(workspace,/existing LMS/);
});

test("student preview does not create auth or database connections",()=>{
  assert.doesNotMatch(workspace,/supabase|createClient|signInWithPassword|localStorage|fetch\(/i);
  assert.doesNotMatch(workspace,/dangerouslySetInnerHTML/);
});

test("student course search and workspace tabs are state-backed",()=>{
  assert.match(workspace,/useState/);
  assert.match(workspace,/useMemo/);
  assert.match(workspace,/setQuery/);
  assert.match(workspace,/setActive/);
});

test("student workspace has responsive layouts and reduced-motion compatible shared styles",()=>{
  assert.match(styles,/\.student-preview/);
  assert.match(styles,/@media\(max-width:900px\)/);
  assert.match(styles,/@media\(max-width:620px\)/);
});
