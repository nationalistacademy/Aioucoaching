#!/usr/bin/env node
/* Builds the AIOU programme directory pages from programmes.json.
   Run: node scripts/build-programmes.js
   Output: academic-library/programmes/index.html and <level>/overview.html
   Source data: AIOU public prospectus / Autumn 2026 eligibility schedule. No fees, no textbook content. */
const fs = require('node:fs');
const path = require('node:path');

const root = path.resolve(__dirname, '..');
const outDir = path.join(root, 'academic-library', 'programmes');
const data = JSON.parse(fs.readFileSync(path.join(outDir, 'programmes.json'), 'utf8'));

const CSS = `:root{--bg:#f4f7fb;--paper:#fff;--ink:#172338;--muted:#58677d;--line:#dce4ef;--blue:#174d7a;--teal:#087e83;--soft:#edf4fa;--warn:#fff4d8}
*{box-sizing:border-box}body{margin:0;background:var(--bg);color:var(--ink);font:16px/1.7 system-ui,Segoe UI,Arial,sans-serif}
main{max-width:1080px;margin:26px auto;padding:clamp(18px,4vw,42px);background:var(--paper);border:1px solid var(--line);border-radius:18px}
h1,h2,h3{line-height:1.25;color:var(--blue)}h1{font-size:clamp(1.8rem,4vw,2.6rem)}h2{margin-top:2.1rem;border-bottom:1px solid var(--line);padding-bottom:.45rem}h3{margin-top:1.4rem}
p,li{max-width:85ch}.muted{color:var(--muted)}.hero{background:linear-gradient(120deg,#eaf3fb,#e9f7f6);padding:22px;border-radius:14px}
.pill{display:inline-block;padding:4px 10px;background:var(--soft);border:1px solid var(--line);border-radius:999px;font-size:.85rem;margin:3px}
.card{border:1px solid var(--line);border-radius:13px;padding:16px;margin:12px 0;background:var(--paper)}
.callout{padding:14px 16px;background:var(--warn);border:1px solid #e5cf8b;border-radius:12px;margin:16px 0}
.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(220px,1fr));gap:12px}
a{color:#075f9e}nav{position:sticky;top:0;background:var(--paper);padding:10px 0;border-bottom:1px solid var(--line);z-index:2}nav a{margin-right:13px;white-space:nowrap}
table{width:100%;border-collapse:collapse;margin:14px 0;font-size:.95rem}td,th{border:1px solid var(--line);padding:9px;text-align:left;vertical-align:top}th{background:var(--soft)}
.pg-scroll{overflow-x:auto;max-width:100%}
table{min-width:600px}
td.pg-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;white-space:nowrap;font-weight:600}
td.pg-route{font-size:.9rem}
tr.pg-group th{background:var(--blue);color:#fff;font-size:.9rem;letter-spacing:.02em}
.pg-mode{display:inline-block;padding:1px 8px;border-radius:999px;border:1px solid var(--line);background:var(--soft);font-size:.8rem}
tbody[hidden]{display:none}
.dir-search{margin:16px 0}.dir-search label{display:block;font-weight:600;margin-bottom:6px}
.dir-search input{width:100%;padding:11px 14px;border:1px solid var(--line);border-radius:10px;background:var(--paper);color:inherit;font:inherit}
.dir-search input:focus-visible{outline:3px solid var(--teal);outline-offset:2px}
.dir-status{margin:6px 0;color:var(--muted);font-size:.9rem}
.dir-results{list-style:none;margin:10px 0 0;padding:0}
.dir-result{display:flex;flex-wrap:wrap;gap:4px 10px;align-items:baseline;padding:8px 0;border-bottom:1px dashed var(--line)}
.dir-result a{font-weight:600}
.dir-result span{color:var(--muted);font-size:.85rem}
.dir-more{margin:12px 0 0;font-size:.9rem}
.dir-level[hidden]{display:none}
footer{border-top:1px solid var(--line);margin-top:35px;padding-top:16px;color:var(--muted);font-size:.9rem}
@media(max-width:650px){main{margin:0;border:0;border-radius:0}nav{overflow:auto;white-space:nowrap}td,th{padding:7px}table{font-size:.9rem}}
@media(prefers-color-scheme:dark){:root{--bg:#0e1723;--paper:#172334;--ink:#e9eff8;--muted:#b0bfd2;--line:#34465d;--blue:#9bcaf4;--teal:#6ed4cf;--soft:#223349;--warn:#493c1c}.hero{background:linear-gradient(120deg,#20364c,#1d3b3b)}a{color:#9bcaf4}tr.pg-group th{color:#0e1723}}`;

const BLOGGER_DIRECTORY = 'https://aioucoaching.blogspot.com/p/programmes.html';
const LEVEL_ORDER = ['matric', 'intermediate', 'associate-degree', 'bs-bachelors', 'bed', 'masters', 'ms-mphil-phd', 'diplomas-certificates'];
const LEVEL_LABEL = {
  matric: 'Matric',
  intermediate: 'FA / FSc / I.Com',
  'associate-degree': 'Associate Degree',
  'bs-bachelors': 'BS & BBA',
  bed: 'B.Ed',
  masters: "Master's",
  'ms-mphil-phd': 'MS / MPhil / PhD',
  'diplomas-certificates': 'Diplomas & Certificates'
};

