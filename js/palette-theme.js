(function(){
  if(window.aioPalette)return;
  var P={teal:['Teal Mint','#115e59','#0b3d3b','#f0fdfa'],neutral:['Modern Neutral','#374151','#111827','#f9fafb'],nordic:['Nordic Blue','#1d4ed8','#0f172a','#f8faff'],crimson:['Crimson Rose','#dc2626','#7f1d1d','#fff5f5'],violet:['Royal Violet','#7c3aed','#4c1d95','#faf5ff'],blush:['Blush Pink','#db2777','#9d174d','#fff1f6']};
  var A=['--aio-accent','--jt-primary','--jt-heading-hover','--aio-brand','--aio-primary','--accent','--aio-neu-accent'],D=['--aio-accent-dark','--jt-primary-hover','--aio-primary-strong','--aio-link','--aio-link-hover','--accent-dark'];
  function apply(k){var s=document.documentElement.style,p=P[k];
    A.forEach(function(n){p?s.setProperty(n,p[1]):s.removeProperty(n)});
    D.forEach(function(n){p?s.setProperty(n,p[2]):s.removeProperty(n)});
    p?s.setProperty('--accent-soft',p[3]):s.removeProperty('--accent-soft');}
  window.aioPalette=apply;
  var saved;try{saved=localStorage.getItem('ap_theme')}catch(e){}
  apply(saved);
  function ui(){
    var box=document.createElement('select');box.setAttribute('aria-label','Colour theme');
    box.style.cssText='position:fixed;left:12px;bottom:12px;z-index:1030;max-width:140px;padding:6px;border-radius:99px;border:1px solid #ccc;background:#fff;color:#222;font:12px system-ui';
    box.add(new Option('Theme: Default','orange'));
    for(var k in P)box.add(new Option(P[k][0],k));
    box.value=P[saved]?saved:'orange';
    box.onchange=function(){saved=box.value;try{localStorage.setItem('ap_theme',saved)}catch(e){}apply(saved);};
    document.body.appendChild(box);
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',ui):ui();
})();
