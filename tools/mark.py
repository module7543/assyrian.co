"""Draws the name at the head of the home pages: python3 tools/mark.py (needs: pip install fonttools brotli)

It writes the drawing into index.html, fa/index.html and ar/index.html, in the place of the one that is there.
The letters begin from EB Garamond, the title typeface of the site: (c) 2017 The EB Garamond Project Authors,
SIL Open Font License 1.1, https://github.com/octaviopardo/EBGaramond12
The i, the star, the cross, the line and the light on the water were drawn for the site. The colours of the ground are in assets/opening.css.
"""
import os,random,re
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
ROOT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'..')
f=instantiateVariableFont(TTFont(os.path.join(ROOT,'assets/fonts/garamond.woff2')),{'wght':520})
gs=f.getGlyphSet(); cm=f.getBestCmap(); hm=f['hmtx']
fmt=lambda v:('%.0f'%v)
def glyph(ch,x):
    p=SVGPathPen(gs,ntos=fmt); gs[cm[ord(ch)]].draw(TransformPen(p,(1,0,0,-1,x,0))); return p.getCommands()
TR=4            # a little air between the letters
x=0; letters=[]; ix=None; dot=None
for ch in 'assyr': letters.append(glyph(ch,x)); x+=hm[cm[ord(ch)]][0]+TR
ix=x+168; x+=290+TR          # room for the drawn i
for ch in 'an': letters.append(glyph(ch,x)); x+=hm[cm[ord(ch)]][0]+TR
dot=(x+92,-42); x+=190
for ch in 'co': letters.append(glyph(ch,x)); x+=hm[cm[ord(ch)]][0]+TR
W=x-TR
BAR=84           # the line the letters stand on, just under their feet
STAR=-640; R=196; END=1200
def star(cx,cy,r,w=.085):
    # four long points, drawn as the site's star is
    q=r*w
    return (f'M{cx} {cy-r}C{cx+q:.0f} {cy-r*.30:.0f} {cx+r*.30:.0f} {cy-q:.0f} {cx+r} {cy}'
            f'C{cx+r*.30:.0f} {cy+q:.0f} {cx+q:.0f} {cy+r*.30:.0f} {cx} {cy+r}'
            f'C{cx-q:.0f} {cy+r*.30:.0f} {cx-r*.30:.0f} {cy+q:.0f} {cx-r} {cy}'
            f'C{cx-r*.30:.0f} {cy-q:.0f} {cx-q:.0f} {cy-r*.30:.0f} {cx} {cy-r}Z')
# the i: the slanted head of a pen letter, a stem that runs on through the line
s=37
T=21   # half the width of the cross below the line, the same all the way down; it goes out in the dark rather than to a point
i=(f'M{ix-128} -350C{ix-88} -364 {ix-38} -392 {ix+s-8} -426Q{ix+s} -430 {ix+s} -416'
   f'L{ix+s} -70C{ix+s} 10 {ix+T} 20 {ix+T} {BAR}L{ix+T} {END}L{ix-T} {END}L{ix-T} {BAR}C{ix-T} 20 {ix-s} 10 {ix-s} -70'
   f'L{ix-s} -286C{ix-s} -326 {ix-58} -334 {ix-120} -330Q{ix-132} -337 {ix-128} -350Z')
# a stroke of light: a hair at its ends and fuller in the middle
def lens(x0,x1,y,t): m=(x0+x1)/2; return f'M{x0:.0f} {y}Q{m:.0f} {y-t:.1f} {x1:.0f} {y}Q{m:.0f} {y+t:.1f} {x0:.0f} {y}Z'
# light on the water, in short strokes on both sides of the cross. It gathers under the line and goes out in the depth.
# On the right there are only the first few, since the words of the page stand below them
random.seed(11); G=[]
y=BAR+70
while y<END-300:
    t=(y-BAR)/(END-BAR); half=560*(1-t)**1.6+40
    for side in (-1,1):
        off=random.uniform(44,52+half*.42); ln=random.uniform(.35,.8)*half
        x0=ix+side*off; x1=x0+side*ln; d=lens(min(x0,x1),max(x0,x1),y+random.uniform(-9,9),random.uniform(11,17)*(1-.45*t))
        if side<0 or y<BAR+135: G.append((d,round(.74*(1-t)**2+.04,2)))
    y+=random.uniform(50,66)*(1+.5*t)
