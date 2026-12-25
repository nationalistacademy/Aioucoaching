import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const admin=read("../src/AdminWorkspace.jsx");
const app=read("../src/App.jsx");
const css=read("../src/admin-workspace.css");

test("admin discovery workspace is reachable at /admin",()=>{
 assert.ok(app.includes('path="/admin"'));
 assert.ok(app.includes("AdminWorkspace"));
});

test("admin preview only documents existing CMS navigation",()=>{
 for(const label of ["Students","Invoices","Payments","Expenses"]) assert.ok(admin.includes(label));
 assert.ok(admin.includes('"/portal/admin/students"'));
 assert.ok(admin.includes('"/portal/admin/invoices"'));
});

test("admin role map is explicit and keeps student and parent distinct",()=>{
 for(const role of ["Admin","Principal","Vice principal","Accountant","Teacher","Student","Parent","Staff"]) assert.ok(admin.includes(role));
 assert.ok(admin.includes("not proof of authorization"));
});

test("admin preview exposes no live client, data or privileged mutation",()=>{
 assert.doesNotMatch(admin,/createClient|signInWithPassword|localStorage|fetch\s*\(|\.insert\s*\(|\.update\s*\(|\.delete\s*\(|dangerouslySetInnerHTML/i);
 assert.ok(admin.includes("No authentication, student data, financial records, role changes, database writes"));
});

test("admin preview has responsive and reduced-motion styling",()=>{
 assert.ok(css.includes("@media(max-width:620px)"));
 assert.ok(css.includes("@media(prefers-reduced-motion:reduce)"));
});
