# The name as a drawn mark. The letters begin from EB Garamond (SIL Open Font License), the site's own title face; the i, the star, the line and the light are drawn here.
import math,random
from fontTools.ttLib import TTFont
from fontTools.varLib.instancer import instantiateVariableFont
from fontTools.pens.svgPathPen import SVGPathPen
from fontTools.pens.transformPen import TransformPen
from fontTools.pens.boundsPen import BoundsPen
f=instantiateVariableFont(TTFont('/home/user/assyrian.co/assets/fonts/garamond.woff2'),{'wght':520})
gs=f.getGlyphSet(); cm=f.getBestCmap(); hm=f['hmtx']
fmt=lambda v:('%.0f'%v)
def glyph(ch,x):
    p=SVGPathPen(gs,ntos=fmt); gs[cm[ord(ch)]].draw(TransformPen(p,(1,0,0,-1,x,0))); return p.getCommands()
def bounds(ch):
    b=BoundsPen(gs); gs[cm[ord(ch)]].draw(b); return b.bounds
TR=4            # a little air between the letters
x=0; letters=[]; ix=None; dot=None; spans=[]
for ch in 'assyr': letters.append(glyph(ch,x)); spans.append((ch,x)); x+=hm[cm[ord(ch)]][0]+TR
ix=x+168; x+=290+TR          # room for the drawn i
for ch in 'an': letters.append(glyph(ch,x)); x+=hm[cm[ord(ch)]][0]+TR
dot=(x+92,-42); x+=190
for ch in 'co': letters.append(glyph(ch,x)); x+=hm[cm[ord(ch)]][0]+TR
W=x-TR
BAR=84           # the line the letters stand on, just under their feet
STAR=-640; R=196; END=1200
def star(cx,cy,r,w=.085):
    # four long points, drawn as the site's star is
    a=r*.21; pts=[(0,-r),(r*.0,0)]
    q=r*w
    return (f'M{cx} {cy-r}C{cx+q:.0f} {cy-r*.30:.0f} {cx+r*.30:.0f} {cy-q:.0f} {cx+r} {cy}'
            f'C{cx+r*.30:.0f} {cy+q:.0f} {cx+q:.0f} {cy+r*.30:.0f} {cx} {cy+r}'
            f'C{cx-q:.0f} {cy+r*.30:.0f} {cx-r*.30:.0f} {cy+q:.0f} {cx-r} {cy}'
            f'C{cx-r*.30:.0f} {cy-q:.0f} {cx-q:.0f} {cy-r*.30:.0f} {cx} {cy-r}Z')
# the i: the slanted head of a pen letter, a stem that runs on through the line and thins to nothing
s=37
T=21   # half the width of the cross below the line, the same all the way down; it goes out in the dark rather than to a point
i=(f'M{ix-128} -350C{ix-88} -364 {ix-38} -392 {ix+s-8} -426Q{ix+s} -430 {ix+s} -416'
   f'L{ix+s} -70C{ix+s} 10 {ix+T} 20 {ix+T} {BAR}L{ix+T} {END}L{ix-T} {END}L{ix-T} {BAR}C{ix-T} 20 {ix-s} 10 {ix-s} -70'
   f'L{ix-s} -286C{ix-s} -326 {ix-58} -334 {ix-120} -330Q{ix-132} -337 {ix-128} -350Z')
# the line: a hair at the ends and fuller where it meets the i. It opens where the tail of the y goes through
def lens(x0,x1,y,t): m=(x0+x1)/2; return f'M{x0:.0f} {y}Q{m:.0f} {y-t:.1f} {x1:.0f} {y}Q{m:.0f} {y+t:.1f} {x0:.0f} {y}Z'
yx=[X for c,X in spans if c=='y'][0]; yb=bounds('y')
# light on the water under the i
random.seed(11); G=[]
y=BAR+70; n=0
while y<END-60:
    t=(y-BAR)/(END-BAR); half=(560*(1-t)**1.25+60)
    for side in (-1,1):
        if random.random()<.92:
            off=random.uniform(40,50+half*.5); ln=random.uniform(.3,.95)*half
            x0=ix+side*off; x1=x0+side*ln
            G.append((lens(min(x0,x1),max(x0,x1),y+random.uniform(-9,9),random.uniform(11,18)*(1-.45*t)),round(.8*(1-t)**1.1+.06,2)))
    y+=random.uniform(44,66)*(1+.35*t)
