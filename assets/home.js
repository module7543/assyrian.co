/* the home page, in every language */

/* the text size, background and typeface are one choice for the whole site: kept under the names reader.js uses, with its sizes.
   This runs before anything is drawn, so the page never changes colour before the reader's eyes */
var look=(function(e,dusk){
  var sizes=[16,17.5,19,21,23.5,26], held={}, me={get:get,set:set,sizes:sizes,size:3,tell:function(){}};
  function get(k){try{var v=localStorage.getItem('wj-'+k); if(v!==null) return v}catch(x){} return k in held?held[k]:null}
  function set(k,v){held[k]=v; try{localStorage.setItem('wj-'+k,v)}catch(x){} paint()}
  function paint(){
    var t=get('theme'), n=get('size');
    me.size=n!==null&&sizes[+n]?+n:3;
    e.dataset.theme=(t&&t!=='auto'?t==='dark':dusk.matches)?'dark':'light'; e.dataset.font=get('font')||'serif';
    e.style.setProperty('--size',sizes[me.size]+'px'); me.tell();
  }
  paint(); if(dusk.addEventListener) dusk.addEventListener('change',paint); addEventListener('pageshow',paint);
  return me;
})(document.documentElement,matchMedia('(prefers-color-scheme: dark)'));

look.start=function(){
  var root=document.documentElement, $=function(i){return document.getElementById(i)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  function num(s){return root.lang==='fa'?String(s).replace(/[0-9]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'[d]}):String(s)}

  /* the parts of an article stand open where they have a column of their own */
  var wide=matchMedia('(min-width:860px)');
  function lay(){$$('.inside').forEach(function(d){d.open=wide.matches; d.firstElementChild.tabIndex=wide.matches?-1:0})}
  lay(); if(wide.addEventListener) wide.addEventListener('change',lay);

  /* Display */
  var aa=$('aa'), panel=$('panel');
  function open(on){panel.hidden=!on; aa.setAttribute('aria-expanded',on)}
  ['theme','font'].forEach(function(kind){$$('[data-set-'+kind+']').forEach(function(b){
    b.onclick=function(){look.set(kind,b.getAttribute('data-set-'+kind))};
  })});
  $('smaller').onclick=function(){if(look.size>0) look.set('size',look.size-1)};
  $('bigger').onclick=function(){if(look.size<look.sizes.length-1) look.set('size',look.size+1)};
  look.tell=function(){
    ['theme','font'].forEach(function(kind){$$('[data-set-'+kind+']').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-set-'+kind)===root.dataset[kind])})});
    $('sizeOut').textContent=num(Math.round(look.sizes[look.size]/21*100))+'%';
    $('smaller').disabled=look.size===0; $('bigger').disabled=look.size===look.sizes.length-1;
  };
  look.tell();
  aa.onclick=function(){open(panel.hidden)};
  document.addEventListener('click',function(e){if(!panel.hidden&&!panel.contains(e.target)&&e.target!==aa) open(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'&&!panel.hidden){open(false); aa.focus()}});
};
document.addEventListener('DOMContentLoaded',look.start);

/* visitor counts, as in the articles (see reader.js): Umami, no cookies, the live site only. The same site there, so all pages are seen together */
document.addEventListener('DOMContentLoaded',function(){
  var counting=true; /* set to false to pause */
  if(!counting||['assyrian.co','www.assyrian.co'].indexOf(location.hostname)<0) return;
  var queue=[], told={}, js=document.createElement('script');
  function count(name,about){
    if(queue) queue.push([name,about]);
    else if(window.umami) try{Promise.resolve(window.umami.track(name,about)).catch(function(){})}catch(e){}
  }
  function first(name){if(!told[name]){told[name]=1; count(name)}}
  function on(what,done){document.querySelectorAll(what).forEach(function(b){b.addEventListener('click',function(){done(b)})})}
  js.src='https://cloud.umami.is/script.js';
  js.setAttribute('data-website-id','cd8fe7ef-8577-4b01-9248-b66fe3d53e0f');
  js.setAttribute('data-exclude-hash','true');
  /* a visit that began with a shared link keeps its tag here */
  try{if(sessionStorage.getItem('wj-shared')) js.setAttribute('data-tag','shared')}catch(e){}
  js.onload=function(){var waiting=queue; queue=null; waiting.forEach(function(w){count(w[0],w[1])})};
  js.onerror=function(){queue=null};
  document.head.appendChild(js);

  /* the same names in every language; the page address tells them apart. data-name is the article's English title */
  function name(b){return b.closest('article').dataset.name}
  on('article a[href]',function(a){
    var part=a.closest('.inside li');
    count('Opened from the home page',{article:name(a),by:part?'Part '+(Array.prototype.indexOf.call(part.parentNode.children,part)+1):a.closest('.open')?'Button':a.closest('h2')?'Title':'Line under the title'});
  });
  on('.inside summary',function(b){if(!b.parentNode.open) first('Looked inside '+name(b))});
  on('.mail,.end .write',function(a){count('Went to Write to us',{from:a.closest('.end')?'End':'Top'})});
  on('.lang a',function(a){if(a.lang!==document.documentElement.lang) count('Switched to '+({en:'English',fa:'Farsi',ar:'Arabic'}[a.lang]||a.lang))});
  on('[data-set-theme]',function(b){first('Chose '+b.dataset.setTheme+' background')});
  on('[data-set-font]',function(b){first('Chose '+(b.dataset.setFont==='sans'?'easy read':'serif')+' typeface')});
  on('#bigger',function(){first('Made the text bigger')});
  on('#smaller',function(){first('Made the text smaller')});
});
