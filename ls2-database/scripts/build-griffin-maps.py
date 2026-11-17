"""Register the three 鬥鷲門 source maps and build a local terrain layer.

Usage: python build-griffin-maps.py "…/LifeStorm2 research"
Uses the previously audited inspect_ls2.py offline. Never runs LS2Reader.
No movement, collision or portal destinations are inferred from DAT tiles.
"""
import hashlib
import json
import math
import os
import sys
from pathlib import Path

from PIL import Image
import numpy as np

research=Path(sys.argv[1]).resolve()
os.environ['LS2_RESEARCH']=str(research)
sys.path.insert(0,str(research))
import inspect_ls2 as reader

site=Path(__file__).resolve().parents[1]
out=site/'assets'/'griffin'
out.mkdir(exist_ok=True)
reader.root=research/'griffin-audit'
reader.root.mkdir(exist_ok=True)
maps_url='https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/'
original_page=maps_url+'map2.html'
guide=maps_url+'task.html'
backup='https://drive.google.com/file/d/1r1TPAoW-R1MnuBhGrzlEGUHjBNS1gNcn/view?usp=share_link'
sha=lambda f:hashlib.sha256(f.read_bytes()).hexdigest()
divisor=6

# Floor labels and XY pairs come from the written guide. Marker numbers and
# rectangles are independently read from the archived JPG (image pixels).
# Each transition number occurs in both the departure and arrival image.
floor_data=[
    (1,(8,6),'入口',(21,97,36,106),(26,43),'1',(142,112,150,124)),
    (2,(39,41),'1',(154,103,161,112),(35,6),'2',(86,71,94,81)),
    (3,(26,8),'2',(62,75,69,85),(69,8),'3',(146,32,154,42)),
    (2,(71,4),'3',(153,27,161,36),(68,39),'4',(207,64,216,74)),
    (1,(57,31),'4',(170,70,179,82),(77,7),'出口',(161,28,175,37)),
]

def archive_xy(x,y):
    # Source projection (2 px per sum, 1 px per difference), verified below.
    return (2*(x+y)+2,100+y-x)

def terrain_xy(x,y):
    # Same origin and scale as inspect_ls2.render for the full 100×50 grid.
    return (round((32*(x+y)+128)/divisor,2),
            round((int(47*(y-x)/2)+100*47//2+128)/divisor,2))

images={}
for n,shared,name in [(1,[1,5],'古老地下道'),(2,[2,4],'海底洞窟'),(3,[3],'海底通路最下層')]:
    mid=1514+n
    dat=reader.data/'map'/f'{mid}.dat'
    w,h,ground,objects=reader.load_map(dat)
    assert (w,h)==(100,50)
    rel=f'assets/dungeon-archive/map2-{n}.jpg'
    original=site/rel
    pixels=np.array(Image.open(original).convert('RGB'))
    assert pixels.shape==(150,300,3)
    g,o=np.asarray(ground).reshape(h,w),np.asarray(objects).reshape(h,w)
    y,x=np.indices((h,w))
    u,v=archive_xy(x,y)
    valid=(u>=0)&(u<pixels.shape[1])&(v>=0)&(v<pixels.shape[0])
    rgb=pixels[v[valid],u[valid]]
    a,b=g[valid],o[valid]
    if n==1:
        masks=((a!=0)&(b==11114),(a!=0)&(b==0))
        contrast=lambda a,b: float(b.mean()-a.mean())
        feature='暗牆 / 淺地面'
    elif n==2:
        masks=((a>=6070)&(a<=6090)&(b==0),(a>=6043)&(a<6070)&(b==0))
        contrast=lambda a,b: float(a[:,2].mean()-b[:,2].mean())
        feature='藍水 / 灰岩'
    else:
        masks=((a>=6190)&(a<=6206)&(b==0),(a>=6116)&(a<=6124)&(b==0))
        contrast=lambda a,b: float(b[:,1].mean()-a[:,1].mean())
        feature='紫色帶 / 灰地面'
    samples=[rgb[m] for m in masks]
    score=contrast(*samples)
    assert min(map(len,samples))>450 and score>35,(mid,score)
    reader.render(mid,divisor=divisor)
    raw=Image.open(reader.root/f'map-{mid}.png').convert('RGBA')
    assert raw.size==(math.ceil((150*32+256)/divisor),math.ceil((150*47/2+256)/divisor))
    rgba=np.asarray(raw).copy()
    rgba[np.all(rgba[:,:,:3]==(14,23,28),axis=2),3]=0
    dest=out/f'{mid}.webp'
    Image.fromarray(rgba).save(dest,'WEBP',quality=89,method=5)
    images[n]=dict(id=mid,name=name,shared=shared,pixels=pixels,ground=ground,objects=objects,
      archive=dict(src=rel,width=300,height=150,sha256=sha(original),url=maps_url+f'images3/map2-{n}.jpg'),
      terrain=dict(src=f'assets/griffin/{dest.name}',width=raw.width,height=raw.height,sha256=sha(dest)),
      evidence=dict(sourceDatSha256=sha(dat),grid=[w,h],groundTiles=int(np.count_nonzero(g)),
        feature=feature,contrast=round(score,3),sampleCounts=list(map(len,samples))))

def endpoint(rec,xy,mark,rect,forward,use_yellow=False):
    x,y=xy
    assert rec['ground'][100*y+x]!=0 and rec['objects'][100*y+x]==0
    px,py=archive_xy(x,y)
    x0,y0,x1,y1=rect
    c=rec['pixels'][y0:y1,x0:x1,:].astype(int)
    red,green,blue=np.moveaxis(c,2,0)
    mask=(red>130)&(green>130)&(blue<115) if use_yellow else (red<115)&(green>135)&(blue>135)
    v,u=np.nonzero(mask)
    assert u.size>=3,(rec['id'],xy,mark,rect)
    cx,cy=u.mean()+x0,v.mean()+y0
    # Number glyphs were placed beside the point. The pin is the projected XY,
    # not the centre of the label's text.
    assert math.hypot(cx-px,cy-py)<9,(rec['id'],xy,mark,cx,cy,px,py)
    return dict(xy=xy,mark=mark,forward=forward,archive=[px,py],terrain=terrain_xy(x,y),
      labelCentre=[round(cx,2),round(cy,2)],labelOffsetPx=round(math.hypot(cx-px,cy-py),2))

floors=[]
for i,(n,entry,em,er,leave,lm,lr) in enumerate(floor_data,1):
    m=images[n]
    floors.append(dict(floor=i,map=n,inbound=endpoint(m,entry,em,er,None,i in (4,5)),
      outbound=endpoint(m,leave,lm,lr,i+1 if i<5 else None,i in (1,2))))
for cur,nxt in zip(floors,floors[1:]):
    assert cur['outbound']['mark']==nxt['inbound']['mark']==str(cur['floor'])
    assert cur['outbound']['forward']==nxt['floor']
data=dict(originalPage=original_page,guide=guide,backup=backup,precondition='鬥龍證',worldEntrance=[1121,1313],
    maps={k:{a:b for a,b in v.items() if a not in ('pixels','ground','objects')} for k,v in images.items()},floors=floors)
(site/'griffin-map-data.js').write_text(
  "'use strict';\n// Generated by scripts/build-griffin-maps.py.\nwindow.LS2GriffinMaps="+
  json.dumps(data,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print('Registered 3 images, 5 floors, 4 recorded forward links, no walk lines.')
