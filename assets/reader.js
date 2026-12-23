(function(){
  var root=document.documentElement, $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  function get(k){try{return localStorage.getItem('wj-'+k)}catch(e){return null}}
  function set(k,v){try{localStorage.setItem('wj-'+k,v)}catch(e){}}

  /* display settings */
  var sizes=[16,17.5,19,21,23.5,26], size=get('size')===null?2:+get('size');
  var dark=window.matchMedia('(prefers-color-scheme: dark)');
  function paint(){
    var theme=get('theme')||(dark.matches?'dark':'light'), font=get('font')||'serif';
    root.dataset.theme=theme; root.dataset.font=font; root.style.setProperty('--size',sizes[size]+'px');
    $$('[data-set-theme]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setTheme===theme)});
    $$('[data-set-font]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setFont===font)});
    $('#sizeOut').textContent=Math.round(sizes[size]/19*100)+'%';
    $('#smaller').disabled=size===0; $('#bigger').disabled=size===sizes.length-1;
  }
  function resize(d){
    var h=current, top=h&&h.getBoundingClientRect().top;
    size=Math.max(0,Math.min(sizes.length-1,size+d)); set('size',size); paint();
    if(h&&scrollY>400) scrollBy({top:h.getBoundingClientRect().top-top,behavior:'instant'});
  }
  $('#smaller').onclick=function(){resize(-1)}; $('#bigger').onclick=function(){resize(1)};
  $$('[data-set-theme]').forEach(function(b){b.onclick=function(){set('theme',b.dataset.setTheme);paint()}});
  $$('[data-set-font]').forEach(function(b){b.onclick=function(){set('font',b.dataset.setFont);paint()}});
  if(dark.addEventListener) dark.addEventListener('change',paint);

  var aa=$('#aa'), panel=$('#panel'), menu=$('#menu');
  function showPanel(on){panel.hidden=!on; aa.setAttribute('aria-expanded',on)}
  function showMenu(on){document.body.classList.toggle('open',on); menu.setAttribute('aria-expanded',on)}
  aa.onclick=function(){showPanel(panel.hidden)};
  menu.onclick=function(){showPanel(false); showMenu(true); var a=$('.side a'); if(a) a.focus()};
  $('.scrim').onclick=function(){showMenu(false)};
  $('.side').addEventListener('click',function(e){if(e.target.closest('a'))showMenu(false)});
  document.addEventListener('click',function(e){if(!panel.hidden&&!panel.contains(e.target)&&e.target!==aa)showPanel(false)});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){showPanel(false);showMenu(false)}});

  /* where am I */
  var links=$$('.side a'), heads=links.map(function(a){return document.getElementById(a.hash.slice(1))}), current=null, ticking=false;
  function spy(){
    ticking=false;
    var i=-1; for(var n=0;n<heads.length;n++){ if(heads[n].getBoundingClientRect().top<140) i=n; }
    var max=document.documentElement.scrollHeight-innerHeight;
    $('.progress').style.transform='scaleX('+(max>0?Math.min(1,scrollY/max):0)+')';
    var h=i<0?null:heads[i]; if(h===current) return; current=h;
    $$('.side li.on').forEach(function(l){l.classList.remove('on')});
    links.forEach(function(a){a.classList.remove('on');a.removeAttribute('aria-current')});
    $('#where').textContent=h?links[i].textContent:'';
    if(!h) return;
    var a=links[i]; a.classList.add('on'); a.setAttribute('aria-current','location');
    var top=a.closest('.side > ol > li'); top.classList.add('on');
    var side=$('.side'), r=a.getBoundingClientRect(), s=side.getBoundingClientRect();
    if(r.bottom>s.bottom-20||r.top<s.top+20) side.scrollTop+=r.top-s.top-s.height/3;
  }
  addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(spy)}},{passive:true});
  addEventListener('resize',spy);

  /* audio */
  var au=$('#audio'), play=$('#play'), seek=$('#seek'), now=$('#now'), dur=$('#dur'), speed=$('#speed'), dragging=false, saved=get('av')===$('#audio').getAttribute('src')?+get('at')||0:0, last=0, pending=null;
  au.removeAttribute('controls');
  /* a saved position only means something for the same recording */
  set('av',au.getAttribute('src')); set('at',saved);
  function t(s){s=Math.floor(s||0);return Math.floor(s/60)+':'+('0'+s%60).slice(-2)}
  function show(v){now.textContent=t(v); seek.setAttribute('aria-valuetext',t(v)+' of '+dur.textContent)}
  function ready(){
    if(!au.duration) return; seek.max=Math.floor(au.duration); dur.textContent=t(au.duration);
    if(pending!==null){au.currentTime=pending; pending=null; saved=0; return}
    if(saved>5&&saved<au.duration-10){au.currentTime=saved; seek.value=saved; show(saved)}
    saved=0;
  }
  au.addEventListener('loadedmetadata',ready); if(au.readyState>0) ready();
  au.playbackRate=+get('speed')||1; speed.value=String(au.playbackRate);
  play.onclick=function(){ if(au.paused){au.play().catch(function(){play.textContent='Retry'})} else au.pause() };
  au.onplay=function(){play.textContent='Pause'}; au.onpause=function(){play.textContent='Play';set('at',au.currentTime)};
  au.onended=function(){set('at',0)};
  au.onerror=function(){play.textContent='Retry'; au.load()};
  au.ontimeupdate=function(){ if(dragging) return; seek.value=au.currentTime; show(au.currentTime); if(Math.abs(au.currentTime-last)>5){last=au.currentTime;set('at',last)} };
  seek.oninput=function(){dragging=true; show(+seek.value)};
  seek.onchange=function(){au.currentTime=+seek.value; dragging=false; set('at',seek.value)};
  function skip(d){au.currentTime=Math.max(0,Math.min(au.duration||0,au.currentTime+d)); seek.value=au.currentTime; show(au.currentTime); set('at',au.currentTime)}
  $$('[data-skip]').forEach(function(b){b.onclick=function(){skip(+b.dataset.skip)}});
  /* keyboard: K plays or pauses, J and L skip 10 seconds */
  document.addEventListener('keydown',function(e){
    if(e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    var k=e.key.toLowerCase(); if(k==='k') play.click(); else if(k==='j') skip(-10); else if(k==='l') skip(10);
  });
  /* headings and audio */
  var marks=$$('article [data-t]'), playing=null, listen=$('#listen'), idle=listen.textContent, title=$('#nowTitle');
  marks.forEach(function(h){var c=h.cloneNode(true); c.querySelector('.hplay').remove(); h.dataset.name=c.textContent.replace(/^Part \w+/,'').trim()});
  function start(){au.play().catch(function(){play.textContent='Retry'})}
  function seekTo(s){
    saved=0; if(au.readyState<1) pending=s; else au.currentTime=s;
    seek.value=s; show(s); set('at',s); sync(s);
  }
  function sync(at){
    var s=at===undefined?(au.currentTime||saved):at, h=null;
    for(var i=0;i<marks.length;i++){ if(+marks[i].dataset.t<=s+0.5) h=marks[i]; else break; }
    if(h!==playing){ if(playing) playing.classList.remove('playing'); if(h) h.classList.add('playing'); playing=h; }
    title.textContent=!au.paused?'Playing: '+(h?h.dataset.name:'Introduction'):s>5?'Paused: '+(h?h.dataset.name:'Introduction'):'Listen to the audio version';
    listen.textContent=!au.paused?'\u275A\u275A Pause':s>5?'\u25B6\uFE0E Resume at '+t(s):idle;
  }
  $('article').addEventListener('click',function(e){
    var h=e.target.closest('[data-t]'); if(!h||String(getSelection())) return;
    seekTo(+h.dataset.t); start();
  });
  /* contents and the three days move the audio only if it is already playing */
  $$('.side a, .dive a').forEach(function(a){a.addEventListener('click',function(){
    var h=document.getElementById(a.hash.slice(1)); if(!au.paused&&h) seekTo(+h.dataset.t);
  })});
  listen.onclick=function(){play.click()};
  ['play','pause','timeupdate','seeked','ended'].forEach(function(n){au.addEventListener(n,function(){sync()})});
  sync();
  var bar=$('.player');
  if(window.ResizeObserver) new ResizeObserver(function(){root.style.setProperty('--player',bar.offsetHeight+'px')}).observe(bar);

  /* lock screen and headphone controls */
  if('mediaSession' in navigator){
    if(window.MediaMetadata) navigator.mediaSession.metadata=new MediaMetadata({title:document.title});
    [['seekbackward',function(){skip(-10)}],['seekforward',function(){skip(30)}]].forEach(function(h){try{navigator.mediaSession.setActionHandler(h[0],h[1])}catch(e){}});
  }
  speed.onchange=function(){au.playbackRate=au.defaultPlaybackRate=+speed.value; set('speed',speed.value)};
  addEventListener('pagehide',function(){if(au.currentTime>0)set('at',au.currentTime)});

  paint(); spy();
})();
