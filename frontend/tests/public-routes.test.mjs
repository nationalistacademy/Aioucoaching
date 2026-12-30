import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const read=(path)=>readFileSync(new URL(path,import.meta.url),"utf8");
const pages=read("../src/PublicPages.jsx");
const app=read("../src/App.jsx");
const main=read("../src/main.jsx");
const html=read("../index.html");
const catalog=read("../src/data/studyCatalog.js");

test("React router uses browser paths for legacy Blogger URLs",()=>{
  assert.match(main,/BrowserRouter/);
  assert.doesNotMatch(main,/HashRouter/);
  assert.match(app,/\/p\/:slug\.html/);
});

test("public page routes cover the canonical Blogger page inventory",()=>{
  for(const route of ["/p/about.html","/p/contact.html","/p/disclaimer.html","/p/dmca.html","/p/faqs.html","/p/how-it-works.html","/p/privacy.html","/p/terms.html","/p/programmes.html","/p/tools.html","/p/aiou-tool-kit.html","/p/student-login.html"]){
    assert.ok(pages.includes(route),`Missing route source: ${route}`);
  }
});

test("unreviewed legal pages remain explicitly pending",()=>{
  assert.match(pages,/Privacy information — migration pending/);
  assert.match(pages,/Terms of Use — migration pending/);
  assert.match(pages,/REVIEW REQUIRED/);
});

test("public migration does not add authentication or unsafe HTML injection",()=>{
  assert.doesNotMatch(pages,/supabase-js|createClient\(|dangerouslySetInnerHTML|localStorage/);
  assert.match(pages,/does not collect login details or connect to a database/);
});

test("preview is excluded from indexing until a cutover review",()=>{
  assert.match(html,/<meta name="robots" content="noindex,nofollow"/);
  assert.match(pages,/r\.content="noindex,nofollow"/);
});

test("tool links preserve dedicated legacy destinations and use registered React routes",()=>{
  assert.ok(catalog.includes('id:"guess-paper",group:"papers",icon:"📄",name:"Guess Paper Generator",desc:"Build a revision paper with watermark and PDF export.",href:"/study/guess-paper"'));
  assert.ok(catalog.includes("export function getToolHref(item){return reactToolRoutes[item.id]||item.href}"));
  assert.ok(catalog.includes("export function getLibraryHref(item){return item.href}"));
  assert.doesNotMatch(catalog,/publishedToolPages/);
});

test("RTL layout preview toggles direction at the app shell without claiming Urdu translation",()=>{
  const source=read("../src/App.jsx");
  assert.match(source,/useState\("ltr"\)/);
  assert.match(source,/className="app-shell" dir=\{direction\}/);
  assert.match(source,/direction==="rtl"\?"LTR layout":"RTL layout"/);
  assert.match(source,/aria-pressed=\{direction==="rtl"\}/);
  assert.match(source,/onClick=\{\(\)=>setDirection/);
  assert.match(source,/className="direction-toggle"/);
  assert.match(html,/<html lang="en">/);
});
