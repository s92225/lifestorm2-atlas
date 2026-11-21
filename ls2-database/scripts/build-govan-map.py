"""Register the historical Govan route to the offline LS2Reader backup.

python ls2-database/scripts/build-govan-map.py "…/LifeStorm2 research"

Requires Pillow, NumPy, OpenCV and SciPy; reads the local inspect_ls2.py.
Does not modify the old JPEG or the original DAT, and does not run LS2Reader.
"""
from pathlib import Path
from hashlib import sha256
from math import ceil
import argparse
import io
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import differential_evolution

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / 'interactive-map'))
from trace_routes import trace

ORIGINAL = 'assets/dungeon-archive/govan.jpg'
ORIGINAL_SHA = '4c1a71067bb3b8b11de99115eea60620af995b2dd84395e030cae3e0ef32d452'
COORDS = 'https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/002/002a.html'
WORLD_TABLE = 'https://omega.idv.tw/gif/LIFESTORM2/ls2_wingchord/map.html'
DIV = 8


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def dense(points, spacing=.12):
    return np.concatenate([*(np.linspace(a, b, ceil(np.linalg.norm(b-a)/spacing)+1)[:-1]
                             for a,b in zip(points[:-1],points[1:])), points[-1:]])


def length(path):
    return float(np.linalg.norm(np.diff(path, axis=0), axis=1).sum())


def source_xy(points, fit):
    x0,y0,sx,sy = fit
    u,v = np.asarray(points).T
    sm,diff = (u-x0)/sx, (v-y0)/sy
    return np.column_stack(((sm-diff)/2,(sm+diff)/2))


def source_pos(xys, fit):
    x0,y0,sx,sy = fit
    x,y = np.asarray(xys).T
    return np.column_stack((x0+sx*(x+y), y0+sy*(y-x)))