glit={}
for d,o in G: glit.setdefault(max(.08,round(o*8)/8),[]).append(d)
pad=6; top=STAR-R-10; H=END-top
line=f'M{ix-560} {BAR-16}H{ix+560}V{BAR+16}H{ix-560}Z'
far=f"M-24000 {BAR-4}H{W+24000:.0f}V{BAR+4}H-24000Z"
svg=f'''<svg class="mark" width="343" height="{343*H/(W+2*pad):.0f}" viewBox="{-pad} {top} {W+2*pad:.0f} {H}" aria-hidden="true" focusable="false">
<defs>
<radialGradient id="mark-lit" gradientUnits="userSpaceOnUse" cx="{ix}" cy="{STAR}" r="{max(ix,W-ix)*1.06:.0f}"><stop offset=".22" stop-color="#fff"/><stop offset="1" stop-color="#b4cdf2"/></radialGradient>
<linearGradient id="mark-arm" gradientUnits="userSpaceOnUse" x1="{ix-560}" x2="{ix+560}" y1="0" y2="0"><stop offset="0" stop-color="#cfe2ff" stop-opacity="0"/><stop offset=".32" stop-color="#fff"/><stop offset=".68" stop-color="#fff"/><stop offset="1" stop-color="#cfe2ff" stop-opacity="0"/></linearGradient>
<linearGradient id="mark-deep" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{BAR}" y2="{END}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#dbe8ff" stop-opacity=".8"/><stop offset="1" stop-color="#9cc1f5" stop-opacity="0"/></linearGradient>
<radialGradient id="mark-glow"><stop offset="0" stop-color="#cfe2ff" stop-opacity=".62"/><stop offset=".18" stop-color="#a9ccff" stop-opacity=".34"/><stop offset=".4" stop-color="#8fbaf5" stop-opacity=".13"/><stop offset=".7" stop-color="#8fbaf5" stop-opacity=".03"/><stop offset="1" stop-color="#8fbaf5" stop-opacity="0"/></radialGradient><linearGradient id="mark-veil" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{top-20}" y2="{STAR}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="mark-dusk" maskUnits="userSpaceOnUse" x="{ix-800}" y="{top-20}" width="1600" height="1700"><path fill="url(#mark-veil)" d="M{ix-800} {top-20}h1600v1700h-1600z"/></mask>
</defs>
<circle class="glow" cx="{ix}" cy="{STAR}" r="700" fill="url(#mark-glow)" mask="url(#mark-dusk)"/>
<g class="glints" fill="#a9ccff">{''.join(f'<path opacity="{o}" d="{"".join(d)}"/>' for o,d in sorted(glit.items(),reverse=True))}</g>
<path fill="#8fb4e8" opacity=".55" d="{far}"/><path fill="url(#mark-arm)" d="{line}"/>
<g fill="url(#mark-lit)">{''.join(f'<path d="{d}"/>' for d in letters)}</g>
<path fill="url(#mark-deep)" d="{i}"/>
<path fill="#fff" d="{star(ix,STAR,R)}"/><circle cx="{ix}" cy="{STAR}" r="17" fill="#e2c27a"/>
<circle cx="{dot[0]:.0f}" cy="{dot[1]}" r="50" fill="#ff5d51"/>
</svg>
'''
svg=svg.replace('\n','')
for page in ('index.html','fa/index.html','ar/index.html'):
    p=os.path.join(ROOT,page); t=open(p,encoding='utf8').read()
    n,k=re.subn(r'<h1>(<span class="said">)?assyrian\.co(</span><svg class="mark".*?</svg>)?</h1>',lambda m:'<h1><span class="said">assyrian.co</span>'+svg+'</h1>',t,flags=re.S)
    assert k==1,page
    open(p,'w',encoding='utf8').write(n)
print(len(svg),'bytes; the line lies at',round((BAR-top)/(W+2*pad),4),'of the width of the drawing (--line in assets/opening.css)')