function nav(prefix, current) {
  const links = [
    ['Library Home', prefix + 'academic-library/index.html'],
    ['Programme Directory', prefix + 'academic-library/programmes/index.html'],
    ['Matric', prefix + 'academic-library/programmes/matric/overview.html'],
    ['FA/FSc/I.Com', prefix + 'academic-library/programmes/intermediate/overview.html'],
    ['AD', prefix + 'academic-library/programmes/associate-degree/overview.html'],
    ['BS', prefix + 'academic-library/programmes/bs-bachelors/overview.html'],
    ['B.Ed', prefix + 'academic-library/programmes/bed/overview.html'],
    ["Master's", prefix + 'academic-library/programmes/masters/overview.html'],
    ['MPhil/PhD', prefix + 'academic-library/programmes/ms-mphil-phd/overview.html'],
    ['Diplomas', prefix + 'academic-library/programmes/diplomas-certificates/overview.html'],
    ['Find a Book', prefix + 'academic-library/books/book-finding-guide.html'],
    ['Study App', prefix + 'app/index.html'],
    ['All Pages', prefix + 'site-directory.html']
  ];
  return `<nav aria-label="AIOU library">${links.map(([label, href]) => `<a href="${href}"${label === current ? ' aria-current="page"' : ''}>${label}</a>`).join('')}</nav>`;
}

function levelCard(level, prefix) {
  const count = level.groups.reduce((n, g) => n + g.programmes.length, 0);
  return `<div class="card"><h3>${level.title}</h3><p class="muted">${level.duration} · ${count} programme${count === 1 ? '' : 's'} listed</p><p>${level.entry}</p><a href="${prefix}${level.page}">Open ${LEVEL_LABEL[level.id]} guide →</a></div>`;
}

function esc(value) {
  return String(value).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}

function routeOf(group, programme) {
  return programme.route || group.route || group.name;
}

function table(level) {
  const groups = level.groups.map(group => {
    const body = group.programmes.map(p => {
      const route = routeOf(group, p);
      const key = [p.code, p.title, route, group.name, p.mode].join(' ').toLowerCase();
      return `<tr data-search="${esc(key)}" data-code="${esc(p.code)}"><td class="pg-code">${esc(p.code)}</td><td>${esc(p.title)}</td><td class="pg-route">${esc(route)}</td><td><span class="pg-mode">${esc(p.mode)}</span></td></tr>`;
    }).join('');
    return `<tbody data-group><tr class="pg-group"><th colspan="4">${esc(group.name)}</th></tr>${body}</tbody>`;
  }).join('');
  return `<div class="pg-scroll"><table><caption class="muted" style="caption-side:top;text-align:left;padding-bottom:6px">Programme codes from AIOU's Autumn 2026 eligibility schedule. “—” means AIOU published no programme code in that schedule; use the code on your admission offer. The entry route summarises the group AIOU lists the programme under; confirm actual eligibility in the official prospectus. Codes are factual identifiers; fees are not reproduced.</caption><thead><tr><th scope="col">Code</th><th scope="col">Programme</th><th scope="col">Entry route</th><th scope="col">Mode</th></tr></thead>${groups}</table></div>`;
}

function searchBlock(rootId) {
  return `<div class="dir-search"><label for="${rootId}-q">Search by programme code or name</label>
<input id="${rootId}-q" type="search" placeholder="e.g. 5055, MPhil Physics, B.Ed" autocomplete="off" spellcheck="false">
<p class="dir-status" data-dir-status role="status" aria-live="polite"></p></div>`;
}

function compactSearchBlock() {
  return `<div class="dir-search"><label for="dir-hub-q">Search by programme code or name</label>
<input id="dir-hub-q" type="search" placeholder="e.g. 5055, MPhil Physics, B.Ed" autocomplete="off" spellcheck="false" aria-controls="dir-hub-results">
<p class="dir-status" data-dir-status role="status" aria-live="polite"></p>
<ul class="dir-results" id="dir-hub-results"></ul>
<p class="dir-more"><a href="${BLOGGER_DIRECTORY}">Full searchable directory on Blogger</a> · <a href="../../app/index.html">Study App</a></p></div>`;
}

