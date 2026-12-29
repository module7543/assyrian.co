/* Write to us, in every language. The form goes to Formspree, which emails it on; its address, with the ID of the form in it, is the
   action of the <form> in each of the three pages. The words are all in the pages too, so there are none here.
   Without this script the form still sends, and Formspree shows its own thank-you page */
document.addEventListener('DOMContentLoaded',function(){
  if(!window.fetch||!window.URLSearchParams||!window.FormData||!FormData.prototype.set) return;
  var $=function(s){return document.querySelector(s)}, form=$('.letter'), message=form.elements.message, email=form.elements.email,
      go=$('.go'), failed=$('#failed'), about=$('.about'), sent=$('.sent'), busy=false, article=null, name='wj-letter';
  form.noValidate=true;

  /* the article they came from is in the address (?from=whyjesus). Only the ones the page knows are taken, so a link cannot put words here */
  var query=new URLSearchParams(location.search), known=JSON.parse(about.dataset.articles), from=query.get('from');
  if(from&&Object.prototype.hasOwnProperty.call(known,from)){
    article=known[from]; about.querySelector('b').textContent=article.title; about.hidden=false;
  }
  function carry(){document.querySelectorAll('.lang a').forEach(function(a){a.search=location.search})}
  carry();
  about.querySelector('button').onclick=function(){
    article=null; about.hidden=true; query.delete('from'); var q=String(query);
    history.replaceState(history.state,'',location.pathname+(q?'?'+q:'')); carry(); message.focus();
  };

  /* what they write is kept until it is sent or the tab is closed, so a reload or a change of language does not lose it */
  function topic(){return form.querySelector('[name=topic]:checked')}
  function keep(){try{sessionStorage.setItem(name,JSON.stringify({topic:topic()?topic().value:'',message:message.value,email:email.value}))}catch(e){}}
  try{
    var was=JSON.parse(sessionStorage.getItem(name));
    if(was){
      message.value=was.message||''; email.value=was.email||'';
      form.querySelectorAll('[name=topic]').forEach(function(r){r.checked=r.value===was.topic});
    }
  }catch(e){}

  /* right to left or left to right by what is written, whatever the language of the page */
  function lean(){if(message.value.trim()) message.dir='auto'; else message.removeAttribute('dir')}
  function hint(){message.placeholder=topic()&&topic().dataset.hint||''}
  lean(); hint();
  form.addEventListener('input',function(e){keep(); if(e.target===message) lean(); if(e.target.name==='topic') hint(); else mark(e.target,false)});

  function mark(box,on){
    var line=document.getElementById(box.id+'Wrong'); if(!line) return;
    line.hidden=!on; if(on) box.setAttribute('aria-invalid','true'); else box.removeAttribute('aria-invalid');
  }
  /* counted without a word of what was written */
  function count(what){try{if(window.umami) Promise.resolve(umami.track(what,{language:form.elements.language.value})).catch(function(){})}catch(e){}}

  form.addEventListener('submit',function(e){
    e.preventDefault(); if(busy) return;
    var empty=!message.value.trim(), bad=!!email.value.trim()&&!email.validity.valid;
    failed.hidden=true; mark(message,empty); mark(email,bad);
    if(empty||bad){(empty?message:email).focus(); return}

    var data=new FormData(form), kind=topic()?topic().value:'A message', first=message.value.trim().replace(/\s+/g,' ');
    if(first.length>60) first=first.slice(0,60).replace(/\s+\S*$/,'')+'…';
    /* the subject of the email: what it is about and how it begins, so that messages can be told apart in the inbox */
    data.set('subject',kind+': '+first);
    if(article) data.set('article','https://assyrian.co'+article.path); else data.delete('article');
    if(!email.value.trim()) data.delete('email');

    busy=true; go.setAttribute('aria-disabled','true'); go.textContent=go.dataset.sending;
    var stop=window.AbortController?new AbortController():null, late=setTimeout(function(){if(stop) stop.abort()},20000);
    fetch(form.action,{method:'POST',body:data,headers:{Accept:'application/json'},signal:stop?stop.signal:undefined}).then(function(r){
      if(r.ok) return thank();
      return r.json().catch(function(){return {}}).then(function(d){
        if((d.errors||[]).some(function(x){return x.field==='email'})){mark(email,true); email.focus(); go.textContent=go.dataset.again; return}
        throw r;
      });
    }).catch(function(){
      failed.hidden=false; go.textContent=go.dataset.again; count('A message did not send');
    }).then(function(){clearTimeout(late); busy=false; go.removeAttribute('aria-disabled')});
  });

  function thank(){
    try{sessionStorage.removeItem(name)}catch(e){}
    var to=email.value.trim(), back=$('#back');
    if(to){$('#reply bdi').textContent=to; $('#reply').hidden=false}
    if(article){back.href=article.path; back.textContent=article.back; back.hidden=false}
    form.reset(); form.hidden=true; sent.hidden=false;
    scrollTo({top:0,behavior:'instant'}); sent.focus({preventScroll:true});
    count('Sent a message');
  }
});
