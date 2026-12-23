(function(){
  var root=document.documentElement, $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  var W=window.WJ, fa=W.lang==='fa';
  /* display settings are shared between languages; the place in the audio is not */
  function key(k){return 'wj-'+(fa&&(k==='at'||k==='av')?'fa-':'')+k}
  function get(k){try{return localStorage.getItem(key(k))}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(key(k),v)}catch(e){}}
  function num(s){return fa?String(s).replace(/[0-9]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'[d]}):String(s)}

  /* the prayer belongs in its own panel after the closing card */
  var prayer=$('.takeaway .prayer');
  if(prayer){
    while(prayer.nextSibling) prayer.appendChild(prayer.nextSibling);
    prayer.closest('.takeaway').after(prayer);
  }
  /* the time beside each heading sits in its own span so it can step back */
  $$('.hplay').forEach(function(b){var s=document.createElement('span'); s.textContent=b.textContent.replace(/[^0-9۰-۹:]/g,''); b.textContent=''; b.appendChild(s)});

  /* display settings */
  var sizes=[16,17.5,19,21,23.5,26], size=get('size')===null?2:+get('size');
  /* let the phone's own browser bar take the page colour */
  var tint=document.head.appendChild(document.createElement('meta')); tint.name='theme-color';
  function paint(){
    var theme=get('theme')||'light', font=get('font')||'serif';
    root.dataset.theme=theme; root.dataset.font=font; root.style.setProperty('--size',sizes[size]+'px');
    $$('[data-set-theme]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setTheme===theme)});
    $$('[data-set-font]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setFont===font)});
    $('#sizeOut').textContent=num(Math.round(sizes[size]/19*100))+'%';
    tint.content=getComputedStyle(root).getPropertyValue('--bg').trim();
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

  /* on small screens the top bar steps aside while reading down and returns on any scroll up */
  var turn=scrollY;
  addEventListener('scroll',function(){
    var y=Math.max(0,Math.min(scrollY,document.documentElement.scrollHeight-innerHeight)), down=y>turn;
    if(y<80||!panel.hidden||document.body.classList.contains('open')){root.classList.remove('tucked'); turn=y; return}
    /* a jump (language switch, reload) leaves the bar as it was */
    if(down===root.classList.contains('tucked')||Math.abs(y-turn)>innerHeight){turn=y; return}
    if(Math.abs(y-turn)>(down?24:12)){root.classList.toggle('tucked',down); turn=y}
  },{passive:true});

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
  var bar=$('.player');
  var marks=$$('article [data-t]'), playing=null, listen=$('#listen'), idle=listen.textContent.replace(/^[^\w\u0600-\u06FF]+/,''), idleTitle=$('#nowTitle').textContent, title=$('#nowTitle');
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
    follow(s); bar.classList.toggle('begun',!au.paused||s>5); root.classList.toggle('sounding',!au.paused);
    listen.textContent=!au.paused?W.lpause:s>5?W.resume+t(s):idle;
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

  if(window.ResizeObserver) new ResizeObserver(function(){root.style.setProperty('--player',bar.offsetHeight+'px')}).observe(bar);

  /* visitor counts (Umami, no cookies): visits, plays, and which parts were really listened to; live site only */
  var counting=false; /* paused while the site is being worked on; set to true to count again */
  (function(){
    if(!counting||['assyrian.co','www.assyrian.co'].indexOf(location.hostname)<0) return;
    var queue=[], js=document.createElement('script');
    function count(name){
      if(queue) queue.push(name);
      else if(window.umami) try{Promise.resolve(window.umami.track(name)).catch(function(){})}catch(e){}
    }
    js.src='https://cloud.umami.is/script.js';
    js.setAttribute('data-website-id','cd8fe7ef-8577-4b01-9248-b66fe3d53e0f');
    js.setAttribute('data-exclude-hash','true');
    js.onload=function(){var waiting=queue; queue=null; waiting.forEach(count)};
    js.onerror=function(){queue=null};
    document.head.appendChild(js);

    /* the same names in both languages; the page address tells them apart */
    var names=['Introduction','The short answer','Part 1','Part 2','Part 3','Part 4','Part 5','Part 6','Part 7','Part 8','One thing to remember','A prayer'],
        stops=[0].concat($$('article h2[data-t], #a-prayer').map(function(h){return +h.dataset.t})),
        heard=stops.map(function(){return 0}), from=null, played=false;
    au.addEventListener('play',function(){if(!played){played=true; count('Pressed play')}});
    /* a part counts once 15 seconds of it have played; skipping over it does not */
    au.addEventListener('seeking',function(){from=null});
    au.addEventListener('timeupdate',function(){
      if(au.seeking) return;
      var to=au.currentTime, start=from; from=to;
      if(start===null||to<=start) return;
      stops.forEach(function(s,i){
        var end=i+1<stops.length?stops[i+1]:Infinity, before=heard[i];
        heard[i]+=Math.max(0,Math.min(to,end)-Math.max(start,s));
        if(before<15&&heard[i]>=15) count('Listened '+('0'+(i+1)).slice(-2)+' '+(names[i]||'Section'));
      });
    });
    au.addEventListener('ended',function(){if(heard[heard.length-1]>=15) count('Listened to the end')});
  })();

  /* lock screen and headphone controls */
  if('mediaSession' in navigator){
    if(window.MediaMetadata) navigator.mediaSession.metadata=new MediaMetadata({title:document.title});
    [['seekbackward',function(){skip(-10)}],['seekforward',function(){skip(30)}]].forEach(function(h){try{navigator.mediaSession.setActionHandler(h[0],h[1])}catch(e){}});
  }
  speed.onchange=function(){au.playbackRate=au.defaultPlaybackRate=+speed.value; set('speed',speed.value)};
  addEventListener('pagehide',function(){if(au.currentTime>0)set('at',au.currentTime)});

  /* the lake: one slow pass down to the man at the bottom and back up with him, then still */
  (function(){
    var dive=$('.dive'), old=$('.dive svg'); if(!dive||!old) return;
    var d='M46 -3C62 16 80 30 100 40C146 62 222 70 300 70C378 70 454 62 500 40C520 30 538 16 554 -3';
    var scene=document.createElement('div'); scene.className='scene'; scene.setAttribute('aria-hidden','true');
    /* he is white, the man is paler; everything is drawn in a 120 by 90 box */
    var swim='<circle cx="71" cy="30" r="5"/><path d="M66 26C56 23 44 26 33 30C22 33 12 32 2 29C1 30 1 31 2 32C12 36 22 38 33 38C45 38 57 37 66 34C68 31 68 28 66 26Z"/><path d="M34 33C25 38 15 42 5 43C4 44 4 45 5 46C17 46 28 43 37 37Z"/><path d="M60 26C68 20 80 21 95 25C96.500 25.500 96 27.500 94.500 27.500C82 26.500 73 27 65 33Z"/>',
        arm='<path d="M60 30C55 35 48 41 39 46C37.500 47 38.500 49 40 48.500C51 44 60 39 66 33Z"/>',
        man='<circle cx="21" cy="62" r="5"/><path d="M26 59C36 60 46 65 55 69C64 70 71 64 78 65C85 67 90 73 97 75C98.500 75.500 98 77.500 96.500 77.500C88 77 82 71 77 70.500C70 72 63 77 54 76C43 74 34 71 26 67C24 64 24 61 26 59Z"/><path d="M31 62C35 56 41 50 48 45C49.500 44 51 45.500 50 47C45 53 41 60 37 67Z"/>';
    function fig(x,y,him,his,extra){return '<svg class="fig" viewBox="0 0 120 90" style="left:'+x+'%;top:'+y+'%">'+(his?'<g class="man" transform="'+his+'">'+man+'</g>':'')+'<g transform="'+him+'">'+swim+(extra||'')+'</g></svg>'}
    scene.innerHTML='<svg class="line" viewBox="0 0 600 100" preserveAspectRatio="none"><clipPath id="dived"><rect x="0" y="-20" width="600" height="140"/></clipPath><path vector-effect="non-scaling-stroke" d="'+d+'"/><g clip-path="url(#dived)"><path class="trail" vector-effect="non-scaling-stroke" d="'+d+'"/></g></svg>'
      +fig(16.667,40,'rotate(50 60 45) translate(10 13)')
      +fig(50,70,'translate(-4 -2) rotate(38 60 45) translate(-30 24)','translate(6 6)')
      +fig(83.333,40,'translate(16 6) rotate(-48 39 47)','translate(69 36) rotate(124) scale(.96) translate(-21 -62)',arm)
      +'<i class="light"></i>';
    old.replaceWith(scene);
    if(calm.matches||!window.IntersectionObserver) return;
    var line=scene.querySelector('.trail'), rect=scene.querySelector('rect'), light=scene.querySelector('.light'), figs=scene.querySelectorAll('.fig'), total=line.getTotalLength(), T=11000, t0=0;
    function step(now){
      if(!t0) t0=now;
      var k=Math.min(1,(now-t0)/T), e=k<.5?.5*Math.sin(k*Math.PI):1-.5*Math.sin((1-k)*Math.PI), p=line.getPointAtLength(total*e);
      rect.setAttribute('width',p.x); light.style.left=p.x/6+'%'; light.style.top=p.y+'%';
      [100,300,500].forEach(function(x,i){if(p.x>x-14) figs[i].classList.add('seen')});
      if(k<1) requestAnimationFrame(step); else {rect.setAttribute('width',600); scene.classList.remove('moving')}
    }
    new IntersectionObserver(function(es,io){
      if(!es[0].isIntersecting) return; io.disconnect();
      scene.classList.add('moving'); dive.classList.add('awake'); requestAnimationFrame(step);
    },{threshold:.4}).observe(scene);
  })();

  paint(); spy();
})();