function compactSearchScript() {
  const items = data.levels.flatMap(level => level.groups.flatMap(group => group.programmes.map(p => ({ c: p.code, t: p.title, r: routeOf(group, p), g: group.name, l: level.title, u: level.page }))));
  const json = JSON.stringify(items).replace(/</g, '\\u003c').replace(/-->/g, '--\\u003e');
  return `<script>(function(){var items=${json};var root=document.getElementById('dir-hub');if(!root)return;var input=document.getElementById('dir-hub-q');var status=root.querySelector('[data-dir-status]');var list=document.getElementById('dir-hub-results');if(!input||!status||!list)return;var LIMIT=12;
function norm(v){return String(v).replace(/^0+/,'')}
function hit(it,q){var hay=(it.c+' '+it.t+' '+it.r+' '+it.g+' '+it.l).toLowerCase(),tokens=q.split(/\\s+/);for(var i=0;i<tokens.length;i++){var t=tokens[i];if(!t)continue;if(hay.indexOf(t)>-1)continue;if(/^[0-9]+$/.test(t)&&it.c&&norm(it.c)===norm(t))continue;return false}return true}
function row(it){var li=document.createElement('li');li.className='dir-result';var a=document.createElement('a');a.href=it.u;a.textContent=(it.c&&it.c!=='—'?it.c+' · ':'')+it.t;var span=document.createElement('span');span.textContent=it.r+' · '+it.l;li.appendChild(a);li.appendChild(span);return li}
function run(){var q=input.value.trim().toLowerCase();list.textContent='';if(!q){status.textContent=items.length+' programmes. Type a code or name, or open the full table on Blogger.';return}var hits=items.filter(function(it){return hit(it,q)});hits.slice(0,LIMIT).forEach(function(it){list.appendChild(row(it))});status.textContent=hits.length?(hits.length+' match'+(hits.length===1?'':'es')+(hits.length>LIMIT?' — first '+LIMIT+' shown; open the full table on Blogger':'')+'.'):'No programme matches. Check the code on your admission offer or open the full table on Blogger.'}
input.addEventListener('input',run);run();})();<\/script>`;
}

function directorySections(headingTag) {
  return data.levels.map(level => `<section class="dir-level" data-dir-level="${level.id}" aria-labelledby="dir-${level.id}">
<${headingTag} id="dir-${level.id}">${esc(level.title)}</${headingTag}>
<p class="muted">${esc(level.duration)} · ${esc(level.entry)}</p>
${table(level)}
</section>`).join('\n');
}

function searchScript(rootId) {
  return `<script>(function(){var root=document.getElementById('${rootId}');if(!root)return;var input=root.querySelector('input[type="search"]');var status=root.querySelector('[data-dir-status]');if(!input||!status)return;var rows=Array.prototype.slice.call(root.querySelectorAll('tr[data-search]'));var groups=Array.prototype.slice.call(root.querySelectorAll('tbody[data-group]'));var levels=Array.prototype.slice.call(root.querySelectorAll('[data-dir-level]'));var total=rows.length;
function norm(v){return String(v).replace(/^0+/,'')}
function hit(row,q){var hay=(row.getAttribute('data-search')||'').toLowerCase(),code=row.getAttribute('data-code')||'',tokens=q.split(/\\s+/);for(var i=0;i<tokens.length;i++){var t=tokens[i];if(!t)continue;if(hay.indexOf(t)>-1)continue;if(/^[0-9]+$/.test(t)&&code&&norm(code)===norm(t))continue;return false}return true}
function run(){var q=input.value.trim().toLowerCase(),shown=0;rows.forEach(function(row){var ok=!q||hit(row,q);row.hidden=!ok;if(ok)shown++});groups.forEach(function(tb){var any=Array.prototype.slice.call(tb.querySelectorAll('tr[data-search]')).some(function(r){return !r.hidden});tb.hidden=!any});levels.forEach(function(sec){var any=Array.prototype.slice.call(sec.querySelectorAll('tbody[data-group]')).some(function(tb){return !tb.hidden});sec.hidden=!any});status.textContent=q?(shown?shown+' of '+total+' programmes match “'+input.value.trim()+'”':'No programme matches “'+input.value.trim()+'”. Check the code on your admission offer or clear the search.'):total+' programmes listed.'}
input.addEventListener('input',run);run();})();<\/script>`;
}

function legalNote(level) {
  return `<section class="card"><h3>Independence, copyright and accuracy</h3>
<p>AIOU Coaching is an independent study-support project. It is <b>not affiliated with, endorsed by or an official representative of</b> Allama Iqbal Open University.</p>
<p>This page lists only <b>factual programme names, codes, modes and entry summaries</b> taken from AIOU's public prospectus and eligibility schedule. It does not reproduce AIOU textbooks, chapters, past papers, assignment solutions, keybooks or paid course packs, and it does not mirror official PDFs. Study material must be downloaded from AIOU's own portal.</p>
<p>Programme codes, schemes of study and eligibility change between semesters. Confirm the code printed on your admission offer, course allocation and LMS before you buy books or plan a semester. ${level ? `For this level, start from the <a href="${level.official[0]}" rel="noopener">official AIOU source</a>.` : ''}</p>
<p>Codes were cross-checked on 30 November 2026 against AIOU's Autumn 2026 eligibility schedule and programme pages. AIOU programme pages publish course codes but usually not programme codes, so a code that does not appear in the Autumn 2026 schedule is shown as “—”, not guessed.</p></section>`;
}

