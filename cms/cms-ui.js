/* AIOU Coaching UI enhancements adapted from the supplied EduManage JavaScript.
   The existing cms.js remains the source of truth for Supabase auth, RLS and data workflows. */
(function(){
  'use strict';
  const sidebar=document.querySelector('.sidebar');
  const topbar=document.querySelector('.top');
  const nav=sidebar?.querySelector('.nav');
  if(!sidebar||!topbar||!nav||document.getElementById('mobileNavToggle')) return;

  sidebar.id='mainSidebar';
  const toggle=document.createElement('button');
  toggle.id='mobileNavToggle';
  toggle.type='button';
  toggle.setAttribute('aria-label','Open navigation');
  toggle.setAttribute('aria-controls','mainSidebar');
  toggle.setAttribute('aria-expanded','false');
  const toggleIcon='<img class="ico" src="./favicon.svg" alt="" aria-hidden="true">';
  toggle.innerHTML=toggleIcon;
  topbar.insertBefore(toggle,topbar.firstChild);

  function setMenu(open){
    sidebar.classList.toggle('is-open',open);
    toggle.setAttribute('aria-expanded',String(open));
    toggle.setAttribute('aria-label',open?'Close navigation':'Open navigation');
    toggle.innerHTML=toggleIcon;
  }
  toggle.addEventListener('click',()=>setMenu(!sidebar.classList.contains('is-open')));
  nav.querySelectorAll('[data-page]').forEach(link=>{
    link.addEventListener('click',()=>setMenu(false));
  });
  document.addEventListener('keydown',event=>{
    if(event.key==='Escape'&&sidebar.classList.contains('is-open')){
      setMenu(false);
      toggle.focus();
    }
  });
  window.matchMedia('(min-width: 761px)').addEventListener?.('change',event=>{
    if(event.matches)setMenu(false);
  });
})();