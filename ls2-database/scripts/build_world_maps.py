"""Compile world/entrance map assets from the existing LS2Reader archive.
No guessed interior IDs: local views are explicitly crops of the world map.
Usage: python build_world_maps.py --research <archive directory> --places <exported JSON>
The renderer is the previously audited inspect_ls2.py, not an executable Reader.
"""
from pathlib import Path
import argparse, sys, os, json, hashlib, shutil
ap=argparse.ArgumentParser();ap.add_argument('--research',required=True);ap.add_argument('--places',required=True);a=ap.parse_args()
research=Path(a.research);os.environ['LS2_RESEARCH']=str(research)
sys.path[:0]=[str(research),str(research/'pydeps')]
import inspect_ls2 as ls2
from PIL import Image, ImageChops
root=Path(__file__).resolve().parents[1];dest=root/'assets'/'world';dest.mkdir(parents=True,exist_ok=True)
cache=research/'world-v5-rendered';cache.mkdir(exist_ok=True);ls2.root=cache
places=json.loads(Path(a.places).read_text(encoding='utf-8'))
regions={'londinia':{'id':400,'title':'隆特尼亞','subtitle':'初始之島'},'grenia':{'id':1600,'title':'葛利尼亞','subtitle':'主大陸'}}
result={'regions':{},'places':{},'checkedAt':'2026-11-15','notice':'LS2Reader 備份圖塊與舊座標表配對，非現行遊戲實測。局部圖僅為地面入口周邊，並非已確認的室內圖。'}
def metadata(mid,crop,divisor,size,asset,sha):
 w,h,*_=maps[mid];c0,r0,c1,r1=crop or [0,0,w,h]
 return {'mapId':mid,'width':size[0],'height':size[1],'divisor':divisor,'origin':[(r0+c0)*32-128,(r0-c1)*47//2-128],'crop':[c0,r0,c1,r1],'src':asset,'sourceSha256':sha}
maps={r['id']:ls2.load_map(ls2.data/'map'/f"{r['id']}.dat") for r in regions.values()}
hashes={mid:hashlib.sha256((ls2.data/'map'/f'{mid}.dat').read_bytes()).hexdigest() for mid in maps}
def compile(mid,crop,divisor,name):
 cached=cache/(name+'-'+hashes[mid][:12]+'.webp')
 if not cached.exists():
  ls2.render(mid,crop=crop,divisor=divisor)
  rendered=cache/(f'map-{mid}'+('-crop' if crop else '')+'.png')
  with Image.open(rendered) as im:im.convert('RGB').save(cached,format='WEBP',quality=86,method=5)
 file=dest/(name+'.webp');shutil.copyfile(cached,file)
 with Image.open(cached) as im:size=im.size
 m=metadata(mid,crop,divisor,size,'assets/world/'+file.name,hashes[mid]);m['sha256']=hashlib.sha256(file.read_bytes()).hexdigest()
 if crop is None:
  raw=cache/f'map-{mid}.png'
  with Image.open(raw) as im:
   b=ImageChops.difference(im.convert('RGB'),Image.new('RGB',im.size,(14,23,28))).getbbox()
   m['contentBounds']=[b[0],b[1],b[2]-b[0],b[3]-b[1]]
 return m
for key,region in regions.items():
 mid=region['id'];result['regions'][key]={**region,**compile(mid,None,16,key)}
for p in places:
 mid=regions[p['region']]['id'];w,h,g,o=maps[mid];x,y=p['xy'];radius=22
 assert 0<=x<w and 0<=y<h
 crop=[max(0,x-radius),max(0,y-radius),min(w,x+radius+1),min(h,y+radius+1)]
 m=compile(mid,crop,2,p['id']);m['xy']=[x,y];m['region']=p['region'];m['hasGroundAtCoordinate']=bool(g[y*w+x]);m['kind']='world-crop'
 result['places'][p['id']]=m
(root/'world-data.js').write_text('window.LS2WorldData='+json.dumps(result,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(json.dumps({'regions':len(result['regions']),'localViews':len(result['places']),'bytes':sum(f.stat().st_size for f in dest.glob('*.webp'))}))
