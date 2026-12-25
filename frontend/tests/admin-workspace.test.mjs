import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const admin=read("../src/AdminWorkspace.jsx");
const app=read("../src/App.jsx");
const css=read("../src/admin-workspace.css");

test("admin discovery workspace is reachable at /admin",()=>{
 assert.match(app,/path="\/admin"/);
 assert.match(app,/AdminWorkspace/);
});

test("admin preview only documents existing CMS navigation",()=>{
 for(const label of ["Students","Invoices","Payments","Expenses"]) assert.match(admin,new RegExp(label));
 assert.match(admin,//portal/admin/students/);
 assert.match(admin,//portal/admin/invoices/);
});

test("admin role map is explicit and keeps student and parent distinct",()=>{
 for(const role of ["Admin","Principal","Vice principal","Accountant","Teacher","Student","Parent","Staff"]) assert.match(admin,new RegExp(role));
 assert.match(admin,/not proof of authorization/);
});

test("admin preview exposes no live client, data or privileged mutation",()=>{
 assert.doesNotMatch(admin,/@supabase\/|createClient|signInWithPassword|localStorage|fetch\(|\.insert\(|\.update\(|\.delete\(|dangerouslySetInnerHTML/i);
 assert.match(admin,/No authentication, student data, financial records, role changes, database writes/);
});

test("admin preview has responsive and reduced-motion styling",()=>{
 assert.match(css,/@media\(max-width:620px\)/);
 assert.match(css,/@media\(prefers-reduced-motion:reduce\)/);
});
