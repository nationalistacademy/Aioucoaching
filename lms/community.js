(() => {
  "use strict";
  const STORAGE_KEY = "aio-coaching-community-demo-v1";
  const $ = (selector, root = document) => root.querySelector(selector);
  const $$ = (selector, root = document) => [...root.querySelectorAll(selector)];
  const seed = [
    {id:"sample-1",course:"8601",title:"What is a useful way to organise an assignment answer?",body:"I understand the topic but want to make my answer easier to follow. What headings or structure have helped you explain ideas clearly?",author:"Sample learner",createdAt:"2026-12-24T09:30:00.000Z",helpful:4,source:"sample"},
    {id:"sample-2",course:"BS English",title:"How can I keep track of key themes while reading a text?",body:"I am trying to connect themes with short notes instead of writing long summaries. What note-taking approach works well for literature study?",author:"Sample learner",createdAt:"2026-12-23T13:15:00.000Z",helpful:3,source:"sample"},
    {id:"sample-3",course:"B.Ed",title:"Sharing ideas for a weekly revision routine",body:"How do you divide a larger topic into smaller revision sessions and check what you have understood?",author:"Sample learner",createdAt:"2026-12-22T08:00:00.000Z",helpful:2,source:"sample"},
    {id:"sample-4",course:"8602",title:"Where can I verify an official course or workshop update?",body:"For dates and official requirements, which AIOU pages should I check before relying on a shared post?",author:"Sample learner",createdAt:"2026-12-21T11:00:00.000Z",helpful:5,source:"sample"}
  ];
  let state = {threads:seed, filter:"All", search:"", sort:"latest", voted:[]};
  try {
    const stored = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
    if (stored && Array.isArray(stored.threads)) state = {...state, ...stored, threads:[...seed,...stored.threads.filter(t=>t && t.source==="local")]};
  } catch (_) {}
  const save = () => { try { localStorage.setItem(STORAGE_KEY, JSON.stringify({threads:state.threads.filter(t=>t.source==="local"),voted:state.voted})); } catch (_) { toast("Browser storage is unavailable. Your changes may not persist."); } };
  const escapeHTML = value => String(value).replace(/[&<>"']/g, char => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[char]));
  const timeLabel = iso => { const date = new Date(iso); if (Number.isNaN(date.getTime())) return "Recently"; return new Intl.DateTimeFormat(undefined,{month:"short",day:"numeric"}).format(date); };
  let toastTimer;
  function toast(message) { const node=$("#community-toast"); node.textContent=message; node.classList.add("show"); clearTimeout(toastTimer); toastTimer=setTimeout(()=>node.classList.remove("show"),2600); }
  function render() {
    let list=state.threads.filter(thread => (state.filter==="All" || thread.course===state.filter) && (thread.title+" "+thread.body+" "+thread.course).toLowerCase().includes(state.search.toLowerCase()));
    list.sort((a,b)=>state.sort==="helpful" ? b.helpful-a.helpful : new Date(b.createdAt)-new Date(a.createdAt));
    $("#result-count").textContent = list.length + (list.length===1 ? " discussion" : " discussions");
    $("#thread-list").innerHTML = list.map(thread => {
      const voted=state.voted.includes(thread.id);
      return `<article class="thread-card" data-thread-id="${escapeHTML(thread.id)}">
        <div class="thread-meta"><span class="course-tag">${escapeHTML(thread.course)}</span><span>${timeLabel(thread.createdAt)}</span><span>·</span><span>${thread.source==="sample"?"Example discussion":"Community question"}</span></div>
        <h3>${escapeHTML(thread.title)}</h3><p class="thread-body">${escapeHTML(thread.body)}</p>
        <div class="thread-bottom"><span class="thread-author">Posted by ${escapeHTML(thread.author)}</span><div class="thread-actions">
          <button class="helpful-btn" type="button" data-helpful="${escapeHTML(thread.id)}" aria-pressed="${voted}">${voted?"✓ Helpful":"♡ Helpful"} · ${thread.helpful}</button>
          <button class="report-btn" type="button" data-report="${escapeHTML(thread.id)}">Report</button>
        </div></div></article>`;
    }).join("");
    $("#empty-state").hidden = list.length!==0;
    $("#thread-list").hidden = list.length===0;
  }
  function setFilter(filter) {
    state.filter=filter;
    $$(".filter-chip").forEach(button=>{const active=button.dataset.filter===filter;button.classList.toggle("active",active);button.setAttribute("aria-pressed",String(active));});
    render();
  }
  const dialog=$("#ask-dialog");
  function openDialog(){if(typeof dialog.showModal==="function")dialog.showModal();else dialog.setAttribute("open","");$("#question-course").focus();}
  function closeDialog(){if(typeof dialog.close==="function")dialog.close();else dialog.removeAttribute("open");}
  $("#ask-open").addEventListener("click",openDialog);
  $("#empty-ask").addEventListener("click",openDialog);
  $("#ask-close").addEventListener("click",closeDialog);
  $("#ask-cancel").addEventListener("click",closeDialog);
  dialog.addEventListener("click",event=>{if(event.target===dialog)closeDialog();});
  $("#question-form").addEventListener("submit",event=>{
    event.preventDefault();
    const course=$("#question-course").value,title=$("#question-title").value.trim(),body=$("#question-body").value.trim();
    if(!course||title.length<8||body.length<15){toast("Choose a course and add a little more detail.");return;}
    if(/(?:\b\d{10,}\b|\b[A-Z]{2,}\d{4,}\b)/i.test(title+" "+body)){toast("Please remove phone numbers or student identifiers.");return;}
    const thread={id:"local-"+Date.now(),course,title,body,author:"You (this browser)",createdAt:new Date().toISOString(),helpful:0,source:"local"};
    state.threads.push(thread);save();setFilter("All");$("#thread-search").value="";state.search="";$("#question-form").reset();closeDialog();toast("Question added to this browser's demo community.");
  });
  $("#thread-search").addEventListener("input",event=>{state.search=event.target.value.trim();render();});
  $("#sort-select").addEventListener("change",event=>{state.sort=event.target.value;render();});
  $$(".filter-chip").forEach(button=>button.addEventListener("click",()=>setFilter(button.dataset.filter)));
  $("#thread-list").addEventListener("click",event=>{
    const helpful=event.target.closest("[data-helpful]");
    if(helpful){const id=helpful.dataset.helpful;const thread=state.threads.find(item=>item.id===id);if(!thread)return;const has=state.voted.includes(id);state.voted=has?state.voted.filter(item=>item!==id):[...state.voted,id];thread.helpful=Math.max(0,thread.helpful+(has?-1:1));save();render();return;}
    const report=event.target.closest("[data-report]");
    if(report){toast("Thanks. Reporting is a demo action; no report is sent to a moderator.");}
  });
  render();
})();