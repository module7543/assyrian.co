# Three mockups of a new opening for the home page (December 2026). Nothing here is used by the site.
#
import sys,os,re
v=sys.argv[1]
for l,f in (('en','index.html'),('fa','fa/index.html'),('ar','ar/index.html')):
    p=f'v/{v}/{f}'; s=open(p,encoding='utf8').read()
    head=open(f'mock/{v}/head.html',encoding='utf8').read() if os.path.exists(f'mock/{v}/head.html') else ''
    s=s.replace('<script src="/assets/home.js',head+'<link rel="stylesheet" href="/assets/opening.css">\n<script src="/assets/home.js',1)
    for part in ('before','inside','after'):
        q=f'mock/{v}/{part}.{l}.html'; q=q if os.path.exists(q) else f'mock/{v}/{part}.html'
        if not os.path.exists(q): continue
        t=open(q,encoding='utf8').read()
        if part=='before': s=s.replace('<div class="hero">\n','<div class="hero">\n'+t,1)
        if part=='inside': s=s.replace('<h1>assyrian.co</h1>','<h1>'+t.strip()+'</h1>',1)
        if part=='after': s=re.sub(r'(<p class="why">.*?</p>)',lambda m:m.group(1)+t.strip(),s,count=1)
    open(p,'w',encoding='utf8').write(s)
