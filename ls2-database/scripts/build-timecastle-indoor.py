"""Match the historical first-floor sketch to offline Reader data, then render.

python ls2-database/scripts/build-timecastle-indoor.py "…/LifeStorm2 research"
Requires the existing inspect_ls2.py and 20190629 data; no EXE or game server.
"""
from hashlib import sha256
from pathlib import Path
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image
from scipy.optimize import differential_evolution

ROOT = Path(__file__).resolve().parents[1]
SOURCE = ROOT/'assets/timecastle/direction.gif'
DEST = ROOT/'assets/timecastle/1626.webp'
CANDIDATES = (1626, 1627, 1628, 1629, 8105)


def digest(path):
    return sha256(path.read_bytes()).hexdigest()


def compare(reader, mid, red, dark):
    w,h,g,o = reader.load_map(reader.data/'map'/f'{mid}.dat')
    g,o = (np.asarray(a).reshape(h,w) for a in (g,o))
    y,x = np.where((g!=0)|np.isin(o,[3661,3662,3663]))
    carpets = np.isin(g[y,x], np.arange(8600,8608))
    slabs = np.isin(o[y,x], [3661,3662,3663]) & (g[y,x]==0)
    u,v = (x+y-(w+h-2)/2).astype('float32'), (y-x-(h-w)/2).astype('float32')
    train = (x+3*y)%5 != 0

    def score(m, group, source, klass):
        mask = klass[group]
        if mask.sum()<5 or (~mask).sum()<5:
            return 0.
        cx,cy,sx,sy = m
        values = cv2.remap(source,(cx+sx*u[group])[None],(cy+sy*v[group])[None],cv2.INTER_LINEAR)[0]
        return float((values[mask].mean()-values[~mask].mean())/(values.std()+1e-5))

    def probe(sign):
        sx=312/(w+h)*sign
        bounds=[(151,164),(76,89),sorted((sx*.91,sx*1.10)),sorted((sx*.44,sx*.58))]
        def objective(p):
            return -(score(p,train,red,carpets)+score(p,train,dark,slabs))
        fit=differential_evolution(objective,bounds,seed=42,tol=1e-4,polish=False).x
        return dict(fit=fit.round(4).tolist(),red=round(score(fit,~train,red,carpets),3),
                    slabs=round(score(fit,~train,dark,slabs),3))

    return dict(id=mid,shape=[w,h],ground=int((g!=0).sum()),direct=probe(1),reverse=probe(-1))


def main():
    research=Path(sys.argv[1]).resolve()
    os.environ['LS2_RESEARCH']=str(research)
    sys.path.insert(0,str(research))
    import inspect_ls2 as reader
    a=np.asarray(Image.open(SOURCE).convert('RGB')).astype('int16')
    assert a.shape==(164,315,3)
    r,g,b=a.transpose(2,0,1)
    red=cv2.GaussianBlur(((r>130)&(r-g>65)&(r-b>75)).astype('float32'),(5,5),1)
    dark=cv2.GaussianBlur((np.max(abs(a-(43,45,30)),axis=2)<4).astype('float32'),(5,5),1)
    results=[compare(reader,n,red,dark) for n in CANDIDATES]
    best=results[0]
    assert best['shape']==[100,100] and best['direct']['red']>1.9 and best['direct']['slabs']>1.0
    assert best['direct']['red']-best['reverse']['red']>.5
    assert all(x['direct']['red']<.5 for x in results[1:])
    scratch=research/'castle-lake-audit'
    scratch.mkdir(exist_ok=True)
    reader.root=scratch
    reader.render(1626,divisor=8)
    terrain=np.array(Image.open(scratch/'map-1626.png').convert('RGBA'))
    terrain[np.all(terrain[:,:,:3]==(14,23,28),axis=2),3]=0
    tex=Image.fromarray(terrain)
    tex=tex.crop(tex.getbbox())
    tex.save(DEST, 'WEBP', quality=90, method=5)
    data=dict(
        first=dict(id=1626,width=tex.width,height=tex.height,src='assets/timecastle/1626.webp',sha256=digest(DEST)),
        ghost=None,sourceSha256=digest(SOURCE),
        datSha256=digest(reader.data/'map'/'1626.dat'),checked=results)
    (ROOT/'timecastle-indoor-data.js').write_text(
        'window.LS2TimeCastleIndoor='+json.dumps(data,separators=(',',':'))+';\n',
        encoding='utf-8')
    print(json.dumps(data),flush=True)


if __name__=='__main__':
    main()
