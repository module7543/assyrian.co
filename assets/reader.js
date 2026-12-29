(function(){
  var root=document.documentElement, $=function(s){return document.querySelector(s)}, $$=function(s){return Array.prototype.slice.call(document.querySelectorAll(s))};
  var W=window.WJ, fa=W.lang==='fa';
  /* display settings and the speed are shared by the whole site; the places in the audio and in the text belong to one article in one language.
     Each article gives its own beginning for their names (W.place). Why Jesus gives none and keeps the names it has always had */
  var mine=W.place||'wj-'+(W.lang!=='en'?W.lang+'-':'');
  function key(k){return (k==='at'||k==='av'||k==='read'?mine:'wj-')+k}
  function get(k){try{return localStorage.getItem(key(k))}catch(e){return null}}
  function set(k,v){try{localStorage.setItem(key(k),v)}catch(e){}}
  function num(s){return fa?String(s).replace(/[0-9]/g,function(d){return '۰۱۲۳۴۵۶۷۸۹'[d]}):String(s)}

  /* someone who opened a shared link: remember it for this visit, and give them the plain address */
  var via=null;
  try{
    var asked=new URLSearchParams(location.search); via=asked.get('shared');
    if(via!==null){
      asked.delete('shared'); asked=String(asked);
      history.replaceState(history.state,'',location.pathname+(asked?'?'+asked:'')+location.hash);
      sessionStorage.setItem('wj-shared','1');
    }
  }catch(e){}

  /* the time beside each heading sits in its own span so it can step back */
  $$('.hplay').forEach(function(b){var s=document.createElement('span'); s.textContent=b.textContent.replace(/[^0-9۰-۹:]/g,''); b.textContent=''; b.appendChild(s)});

  /* display settings */
  var sizes=[16,17.5,19,21,23.5,26], size=get('size')===null?3:+get('size');
  /* let the phone's own browser bar take the page colour */
  var tint=document.head.appendChild(document.createElement('meta')); tint.name='theme-color';
  /* the background follows the device, and changes with it, until the reader picks light or dark */
  var dusk=matchMedia('(prefers-color-scheme: dark)');
  /* sepia is gone; anyone who had picked it gets light, the nearest to it */
  if(get('theme')==='sepia') set('theme','light');
  function paint(){
    var pick=get('theme')||'auto', theme=pick==='auto'?(dusk.matches?'dark':'light'):pick, font=get('font')||'serif';
    root.dataset.theme=theme; root.dataset.font=font; root.style.setProperty('--size',sizes[size]+'px');
    $$('[data-set-theme]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setTheme===theme)});
    $$('[data-set-font]').forEach(function(b){b.setAttribute('aria-pressed',b.dataset.setFont===font)});
    $('#sizeOut').textContent=num(Math.round(sizes[size]/21*100))+'%';
    tint.content=getComputedStyle(root).getPropertyValue('--bg').trim();
    $('#smaller').disabled=size===0; $('#bigger').disabled=size===sizes.length-1;
  }
  if(dusk.addEventListener) dusk.addEventListener('change',paint);
  function resize(d){size=Math.max(0,Math.min(sizes.length-1,size+d)); set('size',size); paint()}
  $('#smaller').onclick=function(){resize(-1)}; $('#bigger').onclick=function(){resize(1)};
  $$('[data-set-theme]').forEach(function(b){b.onclick=function(){set('theme',b.dataset.setTheme);paint()}});
  $$('[data-set-font]').forEach(function(b){b.onclick=function(){set('font',b.dataset.setFont);paint()}});

  var aa=$('#aa'), panel=$('#panel'), menu=$('#menu');
  function showPanel(on){panel.hidden=!on; aa.setAttribute('aria-expanded',on)}
  /* sharing. A phone opens its own share menu, with the reader's own apps and people in it. Elsewhere a window opens with a message
     to send, which can be changed first. Email opens in the browser for those who read it there: a mail link alone does nothing for them.
     Each way has its own ending on the address (?shared=...), which is how a visit from a shared link is known */
  var sheet=$('#sheet'), note=$('#note'), page=$('link[rel=canonical]').href, own=!!navigator.share&&matchMedia('(pointer:coarse)').matches, passed=function(){};
  function busy(){return !panel.hidden||sheet.open}
  function link(how){return page+'?shared='+how}
  function letter(how,end){var m=note.value.trim(); return (m?m+(end||'\n')+(end||'\n'):'')+link(how)}
  var ways={
    text:['Shared by text message',function(e){return 'sms:?&body='+e(letter('text'))}],
    whatsapp:['Shared by WhatsApp',function(e){return 'https://wa.me/?text='+e(letter('whatsapp'))}],
    gmail:['Shared by email',function(e,t){return 'https://mail.google.com/mail/?view=cm&fs=1&su='+t+'&body='+e(letter('email'))}],
    outlook:['Shared by email',function(e,t){return 'https://outlook.live.com/mail/0/deeplink/compose?subject='+t+'&body='+e(letter('email'))}],
    yahoo:['Shared by email',function(e,t){return 'https://compose.mail.yahoo.com/?subject='+t+'&body='+e(letter('email'))}],
    app:['Shared by email',function(e,t){return 'mailto:?subject='+t+'&body='+e(letter('email','\r\n'))}]
  };
  function address(){$$('[data-way]').forEach(function(a){a.href=ways[a.dataset.way][1](encodeURIComponent,encodeURIComponent(document.title))})}
  $$('[data-way]').forEach(function(a){
    /* Windows and Linux have nothing to send a text with */
    if(a.dataset.way==='text'&&!/Mac|iPhone|iPad|Android/.test(navigator.userAgent)){a.remove(); return}
    a.addEventListener('click',function(){passed(ways[a.dataset.way][0])});
  });
  note.addEventListener('input',address); address();
  $$('[data-copy]').forEach(function(b){
    var words=b.firstChild, ok=b.lastChild, done=0;
    b.onclick=function(){
      var all=b.dataset.copy==='all', s=all?letter('link'):link('link');
      /* where the browser will not copy, put everything in the message box, selected, to be copied by hand */
      function byHand(){note.value=s; note.focus(); note.select()}
      if(!navigator.clipboard){byHand(); return}
      navigator.clipboard.writeText(s).then(function(){
        b.classList.add('done'); ok.textContent=ok.dataset.done; passed(all?'Copied the message':'Copied the link');
        clearTimeout(done); done=setTimeout(function(){b.classList.remove('done'); ok.textContent=''},2500);
      },byHand);
    };
  });
  function showSheet(){showPanel(false); if(sheet.showModal) sheet.showModal(); else sheet.setAttribute('open','')}
  function shutSheet(){if(sheet.close) sheet.close(); else sheet.removeAttribute('open')}
  $('#sheet .shut').onclick=shutSheet;
  /* the dimmed page around the window closes it, unless the press began inside, as when selecting words */
  var outside=false;
  sheet.addEventListener('pointerdown',function(e){outside=e.target===sheet});
  sheet.addEventListener('click',function(e){if(outside&&e.target===sheet) shutSheet()});
  $$('[data-share]').forEach(function(b){b.onclick=function(){
    if(!own){showSheet(); return}
    navigator.share({title:document.title,text:note.defaultValue,url:link('phone')}).then(function(){passed('Shared from a phone')}).catch(function(e){
      /* closing the menu is an answer too; anything else means it could not open */
      if(e&&(e.name==='AbortError'||e.name==='InvalidStateError')) return;
      showSheet();
    });
  }});
  /* while the contents are open on a phone, what lies behind them cannot be reached */
  function showMenu(on,back){
    document.body.classList.toggle('open',on); menu.setAttribute('aria-expanded',on);
    ['main','.top','.player'].forEach(function(b){$(b).inert=on});
    if(back) menu.focus({preventScroll:true});
  }
  aa.onclick=function(){showPanel(panel.hidden)};
  menu.onclick=function(){
    showPanel(false); showMenu(true);
    var a=$('.side a.now')||$('.side a.on')||$('.side ol a'); a.focus({preventScroll:true}); reveal(a,true);
  };
  $('.scrim').onclick=function(){showMenu(false)};
  /* someone using the keyboard goes back to the button they came from */
  $('.side .shut').onclick=function(e){showMenu(false,!e.detail)};
  $('.side').addEventListener('click',function(e){if(e.target.closest('a'))showMenu(false)});
  document.addEventListener('click',function(e){if(!panel.hidden&&!panel.contains(e.target)&&e.target!==aa)showPanel(false);});
  document.addEventListener('keydown',function(e){if(e.key==='Escape'){if(sheet.open) return; showPanel(false);showMenu(false,document.body.classList.contains('open'))}});

  /* where am I */
  var links=$$('.side ol a'), heads=links.map(function(a){return document.getElementById(a.hash.slice(1))}), current=null, ticking=false;
  function spy(){
    ticking=false;
    var i=-1; for(var n=0;n<heads.length;n++){ if(heads[n].getBoundingClientRect().top<165) i=n; }
    var max=document.documentElement.scrollHeight-innerHeight;
    $('.progress').style.setProperty('--r',max>0?Math.min(1,scrollY/max):0);
    root.classList.toggle('below',scrollY>160);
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
    side.classList.toggle('listening',live); 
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
    if(!live){meter.firstElementChild.textContent=''; return}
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
    if(y<80||busy()||document.body.classList.contains('open')){root.classList.remove('tucked'); turn=y; return}
    /* a jump (language switch, reload) leaves the bar as it was */
    if(down===root.classList.contains('tucked')||Math.abs(y-turn)>innerHeight){turn=y; return}
    if(Math.abs(y-turn)>(down?24:12)){root.classList.toggle('tucked',down); turn=y}
  },{passive:true});

  /* keep the reader's place. When the text reflows (window resized, phone turned, other text size or typeface)
     the line that was under the top bar goes back there. Only the reader's own scrolling moves the place */
  var blocks=$$('article p,article li,article h2,article h3,article h4'), line=90, place=null, put=-9, article=$('article'), across=article.offsetWidth, rest=0;
  function mark(){
    /* a new width means the text has just moved: keep() below puts it right first */
    if(Math.abs(scrollY-put)<2||article.offsetWidth!==across) return;
    put=-9; clearTimeout(rest);
    var lo=0, hi=blocks.length;
    while(lo<hi){var mid=(lo+hi)>>1; if(blocks[mid].getBoundingClientRect().top<=line) lo=mid+1; else hi=mid}
    if(!lo){place=null; return}
    var b=blocks[lo-1], r=b.getBoundingClientRect();
    rest=setTimeout(stay,3000);
    place={block:b, part:Math.min(1,(line-r.top)/r.height), past:Math.max(0,line-r.bottom)};
  }
  function keep(){
    across=article.offsetWidth;
    if(goal){
      var d=depth(goal);
      if(Math.abs(d-spot)>1){spot=d; goal.scrollIntoView({behavior:'instant'})}
      return;
    }
    if(!place) return;
    var r=place.block.getBoundingClientRect(), off=r.top+r.height*place.part+place.past-line;
    if(Math.abs(off)>1) scrollBy({top:off,behavior:'instant'});
    put=turn=scrollY; spy();
    if(along) glide(true);
  }
  /* someone who opens a link to a section is on the way to its heading. The typeface can arrive while the page is still gliding there, and the
     text then grows or shrinks under it: when the heading has moved, go straight to where it is now. This ends when the reader touches the page,
     or soon after the typeface is in. A page that is reloaded or gone back to is left where the browser puts it */
  var goal=null, spot=0;
  function depth(b){return b.getBoundingClientRect().top+scrollY}
  try{
    if(document.fonts&&performance.getEntriesByType('navigation')[0].type==='navigate') goal=blocks.filter(function(b){return b.id&&'#'+b.id===location.hash})[0]||null;
  }catch(e){}
  if(goal){
    spot=depth(goal);
    ['wheel','touchstart','pointerdown','keydown'].forEach(function(n){addEventListener(n,function(){goal=null},{passive:true,once:true})});
    document.fonts.ready.then(function(){setTimeout(function(){goal=null},2000)});
  }
  addEventListener('scroll',mark,{passive:true});
  if(window.ResizeObserver){var reflow=new ResizeObserver(keep); reflow.observe(article); reflow.observe($('.hero'))}
  /* remember where the reader stopped: the heading, and how many paragraphs past it. Kept on this device only.
     It counts once they have stayed a few seconds, so passing through, or going back to the top, leaves it alone */
  var first=$('.meta span'), about=first.textContent;
  function stay(){
    if(document.hidden||!place) return;
    if(article.getBoundingClientRect().bottom<floor()+20) set('read','');
    else{
      var n=blocks.indexOf(place.block), h=n; while(h>=0&&!blocks[h].id) h--;
      if(h<0) return;
      set('read',blocks[h].id+' '+(n-h));
    }
    offer();
  }
  /* the line about reading time becomes the way back; it stays one line, so the opening never changes height */
  function offer(){
    var at=(get('read')||'').split(' '), h=at[0]&&document.getElementById(at[0]), n=blocks.indexOf(h);
    if(n<0){first.textContent=about; return}
    var to=h, a=document.createElement('a'), name=h.cloneNode(true);
    for(var i=1;i<=+at[1]&&blocks[n+i]&&!blocks[n+i].id;i++) to=blocks[n+i];
    name.querySelectorAll('.hplay,.part').forEach(function(x){x.remove()});
    a.href='#'+h.id; a.textContent=W.go+name.textContent.trim();
    a.onclick=function(e){e.preventDefault(); to.tabIndex=-1; to.focus({preventScroll:true}); to.scrollIntoView()};
    first.textContent=''; first.appendChild(a);
    /* no half words: where the name of the section does not fit, leave it out */
    if(a.scrollWidth>a.clientWidth){a.title=a.textContent; a.textContent=W.go.replace(/:\s*$/,'')}
  }
  offer(); if(document.fonts) document.fonts.ready.then(offer);
  /* the contents drawer belongs to the narrow page; put it away when the page widens */
  var wide=matchMedia('(min-width:961px)');
  if(wide.addEventListener) wide.addEventListener('change',function(){showMenu(false)});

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
  /* Safari's engine can say that the recording has loaded before it knows how long it is, and not say when it does. The place to go to is
     kept until then: ready() is asked again whenever the recording is about to play or be moved, and does nothing once the place is reached */
  ['loadedmetadata','durationchange','play','playing'].forEach(function(n){au.addEventListener(n,ready)}); if(au.readyState>0) ready();
  au.playbackRate=+get('speed')||1; speed.value=String(au.playbackRate);
  play.onclick=function(){ if(au.paused) start(); else au.pause() };
  au.onplay=function(){play.textContent=W.pause}; au.onpause=function(){play.textContent=W.play;set('at',au.currentTime)};
  au.onended=function(){set('at',0)};
  /* if the recording cannot be reached, wait for the listener to try again, then go on from the same spot */
  au.onerror=function(){play.textContent=W.retry};
  au.ontimeupdate=function(){ if(dragging) return; seek.value=au.currentTime; show(au.currentTime); if(Math.abs(au.currentTime-last)>5){last=au.currentTime;set('at',last)} };
  seek.oninput=function(){dragging=true; show(+seek.value)};
  seek.onchange=function(){saved=0; au.currentTime=+seek.value; dragging=false; set('at',seek.value)};
  function skip(d){ready(); au.currentTime=Math.max(0,Math.min(au.duration||0,au.currentTime+d)); seek.value=au.currentTime; show(au.currentTime); set('at',au.currentTime)}
  $$('[data-skip]').forEach(function(b){b.onclick=function(){skip(+b.dataset.skip)}});
  /* keyboard: K plays or pauses, J and L skip 10 seconds */
  document.addEventListener('keydown',function(e){
    if(e.metaKey||e.ctrlKey||e.altKey||/^(INPUT|SELECT|TEXTAREA)$/.test(e.target.tagName)) return;
    /* by letter, or by its place on a Farsi or Arabic keyboard */
    var k=/^[a-z]$/i.test(e.key)?e.key.toLowerCase():e.code; if(k==='k'||k==='KeyK') play.click(); else if(k==='j'||k==='KeyJ') skip(-10); else if(k==='l'||k==='KeyL') skip(10);
  });
  [['-10','J'],['10','L']].forEach(function(x){var b=$('[data-skip="'+x[0]+'"]'); b.title=b.getAttribute('aria-label')+' ('+x[1]+')'});
  play.onpointerenter=function(){play.title=play.textContent+' (K)'};
  /* headings and audio */
  var bar=$('.player');
  var marks=$$('article [data-t]'), playing=null, listen=$('#listen'), say=$('#say'), idle=say.textContent, idleTitle=$('#nowTitle').textContent, title=$('#nowTitle');
  marks.forEach(function(h){var c=h.cloneNode(true); c.querySelectorAll('.hplay,.part').forEach(function(x){x.remove()}); h.dataset.name=c.textContent.trim()});
  function start(){if(au.error){pending=+seek.value; au.load()} au.play().catch(function(){play.textContent=W.retry})}
  function seekTo(s){
    saved=0; if(au.readyState<1) pending=s; else au.currentTime=s;
    seek.value=s; show(s); set('at',s); sync(s);
  }
  function sync(at){
    var s=at===undefined?(au.currentTime||saved):at, h=null;
    for(var i=0;i<marks.length;i++){ if(+marks[i].dataset.t<=s+0.5) h=marks[i]; else break; }
    if(h!==playing){ if(playing) playing.classList.remove('playing'); if(h) h.classList.add('playing'); playing=h; }
    title.textContent=!au.paused?W.playing+(h?h.dataset.name:W.intro):s>5?W.paused+(h?h.dataset.name:W.intro):idleTitle;
    follow(s); bar.classList.toggle('begun',!au.paused||s>5); bar.querySelector('.label').disabled=au.paused&&s<=5; root.classList.toggle('sounding',!au.paused);
    say.textContent=!au.paused?W.lpause:s>5?W.resume+t(s):idle;
  }
  $('article').addEventListener('click',function(e){
    var h=e.target.closest('[data-t]'); if(!h||String(getSelection())) return;
    seekTo(+h.dataset.t); start();
  });
  /* the contents move the audio only if it is already playing */
  $$('.side ol a').forEach(function(a){a.addEventListener('click',function(){
    var h=document.getElementById(a.hash.slice(1)); if(!au.paused&&h) seekTo(+h.dataset.t);
  })});
  listen.onclick=function(){play.click()};
  ['play','pause','timeupdate','seeked','ended'].forEach(function(n){au.addEventListener(n,function(){sync()})});
  au.addEventListener('play',function(){if(at>=0) reveal(links[at])});
  if(saved>5&&saved<seek.max-10) seek.value=saved;
  show(+seek.value); sync();

  /* reading along: while the recording plays, the sentence being read is tinted, and the page keeps it in view.
     The times come from timing.json (see tools/timing.py), made for this text and this recording; where either has changed, nothing is marked.
     The browser paints the tint over the text, so the page itself is never altered. Where it cannot, the page is as it was before */
  var lines=[], lit=null, whole=document.createRange(), said=-1, along=false, gliding=0, stirred=0, begun=false, next=0, label=$('.player .label');
  function learn(){
    if(begun) return; begun=true;
    if(!window.Highlight||!window.CSS||!CSS.highlights||!window.fetch) return;
    fetch(W.timing).then(function(r){return r.json()}).then(function(d){
      if(au.getAttribute('src').indexOf(d.audio)<0||d.blocks.length!==blocks.length) return;
      d.blocks.forEach(function(row,n){
        var walk=document.createTreeWalker(blocks[n],NodeFilter.SHOW_TEXT), nodes=[], size=0, x;
        while(x=walk.nextNode()) if(!x.parentNode.closest('.hplay')){nodes.push([x,size]); size+=x.length}
        for(var i=1;i<row.length;i+=3){
          var r=null;
          if(size===row[0]){
            r=document.createRange();
            nodes.forEach(function(k){
              if(k[1]<=row[i+1]) r.setStart(k[0],Math.min(k[0].length,row[i+1]-k[1]));
              if(k[1]<row[i+2]) r.setEnd(k[0],Math.min(k[0].length,row[i+2]-k[1]));
            });
          }
          lines.push({t:row[i],r:r,b:blocks[n]});
        }
      });
      CSS.highlights.set('reading',lit=new Highlight());
      tell();
    }).catch(function(){});
  }
  function tell(){
    if(!begun||!lines.length) return;
    var s=au.currentTime+.06, i=au.ended?-1:lines.length-1;
    while(i>=0&&lines[i].t>s) i--;
    clearTimeout(next);
    if(!au.paused&&i+1<lines.length) next=setTimeout(tell,Math.max(30,(lines[i+1].t-s)/au.playbackRate*1000));
    if(i===said) return;
    /* iPhones do not redraw a sentence whose highlight is replaced or deleted, so it would stay tinted. One highlight serves for the
       whole reading, and the paragraphs left and entered pass through it, which has them drawn afresh. None of that is ever seen */
    [said,i].forEach(function(n){if(n>=0){whole.selectNode(lines[n].b); lit.add(whole); lit.clear()}});
    said=i;
    if(i>=0&&lines[i].r) lit.add(lines[i].r);
    if(along) glide();
  }
  function where(){return said>=0&&lines[said].r?lines[said].r.getBoundingClientRect():null}
  function floor(){return innerHeight-bar.offsetHeight}
  function seen(){var b=where(); return !!b&&b.bottom>70&&b.top<floor()-10}
  /* move only when the sentence is about to leave the page, and then far enough that the next few need no move */
  function glide(now){
    var b=where();
    if(!b||document.hidden||(b.top>=70&&b.bottom<=floor()-30)) return;
    if(!now&&(Date.now()-stirred<1200||busy()||document.body.classList.contains('open')||String(getSelection()))) return;
    gliding=Date.now(); scrollBy({top:b.top-Math.max(90,floor()*.2),behavior:now||calm.matches?'instant':'smooth'});
  }
  /* the page follows the voice for as long as the reader stays with it. Scroll away and it lets go; come back and it takes up again */
  function stance(){label.classList.toggle('away',begun&&!au.paused&&said>=0&&!along)}
  addEventListener('scroll',function(){
    if(Date.now()-gliding<1200) return;
    stirred=Date.now(); along=begun&&seen(); stance();
  },{passive:true});
  ['wheel','touchmove','pointerdown','keydown'].forEach(function(n){addEventListener(n,function(){gliding=0},{passive:true})});
  au.addEventListener('play',function(){learn(); along=seen()||scrollY<$('.hero').offsetHeight; tell(); if(along) glide(); stance()});
  au.addEventListener('seeked',function(){tell(); along=along||begun&&seen(); stance()});
  ['timeupdate','pause','ended'].forEach(function(n){au.addEventListener(n,function(){tell(); stance()})});
  document.addEventListener('visibilitychange',function(){if(!document.hidden&&!au.paused){tell(); if(along) glide(true)}});
  /* the name of what is playing leads back to it */
  label.onclick=function(){
    stirred=0; along=true; stance();
    if(where()) glide(); else if(playing) playing.scrollIntoView(); else article.scrollIntoView();
  };
  /* switching language: keep the same section on screen and the same spot in the audio */
  /* sections are matched by name. If the other language does not have this one, use the nearest earlier section it does have */
  function name(m){return m.id.replace(/^part-[a-z]+-/,'')}
  function trail(i){return marks.slice(0,i+1).map(name).reverse()}
  function find(names){
    var ids=marks.map(name);
    for(var n=0;n<names.length;n++){var i=ids.indexOf(names[n]); if(i>=0) return {i:i,exact:n===0}}
    return {i:-1,exact:!names.length};
  }
  function span(i){return [i<0?0:+marks[i].dataset.t, i+1<marks.length?+marks[i+1].dataset.t:(au.duration||+seek.max)]}
  $$('.lang a').forEach(function(a){a.addEventListener('click',function(e){
    if(a.dataset.lang===W.lang){e.preventDefault(); return}
    var s=au.currentTime||saved||0, i=-1;
    while(i+1<marks.length&&+marks[i+1].dataset.t<=s+0.5) i++;
    var r=span(i);
    if(s>5){try{sessionStorage.setItem('wj-switch',JSON.stringify({at:trail(i),f:Math.max(0,Math.min(1,(s-r[0])/(r[1]-r[0])))}))}catch(x){}}
    var j=-1; while(j+1<marks.length&&marks[j+1].getBoundingClientRect().top<=80) j++;
    if(j>=0){
      var from=marks[j].getBoundingClientRect().top, to=(j+1<marks.length?marks[j+1]:$('article')).getBoundingClientRect()[j+1<marks.length?'top':'bottom'];
      try{sessionStorage.setItem('wj-view',JSON.stringify({at:trail(j),g:Math.max(0,Math.min(1,(80-from)/(to-from)))}))}catch(x){}
    }
  })});
  try{
    var sw=JSON.parse(sessionStorage.getItem('wj-switch')); sessionStorage.removeItem('wj-switch');
    if(sw){var p=find(sw.at), r=span(p.i); seekTo(r[0]+(p.exact?sw.f:0)*(r[1]-r[0]))}
  }catch(x){}
  try{
    var v=JSON.parse(sessionStorage.getItem('wj-view')); sessionStorage.removeItem('wj-view');
    /* wait for the fonts so the measurements are final */
    if(v&&document.fonts) document.fonts.ready.then(function(){
      var p=find(v.at), j=p.i; if(j<0) return;
      var from=marks[j].getBoundingClientRect().top, to=j+1<marks.length?marks[j+1].getBoundingClientRect().top:$('article').getBoundingClientRect().bottom;
      scrollTo({top:scrollY+from+(p.exact?v.g:0)*(to-from)-80,behavior:'instant'});
    });
  }catch(x){}

  if(window.ResizeObserver) new ResizeObserver(function(){root.style.setProperty('--player',bar.offsetHeight+'px')}).observe(bar);

  /* visitor counts (Umami, no cookies): visits, which parts were really read or listened to, how long people stay, and what they use; live site only.
     A page that says "counting": false in its own settings is not counted; take that out to count it */
  var counting=true; /* set to false to pause every page */
  (function(){
    if(!counting||W.counting===false||['assyrian.co','www.assyrian.co'].indexOf(location.hostname)<0) return;
    var queue=[], js=document.createElement('script');
    function count(name,about){
      if(queue) queue.push([name,about]);
      else if(window.umami) try{Promise.resolve(window.umami.track(name,about)).catch(function(){})}catch(e){}
    }
    var told={};
    function first(name){if(!told[name]){told[name]=1; count(name)}}
    js.src='https://cloud.umami.is/script.js';
    js.setAttribute('data-website-id','cd8fe7ef-8577-4b01-9248-b66fe3d53e0f');
    js.setAttribute('data-exclude-hash','true');
    /* everything done in a visit that began with a shared link carries the tag "shared", so it can be looked at by itself */
    var guest=via!==null; try{guest=guest||!!sessionStorage.getItem('wj-shared')}catch(e){}
    if(guest) js.setAttribute('data-tag','shared');
    if(via!==null) count('Came from a shared link',{how:{text:'Text message',email:'Email',whatsapp:'WhatsApp',link:'Copied link',phone:'Phone share menu'}[via]||'Other',language:W.lang});
    passed=function(name){count(name,{language:W.lang})};
    js.onload=function(){var waiting=queue; queue=null; waiting.forEach(function(w){count(w[0],w[1])})};
    js.onerror=function(){queue=null};
    document.head.appendChild(js);

    /* what each part is called in the counts comes from the page (W.parts): the opening first, then one for each main heading.
       They are the same names in every language of an article; the page address tells them apart */
    var names=W.parts||[],
        parts=$$('article h2[data-t], #a-prayer'), stops=[0].concat(parts.map(function(h){return +h.dataset.t})),
        heard=stops.map(function(){return 0}), read=stops.map(function(){return 0}), from=null, played=false;
    function label(i){return ('0'+(i+1)).slice(-2)+' '+(names[i]||'Section')}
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
        if(before<15&&heard[i]>=15) count('Listened '+label(i));
      });
    });
    au.addEventListener('ended',function(){if(heard[heard.length-1]>=15) count('Listened to the end')});

    /* a part counts as read after 15 seconds in the middle of the screen, with the page in view and someone there.
       Time spent counts reading and listening together */
    /* the page moving itself while the recording plays is not a sign of someone reading */
    var stirred=Date.now(), last=stirred, stayed=0, waits=[1,5,15,30];
    ['scroll','pointermove','pointerdown','touchstart','keydown'].forEach(function(n){addEventListener(n,function(){if(n!=='scroll'||Date.now()-gliding>1200) stirred=Date.now()},{passive:true})});
    setInterval(function(){
      var now=Date.now(), playing=!au.paused, reading=document.visibilityState==='visible'&&now-stirred<90000, gone=Math.min((now-last)/1000,playing?120:2);
      last=now;
      if(reading||playing) stayed+=gone;
      while(waits.length&&stayed>=waits[0]*60) count('Stayed '+('0'+waits[0]).slice(-2)+(waits.shift()===1?' minute':' minutes'));
      if(!reading) return;
      var i=0; while(i<parts.length&&parts[i].getBoundingClientRect().top<innerHeight/2) i++;
      var before=read[i]; read[i]+=Math.min(gone,2);
      if(before<15&&read[i]>=15) count('Read '+label(i));
    },1000);

    /* what people use */
    $('article').addEventListener('click',function(e){var h=e.target.closest('[data-t]'); if(h&&!String(getSelection())) count('Listened from a heading',{section:name(h).replace(/-/g,' ')})});
    $$('.side ol a').forEach(function(a){a.addEventListener('click',function(){var h=document.getElementById(a.hash.slice(1)); if(h) count('Jumped from Contents',{section:name(h).replace(/-/g,' ')})})});
    $$('.home').forEach(function(a){a.addEventListener('click',function(){count('Went to the home page',{from:a.closest('.hero')?'Opening':a.closest('.side')?'Contents':'End'})})});
    $$('.write a').forEach(function(a){a.addEventListener('click',function(){count('Went to Write to us')})});
    $$('.lang a').forEach(function(a){a.addEventListener('click',function(){if(a.dataset.lang!==W.lang) count('Switched to '+({en:'English',fa:'Farsi',ar:'Arabic'}[a.dataset.lang]||a.dataset.lang))})});
    $$('[data-set-theme]').forEach(function(b){b.addEventListener('click',function(){first('Chose '+b.dataset.setTheme+' background')})});
    $$('[data-set-font]').forEach(function(b){b.addEventListener('click',function(){first('Chose '+(b.dataset.setFont==='sans'?'easy read':'serif')+' typeface')})});
    $('#bigger').addEventListener('click',function(){first('Made the text bigger')});
    $('#smaller').addEventListener('click',function(){first('Made the text smaller')});
    speed.addEventListener('change',function(){first('Speed '+speed.value+'x')});
  })();

  /* lock screen and headphone controls */
  if('mediaSession' in navigator){
    if(window.MediaMetadata) navigator.mediaSession.metadata=new MediaMetadata({title:document.title});
    [['seekbackward',function(){skip(-10)}],['seekforward',function(){skip(30)}]].forEach(function(h){try{navigator.mediaSession.setActionHandler(h[0],h[1])}catch(e){}});
  }
  speed.onchange=function(){au.playbackRate=au.defaultPlaybackRate=+speed.value; set('speed',speed.value)};
  addEventListener('pagehide',function(){if(au.currentTime>0)set('at',au.currentTime)});

  paint(); spy();
})();