glit={}
for d,o in G: glit.setdefault(max(.08,round(o*8)/8),[]).append(d)
pad=6; top=STAR-R-10; H=END-top
gap0,gap1=yx+yb[0]-30,yx+330
line=f'M{ix-560} {BAR-16}H{ix+560}V{BAR+16}H{ix-560}Z'
far=f"M-24000 {BAR-4}H{W+24000:.0f}V{BAR+4}H-24000Z"
svg=f'''<svg class="mark" viewBox="{-pad} {top} {W+2*pad:.0f} {H}" aria-hidden="true" focusable="false">
<defs>
<radialGradient id="lit" gradientUnits="userSpaceOnUse" cx="{ix}" cy="{STAR}" r="{max(ix,W-ix)*1.06:.0f}"><stop offset=".22" stop-color="#fff"/><stop offset="1" stop-color="#b4cdf2"/></radialGradient>
<linearGradient id="arm" gradientUnits="userSpaceOnUse" x1="{ix-560}" x2="{ix+560}" y1="0" y2="0"><stop offset="0" stop-color="#cfe2ff" stop-opacity="0"/><stop offset=".32" stop-color="#fff"/><stop offset=".68" stop-color="#fff"/><stop offset="1" stop-color="#cfe2ff" stop-opacity="0"/></linearGradient>
<linearGradient id="deep" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{BAR}" y2="{END}"><stop offset="0" stop-color="#fff"/><stop offset=".45" stop-color="#dbe8ff" stop-opacity=".8"/><stop offset="1" stop-color="#9cc1f5" stop-opacity="0"/></linearGradient>
<radialGradient id="glow"><stop offset="0" stop-color="#cfe2ff" stop-opacity=".62"/><stop offset=".18" stop-color="#a9ccff" stop-opacity=".34"/><stop offset=".4" stop-color="#8fbaf5" stop-opacity=".13"/><stop offset=".7" stop-color="#8fbaf5" stop-opacity=".03"/><stop offset="1" stop-color="#8fbaf5" stop-opacity="0"/></radialGradient><linearGradient id="veil" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="{top-20}" y2="{STAR}"><stop offset="0" stop-color="#000"/><stop offset="1" stop-color="#fff"/></linearGradient><mask id="dusk" maskUnits="userSpaceOnUse" x="{ix-800}" y="{top-20}" width="1600" height="1700"><path fill="url(#veil)" d="M{ix-800} {top-20}h1600v1700h-1600z"/></mask>
</defs>
<circle cx="{ix}" cy="{STAR}" r="700" fill="url(#glow)" mask="url(#dusk)"/>
<g fill="#a9ccff">{''.join(f'<path opacity="{o}" d="{"".join(d)}"/>' for o,d in sorted(glit.items(),reverse=True))}</g>
<path fill="#8fb4e8" opacity=".55" d="{far}"/><path fill="url(#arm)" d="{line}"/>
<g fill="url(#lit)">{''.join(f'<path d="{d}"/>' for d in letters)}</g>
<path fill="url(#deep)" d="{i}"/>
<path fill="#fff" d="{star(ix,STAR,R)}"/><circle cx="{ix}" cy="{STAR}" r="17" fill="#e2c27a"/>
<circle cx="{dot[0]:.0f}" cy="{dot[1]}" r="50" fill="#ff4b40"/>
</svg>
'''
open('mock/b/inside.html','w').write('<span class="said">assyrian.co</span>'+svg)
open('img/mark.svg','w').write(svg.replace('<svg class="mark"','<svg xmlns="http://www.w3.org/2000/svg" class="mark"'))
open('mock/b/geo.txt','w').write('%.4f'%((BAR-top)/(W+2*pad)))
print('W',W,'H',H,'i at',round(ix/W,3),'bar at',(BAR-top)/H,len(svg),'bytes')
