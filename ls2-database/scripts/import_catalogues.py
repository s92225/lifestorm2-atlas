"""Import factual fields only; retain source snapshots outside the web root.
Requires requests, beautifulsoup4 and html5lib. Does not import descriptive prose or images.
Run with --cache <local research folder>. Output is deterministic from cached HTML.
"""
import argparse, hashlib, json, re
from pathlib import Path
import requests
from bs4 import BeautifulSoup

args=argparse.ArgumentParser()
args.add_argument('--cache',required=True)
args=args.parse_args()
cache=Path(args.cache);cache.mkdir(parents=True,exist_ok=True)
root=Path(__file__).resolve().parents[1]
base='https://omega.idv.tw/gif/LIFESTORM2/lifestorm2.tw.to/'
reports=[];weapons=[];places=[]
# Player correction: preserve the original headings and previously published IDs.
STAFF_TIER_CORRECTIONS={'探險者裝備(黃色)':'紫色','勇者裝備(黃色)':'藍色'}
def clean(s):return re.sub(r'\s+',' ',s).strip()
def fetch(path):
    target=cache/path.replace('/','_')
    if not target.exists():
        r=requests.get(base+path,timeout=45);r.raise_for_status();target.write_bytes(r.content)
    raw=target.read_bytes()
    # Legacy pages have invalid font tags wrapping table cells: use browser HTML5 repair.
    return BeautifulSoup(raw.decode('big5',errors='replace'),'html5lib'),hashlib.sha256(raw).hexdigest()

for number,family,key in [(1,'弓','bow'),(2,'爪','claw'),(3,'杖','staff'),(4,'斧','axe'),(5,'槍','spear'),(6,'劍','sword')]:
    path=f'004/004a-{number}.html';soup,digest=fetch(path)
    tier='';tierRaw='';idTier='';rows=[]
    for tr in soup.find_all('tr'):
        cells=tr.find_all(['td','th'],recursive=False)
        if any(c.find('table') for c in cells):continue
        values=[clean(c.get_text(' ',strip=True)) for c in cells]
        if len(values)==1 and '裝備' in values[0]:
            m=re.search(r'(白|黃|紫|藍|青)色',values[0])
            if m:
                tier=('藍' if m[1]=='青' else m[1])+'色'
                tierRaw=values[0]
                # Preserve published IDs and artwork keys for the claw table's 青色 section.
                if m[1]!='青':idTier=tier
        if len(values) not in (4,5) or not tier:continue
        if len(values)==5:values=values[1:]
        name,price,stats,notes=values
        name=re.sub(r'(?<=[\u3400-\u9fff])\s+(?=[\u3400-\u9fff])','',name)
        if name in ('名稱',''):continue
        if price and not re.search(r'G|賣|売|\?|^\d+$',price,re.I):continue
        if not price and not re.search(r'ATK|攻',stats,re.I):continue
        # Keep source prose in the research cache. Published weapon-note summaries
        # are keyed to these rows in wind-weapon-notes-data.js / wind-staff-notes.js.
        correction=STAFF_TIER_CORRECTIONS.get(tierRaw) if key=='staff' else None
        row={'title':name,'family':family,'source':'weapon-'+key,'tier':correction or tier,'tierOriginal':tierRaw,
             'price':price if price not in ('?','') else None,'stats':stats if stats!='?' else None,
             'id':'weapon-'+key+'-'+hashlib.sha256((idTier+'|'+name).encode()).hexdigest()[:10]}
        if correction:row['tierCorrection']='player'
        rows.append(row)
    assert rows and len(set(r['id'] for r in rows))==len(rows),(path,'empty or duplicate')
    weapons.extend(rows)
    reports.append({'id':'weapon-'+key,'name':'風之樂園｜武器・'+family,'url':base+path,'rows':len(rows),'sha256':digest,'fields':'名稱、舊記價格、能力、原表裝備色階','gap':'取得方式、掉落、套裝效果及名稱異譯尚未逐筆整合。'})

soup,digest=fetch('002/002a.html');area='';region='grenia';unlocated=[]
for tr in soup.find_all('tr'):
    cells=tr.find_all(['td','th'],recursive=False)
    if any(c.find('table') for c in cells):continue
    vals=[clean(c.get_text(' ',strip=True)) for c in cells]
    if len(vals)==1:
        title=vals[0].replace(' ','')
        if title.startswith(('初始之島','地下道內','葛利尼亞')) or title=='叢林地帶':
            area=title;region='londinia' if title.startswith('初始') else 'between' if title=='地下道內' else 'grenia'
    if len(vals)!=3 or not area:continue
    name,xy,notes=vals
    if name in ('地名','?',''):continue
    m=re.fullmatch(r'(\d+)\s*-\s*(\d+)',xy)
    if not m:
        if xy=='?':unlocated.append({'title':name,'area':area})
        continue
    x,y=map(int,m.groups())
    places.append({'title':name,'xy':[x,y],'area':area,'region':region,'id':f'wind-{region}-{x}-{y}',
                   'closed':any(k in notes for k in ('倒塌','崩塌'))})
reports.append({'id':'wind','name':'風之樂園｜各村座標','url':base+'002/002a.html','rows':len(places),'sha256':digest,'fields':'主表地名、主座標、區域；同一地點異名合併','gap':'備註欄附帶的設施座標未全拆分；舊稱與現行版本仍待核。','unlocated':unlocated})
payload={'weapons':weapons,'places':places,'reports':reports,'checkedAt':'2026-11-15'}
(root/'catalogues.js').write_text('window.LS2Catalogues='+json.dumps(payload,ensure_ascii=False,separators=(',',':'))+';\n',encoding='utf-8')
print(json.dumps({'weapons':len(weapons),'coordinateRows':len(places),'tables':[(r['name'],r['rows']) for r in reports]},ensure_ascii=False))
