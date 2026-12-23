(function(){
  var root=document.documentElement, $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  var W=window.WJ, fa=W.lang==='fa';
  /* display settings are shared between languages; the place in the audio is not */
  function key(k){return 'wj-'+(fa&&(k==='at'||k==='av')?'fa-':'')+k}
  function get(k){try{return localStorage.getItem(key(k))}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(key(k),v)}catch(e){}}
  function num(s){return fa?String(s).replace(/[0-9]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'[d]}):String(s)}

  /* display settings */
  var sizes=[16,17.5,19,21,23.5,26], size=get('size')===null?2:+get('size');
  function paint(){
    var theme=get('theme')||'light', font=get('font')||'serif';
    root.dataset.theme=theme; root.dataset.font=font; root.style.setProperty('--size',sizes[size]+'px');
    $$('[data-set-theme]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setTheme===theme)});
    $$('[data-set-font]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setFont===font)});
    $('#sizeOut').textContent=num(Math.round(sizes[size]/19*100))+'%';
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

  var aa=$('#aa'), panel=$('#panel'), menu=$('#menu');
  function showPanel(on){panel.hidden=!on; aa.setAttribute('aria-expanded',on)}
  function showMenu(on){document.body.classList.toggle('open',on); menu.setAttribute('aria-expanded',on)}
  aa.onclick=function(){showPanel(panel.hidden)};
  menu.onclick=function(){
    showPanel(false); showMenu(true);
    var a=$('.side a.now')||$('.side a.on')||$('.side a'); a.focus({preventScroll:true}); reveal(a,true);
  };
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
    $('.progress').style.setProperty('--r',max>0?Math.min(1,scrollY/max):0);
    var h=i<0?null:heads[i]; if(h===current) return; current=h;
    $$('.side li.on').forEach(function(l){l.classList.remove('on')});
    links.forEach(function(a){a.classList.remove('on');a.removeAttribute('aria-current')});
    $('#where').textContent=h?links[i].textContent:'';
    if(!h) return;
    var a=links[i]; a.classList.add('on'); a.setAttribute('aria-current','location');
    var top=a.closest('.side > ol > li'); top.classList.add('on');
    /* while the audio plays, the contents follow it instead */
    var keep=$('#audio').paused||at<0?a:links[at], r=keep.getBoundingClientRect(), s=side.getBoundingClientRect();
    if(keep!==a&&side.matches(':hover')) return;
    if(r.bottom>s.bottom-20||r.top<s.top+$('.side-head').offsetHeight) reveal(keep,true);
  }
  var side=$('.side'), meter=$('.meter'), calm=matchMedia('(prefers-reduced-motion: reduce)'), at=-1;
  function reveal(a,now){
    var r=a.getBoundingClientRect(), s=side.getBoundingClientRect();
    side.scrollTo({top:side.scrollTop+r.top-s.top-s.height*.4,behavior:now||calm.matches?'instant':'smooth'});
  }
  /* mark the place of the audio in the contents */
  function follow(sec){
    var total=au.duration||+seek.max, live=!au.paused||sec>5, n=-1;
    if(live) while(n+1<heads.length&&+heads[n+1].dataset.t<=sec+0.5) n++;
    side.classList.toggle('listening',live); meter.hidden=!live;
    if(n!==at){
      at=n;
      links.forEach(function(a,i){a.classList.toggle('now',i===n); a.classList.toggle('heard',i<n); a.style.removeProperty('--p')});
      $$('.side li.live').forEach(function(l){l.classList.remove('live')});
      if(n>=0){
        links[n].closest('.side > ol > li').classList.add('live');
        /* leave the list alone while someone is looking through it */
        if(!side.matches(':hover')) reveal(links[n]);
      }
    }
    if(!live) return;
    meter.firstElementChild.textContent=t(sec)+' '+W.of+' '+t(total);
    meter.style.setProperty('--p',Math.min(100,sec/total*100)+'%');
    if(n<0) return;
    var from=+heads[n].dataset.t, to=n+1<heads.length?+heads[n+1].dataset.t:total;
    links[n].style.setProperty('--p',Math.max(0,Math.min(100,(sec-from)/(to-from)*100))+'%');
  }
  addEventListener('scroll',function(){if(!ticking){ticking=true;requestAnimationFrame(spy)}},{passive:true});
  addEventListener('resize',spy);

  /* audio */
  var au=$('#audio'), play=$('#play'), seek=$('#seek'), now=$('#now'), dur=$('#dur'), speed=$('#speed'), dragging=false, saved=get('av')===$('#audio').getAttribute('src')?+get('at')||0:0, last=0, pending=null;
  au.removeAttribute('controls');
  /* a saved position only means something for the same recording */
  set('av',au.getAttribute('src')); set('at',saved);
  function t(s){s=Math.floor(s||0);return num(Math.floor(s/60)+':'+('0'+s%60).slice(-2))}
  function show(v){now.textContent=t(v); seek.style.setProperty('--p',Math.min(100,v/(au.duration||+seek.max)*100)+'%'); seek.setAttribute('aria-valuetext',t(v)+' / '+dur.textContent)}
  function ready(){
    if(!au.duration) return; seek.max=Math.floor(au.duration); dur.textContent=t(au.duration);
    if(pending!==null){au.currentTime=pending; pending=null; saved=0; return}
    if(saved>5&&saved<au.duration-10){au.currentTime=saved; seek.value=saved; show(saved)}
    saved=0;
  }
  au.addEventListener('loadedmetadata',ready); if(au.readyState>0) ready();
  au.playbackRate=+get('speed')||1; speed.value=String(au.playbackRate);
  play.onclick=function(){ if(au.paused){au.play().catch(function(){play.textContent=W.retry})} else au.pause() };
  au.onplay=function(){play.textContent=W.pause}; au.onpause=function(){play.textContent=W.play;set('at',au.currentTime)};
  au.onended=function(){set('at',0)};
  au.onerror=function(){play.textContent=W.retry; au.load()};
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
  var marks=$$('article [data-t]'), playing=null, listen=$('#listen'), idle=listen.textContent, idleTitle=$('#nowTitle').textContent, title=$('#nowTitle');
  marks.forEach(function(h){var c=h.cloneNode(true); c.querySelectorAll('.hplay,.part').forEach(function(x){x.remove()}); h.dataset.name=c.textContent.trim()});
  function start(){au.play().catch(function(){play.textContent=W.retry})}
  function seekTo(s){
    saved=0; if(au.readyState<1) pending=s; else au.currentTime=s;
    seek.value=s; show(s); set('at',s); sync(s);
  }
  function sync(at){
    var s=at===undefined?(au.currentTime||saved):at, h=null;
    for(var i=0;i<marks.length;i++){ if(+marks[i].dataset.t<=s+0.5) h=marks[i]; else break; }
    if(h!==playing){ if(playing) playing.classList.remove('playing'); if(h) h.classList.add('playing'); playing=h; }
    title.textContent=!au.paused?W.playing+(h?h.dataset.name:W.intro):s>5?W.paused+(h?h.dataset.name:W.intro):idleTitle;
    follow(s);
    listen.textContent=!au.paused?'\u275A\u275A '+W.lpause:s>5?'\u25B6\uFE0E '+W.resume+t(s):idle;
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
  au.addEventListener('play',function(){if(at>=0) reveal(links[at])});
  show(+seek.value); sync();
  /* switching language: keep the same section on screen and the same spot in the audio */
  function span(i){return [i<0?0:+marks[i].dataset.t, i+1<marks.length?+marks[i+1].dataset.t:(au.duration||+seek.max)]}
  $$('.lang a').forEach(function(a){a.addEventListener('click',function(e){
    if(a.dataset.lang===W.lang){e.preventDefault(); return}
    var s=au.currentTime||saved||0, i=-1;
    while(i+1<marks.length&&+marks[i+1].dataset.t<=s+0.5) i++;
    var r=span(i);
    if(s>5){try{sessionStorage.setItem('wj-switch',JSON.stringify({i:i,f:Math.max(0,Math.min(1,(s-r[0])/(r[1]-r[0])))}))}catch(x){}}
    var j=-1; while(j+1<marks.length&&marks[j+1].getBoundingClientRect().top<=80) j++;
    if(j>=0){
      var from=marks[j].getBoundingClientRect().top, to=(j+1<marks.length?marks[j+1]:$('article')).getBoundingClientRect()[j+1<marks.length?'top':'bottom'];
      try{sessionStorage.setItem('wj-view',JSON.stringify({id:marks[j].id,g:Math.max(0,Math.min(1,(80-from)/(to-from)))}))}catch(x){}
    }
  })});
  try{
    var sw=JSON.parse(sessionStorage.getItem('wj-switch')); sessionStorage.removeItem('wj-switch');
    if(sw){var r=span(sw.i); seekTo(Math.floor(r[0]+sw.f*(r[1]-r[0])))}
  }catch(x){}
  try{
    var v=JSON.parse(sessionStorage.getItem('wj-view')); sessionStorage.removeItem('wj-view');
    /* wait for the fonts so the measurements are final */
    if(v&&document.fonts) document.fonts.ready.then(function(){
      var j=marks.map(function(m){return m.id}).indexOf(v.id); if(j<0) return;
      var from=marks[j].getBoundingClientRect().top, to=j+1<marks.length?marks[j+1].getBoundingClientRect().top:$('article').getBoundingClientRect().bottom;
      scrollTo({top:scrollY+from+v.g*(to-from)-80,behavior:'instant'});
    });
  }catch(x){}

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
