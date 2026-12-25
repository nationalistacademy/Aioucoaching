import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";

const app=readFileSync(new URL("../src/App.jsx",import.meta.url),"utf8");

test("CMS navigation clearly identifies the route as an unimplemented migration preview",()=>{
  assert.match(app,/\{to:"\\/cms",label:"CMS migration"/);
  assert.match(app,/CMS React workspace is not implemented yet; the existing CMS remains separate and authoritative\./);
});
