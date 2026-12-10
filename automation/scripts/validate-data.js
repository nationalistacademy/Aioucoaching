#!/usr/bin/env node
'use strict';

/** Dependency-free data contract validator. Run: node automation/scripts/validate-data.js */
const fs = require('fs');
const path = require('path');
const REPO_ROOT = path.resolve(__dirname, '..', '..');
const DATA_DIR = path.join(REPO_ROOT, 'data');
const PROGRAMME_LEVELS = new Set(['Matric','Intermediate','Associate Degree','Bachelor','B.Ed','Master','MPhil','PhD','Certificate / Diploma','Short Course']);
const TOOL_CATEGORIES = new Set(['writing','papers','reports','files','integrity','guidance','other']);
const TOOL_STATUSES = new Set(['live','unverified','planned','retired']);
const VERIFICATION_STATUSES = new Set(['unverified','in-review','verified']);
const PUBLICATION_STATES = new Set(['draft','published']);
const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;
const KEBAB_ID = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const errors = [], warnings = [], info = [];
function err(file,id,msg){errors.push(`${file}${id?` [${id}]`:''}: ${msg}`);}
function warn(file,id,msg){warnings.push(`${file}${id?` [${id}]`:''}: ${msg}`);}
function readJson(name){
  const file=path.join(DATA_DIR,name);
  if(!fs.existsSync(file)){err(name,null,'file missing');return null;}
  try{return JSON.parse(fs.readFileSync(file,'utf8'));}catch(e){err(name,null,`invalid JSON: ${e.message}`);return null;}
}
function nonEmpty(v){return typeof v==='string'&&v.trim().length>0;}
function validDate(v){
  if(typeof v!=='string'||!ISO_DATE.test(v))return false;
  const d=new Date(`${v}T00:00:00Z`);
  return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v;
}
function repoFileFor(sitePath){
  if(!nonEmpty(sitePath)||sitePath[0]!=='/'||sitePath.includes('..')||sitePath.includes('\\'))return null;
  const abs=path.resolve(REPO_ROOT,sitePath.replace(/^\/+/, ''));
  return abs.startsWith(REPO_ROOT+path.sep)?abs:null;
}
function checkMeta(file,doc){
  if(!doc||typeof doc!=='object'||Array.isArray(doc)){err(file,null,'root must be an object');return;}
  if(!doc._meta){warn(file,null,'missing _meta block');return;}
  if(doc._meta.schemaVersion!==1)err(file,null,'_meta.schemaVersion must be 1');
  if(!validDate(doc._meta.lastUpdated))err(file,null,'_meta.lastUpdated must be a valid YYYY-MM-DD date');
}
function validId(file,label,id,seen){
  if(!nonEmpty(id)||!KEBAB_ID.test(id))err(file,label,'id must be kebab-case (a-z, 0-9, hyphens)');
  else if(seen.has(id))err(file,label,'duplicate id');else seen.add(id);
}
function validateProgrammes(){
  const file='programmes.json',doc=readJson(file);if(!doc)return;checkMeta(file,doc);
  if(!Array.isArray(doc.programmes)){err(file,null,'"programmes" must be an array');return;}
  const seen=new Set();let placeholders=0;
  doc.programmes.forEach((p,i)=>{
    const label=nonEmpty(p&&p.id)?p.id:`#${i}`;
    if(!p||typeof p!=='object'||Array.isArray(p)){err(file,label,'entry must be an object');return;}
    validId(file,label,p.id,seen);
    if(!nonEmpty(p.name))err(file,label,'name is required');
    if(!PROGRAMME_LEVELS.has(p.level))err(file,label,'invalid programme level');
    if(!PUBLICATION_STATES.has(p.publication))err(file,label,'publication must be draft or published');
    if(p.isPlaceholder===true)placeholders++;
    const v=p.verification;
    if(!v||typeof v!=='object'||Array.isArray(v)){err(file,label,'verification block is required');return;}
    if(!VERIFICATION_STATUSES.has(v.status)){err(file,label,'invalid verification.status');return;}
    if(v.status==='verified'){
      if(!validDate(v.lastVerified))err(file,label,'verified entry requires valid lastVerified');
      if(!nonEmpty(v.officialUrl))err(file,label,'verified entry requires officialUrl');
      else {
        try {
          const u=new URL(v.officialUrl);
          if(u.protocol!=='https:')err(file,label,'officialUrl must use HTTPS');
          if(!(u.hostname==='aiou.edu.pk'||u.hostname.endsWith('.aiou.edu.pk')))warn(file,label,`officialUrl host is not aiou.edu.pk: ${v.officialUrl}`);
        } catch { err(file,label,'officialUrl must be a valid absolute URL'); }
      }
      if(!nonEmpty(v.checkedBy))err(file,label,'verified entry requires checkedBy');
    } else if(v.lastVerified!==null&&v.lastVerified!==undefined)err(file,label,'lastVerified must be null unless verified');
    if(p.publication==='published'&&v.status!=='verified')err(file,label,'published requires verification.status verified');
  });
  info.push(`programmes.json: ${doc.programmes.length} entries, ${placeholders} placeholder(s)`);
}
function validateTools(){
  const file='tools.json',doc=readJson(file);if(!doc)return;checkMeta(file,doc);
  if(!Array.isArray(doc.tools)){err(file,null,'"tools" must be an array');return;}
  const seen=new Set(),missing=[];
  doc.tools.forEach((t,i)=>{
    const label=nonEmpty(t&&t.id)?t.id:`#${i}`;
    if(!t||typeof t!=='object'||Array.isArray(t)){err(file,label,'entry must be an object');return;}
    validId(file,label,t.id,seen);
    if(!nonEmpty(t.name))err(file,label,'name is required');
    if(!nonEmpty(t.description))err(file,label,'description is required');
    if(!TOOL_CATEGORIES.has(t.category))err(file,label,'invalid category');
    if(!TOOL_STATUSES.has(t.status)){err(file,label,'invalid status');return;}
    if(typeof t.requiresAccount!=='boolean')err(file,label,'requiresAccount must be boolean');
    if(typeof t.sendsDataOffDevice!=='boolean')err(file,label,'sendsDataOffDevice must be boolean');
    if(t.status==='planned'){
      if(t.path!==null&&t.path!==undefined)warn(file,label,'planned tool usually has path: null');
      return;
    }
    const abs=repoFileFor(t.path);
    if(!abs){err(file,label,'path must be a safe site-absolute repository path');return;}
    const exists=fs.existsSync(abs);
    if(t.status==='live'&&!exists)err(file,label,`live file does not exist: ${t.path}`);
    if(t.status==='unverified'){
      if(exists)info.push(`tools.json: ${t.id} file exists (${t.path}); functionality/privacy still need review before live`);
      else missing.push(t.path);
    }
  });
  if(missing.length){info.push(`tools.json: ${missing.length} unverified path(s) not found in repository:`);missing.forEach(p=>info.push(`  - ${p}`));}
}
function validateEducationDirectory(){
  const file='lms/education-data.js',abs=path.join(REPO_ROOT,file);
  if(!fs.existsSync(abs)){err(file,null,'file missing');return;}
  let doc;try{delete require.cache[require.resolve(abs)];doc=require(abs);}catch(e){err(file,null,`cannot load: ${e.message}`);return;}
  checkMeta(file,doc);
  const patterns=doc.assessmentPatterns;
  if(!Array.isArray(patterns)||!patterns.length){err(file,null,'assessmentPatterns must be a non-empty array');return;}
  const patternIds=new Set();
  patterns.forEach((p,i)=>{
    const label=nonEmpty(p&&p.id)?p.id:`#${i}`;
    validId(file,label,p.id,patternIds);
    if(!nonEmpty(p.label))err(file,label,'label is required');
    if(!nonEmpty(p.detail))err(file,label,'detail is required');
    if(!nonEmpty(p.badge))err(file,label,'badge is required');
  });
  const levels=doc.aiouLevels,usedPatterns=new Set(),levelIds=new Set();
  if(!Array.isArray(levels)||!levels.length){err(file,null,'aiouLevels must be a non-empty array');return;}
  levels.forEach((l,i)=>{
    const label=nonEmpty(l&&l.id)?l.id:`#${i}`;
    validId(file,label,l.id,levelIds);
    if(!nonEmpty(l.name))err(file,label,'name is required');
    if(typeof l.yearsOfEducation!=='number'||l.yearsOfEducation<10)err(file,label,'yearsOfEducation must be a number >= 10');
    if(!patternIds.has(l.patternId))err(file,label,'patternId must reference an assessment pattern');
    else usedPatterns.add(l.patternId);
    if(!Array.isArray(l.programmeLevels))err(file,label,'programmeLevels must be an array of registry level groups');
    else if(!l.programmeLevels.every(v=>PROGRAMME_LEVELS.has(v)))err(file,label,'programmeLevels must reference data/programmes.json levels');
  });
  if(!usedPatterns.has('assignments-exams'))err(file,null,'no level uses the assignments-exams pattern');
  if(!usedPatterns.has('workshop-quiz-exam'))err(file,null,'no level uses the workshop-quiz-exam pattern (BBA+)');
  const types=doc.institutionTypes;
  if(!Array.isArray(types)||!types.length)err(file,null,'institutionTypes must be a non-empty array');
  const boardKinds=new Set(['school','intermediate','technical','distance']);
  const boards=doc.boards||[],boardIds=new Set();
  boards.forEach((b,i)=>{
    const label=nonEmpty(b&&b.id)?b.id:`#${i}`;
    validId(file,label,b.id,boardIds);
    if(!nonEmpty(b.name))err(file,label,'name is required');
    if(!boardKinds.has(b.kind))err(file,label,'kind must be school, intermediate, technical or distance');
    if(!nonEmpty(b.province)||!nonEmpty(b.city))err(file,label,'province and city are required');
  });
  const unis=doc.universities||[],uniIds=new Set();
  unis.forEach((u,i)=>{
    const label=nonEmpty(u&&u.id)?u.id:`#${i}`;
    validId(file,label,u.id,uniIds);
    if(!nonEmpty(u.name))err(file,label,'name is required');
    if(!nonEmpty(u.city)||!nonEmpty(u.province))err(file,label,'city and province are required');
    if(!['public','private'].includes(u.sector))err(file,label,'sector must be public or private');
  });
  const cities=doc.cities||[];
  if(!Array.isArray(cities)||!cities.length)err(file,null,'cities must be a non-empty array');
  else if(new Set(cities).size!==cities.length)err(file,null,'cities must not contain duplicates');
  const noSuggestions=levels.filter(l=>Array.isArray(l.programmeLevels)&&!l.programmeLevels.length).map(l=>l.id);
  if(noSuggestions.length)warn(file,null,`levels with no registry programme group (free text only): ${noSuggestions.join(', ')}`);
  info.push(`education-data.js: ${levels.length} AIOU levels, ${boards.length} boards, ${unis.length} universities, ${cities.length} cities`);
}
function validateAiouLinks(){
  const file='lms/aiou-links.js',abs=path.join(REPO_ROOT,file);
  if(!fs.existsSync(abs)){err(file,null,'file missing');return;}
  let doc;try{delete require.cache[require.resolve(abs)];doc=require(abs);}catch(e){err(file,null,`cannot load: ${e.message}`);return;}
  checkMeta(file,doc);
  const categories=doc.categories;
  if(!Array.isArray(categories)||!categories.length){err(file,null,'categories must be a non-empty array');return;}
  const categoryIds=new Set();
  categories.forEach((c,i)=>{
    const label=nonEmpty(c&&c.id)?c.id:`#${i}`;
    validId(file,label,c.id,categoryIds);
    if(!nonEmpty(c.label))err(file,label,'label is required');
  });
  const links=doc.links;
  if(!Array.isArray(links)||!links.length){err(file,null,'links must be a non-empty array');return;}
  const levelIds=new Set((require(path.join(REPO_ROOT,'lms','education-data.js')).aiouLevels||[]).map(l=>l.id));
  const patternIds=new Set((require(path.join(REPO_ROOT,'lms','education-data.js')).assessmentPatterns||[]).map(p=>p.id));
  const seen=new Set();let assignmentPages=0;
  links.forEach((link,i)=>{
    const label=nonEmpty(link&&link.id)?link.id:`#${i}`;
    validId(file,label,link.id,seen);
    if(!nonEmpty(link.title))err(file,label,'title is required');
    if(!nonEmpty(link.detail))err(file,label,'detail is required');
    if(!categoryIds.has(link.category))err(file,label,'category must reference a declared category');
    let url=null;
    try{url=new URL(link.url);}catch{err(file,label,'url must be a valid absolute URL');}
    if(url){
      if(url.protocol!=='https:')err(file,label,'url must use HTTPS');
      const host=url.hostname;
      const official=host==='aiou.edu.pk'||host.endsWith('.aiou.edu.pk');
      if(!official)err(file,label,`url host must be aiou.edu.pk or a subdomain: ${host}`);
    }
    if(!Array.isArray(link.levels))err(file,label,'levels must be an array (empty when not level-specific)');
    else link.levels.forEach(levelId=>{if(!levelIds.has(levelId))err(file,label,`unknown level id: ${levelId}`);});
    if(link.patternIds!==undefined){
      if(!Array.isArray(link.patternIds))err(file,label,'patternIds must be an array when present');
      else link.patternIds.forEach(patternId=>{if(!patternIds.has(patternId))err(file,label,`unknown assessment pattern id: ${patternId}`);});
    }
    if(link.category==='assignments'&&link.group)assignmentPages++;
  });
  if(assignmentPages<2)err(file,null,'expected both AIOU assignment-paper groups to be listed');
  const levelCoverage=new Set();
  links.forEach(link=>{(link.levels||[]).forEach(levelId=>levelCoverage.add(levelId));});
  const uncovered=[...levelIds].filter(levelId=>!levelCoverage.has(levelId));
  if(uncovered.length)warn(file,null,`no assignment page mapped for level(s): ${uncovered.join(', ')}`);
  const statusFile=doc._meta&&doc._meta.statusFile;
  if(!nonEmpty(statusFile))err(file,null,'_meta.statusFile is required');
  info.push(`aiou-links.js: ${links.length} official AIOU link(s) in ${categories.length} categories`);
}
validateProgrammes();validateTools();validateEducationDirectory();validateAiouLinks();
if(info.length){console.log('\nINFO');info.forEach(x=>console.log(`  ${x}`));}
if(warnings.length){console.log('\nWARNINGS');warnings.forEach(x=>console.log(`  ! ${x}`));}
if(errors.length){console.log('\nERRORS');errors.forEach(x=>console.log(`  x ${x}`));console.log(`\nFailed with ${errors.length} error(s).`);process.exit(1);}
console.log('\nData validation passed.');
