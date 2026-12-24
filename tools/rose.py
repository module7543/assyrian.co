# draws assets/rose/*.svg: python3 tools/rose.py assets/rose
# a rose window in small leaded panes. Sixteen lights in eight pairs, one pair for each part: window n has n pairs lit, and the last is whole.
import math,random,sys
random.seed(7)
def xy(r,a): a=math.radians(a-90); return 300+r*math.cos(a),300+r*math.sin(a)
def p(r,a): return '%.1f %.1f'%xy(r,a)
BL=['#173f86','#1d4c9b','#2458ad','#2c66bf','#1a4590','#3a78cd']; RD=['#7d0f17','#95131c','#a81a24','#8a1119']; LT=['#dfeaf9','#c9dcf5','#f1f6fd']
c=random.choice
def pane(r0,r1,a0,a1,f): return f'<path d="M{p(r0,a0)}L{p(r1,a0)}A{r1} {r1} 0 0 1 {p(r1,a1)}L{p(r0,a1)}A{r0} {r0} 0 0 0 {p(r0,a0)}Z" fill="{f}"/>'
def dot(r,a,s,f): x,y=xy(r,a); return f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{s}" fill="{f}"/>'
def lancet(a,r0,r1,w,cw): # a tall light with a pointed head
    return f'M{p(r0,a-cw)}L{p(r1,a-w)}Q{p(r1+22,a-w*.82)} {p(r1+36,a)}Q{p(r1+22,a+w*.82)} {p(r1,a+w)}L{p(r0,a+cw)}Z'
def light(i):
    a=i*22.5+11.25; o=[]; k=f'k{i}'
    o.append(f'<clipPath id="{k}"><path d="{lancet(a,84,182,10.3,9.2)}"/></clipPath><g clip-path="url(#{k})">')
    rs=[80,98,116,134,152,170,188,214]
    for j in range(7):
        for q,(x,y) in enumerate(((-10,-5.6),(-5.6,0),(0,5.6),(5.6,10))):
            o.append(pane(rs[j],rs[j+1],a+x,a+y,c(RD) if q in(0,3) and j%2 else c(BL)))
    for r in (107,143,179): # lozenges up the middle
        s=13+(r-107)*.075; d=math.degrees(s*.62/r); f=c(RD) if (i+r)%2 else c(RD)
        o.append(f'<path d="M{p(r-s,a)}L{p(r,a+d*1.15)}L{p(r+s,a)}L{p(r,a-d*1.15)}Z" fill="{f}"/>'); o.append(dot(r,a,3.6,c(LT)))
    o.append('</g>')
    o.append(f'<path d="{lancet(a,84,182,10.3,9.2)}" fill="none" stroke="#061530" stroke-width="5"/>')
    # the roundel over the light, four lobes and a heart
    b=a+11.25
    for t in range(4):
        x,y=xy(241,b); u=math.radians(45+90*t+b); o.append(f'<circle cx="{x+12*math.cos(u):.1f}" cy="{y+12*math.sin(u):.1f}" r="14" fill="{c(BL[2:])}"/>')
    o.append(dot(243,b,10,c(RD))); o.append(dot(243,b,3.4,c(LT)))
    # the rim, a border of panes with pearls between
    for t in range(4):
        e=i*22.5+t*5.625; o.append(pane(270,287,e,e+5.625,c(RD) if t%2 else c(BL))); 
    for t in (0,2): o.append(dot(278.5,i*22.5+t*5.625,3,c(LT)))
    o.append(dot(222,a,4.2,c(BL[3:])))
    return ''.join(o)
L=[light(i) for i in range(16)]
hub=''.join(pane(52,72,t*15,t*15+15,c(RD) if t%2 else c(BL)) for t in range(24))+''.join(dot(62,t*30,2.8,c(LT)) for t in range(12))
hub+=''.join(pane(2,50,t*45,t*45+45,c(BL[:3])) for t in range(8))
cross=''.join(f'<path transform="rotate({t*90} 300 300)" d="M295.500 300L292 262Q300 266 308 262L304.500 300Z" fill="{{}}"/>' for t in range(4))+'<circle cx="300" cy="300" r="7" fill="{}"/>'
for n in range(10):
    lit=''.join(L[:2*min(n,8)]); dim=''.join(L[2*min(n,8):]); h=n==9
    s=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600"><defs><radialGradient id="g"><stop offset="0" stop-color="#fff" stop-opacity=".1"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs><circle cx="300" cy="300" r="293" fill="#061530"/><g stroke="#061530" stroke-width="1.7" stroke-linejoin="round">'
    s+=f'<g opacity=".48">{dim}</g>{lit}<g opacity="{1 if n else .3}">{hub}</g><g opacity="{1 if n else .5}" stroke-width="1">{cross.replace("{}","#f4f8ff")}</g></g>'
    if n: s+='<circle cx="300" cy="300" r="290" fill="url(#g)"/>'
    s+='<circle cx="300" cy="300" r="294" fill="none" stroke="#b39a62" stroke-width="2"/></svg>'
    open(f'{sys.argv[1]}/rose-{n}.svg','w').write(s)