function shell({ title, description, canonical, prefix, navLabel, body }) {
  return `<!doctype html><html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${title}</title><meta name="description" content="${description}"><meta name="robots" content="index,follow,max-image-preview:large">
<link rel="canonical" href="${canonical}"><meta property="og:type" content="article"><meta property="og:title" content="${title}"><meta property="og:description" content="${description}"><meta property="og:url" content="${canonical}">
<style>${CSS}</style></head><body><main><header><p class="muted">AIOU COACHING · ACADEMIC TUTOR LIBRARY</p><h1>${title.split('|')[0].trim()}</h1><p class="muted">Programme codes · Entry routes · Official sources · Independent study guidance</p></header>
${nav(prefix, navLabel)}
${body}
<footer><b>Source and accuracy note:</b> Programme offerings, codes and eligibility change by semester. Verify the active AIOU prospectus and your own admission record before acting. This library provides original explanations and navigation; it does not replace AIOU's official textbook, prospectus or tutor instructions.<br>
<a href="https://www.aiou.edu.pk/prospectus" rel="noopener">AIOU Official Prospectus</a> · <a href="https://online.aiou.edu.pk/LIVE_SITE/books%20soft_NSII.asp" rel="noopener">AIOU Official Soft Books Search</a> · <a href="${prefix}site-directory.html">All pages</a> · <a href="${prefix}app/index.html">Study App</a></footer></main></body></html>`;
}

