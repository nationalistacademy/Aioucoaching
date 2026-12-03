#!/usr/bin/env node
'use strict';
const fs=require('node:fs');
const path=require('node:path');
const root=path.resolve(__dirname,'..','..');
const dataFile=path.join(root,'data','programmes.json');
const siteFile=path.join(root,'data','services.json');
const output=path.join(root,'site','portal','programmes.html');
const check=process.argv.includes('--check');
const levels=['Matric','Intermediate','Associate Degree','Bachelor','B.Ed','Master','MPhil','PhD','Certificate / Diploma','Short Course'];
const esc=v=>String(v==null?'':v).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function url(value,label,official=false){
 let u;try{u=new URL(value)}catch{throw Error(label+' must be an absolute URL')}
 if(u.protocol!=='https:'||u.username||u.password)throw Error(label+' must be credential-free HTTPS');
 if(official&&!(u.hostname==='aiou.edu.pk'||u.hostname.endsWith('.aiou.edu.pk')))throw Error(label+' must use aiou.edu.pk');
 return u.href;
}
function date(v){if(typeof v!=='string'||! /^\d{4}-\d{2}-\d{2}$/.test(v))return false;const d=new Date(v+'T00:00:00Z');return !Number.isNaN(d.getTime())&&d.toISOString().slice(0,10)===v}
function render(data,site){
 if(!Array.isArray(data.programmes))throw Error('programmes must be an array');
 for(const k of ['bloggerUrl','toolsUrl','contactUrl','officialAiouUrl'])url(site[k],'services.site.'+k,k==='officialAiouUrl');
 const ids=new Set();
 for(const p of data.programmes){
  if(!p||!p.name||!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(p.id||'')||ids.has(p.id))throw Error('Every programme needs a unique kebab-case ID and name');ids.add(p.id);
  const s=p.verification&&p.verification.status;if(!['unverified','in-review','verified'].includes(s))throw Error('Invalid verification status: '+p.id);
  if(s==='verified'){const v=p.verification;if(!date(v.lastVerified)||!v.checkedBy||!String(v.checkedBy).trim())throw Error('Verified programme needs lastVerified and checkedBy: '+p.id);url(v.officialUrl,p.id+' officialUrl',true);if(!levels.includes(p.level))throw Error('Invalid verified programme level: '+p.id);if(p.mode!=null&&!Array.isArray(p.mode))throw Error('mode must be an array: '+p.id);if(p.fields!=null&&!Array.isArray(p.fields))throw Error('fields must be an array: '+p.id)}
 }
 const published=data.programmes.filter(p=>p.publication==='published');
 const draftCount=data.programmes.length-published.length;
 const verified=published.filter(p=>p.verification.status==='verified');
 const pending=published.filter(p=>p.verification.status!=='verified');
 const pct=published.length?Math.round(verified.length/published.length*100):0;
 const progress=published.length?'<div class="progress"><span>'+verified.length+' of '+published.length+' verified</span><div class="bar" role="progressbar" aria-label="Programmes verified" aria-valuemin="0" aria-valuemax="100" aria-valuenow="'+pct+'"><div class="fill" style="width:'+pct+'%"></div></div></div>':'';
 const groups={};
 for(const p of verified)(groups[p.level]??=[]).push(p);
 const full=levels.filter(l=>groups[l]).map(l=>{
  const cards=groups[l].map(p=>{
   const v=p.verification,mode=p.mode&&p.mode.length?p.mode.map(esc).join(' · '):'Not specified by source';
   const fields=p.fields&&p.fields.length?'<div class="detail"><dt>Fields</dt><dd><ul>'+p.fields.map(f=>'<li>'+esc(f)+'</li>').join('')+'</ul></dd></div>':'';
   return '<article class="card verified"><div class="cardhead"><h3>'+esc(p.name)+'</h3><span class="pill ok">Verified</span></div><dl><div class="detail"><dt>Level</dt><dd>'+esc(p.level)+'</dd></div><div class="detail"><dt>Mode</dt><dd>'+mode+'</dd></div><div class="detail"><dt>Duration</dt><dd>'+esc(p.duration||'Not specified by source')+'</dd></div><div class="detail"><dt>Eligibility</dt><dd>'+esc(p.eligibility||'Not specified by source')+'</dd></div>'+fields+'</dl><p class="checked">Last verified: <time datetime="'+esc(v.lastVerified)+'">'+esc(v.lastVerified)+'</time></p><a href="'+esc(url(v.officialUrl,p.id+' officialUrl',true))+'" target="_blank" rel="noopener noreferrer">Check official AIOU source ↗</a></article>';
  }).join('');
  const id=l.toLowerCase().replace(/[^a-z0-9]+/g,'-');
  return '<section class="group" aria-labelledby="g-'+id+'"><h2 id="g-'+id+'">'+esc(l)+'</h2><div class="cards">'+cards+'</div></section>';
 }).join('');
 const pendingHtml=pending.length?'<section class="group" aria-labelledby="pending"><h2 id="pending">Still being verified</h2><p class="muted">These programme entries have not yet been confirmed against a current official AIOU source. No programme details are published until verification is complete.</p><div class="cards">'+pending.map(p=>'<article class="card pending"><h3>'+esc(p.name)+'</h3><span class="pill wait">Still being verified</span></article>').join('')+'</div></section>':'';
 const empty=published.length?'':'<section class="empty"><h2>Programme directory is being verified</h2><p>'+draftCount+' entries are currently in review. Programme entries are published only after current details are verified against an official AIOU source.</p></section>';
 const updated=data._meta&&data._meta.lastUpdated?data._meta.lastUpdated:'';
 const official=url(site.officialAiouUrl,'officialAiouUrl',true);
 return `<!doctype html>
<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><meta name="theme-color" content="#f67938"><meta name="description" content="AIOU Coaching programme information with clear verification status."><title>AIOU Programmes — AIOU Coaching</title>
<style>
:root{color-scheme:light;--orange:#f67938;--dark:#171717;--ink:#222;--muted:#626262;--line:#e6e2df;--soft:#fff3ec}*{box-sizing:border-box}body{margin:0;color:var(--ink);font:16px/1.6 system-ui,-apple-system,"Segoe UI",sans-serif}a{color:#ad4612;text-underline-offset:3px}a:focus-visible{outline:3px solid #1769c2;outline-offset:3px}.shell{width:min(1080px,100% - 32px);margin:auto}.skip{position:absolute;left:-9999px;top:8px;background:#171717;color:white;padding:8px}.skip:focus{left:12px;z-index:5}.header{display:flex;justify-content:space-between;align-items:center;gap:16px;flex-wrap:wrap;padding:22px 0}.brand{font-weight:850;color:var(--ink);font-size:21px;text-decoration:none}.brand span{color:var(--orange)}nav{display:flex;gap:10px;flex-wrap:wrap}nav a{padding:7px 12px;border:1px solid var(--line);border-radius:99px;color:var(--ink);font-size:13px;text-decoration:none}.hero{background:var(--dark);color:white;border-radius:20px;padding:clamp(24px,5vw,48px)}.eyebrow{color:#ffc39f;text-transform:uppercase;letter-spacing:.14em;font-size:11px;font-weight:800}.hero h1{font-size:clamp(27px,5vw,42px);line-height:1.12;max-width:780px;margin:12px 0}.hero p{max-width:720px;color:#e0e0e0}.progress{display:flex;align-items:center;gap:12px;color:#eee;font-size:13px}.bar{height:8px;max-width:340px;flex:1;border-radius:99px;background:#444;overflow:hidden}.fill{height:100%;background:var(--orange)}.notice{margin:20px 0;padding:15px 18px;background:var(--soft);border:1px solid #f0c9b2;border-radius:13px;color:#61361f;font-size:14px}.group{margin:34px 0}.group h2{font-size:21px;margin:0 0 12px;padding-bottom:8px;border-bottom:2px solid var(--line)}.muted{color:var(--muted);font-size:14px}.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,280px),1fr));gap:13px}.card{border:1px solid var(--line);border-radius:15px;padding:18px;background:white;min-width:0}.verified{border-color:#b9dfc4;background:#fcfffd}.pending{display:flex;align-items:center;justify-content:space-between;gap:12px;flex-wrap:wrap;background:#fffdfb}.card h3{font-size:17px;line-height:1.35;margin:0}.cardhead{display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:12px}.pill{border-radius:99px;padding:4px 9px;font-size:10px;font-weight:800;letter-spacing:.06em;text-transform:uppercase;white-space:nowrap}.ok{background:#eaf7ee;color:#176b35}.wait{background:#fff7ef;color:#854019;border:1px solid #f0d4c1}dl{margin:0 0 12px}.detail{display:grid;grid-template-columns:108px 1fr;gap:10px;margin:7px 0;font-size:13px}.detail dt{color:var(--muted);font-size:11px;font-weight:750;text-transform:uppercase}.detail dd{margin:0}.detail ul{margin:0;padding-left:17px}.checked{color:var(--muted);font-size:11px}.empty{margin:24px 0;padding:28px;background:var(--soft);border-radius:14px}.footer{border-top:1px solid var(--line);margin-top:40px;padding:22px 0 32px;color:var(--muted);font-size:12px}@media(max-width:620px){.shell{width:min(100% - 24px,1080px)}.header{align-items:flex-start;flex-direction:column}.hero{border-radius:16px}.pending{align-items:flex-start;flex-direction:column}.detail{grid-template-columns:1fr;gap:1px}}@media(prefers-reduced-motion:reduce){*{scroll-behavior:auto!important;transition:none!important;animation:none!important}}
</style></head><body><a class="skip" href="#main">Skip to programmes</a><div class="shell">
<header class="header"><a class="brand" href="${esc(site.bloggerUrl)}">AIOU <span>Coaching</span></a><nav aria-label="Primary navigation"><a href="${esc(site.bloggerUrl)}">Home</a><a href="${esc(site.toolsUrl)}">Free tools</a><a href="${esc(site.contactUrl)}">Contact</a></nav></header>
<main id="main"><section class="hero" aria-labelledby="title"><span class="eyebrow">Programme information · verification status</span><h1 id="title">Programme information, with verification made clear.</h1><p>Only details checked against a current official AIOU source are shown in full. Entries still being verified display their name and status only.</p>${progress}</section>
<div class="notice" role="note"><strong>Important:</strong> AIOU Coaching is independent and is not affiliated with, endorsed by, or an official representative of Allama Iqbal Open University. Programme availability, eligibility, fees and admission dates can change. Always rely on the current official <a href="${esc(official)}" target="_blank" rel="noopener noreferrer">AIOU website</a> for decisions.</div>
${empty}${full}${pendingHtml}</main>
<footer class="footer"><p><strong>AIOU Coaching</strong> is an independent educational support platform, not an official AIOU service.</p><p>For admission, programme, fee and policy information, confirm details directly with <a href="${esc(official)}" target="_blank" rel="noopener noreferrer">Allama Iqbal Open University</a>.</p><p>Generated from <code>data/programmes.json</code>${updated?' · Data last updated '+esc(updated):''}. Do not edit this generated file directly.</p></footer></div></body></html>
`;
}
function main(){
 if(!fs.existsSync(dataFile))throw Error('Missing data/programmes.json');
 if(!fs.existsSync(siteFile))throw Error('Missing data/services.json; this PR depends on PR-3');
 const data=JSON.parse(fs.readFileSync(dataFile,'utf8')),services=JSON.parse(fs.readFileSync(siteFile,'utf8'));
 if(!services.site)throw Error('data/services.json must contain site configuration at site');
 const html=render(data,services.site);
 if(check){if(!fs.existsSync(output)||fs.readFileSync(output,'utf8')!==html)throw Error('Generated programmes page is missing or stale; run node automation/scripts/build-portal-programmes.js');console.log('OK: generated programmes page is up to date.');return}
 fs.mkdirSync(path.dirname(output),{recursive:true});fs.writeFileSync(output,html);
 const total=data.programmes.length;
 const published=data.programmes.filter(p=>p.publication==='published');
 const verified=published.filter(p=>p.verification.status==='verified').length;
 const pending=published.length-verified;
 const drafts=total-published.length;
 console.log('Wrote site/portal/programmes.html');
 console.log('  total records:     '+total);
 console.log('  published:         '+published.length);
 console.log('  verified:          '+verified);
 console.log('  pending:           '+pending);
 console.log('  drafts (hidden):   '+drafts);
 if(published.length===0)console.log('  hero progress:     hidden (0 published)');
}
try{main()}catch(e){console.error(e.message);process.exit(1)}
