"""Import factual columns and identifiable artwork from the six archived armour tables."""
import argparse,hashlib,json,re,concurrent.futures as cf
from pathlib import Path
from urllib.parse import urljoin
from io import BytesIO
import requests
from bs4 import BeautifulSoup
from PIL import Image
root=Path(__file__).resolve().parents[1];cache=Path(argparse.ArgumentParser().parse_known_args()[1][0]);cache.mkdir(exist_ok=True,parents=True)
out=root/'assets'/'armor';out.mkdir(parents=True,exist_ok=True);items=[];jobs=[]
base='https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/004/'
for j,family in enumerate(['鎧服','盾','頭盔','靴','裝飾品','戒指'],1):
 k='004b-'+str(j);page=base+k+'.html';p=cache/(k+'.html')
 if not p.exists():
  response=requests.get(page,timeout=30);response.raise_for_status();p.write_bytes(response.content)
 soup=BeautifulSoup(p.read_bytes().decode('cp950','replace'),'html5lib');tier=None
 for tr in soup.find_all('tr'):
  cs=tr.find_all(['td','th'],recursive=False)
  if any(c.table for c in cs):continue
  vals=[re.sub(r'\s+',' ',c.get_text(' ',strip=True)).strip() for c in cs]
  if len(vals)==1 and (m:=re.search(r'([白黃紫藍]色)',vals[0])):tier=m[1];raw=vals[0]
  if len(vals)!=5 or tier is None or vals[1] in ('名稱',''):continue
  _,title,price,stats,notes=vals
  title=re.sub(r'\s*DC\s*增加\s*$','',title).strip() or vals[1]
  id='armor-'+str(j)+'-'+hashlib.sha256((tier+'|'+title).encode()).hexdigest()[:10]
  row=dict(id=id,title=title,family=family,tier=tier,tierOriginal=raw,source='armor-'+str(j),price=price if price not in ('','?') else None,stats=stats if stats not in ('','?') else None)
  if 'DC' in vals[1]:row['version']='DC'
  imgs=cs[0].find_all('img',src=True)
  if len(imgs)==1:
   url=urljoin(page,imgs[0]['src'])
   if url.startswith(base) and url.lower().endswith('.gif'):jobs.append((row,url,page))
  items.append(row)
assert len(items)==len(set(r['id'] for r in items))
def image(job):
 r,url,page=job;p=out/(r['id']+'.gif')
 try:
  if not p.exists():
   a=requests.get(url,timeout=12);a.raise_for_status();im=Image.open(BytesIO(a.content));assert im.format=='GIF';im.verify();p.write_bytes(a.content)
  with Image.open(p) as im:w,h=im.size
  r['art']=dict(src='assets/armor/'+p.name,width=w,height=h,page=page,url=url)
 except (requests.RequestException,OSError,AssertionError):pass
with cf.ThreadPoolExecutor(7) as pool:list(pool.map(image,jobs))
(root/'armor-data.js').write_text('window.LS2Armor='+json.dumps(items,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf8')
print('armor',len(items),'original sprites',sum('art' in r for r in items))