const INTRO = {
  matric: {
    lead: 'Matric (SSC) AIOU ka pehla formal milestone hai. Is level par General, Science, Dars-e-Nizami aur Open Courses ke alag programme codes hain — inhe mix karna course selection ko ghalat kar deta hai.',
    points: [
      'Matric General aur Science ka scheme of study aur course codes alag hain; admission record par jo group likha hai wahi follow karein.',
      'Science group mein practical/lab-based subjects include hote hain; General group mein elective choice zyada hoti hai.',
      'Dars-e-Nizami route deeni madaris ke students ke liye hai; iske course codes 200-series mein hain.'
    ],
    study: [
      'Har semester mein assigned courses ki unit list official soft books se download karein aur unit outcomes note karein.',
      'Assignments apni understanding se likhein; tutor feedback ko next assignment se pehle apply karein.',
      'Exam se pehle definitions, diagrams aur solved examples ka apna summary sheet banayein.'
    ],
    extra: `<div class="callout"><b>Matric ki detailed library:</b> course codes, book guides, Science aur Dars-e-Nizami ke alag pages already available hain. <a href="course-codes/index.html">Course codes</a> · <a href="books/index.html">Book guides</a> · <a href="science/index.html">Science group</a> · <a href="dars-e-nizami/index.html">Dars-e-Nizami</a> · <a href="study-guide.html">Study guide</a></div>`
  },
  intermediate: {
    lead: 'Intermediate (HSSC) 12 saal ki education ka milestone hai. AIOU par FA General, I.Com, FSc Pre-Medical, FSc Pre-Engineering, Dars-e-Nizami aur Open Courses ke separate programme codes hain.',
    points: [
      'Subject combination aapki agla degree route decide karti hai: FSc science subjects ke liye, I.Com commerce ke liye, FA humanities ke liye.',
      'Pre-Medical aur Pre-Engineering dono ke liye Matric Science base chahiye; eligibility prospectus se confirm karein.',
      'Dars-e-Nizami aur Deeni Madaris open courses un students ke liye hain jo deeni taleem ko formal HSSC ke sath jodna chahte hain.'
    ],
    study: [
      'Har subject ke liye weekly 2 focused sessions rakhein; numerical subjects mein daily written practice karein.',
      'Textbook ke units ko learning outcomes ke sath match karein, sirf reading par depend na karein.',
      'Past assignment mistakes ki alag notebook banayein aur exam se pehle revise karein.'
    ],
    extra: ''
  },
  'associate-degree': {
    lead: 'Associate Degree do saal ka undergraduate programme hai jo 12 saal ki education ke baad start hota hai. AIOU par Arts, Commerce, Business Administration, Science aur multiple subject-based AD programmes available hain.',
    points: [
      'AD Arts (BA General) aur AD Commerce (B.Com) sab se purane aur flexible routes hain; subject-based AD programmes ka apna code aur scheme hai.',
      'AD ke baad BS 2-year (AD-based) route mil sakta hai, lekin relevant AD aur minimum credit hours ki shart hoti hai.',
      'Face-to-Face AD programmes sirf selected campuses/regions mein offered hote hain; ODL route ghar se study ke liye hai.'
    ],
    study: [
      'Pehle semester mein compulsory courses par focus karein; elective selection programme coordinator se confirm karein.',
      'Har course ke credit hours note karein — degree completion ka plan credit hours par bana hota hai.',
      'Agar BS 2-year mein jana hai to AD ke relevant subjects aur 60+ credit hours ka record pehle se check karein.'
    ],
    extra: ''
  },
  'bs-bachelors': {
    lead: 'BS programme ka code sirf naam nahi batata — wo aapka entry route bhi batata hai. 4-year HSSC-based, 2.5-year BA/BSc-based aur 2-year AD-based programmes ke codes alag hain, halanki degree ka naam same lag sakta hai.',
    points: [
      'HSSC-based 4-year programme 12 saal ki education ke baad start hota hai (e.g. 5058 BS English).',
      'BA/BSc-based 2.5-year programme 14 saal ki education wale students ke liye hai (e.g. 5596 BS English).',
      'AD-based 2-year programme relevant Associate Degree aur minimum 60 credit hours maangta hai (e.g. 5604 BS English).',
      'BBA ke bhi teen entry routes hain: Intermediate (5055), BA/BSc (5593) aur AD-based (5601).'
    ],
    study: [
      'Apna programme code admission offer se copy karein aur usi code ki scheme of studies prospectus se download karein.',
      'Semester load plan karein: compulsory, major, allied aur optional courses ko mix karein — sab aik semester mein na lein.',
      'Final year mein internship/research/capstone ki requirement pehle se check karein taake last semester pressure na ho.'
    ],
    extra: `<div class="callout"><b>Common mistake:</b> log "BS English" search karke pehla code choose kar lete hain. Same naam ke teen codes hone ki wajah se entry route aur duration ghalat ho jata hai. Admission offer par likha code hi final hai.</div>`
  },
  bed: {
    lead: 'B.Ed AIOU ka teacher-education programme hai jo entry qualification ke hisab se 4-year, 2.5-year, 2-year (ADE-based) aur 1.5-year routes mein offered hai.',
    points: [
      '4-year B.Ed 12 saal ki education ke baad start hota hai aur Elementary, Secondary, Science, Special Education, SLM aur DNFE specializations mein available hai.',
      'ADE holders ke liye 2-year B.Ed routes hain (5619–5623); yeh un teachers ke liye fast track hai jinke paas Associate Degree in Education hai.',
      '1.5-year B.Ed 16 saal ki education wale graduates ke liye hai (5008 general, 5082 Special Education).'
    ],
    study: [
      'Teaching practice aur workshop attendance ko degree ka core hissa samjhein, sirf written assignments par focus na karein.',
      'Har pedagogy course ke lesson-plan formats ko apne subject ke sath practice karein.',
      'Special Education route mein impairment-specific terminology aur assessment methods par extra reading karein.'
    ],
    extra: ''
  },
  masters: {
    lead: 'AIOU ke current master-level offerings compact hain: MBA (business aur non-business graduates ke liye) aur MSc sirf continuing students ke liye. Purane MA programmes ki jagah zyada tar BS 2.5-year route ne le li hai.',
    points: [
      'MBA 1.5-year route un graduates ke liye hai jinke paas 16 saal ki business education hai (1427).',
      'MBA 2-year route 16 saal ki kisi bhi discipline ke graduates ke liye hai (1428).',
      'MSc mein fresh admission available nahi; continuing students apna registered scheme follow karein.',
      'Agar aapka target MA tha, to official prospectus mein relevant BS 2.5-year programme dekhein — degree equivalence AIOU/HEC se confirm karein.'
    ],
    study: [
      'Case studies aur numerical analysis par focus karein; MBA mein application zyada important hai than rote learning.',
      'Har course ke learning outcomes ko real workplace scenario se jodein.',
      'Research/project course ho to supervisor aur timeline semester ke start mein finalize karein.'
    ],
    extra: ''
  },
  'ms-mphil-phd': {
    lead: 'MPhil/MS aur PhD research degrees hain: coursework ke baad thesis. AIOU par MPhil/MS programmes Arabic & Islamic Studies, Education, Sciences aur Social Sciences faculties mein offered hote hain; PhD ke liye MPhil/MS base chahiye.',
    points: [
      'MPhil/MS ke liye 16 saal ki education (BS/MSc) relevant subject mein, minimum second division ya equivalent CGPA, aur departmental test/interview zaroori hai.',
      'PhD ke liye MPhil/MS relevant field mein first division ya 3.0/4.0 CGPA chahiye; admission test/interview AIOU policy ke mutabiq hota hai.',
      'Coursework mein research methods, advanced theory aur seminar courses hote hain; thesis 30–36 credit hours tak ja sakti hai (programme-specific).',
      'Face-to-Face mode zyada tar Islamabad campus/selected regions mein hai; ODL research programmes limited hain.'
    ],
    study: [
      'Admission se pehle research area aur available supervisor check karein — topic aur supervisor ka match bohat important hai.',
      'Literature review ke liye original papers parhein; citations HEC/AIOU approved style mein rakhein.',
      'Synopsis defence se pehle methodology, sampling aur ethics approval clear karein.',
      'Thesis mein plagiarism, data fabrication aur AI-generated text ko verified research ke tor par pesh karna strictly mana hai.'
    ],
    extra: `<div class="callout"><b>Research integrity:</b> AIOU Coaching research guidance aur structure help deta hai. Thesis, synopsis ya publication ka actual research aur writing student ki apni zimmedari hai. Fabricated data, ghost-writing ya fake citations allowed nahi.</div>`
  },
  'diplomas-certificates': {
    lead: 'Diplomas, Postgraduate Diplomas (PGD) aur certificates AIOU ka skill-based route hain. Ye short programmes hain jo 14-year graduates, 12-year students aur matric-pass learners ke liye alag alag entry points dete hain.',
    points: [
      'PGD programmes 14 saal ki education ke baad 1 saal ke professional qualification ke tor par offered hote hain (TEFL, HRM, ECE, Criminology, Data Science waghera).',
      'Diplomas mein Islamic Law, Islamic Finance, Library & Information Sciences aur Literacy/NFE shamil hain.',
      'Certificates short skill courses hain: Arabic, Tajweed, IFTAA, Special Education, Librarianship, Kitchen Gardening waghera.',
      'ATTC Arabic teachers ke liye certificate course hai jo 12 saal ki education par available hai.'
    ],
    study: [
      'Programme code se confirm karein ke aap ODL ya Face-to-Face offering mein hain.',
      'Short programme mein har course ka weight zyada hota hai; aik course fail hone par duration barh sakti hai.',
      'Certificate ko degree samajh kar degree-level job ke liye claim na karein — equivalence official authority se confirm karein.'
    ],
    extra: ''
  }
};

