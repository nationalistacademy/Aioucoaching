(function(){
  if(window.aioPalette)return;
  var P={
    teal:['Teal Mint','#115e59','#0b3d3b','#f0fdfa'],
    neutral:['Modern Neutral','#374151','#111827','#f9fafb'],
    nordic:['Nordic Blue','#1d4ed8','#0f172a','#f8faff'],
    crimson:['Crimson Rose','#dc2626','#7f1d1d','#fff5f5'],
    violet:['Royal Violet','#7c3aed','#4c1d95','#faf5ff'],
    blush:['Blush Pink','#db2777','#9d174d','#fff1f6'],
    smoky:['Smoky Lavender','#292531','#17151c','#e2dde7'],
    mocha:['Warm Mocha','#382a28','#211b1a','#e8d8ce'],
    forest:['Forest & Olive','#344b3a','#17251f','#f1ebdd'],
    slate:['Midnight Slate','#1e263b','#111522','#dce3ef'],
    burgundy:['Burgundy Rose','#421b29','#1d1015','#f1dde0']
  };
  var TKEY='ap_theme', CKEY='ap_custom_theme', CDEF={ac:'#292531',dark:'#17151c',soft:'#e2dde7'};
  function hex(v,d){return /^#[0-9a-f]{6}$/i.test(v||'')?v:d;}
  function readCustom(){
    var c={};try{c=JSON.parse(localStorage.getItem(CKEY)||'null')||{}}catch(e){}
    return {ac:hex(c.ac,CDEF.ac),dark:hex(c.dark,CDEF.dark),soft:hex(c.soft,CDEF.soft)};
  }
  function writeCustom(c){try{localStorage.setItem(CKEY,JSON.stringify(c))}catch(e){}}
  function lum(h){
    var r=parseInt(h.substr(1,2),16)/255,g=parseInt(h.substr(3,2),16)/255,b=parseInt(h.substr(5,2),16)/255;
    function ch(v){return v<=.03928?v/12.92:Math.pow((v+.055)/1.055,2.4)}
    return .2126*ch(r)+.7152*ch(g)+.0722*ch(b);
  }
  function ink(h){return lum(h)>.2?'#111827':'#ffffff';}
  var A=['--aio-accent','--jt-primary','--jt-heading-hover','--aio-brand','--aio-primary','--accent','--aio-neu-accent'],D=['--aio-accent-dark','--jt-primary-hover','--aio-primary-strong','--aio-link','--aio-link-hover','--accent-dark'];
  function apply(k){
    var s=document.documentElement.style,p;
    if(k==='custom'){var c=readCustom();p=['Customized',c.ac,c.dark,c.soft];}
    else{p=P[k];}
    A.forEach(function(n){p?s.setProperty(n,p[1]):s.removeProperty(n)});
    D.forEach(function(n){p?s.setProperty(n,p[2]):s.removeProperty(n)});
    p?s.setProperty('--accent-soft',p[3]):s.removeProperty('--accent-soft');
    if(k==='custom'){s.setProperty('--accent-ink',ink(p[1]));s.setProperty('--accent-dark-ink',ink(p[2]));s.setProperty('--aio-custom-bg',p[3]);}
    else{s.removeProperty('--accent-ink');s.removeProperty('--accent-dark-ink');s.removeProperty('--aio-custom-bg');}
  }
  window.aioPalette=apply;
  window.aioPaletteCustom={
    get:readCustom,
    set:function(c){
      var v=readCustom();
      if(c){v.ac=hex(c.ac,v.ac);v.dark=hex(c.dark,v.dark);v.soft=hex(c.soft,v.soft);}
      writeCustom(v);apply('custom');return v;
    }
  };
  var saved;try{saved=localStorage.getItem(TKEY)}catch(e){}
  apply(saved==='custom'||P[saved]?saved:'orange');
  function ui(){
    var wrap=document.createElement('div');
    wrap.style.cssText='position:fixed;left:12px;bottom:12px;z-index:1030;font:12px system-ui;display:flex;flex-direction:column;align-items:flex-start;gap:6px';
    var panel=document.createElement('div');
    panel.setAttribute('aria-label','Custom theme colours');
    panel.style.cssText='display:none;background:#fff;color:#222;border:1px solid #ccc;border-radius:12px;padding:8px;box-shadow:0 6px 18px rgba(0,0,0,.15)';
    var inputs={};
    [['ac','Accent'],['dark','Dark'],['soft','Soft']].forEach(function(f){
      var lab=document.createElement('label');
      lab.style.cssText='display:flex;align-items:center;justify-content:space-between;gap:10px;margin:4px 0';
      var input=document.createElement('input');
      input.type='color';input.value=readCustom()[f[0]];input.setAttribute('aria-label',f[1]+' colour');
      input.style.cssText='width:40px;height:26px;padding:0;border:0;background:none;cursor:pointer';
      lab.appendChild(document.createTextNode(f[1]));lab.appendChild(input);panel.appendChild(lab);inputs[f[0]]=input;
      input.addEventListener('input',function(){
        var c=readCustom();c[f[0]]=hex(input.value,c[f[0]]);writeCustom(c);saved='custom';box.value='custom';
        try{localStorage.setItem(TKEY,'custom')}catch(e){}apply('custom');
      });
    });
    var reset=document.createElement('button');
    reset.type='button';reset.textContent='Reset custom';
    reset.style.cssText='margin-top:4px;padding:6px 10px;border:1px solid #ccc;border-radius:8px;background:#fff;color:#222;font:12px system-ui;cursor:pointer';
    reset.addEventListener('click',function(){
      var c={ac:CDEF.ac,dark:CDEF.dark,soft:CDEF.soft};writeCustom(c);
      inputs.ac.value=c.ac;inputs.dark.value=c.dark;inputs.soft.value=c.soft;
      saved='custom';box.value='custom';try{localStorage.setItem(TKEY,'custom')}catch(e){}apply('custom');
    });
    panel.appendChild(reset);
    var box=document.createElement('select');
    box.setAttribute('aria-label','Colour theme');
    box.style.cssText='max-width:160px;padding:6px;border-radius:99px;border:1px solid #ccc;background:#fff;color:#222;font:12px system-ui';
    box.add(new Option('Theme: Default','orange'));
    for(var k in P)box.add(new Option(P[k][0],k));
    box.add(new Option('Customized\u2026','custom'));
    box.value=(saved==='custom'||P[saved])?saved:'orange';
    panel.style.display=box.value==='custom'?'block':'none';
    box.onchange=function(){
      saved=box.value;try{localStorage.setItem(TKEY,saved)}catch(e){}
      panel.style.display=saved==='custom'?'block':'none';
      if(saved==='custom'){var c=readCustom();inputs.ac.value=c.ac;inputs.dark.value=c.dark;inputs.soft.value=c.soft;}
      apply(saved);
    };
    wrap.appendChild(panel);wrap.appendChild(box);document.body.appendChild(wrap);
  }
  document.readyState==='loading'?document.addEventListener('DOMContentLoaded',ui):ui();
})();
