"""Read the existing LS2Reader data (no Reader executable) and pair temple floors.

Usage: python build_temple_maps.py "…/LifeStorm2 research"
Requires Pillow, NumPy, OpenCV and the previously audited inspect_ls2.py.
"""
from pathlib import Path
from math import ceil
import hashlib
import json
import os
import shutil
import sys
import cv2
import numpy as np
from PIL import Image

research=Path(sys.argv[1]).resolve()
os.environ["LS2_RESEARCH"]=str(research)
sys.path.insert(0,str(research))
import inspect_ls2 as reader

root=Path(__file__).resolve().parents[1]
assets=root/'assets'/'temple'
assets.mkdir(exist_ok=True)
cache=research/'temple-rendered'
cache.mkdir(exist_ok=True)
reader.root=cache
map_dir=reader.data/'map'
source_root='https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/'
guide=source_root+'task.html'
source=source_root+'map1.html'
coordinates=[((51,49),(56,29)),((53,91),(6,8)),((6,8),(86,89)),((84,93),(42,16)),((56,87),(6,91)),
             ((6,86),(22,87)),((16,88),(26,19)),((26,26),(91,38)),((91,39),(50,88)),((49,91),(68,25))]
digest=lambda path:hashlib.sha256(path.read_bytes()).hexdigest()
maps={}
assert len(list(map_dir.glob('*.dat')))==472
for mid in range(1300,1310):
    parsed=reader.load_map(map_dir/f'{mid}.dat')
    w,h,ground,objects=parsed
    assert (w,h)==(100,100)
    g,o=np.array(ground),np.array(objects)
    indices=np.flatnonzero((g!=0)&np.isin(o,(0,11114)))
    x,y=indices%w,indices//w
    maps[mid]=(parsed,x+y,y-x,o[indices]==11114)

def match(gray, u, d, wall):
    # Compare how well DAT wall centres land on dark archive walls. Ignore tiles
    # missing in the backup. Fit rough margins/scale; this does not certify a walk line.
    h,w=gray.shape
    best=-1.
    for sign in (1,-1):
        for direction in (1,-1):
            for sx in np.arange(1.93,2.081,.035):
                for sy in np.arange(.94,1.091,.035):
                    for dx in (-5,-2,1,4,7):
                        xp=np.clip(np.rint(w/2+dx+direction*(u-99)*sx).astype(np.int16),0,w-1)
                        for dy in (-5,-2,1,4,7):
                            yp=np.clip(np.rint(h/2+dy+sign*d*sy).astype(np.int16),0,h-1)
                            a=gray[yp,xp];score=(a[~wall].mean()-a[wall].mean())/max(a.std(),.5)
                            best=max(best,score)
    return float(best)

out=[]
for n, (entry, exit) in enumerate(coordinates,1):
    original=research/'route-sample-20261116'/f'mapm{n}.gif'
    with Image.open(original) as im:
        size=im.size
        gray=cv2.GaussianBlur(np.asarray(im.convert('RGB')).mean(axis=2).astype(np.float32),(3,3),.65)
    scores=sorted(((match(gray,u,d,wall),mid) for mid,(_,u,d,wall) in maps.items()),reverse=True)
    (score,mid),(alt,alt_id)=scores[:2]
    assert mid==1299+n and score>1.4 and score>alt+.3,(n,scores[:3])
    w,h,g,o=maps[mid][0]
    # Use content-independent extents so empty margins retain their coordinates.
    div=6
    reader.render(mid,divisor=div)
    raw=Image.open(cache/f'map-{mid}.png').convert('RGBA')
    assert raw.size==(ceil((6400+256)/div),ceil((4700+256)/div))
    a=np.array(raw)
    a[np.all(a[:,:,:3]==(14,23,28),axis=2),3]=0
    terrain=assets/f'{mid}.webp'
    Image.fromarray(a).save(terrain,'WEBP',quality=86,method=5)
    archive=assets/f'b{n}.gif'
    shutil.copyfile(original,archive)
    def pin(xy):
        x,y=xy
        if not g[y*w+x] or o[y*w+x]==11114:return None
        return [round((32*(x+y)+128)/div,2),round((23.5*(y-x)+w*47//2+128)/div,2)]
    out.append(dict(floor=n,id=mid,entry=entry,exit=exit,source=source,guide=guide,
        evidence=dict(wallContrast=round(score,3),nextCandidate=alt_id,nextContrast=round(alt,3),
          groundTiles=sum(v!=0 for v in g),totalTiles=w*h,sourceDatSha256=digest(map_dir/f'{mid}.dat')),
        archive=dict(src=f'assets/temple/{archive.name}',width=size[0],height=size[1],sha256=digest(archive),url=source_root+f'images5/mapm{n}.gif'),
        terrain=dict(src=f'assets/temple/{terrain.name}',width=raw.width,height=raw.height,sha256=digest(terrain),start=pin(entry),end=pin(exit))))
    print(n,mid,round(score,3),alt_id,round(alt,3),flush=True)
(root/'temple-map-data.js').write_text('window.LS2TempleMaps='+json.dumps(out,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