/* ---------- level pages ---------- */
/* Matric has a hand-curated page with separate course-code, book, science and
   Dars-e-Nizami libraries; it is intentionally not regenerated here. */
for (const id of LEVEL_ORDER.filter(levelId => levelId !== 'matric')) {
  const level = data.levels.find(l => l.id === id);
  const intro = INTRO[id];
  if (!level || !intro) throw new Error('Missing level or intro: ' + id);
  const idx = LEVEL_ORDER.indexOf(id);
  const prev = idx > 0 ? data.levels.find(l => l.id === LEVEL_ORDER[idx - 1]) : null;
  const next = idx < LEVEL_ORDER.length - 1 ? data.levels.find(l => l.id === LEVEL_ORDER[idx + 1]) : null;
  const prefix = '../../../';
  const body = `<section class="hero"><span class="pill">${level.duration}</span><span class="pill">${level.groups.reduce((n, g) => n + g.programmes.length, 0)} programme codes</span><span class="pill">Autumn 2026 source</span>
<p>${intro.lead}</p></section>
<h2>Official programme codes</h2>
${table(level)}
<h2>Entry routes and what to watch</h2><ul>${intro.points.map(p => `<li>${p}</li>`).join('')}</ul>
${intro.extra}
<h2>How AIOU study works at this level</h2><ol>${intro.study.map(p => `<li>${p}</li>`).join('')}</ol>
<h2>Official sources for this level</h2><ul>${level.official.map(u => `<li><a href="${u}" rel="noopener">${u.replace('https://', '')}</a></li>`).join('')}
<li><a href="https://www.aiou.edu.pk/prospectus" rel="noopener">AIOU prospectus hub — current schemes of study</a></li>
<li><a href="https://online.aiou.edu.pk/LIVE_SITE/books%20soft_NSII.asp" rel="noopener">AIOU Soft Books — search by your course code</a></li></ul>
${legalNote(level)}
<p class="muted">Other levels: ${prev ? `<a href="../${prev.id}/overview.html">← ${prev.title}</a>` : ''} ${next ? `<a href="../${next.id}/overview.html">${next.title} →</a>` : ''} · <a href="../index.html">All programmes</a></p>`;

  const html = shell({
    title: `${level.title} Programmes & Codes | AIOU Coaching`,
    description: `AIOU ${level.title} programme list with official programme codes, entry routes, study guidance and legal source notes.`,
    canonical: `https://nationalistacademy.github.io/AIOUN-Coaching/academic-library/programmes/${id}/overview.html`,
    prefix,
    navLabel: LEVEL_LABEL[id],
    body
  });
  fs.writeFileSync(path.join(outDir, id, 'overview.html'), html);
  console.log('written', path.relative(root, path.join(outDir, id, 'overview.html')));
}

