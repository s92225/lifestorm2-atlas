"""Match original images by source row, never by an approximate item name.
No image transformations; verifies bytes and dimensions before retaining assets.
Usage: python import_media.py --cache <external research cache>
Dependencies: requests, beautifulsoup4, html5lib, Pillow.
"""
from pathlib import Path
from urllib.parse import urljoin
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
import argparse,hashlib,json,re,requests
from bs4 import BeautifulSoup
from PIL import Image

ap=argparse.ArgumentParser();ap.add_argument('--cache',required=True);args=ap.parse_args()
cache=Path(args.cache);root=Path(__file__).resolve().parents[1]
assets=root/'assets'/'original';assets.mkdir(parents=True,exist_ok=True)
text=(root/'catalogues.js').read_text(encoding='utf-8');catalogue=json.loads(text[len('window.LS2Catalogues='):-2])
expected={w['id']:w for w in catalogue['weapons']};matches={};missing=[]
def tidy(s):return re.sub(r'\s+',' ',s).strip()
for number,key in [(1,'bow'),(2,'claw'),(3,'staff'),(4,'axe'),(5,'spear'),(6,'sword')]:
    page=f'https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/004/004a-{number}.html'
    soup=BeautifulSoup((cache/f'004_004a-{number}.html').read_bytes().decode('big5',errors='replace'),'html5lib')
    tier=''
    for tr in soup.find_all('tr'):
        cs=tr.find_all(['td','th'],recursive=False)
        if any(c.find('table') for c in cs):continue
        values=[tidy(c.get_text(' ',strip=True)) for c in cs]
        if len(values)==1 and '裝備' in values[0]:
            # Keep the legacy ID tier here; the claw table's 青色 retained the prior ID tier.
            m=re.search(r'(白|黃|紫|藍)色',values[0])
            if m:tier=m[1]+'色'
        if len(values) not in (4,5) or not tier:continue
        if len(values)==5:values=values[1:]
        title=re.sub(r'(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])','',values[0])
        ident='weapon-'+key+'-'+hashlib.sha256((tier+'|'+title).encode()).hexdigest()[:10]
        if ident not in expected:continue
        imgs=tr.find_all('img')
        if len(imgs)!=1 or not imgs[0].get('src'):
            missing.append({'id':ident,'title':title,'reason':'來源列沒有單一配圖'});continue
        matches[ident]={'url':urljoin(page,imgs[0]['src']),'page':page,'source':'weapon-'+key,'title':title}
assert len(matches)+len(missing)==275

# A separate, exact-name match for the LIFE gem in the original kimo table.
page='https://omega.idv.tw/gif/LIFESTORM2/ls22kimo/no8.htm'
snapshot=cache/'kimo-no8.html'
if not snapshot.exists():
    response=requests.get(page,timeout=30);response.raise_for_status();snapshot.write_bytes(response.content)
soup=BeautifulSoup(snapshot.read_bytes().decode('big5',errors='replace'),'html5lib')
life=next((i for i in soup.find_all('img',alt='life') if '生命之珠' in i.find_parent('tr').get_text()),None)
if life:matches['life-gem']={'url':urljoin(page,life['src']),'page':page,'source':'gem-art','title':'LIFE 魔石'}

urls=sorted({m['url'] for m in matches.values()})
cache_images=cache/'original-media';cache_images.mkdir(exist_ok=True)
def fetch(url):
    try:
        key=hashlib.sha256(url.encode()).hexdigest()[:20]
        tmp=cache_images/key
        if not tmp.exists():
            r=requests.get(url,timeout=30);r.raise_for_status()
            if len(r.content)>2_000_000:raise ValueError('Unexpected large icon')
            tmp.write_bytes(r.content)
        data=tmp.read_bytes()
        with Image.open(BytesIO(data)) as im:
            fmt=im.format;w,h=im.size;im.verify()
        if fmt not in ('GIF','PNG','JPEG','WEBP') or min(w,h)<8:raise ValueError('Unexpected icon format/dimensions')
        ext={'GIF':'gif','PNG':'png','JPEG':'jpg','WEBP':'webp'}[fmt]
        file=assets/(key+'.'+ext);file.write_bytes(data)
        return url,{'src':'assets/original/'+file.name,'width':w,'height':h,'sha256':hashlib.sha256(data).hexdigest(),'bytes':len(data)}
    except Exception as exc:return url,{'error':str(exc)}
with ThreadPoolExecutor(max_workers=5) as pool:downloads=dict(pool.map(fetch,urls))
entries={}
for ident,match in matches.items():
    result=downloads[match['url']]
    if 'error' in result:missing.append({'id':ident,'title':match['title'],'reason':result['error']});continue
    entries[ident]={**match,**result}
output={'entries':entries,'missing':missing,'checkedAt':'2026-11-15','uniqueImages':len({m['src'] for m in entries.values()}),
        'notice':'原網站配圖，部分外觀共用；未視為遊戲內逐件驗證。公開重刊授權待處理，目前只供本機預覽。'}
(root/'media.js').write_text('window.LS2Media='+json.dumps(output,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(json.dumps({'matched':len(entries),'uniqueFiles':output['uniqueImages'],'bytes':sum(v.get('bytes',0) for v in downloads.values()),'missing':missing},ensure_ascii=False))
