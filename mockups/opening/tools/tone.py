# Le Gray's photograph, cut and printed in the site's blue. No detail is added, removed or mirrored.
import sys, numpy as np
from PIL import Image, ImageFilter
im=Image.open('src/c2/lg-283124.jpg').convert('RGB'); W,H=im.size
k=W/1500
def cut(x0,y0,x1,y1,w,out,q,top,burn):
    a=im.crop([int(v*k) for v in (x0,y0,x1,y1)]); h=round(w*(y1-y0)/(x1-x0)); a=a.resize((w,h),Image.LANCZOS)
    g=np.asarray(a.convert('L')).astype(float)/255
    lo,hi=.12,.93; g=np.clip((g-lo)/(hi-lo),0,1)**1.25
    hz=int(round((650-y0)/(y1-y0)*h)); g[:hz]*=burn   # the sky is printed darker than the water, as one would burn it in at the enlarger
    # night, deep blue, clear blue, pale light
    xs=[0,.22,.5,.78,1]; cs=np.array([[4,14,36],[14,40,84],[38,84,146],[112,158,214],top])
    o=np.stack([np.interp(g,xs,cs[:,i]) for i in range(3)],-1)
    Image.fromarray(o.astype('uint8')).save(out,quality=q,method=6)
    import os; print(out,w,h,os.path.getsize(out)//1024,'KB horizon',round((652-y0)/(y1-y0),4))
cut(130,250,1112,1010,1000,'img/sea-phone.webp',62,[214,232,252],.86)
cut(14,250,1486,1000,2000,'img/sea-wide.webp',58,[214,232,252],.9)