/* ---------- directory hub ---------- */
const total = data.levels.reduce((n, l) => n + l.groups.reduce((m, g) => m + g.programmes.length, 0), 0);
const hubBody = `<section class="hero"><span class="pill">${data.levels.length} levels</span><span class="pill">${total} programme codes</span><span class="pill">Matric → PhD</span>
<h2>AIOU ka poora programme system, aik jagah</h2>
<p>Yeh directory AIOU ke public prospectus aur Autumn 2026 eligibility schedule se banayi gayi hai. Har level ka apna page hai jahan programme codes, entry routes aur study guidance milti hai. Fees intentionally shamil nahi — wo har semester badalti hain aur official schedule se confirm karni chahiye.</p>
<div class="callout"><b>Independent project:</b> AIOU Coaching ka AIOU se koi official taluq nahi. Hum sirf factual programme names/codes list karte hain aur official sources tak guide karte hain. Textbooks, past papers ya paid material copy/re-host nahi kiya jata.</div></section>
<h2>Levels</h2><div class="grid">${data.levels.map(l => levelCard(l, '')).join('')}</div>
<h2 id="search-all">Search all programmes</h2>
<p>Programme ka code ya naam likh kar compact lookup chalayein; result aapko us level ki guide par le jayega. Poori searchable directory <a href="${BLOGGER_DIRECTORY}">Blogger page</a> par hai — yahan duplicate 255-row table nahi rakhi. Search browser mein chalti hai; koi data server par nahi jata.</p>
<div id="dir-hub">
${compactSearchBlock()}
</div>
${compactSearchScript()}
<h2>How the AIOU system fits together</h2>
<div class="card"><ol>
<li><b>Level:</b> Matric → Intermediate → Associate Degree / BS → Master's → MPhil/MS → PhD. Har step ki apni eligibility hai; rasta seedha hona zaroori nahi.</li>
<li><b>Programme code:</b> Aapki degree ka exact identifier. Same degree name ke multiple codes ho sakte hain (entry route ke hisab se). Admission offer par likha code final hota hai.</li>
<li><b>Semester:</b> AIOU ODL programmes semester-based hain. Har semester mein course registration, study material, assignments, workshop aur exam hote hain.</li>
<li><b>Course code:</b> Programme code se alag hota hai. Course code se official Soft Books portal par textbook milti hai.</li>
<li><b>Assessment:</b> Assignments + workshop participation + final exam. Research degrees mein coursework ke baad thesis.</li>
<li><b>Verification:</b> Har step prospectus, LMS aur regional office se confirm karein. Codes aur schemes badal sakti hain.</li>
</ol></div>
<h2>Source policy</h2>
<p>Data source: AIOU <a href="${data.source.prospectus}" rel="noopener">prospectus hub</a> and <a href="${data.source.eligibility}" rel="noopener">Autumn 2026 eligibility schedule</a> (accessed 30 November 2026). We list programme code, title and mode only. We do not copy fee tables, textbook chapters, assignment solutions, past papers or keybooks, and we do not host AIOU PDFs. See <a href="../../docs/ACADEMIC-INTEGRITY-AND-LEGAL-GUARDRAILS.md">academic integrity and legal guardrails</a> and the site <a href="../../p/disclaimer.html">disclaimer source</a>.</p>
${legalNote(null)}
<p class="muted">Data file: <a href="programmes.json">programmes.json</a> · Generator: <a href="../../scripts/build-programmes.js">scripts/build-programmes.js</a> · Last built: ${data.updated}</p>`;

const hubHtml = shell({
  title: 'AIOU Programme Directory — Matric to MPhil & PhD | AIOU Coaching',
  description: 'Complete AIOU programme directory from Matric to MPhil/PhD with official programme codes, entry routes, study guidance and source notes.',
  canonical: 'https://nationalistacademy.github.io/AIOUN-Coaching/academic-library/programmes/index.html',
  prefix: '../../',
  navLabel: 'Programme Directory',
  body: hubBody
});
fs.writeFileSync(path.join(outDir, 'index.html'), hubHtml);
console.log('written', path.relative(root, path.join(outDir, 'index.html')));

/* ---------- Blogger Page body: p/programmes.html ---------- */
/* Body fragment only: the Blogger theme owns the document shell, navigation,
   page title, footer and metadata. Publish manually and verify in Blogger preview. */
const allProgrammes = data.levels.reduce((n, l) => n + l.groups.reduce((m, g) => m + g.programmes.length, 0), 0);
const codedProgrammes = data.levels.reduce((n, l) => n + l.groups.reduce((m, g) => m + g.programmes.filter(p => p.code !== '—').length, 0), 0);

const BLOGGER_CSS = `.apd{--apd-line:var(--jt-border-light,#e3e8ef);--apd-soft:var(--glass-bg-soft,rgba(255,255,255,.45));--apd-accent:var(--jt-primary,#f67938);margin:0 0 1.5rem;color:inherit}
.apd *{box-sizing:border-box}
.apd .dir-search{margin:1rem 0}
.apd .dir-search label{display:block;font-weight:700;margin:0 0 .45rem}
.apd .dir-search input{width:100%;padding:12px 16px;border:1px solid var(--apd-line);border-radius:999px;background:var(--glass-bg,#fff);color:inherit;font:inherit}
.apd .dir-search input:focus-visible{outline:3px solid var(--apd-accent);outline-offset:2px}
.apd .dir-status{margin:.5rem 0 0;font-size:.9rem;opacity:.85}
.apd .apd-jump{display:flex;flex-wrap:wrap;gap:8px;margin:1.1rem 0 0;padding:0;list-style:none}
.apd .apd-jump a{display:inline-block;padding:5px 13px;border:1px solid var(--apd-line);border-radius:999px;background:var(--apd-soft);font-size:.85rem;font-weight:600;text-decoration:none;color:inherit}
.apd .apd-jump a:hover,.apd .apd-jump a:focus-visible{background:var(--apd-accent);color:#fff;border-color:var(--apd-accent)}
.apd .dir-level{margin-top:1.9rem}
.apd .dir-level>p{font-size:.92rem;opacity:.85}
.apd .pg-scroll{overflow-x:auto;max-width:100%;border-radius:12px}
.apd table{width:100%;min-width:600px;border-collapse:collapse;margin:.7rem 0 0;font-size:.92rem}
.apd th,.apd td{border:1px solid var(--apd-line);padding:8px 10px;text-align:start;vertical-align:top}
.apd thead th{background:var(--apd-soft);font-size:.82rem;text-transform:uppercase;letter-spacing:.03em}
.apd .pg-code{font-family:ui-monospace,SFMono-Regular,Menlo,monospace;font-weight:700;white-space:nowrap}
.apd .pg-route{font-size:.88rem}
.apd .pg-mode{display:inline-block;padding:1px 8px;border:1px solid var(--apd-line);border-radius:999px;background:var(--apd-soft);font-size:.78rem;white-space:nowrap}
.apd tr.pg-group th{background:var(--apd-accent);color:#fff;text-align:start;font-size:.85rem}
.apd .apd-note{padding:12px 14px;border-inline-start:4px solid var(--apd-accent);background:var(--apd-soft);border-radius:10px}
.apd [hidden]{display:none!important}
@media(max-width:600px){.apd table{font-size:.88rem}.apd th,.apd td{padding:7px 8px}}
@media(prefers-reduced-motion:reduce){.apd *{transition:none!important;animation:none!important}}`;