def terrain_pos(xys):
    x,y = np.asarray(xys).T
    return np.column_stack(((32*(x+y)+128)/DIV,(23.5*(y-x)+100*47//2+128)/DIV))


def register(rgb, ink, ground, obj):
    yy,xx = np.where((ground!=0)&((obj==0)|((obj>=3800)&(obj<=3818))))
    s,d = (xx+yy).astype('float32'),(yy-xx).astype('float32')
    rock = obj[yy,xx]>=3800
    # Prevent the drawn line from influencing the fit. Compare variation
    # in the mountain texture against the recorded rock-object footprint.
    lum = cv2.inpaint(rgb.mean(axis=2).astype('float32'), ink, 2, cv2.INPAINT_TELEA)
    train = (xx+2*yy)%5!=0
    scores = {}
    fits = {}
    for size in [5,3]:
        box = (size,size)
        texture = np.sqrt(np.maximum(cv2.blur(lum*lum,box)-cv2.blur(lum,box)**2,0))
        def score(p,subset):
            x,y,sx,sy = p
            sample = cv2.remap(texture, (x+sx*s[subset])[None], (y+sy*d[subset])[None], cv2.INTER_LINEAR)[0]
            test = rock[subset]
            return (sample[test].mean()-sample[~test].mean())/max(sample.std(),1)
        for signx,signy in ([(1,1),(-1,-1)] if size==5 else [(1,1)]):
            bounds = [(17,29) if signx==1 else (612,626),(114,125) if signy==1 else (212,226),
                      (1.93,2.07) if signx==1 else (-2.07,-1.93),(.95,1.07) if signy==1 else (-1.07,-.95)]
            ans = differential_evolution(lambda p:-score(p,train),bounds,seed=42,tol=1e-5,polish=False)
            key = f'{size}-'+('direct' if signx==1 else 'reverse')
            fits[key] = ans.x.round(6)
            scores[key] = round(float(score(ans.x,~train)),4)
        if size==5:
            quadrants = [(xx<50)&(yy<100),(xx>=50)&(yy<100),(xx<50)&(yy>=100),(xx>=50)&(yy>=100)]
            scores['regions'] = [round(float(score(fits['5-direct'],~train&q)),4) for q in quadrants]
    assert scores['5-direct']>1.0 and scores['5-direct']-scores['5-reverse']>.25 and min(scores['regions'])>.75
    # Alternative measured from the four outer corners of the old map,
    # not by forcing the route to match. Demand floor support under both fits.
    fits['outline'] = np.array([24.,120.,2.,1.])
    return fits, scores


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('research', type=Path)
    parser.add_argument('--audit',type=Path)
    args = parser.parse_args()
    research = args.research.resolve()
    scratch = args.audit or research/'govan-audit'
    scratch.mkdir(parents=True,exist_ok=True)
    os.environ['LS2_RESEARCH'] = str(research)
    sys.path.insert(0,str(research))
    import inspect_ls2 as reader
    maps = reader.data/'map'
    files = sorted(maps.glob('*.dat'))
    candidates = []
    from struct import unpack
    for f in files:
        with f.open('rb') as stream:
            w,h = unpack('<II',stream.read(8))
        # Long and short edges of the complete original outline, not the path.
        if (w,h) in [(100,200),(200,100)]:
            candidates.append(int(f.stem))
    assert len(files)==472 and candidates==[9500]
    mid = candidates[0]
    dat = maps/f'{mid}.dat'
    w,h,raw_g,raw_o = reader.load_map(dat)
    ground,obj = [np.array(a).reshape(h,w) for a in (raw_g,raw_o)]
    reader.root = scratch
    reader.render(mid,divisor=DIV)
    full = Image.open(scratch/f'map-{mid}.png').convert('RGBA')
    assert full.size==(ceil(((w+h)*32+256)/DIV),ceil(((w+h)*47/2+256)/DIV))
    # A second render of the same recorded ground, without objects, lets us
    # detect where taller objects cover it in the actual preview.
    read = reader.load_map
    reader.load_map = lambda f:(w,h,raw_g,[0]*len(raw_o)) if f==dat else read(f)
    try:
        ground_preview = scratch/'ground-only'
        ground_preview.mkdir(exist_ok=True)
        reader.root = ground_preview
        reader.render(mid,divisor=DIV)
    finally:
        reader.load_map = read
    alone = np.asarray(Image.open(ground_preview/f'map-{mid}.png').convert('RGB')).astype('int16')
    tex = np.array(full)
    background = np.all(tex[:,:,:3]==(14,23,28),axis=2)
    tex[background,3] = 0
    difference = np.max(np.abs(tex[:,:,:3].astype('int16')-alone),axis=2)

    assert digest(ROOT/ORIGINAL)==ORIGINAL_SHA
    old = Image.open(ROOT/ORIGINAL).convert('RGB')
    rgb = np.asarray(old).astype('int16')
    r,g,b = rgb.transpose(2,0,1)
    ink = ((r>130)&(r-g>65)&(r-b>90)&(g<85)&(np.abs(g-b)<65)).astype('uint8')
    n,labels,stats,_ = cv2.connectedComponentsWithStats(ink,8)
    main,*other = sorted(range(1,n),key=lambda i:-stats[i,4])
    assert stats[main,4]>800 and max(stats[other,4],default=0)<8
    fits,scores = register(rgb,ink,ground,obj)
    fit = fits['5-direct']
    agreement = [fit,fits['3-direct'],fits['outline']]
    # These two independent coordinate-table landmarks also match the
    # visible buildings. They are locations, never inferred game links.
    pins = [('hut','古老小屋','屋',[52,71],[268,137]),('gate','門','門',[87,187],[568,217])]
    assert any(np.isin(obj[68:75,48:55],[2362,2363,2364]).flat)
    assert any(np.isin(obj[185:194,84:91],[2301,2306,2310]).flat)
    landmarks = []
    for key,name,icon,xy,reference in pins:
        mapped = source_pos([xy],fit)[0]
        assert np.linalg.norm(mapped-reference)<4
        landmarks.append(dict(key=key,name=name,icon=icon,xy=xy,archive=mapped.round(3).tolist(),
                              terrain=terrain_pos([xy])[0].round(3).tolist()))
    p = np.array(trace(labels==main,np),dtype=float)
    # Identify the bottom start and the arrow next to the right-hand gate
    # on the actual source. Do not infer a compass direction or destination.
    if p[0,1]<p[-1,1]:
        p = p[::-1]
    assert np.linalg.norm(p[0]-[408,307])<3 and np.linalg.norm(p[-1]-[579,219])<3
    samples = dense(p,.09)
    def reasons(points,margin=.34):
        flags = np.zeros(len(points),dtype='uint8')
        for model in agreement:
            xys = source_xy(points,model)
            radius = margin*(1/model[2]+1/model[3])/2
            pos = terrain_pos(xys)
            for x,y in [(-1,-1),(-1,1),(1,-1),(1,1)]:
                e,s = np.rint(xys+np.array((x,y))*radius).astype(int).T
                off = (e<0)|(e>=w)|(s<0)|(s>=h)
                e,s = np.clip(e,0,w-1),np.clip(s,0,h-1)
                flags |= (1*(off|(ground[s,e]==0))).astype('uint8')
                flags |= (2*(obj[s,e]!=0)).astype('uint8')
            radius = np.array((32/model[2],23.5/model[3]))*margin/DIV
            lo,hi = np.rint(pos-radius).astype(int),np.rint(pos+radius).astype(int)
            nx,ny = (hi-lo).max(axis=0)
            for x in range(nx+1):
                for y in range(ny+1):
                    u,v = np.minimum(lo+(x,y),hi).T
                    u,v = np.clip(u,0,full.width-1),np.clip(v,0,full.height-1)
                    flags |= (1*background[v,u]).astype('uint8')
                    flags |= (4*(difference[v,u]>24)).astype('uint8')
        return flags
    flags = reasons(samples,margin=.48)
    end_distance = np.r_[0,np.cumsum(np.linalg.norm(np.diff(samples[::-1],axis=0),axis=1))][::-1]
    flags[end_distance<6] |= 8  # source arrow wing is not ground geometry
    segments = []
    runs = np.split(np.arange(len(samples)),np.flatnonzero(np.diff(flags!=0))+1)
    # Keep gaps legible on the phone overview; never bridge or snap them.
    for ix in runs:
        if flags[ix[0]]:
            continue
        trim = 17
        ix = ix[trim if ix[0]>0 else 0:-trim if ix[-1]<len(samples)-1 else None]
        if length(samples[ix])<10:
            continue
        s = samples[ix]
        q = cv2.approxPolyDP(s.astype('float32'),.65,False).reshape(-1,2)
        selection = [q[0]]
        def supported(points,radius=.86):
            centers = np.rint(points).astype(int)
            seen = np.zeros(len(points),dtype=bool)
            for x in (-1,0,1):
                for y in (-1,0,1):
                    candidate = centers+(x,y)
                    u,v = candidate.T
                    seen |= (labels[v,u]==main) & (np.square(points-candidate).sum(axis=1)<radius**2)
            return seen.all()
        for a,b in zip(q[:-1],q[1:]):
            chunk = dense([a,b])
            if supported(chunk,.78) and not reasons(chunk,margin=.45).any():
                selection.append(b)
            else:
                lo = np.argmin(np.linalg.norm(s-a,axis=1))
                hi = np.argmin(np.linalg.norm(s-b,axis=1))
                assert lo<hi
                selection.extend(s[lo+1:hi+1])
        selection = np.array(selection)
        projected = terrain_pos(source_xy(selection,fit)).round(3)
        u,v = projected.T
        sm,diff = (u*DIV-128)/32,(v*DIV-2478)/23.5
        proof = dense(np.column_stack((fit[0]+fit[2]*sm,fit[1]+fit[3]*diff)),.065)
        assert supported(proof) and not reasons(proof).any(), (int(ix[0]),int(ix[-1]))
        segments.append(dict(points=projected.tolist(), source=selection.round(3).tolist(),gap=False,
                             fromSample=int(ix[0]),toSample=int(ix[-1])))
    assert segments

    folder = ROOT/'assets'/'govan'
    folder.mkdir(exist_ok=True)
    dest = folder/f'{mid}.webp'
    Image.fromarray(tex).save(dest,'WEBP',quality=89,method=5)
    evidence = dict(archiveSha256=ORIGINAL_SHA,datSha256=digest(dat),filesScanned=len(files),
                    geometryCandidates=candidates,dimensions=[w,h],groundTiles=int(np.count_nonzero(ground)),
                    contrast=scores,fits={k:v.tolist() for k,v in fits.items()},
                    sourceLength=round(length(samples),1),beforeTrimSupport=dict(unknown=int(np.count_nonzero(flags&1)),
                      object=int(np.count_nonzero(flags&2)),occluded=int(np.count_nonzero(flags&4))),
                    shownLength=round(sum(length(samples[s['fromSample']:s['toSample']+1]) for s in segments),1),
                    originalStrokeEnds=p[[0,-1]].astype(int).tolist())
    payload = dict(id=mid,coordinateSource=COORDS,worldSource=WORLD_TABLE,
                   terrain=dict(src='assets/govan/'+dest.name,sha256=digest(dest),width=full.width,height=full.height),
                   archiveWalking=[dict(points=p.astype(int).tolist())],walking=segments,landmarks=landmarks,evidence=evidence)
    (ROOT/'govan-map-data.js').write_text('window.LS2GovanMap='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',
                                         encoding='utf-8')
    if args.audit:
        preview = Image.new('RGB',full.size,'#efede9')
        layers = Image.fromarray(tex)
        preview.paste(layers,(0,0),layers)
        dr = ImageDraw.Draw(preview)
        origin = old.copy()
        do = ImageDraw.Draw(origin)
        for s in segments:
            dr.line([tuple(a) for a in s['points']],fill='#201914',width=7)
            dr.line([tuple(a) for a in s['points']],fill='#ff6050',width=4)
            do.line([tuple(a) for a in s['source']],fill='#20f9f0',width=1)
        preview.save(scratch/'reader-overlay.png')
        origin.save(scratch/'origin-checked.png')
    print(json.dumps(evidence),len(segments),'segments',flush=True)


if __name__ == '__main__':
    main()
