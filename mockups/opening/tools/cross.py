# The silver cross, cut from its wall along its own outline. The yellow of the gallery lamps is taken out; the object itself is not retouched, redrawn or mirrored
import numpy as np, os
from PIL import Image, ImageDraw, ImageFilter
im=Image.open('src/cr/x1.jpg').convert('RGB'); W,H=im.size; S=4
up=[(660,25),(686,34),(715,38),(742,36),(760,36),(759,95),(754,190),(748,245),(744,335),(742,425),(741,515),(740,620),(680,620),(679,515),(675,425),(672,335),(667,245),(662,190),(659,95)]
down=[(682,770),(681,870),(680,1010),(677,1150),(672,1290),(672,1430),(670,1640),(667,1780),(664,1850),(662,1954),(768,1956),(766,1850),(766,1700),(764,1580),(749,1550),(747,1430),(745,1290),(745,1150),(743,1010),(741,870),(740,770)]
left=[(64,651),(110,652),(200,654),(300,660),(400,662),(500,664),(640,665),(640,735),(480,735),(280,737),(160,749),(64,756),(69,735),(71,700),(68,672)]
right=[(770,667),(880,667),(970,664),(1060,658),(1150,652),(1240,643),(1330,632),(1346,628),(1349,680),(1354,731),(1300,735),(1140,735),(980,731),(840,737),(770,737)]
m=Image.new('L',(W*S,H*S)); d=ImageDraw.Draw(m)
for p in (up,down,left,right): d.polygon([(x*S,y*S) for x,y in p],fill=255)
d.ellipse([(701-79)*S,(694-80)*S,(701+77)*S,(694+79)*S],fill=255)
d.polygon([(x*S,y*S) for x,y in ((676,625),(686,606),(722,604),(746,612),(750,640),(676,640))],fill=255); d.polygon([(x*S,y*S) for x,y in ((672,762),(684,790),(706,797),(736,793),(744,762))],fill=255)
m=m.resize((W,H),Image.LANCZOS).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(.8))
a=np.asarray(im).astype(float); grey=a[340:470,690:730].reshape(-1,3).mean(0); print('grey as lit',grey.round())
want=np.array([172,181,196.]); a=a*(want/grey)          # the plain grey becomes the grey of silver
l=a.mean(-1,keepdims=True); a=l+(a-l)*1.0; t=np.clip(a/255,0,1); a=255*np.clip(t+.32*(t-.55)*(1-abs(2*t-1)),0,1)
o=Image.fromarray(np.dstack([a,np.asarray(m)]).astype('uint8'),'RGBA'); b=m.point(lambda v:255 if v>8 else 0).getbbox(); print(b); o=o.crop((b[0]-4,b[1]-4,b[2]+4,b[3]+4)); print(o.size)
for w,n in ((480,'cross-phone'),(720,'cross-wide')):
    r=o.resize((w,round(w*o.height/o.width)),Image.LANCZOS); r.save(f'mock/c/files/{n}.webp',quality=82,method=6,alpha_quality=90); print(n,r.size,os.path.getsize(f'mock/c/files/{n}.webp')//1024,'KB')
bg=Image.new('RGB',o.size,(18,48,92)); bg.paste(o,(0,0),o); bg.resize((o.width*3//4,o.height*3//4),Image.LANCZOS).save('shots/cut.png')