const bloggerHtml = `<!-- PAGE: Programmes | URL: /p/programmes.html
     Search description: Search AIOU programme codes from Matric to PhD by code or name, with entry route, study mode and official source notes.
     Body fragment only. Theme renders the title and global navigation; publish manually and check Blogger preview first. -->
<div class="key-takeaways" role="note"><strong>Quick answer</strong><p>AIOU ke ${allProgrammes} programmes Matric (SSC) se PhD tak aik hi searchable list mein. Programme ka code ya naam likh kar filter karein; har row entry route aur study mode dikhati hai. Yeh AIOU ka official page nahi — admission se pehle prospectus aur apne admission offer se code confirm karein.</p></div>
<style>${BLOGGER_CSS}</style>
<div class="apd" id="apd">
<p>Yeh directory AIOU ke public prospectus aur Autumn 2026 eligibility schedule se banayi gayi hai. Ismein ${allProgrammes} programmes hain, jin mein se ${codedProgrammes} ke programme codes official schedule mein mile. Jahan AIOU ne programme code publish nahi kiya, wahan “—” likha hai — code guess nahi kiya gaya.</p>
<p>Search box programme code (jaise 5055) aur naam (jaise MPhil Physics) dono par kaam karta hai. Poori list browser mein filter hoti hai; aap ka search text server par nahi jata.</p>
${searchBlock('apd')}
<nav class="apd-jump" aria-label="Programme levels">${data.levels.map(l => `<a href="#dir-${l.id}">${esc(l.title)}</a>`).join('')}</nav>
${directorySections('h2')}
<h2>Programme code aur course code mein farq</h2>
<ul>
<li><b>Programme code</b> aapki degree ka identifier hai (jaise BBA 5055). Same degree ke multiple codes ho sakte hain — entry route ke hisab se.</li>
<li><b>Course code</b> aik subject/book ka identifier hai (jaise 9401). Course code se AIOU Soft Books portal par textbook milti hai.</li>
<li>Admission offer, course allocation aur LMS par jo code likha hai wahi final hai. Directory sirf planning aur verification ke liye hai.</li>
</ul>
<h2>Source, accuracy aur legal note</h2>
<p class="apd-note">AIOU Coaching is an independent study-support project. It is <b>not affiliated with, endorsed by or an official representative of</b> Allama Iqbal Open University. This page lists factual programme names, codes, entry routes and study modes only. It does not reproduce textbooks, past papers, assignment solutions, keybooks or paid course packs, and it does not host AIOU PDFs.</p>
<p>Programme codes, schemes of study and eligibility change between semesters. Codes were cross-checked on 30 November 2026 against the Autumn 2026 eligibility schedule and AIOU programme pages. Confirm the code printed on your admission offer before buying books or planning a semester. Found an error? <a href="/p/contact.html">Report it on the contact page</a>.</p>
<ul>
<li><a href="https://www.aiou.edu.pk/prospectus" rel="noopener">AIOU official prospectus</a> — current schemes of study and eligibility</li>
<li><a href="https://aiou.edu.pk/sites/default/files/2026-07/Eligibility%20&amp;%20Fee%20Autumn%202026.pdf" rel="noopener">Autumn 2026 eligibility and fee schedule</a> — programme codes used here</li>
<li><a href="https://online.aiou.edu.pk/LIVE_SITE/books%20soft_NSII.asp" rel="noopener">AIOU Soft Books search</a> — find material by course code</li>
</ul>
</div>
${searchScript('apd')}`;
fs.writeFileSync(path.join(root, 'p', 'programmes.html'), bloggerHtml);
console.log('written p/programmes.html');
