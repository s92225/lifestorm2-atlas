"""Cross-reference archived recipe rows. Requires beautifulsoup4.

Usage: python extract-magic-recipes.py HTML_CACHE [--check]
HTML_CACHE is the UTF-8 cache produced by survey-legacy.py. This exports facts,
not original descriptions/images. Recipe image IDs align the three numbered
tables; Kimo and Sauwima align by unique sequence+MP or audited row overrides.
"""
from collections import defaultdict
from pathlib import Path
import hashlib
import json
import re
import sys
from bs4 import BeautifulSoup

BASE = 'https://omega.idv.tw/gif/LIFESTORM2/'
CACHE = Path(sys.argv[1])
OUT = Path(__file__).resolve().parents[1] / 'magic-recipe-data.js'
GROUPS = [
    ('fire','炎','005b',1,'fire'), ('ice','冰','005b-3',2,'ice'),
    ('thunder','雷','005b-2',3,'elect'), ('life','神聖／生命','005b-4',4,'life'),
    ('evil','邪惡／死亡','005b-5',5,'evil'), ('ultimate','究極','005b-6',6,'ultima'),
]
EXPECTED_LEGEND = dict(zip('lbaegInmhvds'.lower(),
    'life blaze air elect light ice inteli metal holy evil death space'.split()))

def soup(rel):
    key = hashlib.sha256((BASE + rel).encode()).hexdigest()[:18]
    return BeautifulSoup((CACHE/(key+'.html')).read_text(encoding='utf-8'), 'html.parser')

def cells(rel):
    for tr in soup(rel).find_all('tr'):
        c = tr.find_all(['th','td'],recursive=False)
        if c and not any(td.find('tr') for td in c):
            yield [(td.get_text(' ',strip=True),
                    [(x['src'],x.get('alt','')) for x in td.find_all('img',src=True)]) for td in c]

def name(path):
    return path.rsplit('/',1)[-1].rsplit('.',1)[0].lower()

def label(s):
    return ' '.join(s.split()) if 'NOVA' in s else re.sub(r'\s+','',s)

soul_legend = {}
for row in cells('ls2_soul/magic.htm'):
    if len(row)>=2 and row[0][1] and row[1][0].lower() in EXPECTED_LEGEND.values():
        soul_legend[name(row[0][1][0][0])] = row[1][0].lower()
assert soul_legend == EXPECTED_LEGEND, soul_legend

sources = {}
recipes = {}
index = defaultdict(set)
expected = None
raw_counts = {}
for group, group_name, wind, wing, soul in GROUPS:
    for family, display, rel in (
        ('wind','風之樂園','lifestorm2.tw.to/005/'+wind+'.html'),
        ('wing','精靈聯盟','ls2_wingchord/magic'+str(wing)+'.html'),
        ('soul','天魂','ls2_soul/'+soul+'_magic.htm'),
    ):
        key = 'recipe-'+family+'-'+group
        sources[key]=[display+'｜'+group_name+'系配方',rel]
        found=set()
        for row in cells(rel):
            if len(row)!=6 or len(row[0][1])!=1:
                continue
            identifier=name(row[0][1][0][0])
            if not re.fullmatch(r'\d{4}',identifier):
                continue
            title=label(row[1][0])
            assert title and row[2][1] and not row[2][0] and row[3][0].isdigit()
            seq=''.join(name(p) for p,_ in row[2][1])
            assert all(x in soul_legend for x in seq) and identifier not in found
            mp=int(row[3][0])
            found.add(identifier)
            recipe=recipes.setdefault(identifier,[group,title,[]])
            assert recipe[0]==group
            recipe[2].append([key,title,seq,mp])
            index[seq,mp].add(identifier)
        if family=='wind':
            expected=found
        else:
            assert found==expected, (key,found.symmetric_difference(expected))
        raw_counts[key]=len(found)
assert len(recipes)==127

KIMO='ls22kimo/no8.htm'
HK='ls2hk/ma/mastone.html'
TW='mastone/mastone.htm'
sources['recipe-kimo']=['幻殺傭兵團｜魔法合成表',KIMO]
sources['recipe-sauwima']=['沙威馬｜香腸翻譯・卓卓修改表',HK,TW]
inverse={v:k for k,v in soul_legend.items()}
kimo=list(cells(KIMO))
kimo_legend={r[0][1][0][0]:r[1][0] for r in kimo[:12]}
assert set(kimo_legend.values())==set(inverse)

def sauwima(rel):
    out=[]
    for n,r in enumerate(cells(rel),1):
        if len(r)>=3 and r[0][1] and r[2][0].isdigit():
            out.append((n,label(r[1][0]),''.join(inverse[name(p)] for p,_ in r[0][1]),int(r[2][0])))
    return out

# Explicitly audited source differences; guard row label, sequence and MP
# before binding, so a shifted legacy table cannot silently map another spell.
kimo_variants = {
    ('大回復弾','lla',33):'0101',
    ('完全回復之風','hlvve',105):'0902',
    ('冰凍之壁','inmva',14):'0309',
}
hk_variants = {
    ('大回復彈','lla',33):'0101',
    ('放射閃電術','evgaan',42):'0207',
    ('放射黑暗術','dvvaan',56):'0217',
    ('雷神術','ivda',42):'0108',
}

def align(key,rows,overrides):
    found=set()
    for n,title,seq,mp in rows:
        match=index[seq,mp]
        if len(match)==1:
            identifier=next(iter(match))
        else:
            identifier=overrides[(title,seq,mp)]
        assert identifier not in found, (n,key,title,identifier)
        found.add(identifier)
        recipes[identifier][2].append([key,title,seq,mp])
    raw_counts[key]=len(found)
    return found

kimo_rows=[]
for n,r in enumerate(kimo,1):
    if n>12 and len(r)>=4 and r[1][1] and r[2][0].isdigit():
        seq=''.join(inverse[kimo_legend[p]] for p,_ in r[1][1])
        kimo_rows.append((n,label(r[3][0]),seq,int(r[2][0])))
assert align('recipe-kimo',kimo_rows,kimo_variants)==set(recipes)
hk=sauwima(HK)
assert hk==sauwima(TW), 'Hong Kong and Taiwan mirrors are not identical'
assert len(align('recipe-sauwima',hk,hk_variants))==69
source_file={'legend':soul_legend,'groups':{k:n for k,n,*_ in GROUPS},'sources':sources,
             'rows':raw_counts,'recipes':recipes}
text='// Generated from the UTF-8 legacy survey cache by scripts/extract-magic-recipes.py.\nwindow.LS2RecipeData='+json.dumps(source_file,ensure_ascii=False,separators=(',',':'))+';\n'
if '--check' in sys.argv:
    assert OUT.read_text(encoding='utf-8')==text, 'Generated recipes are out of date'
else:
    OUT.write_text(text,encoding='utf-8')
print(len(recipes),sum(raw_counts.values()),{k for k,(_,_,rows) in recipes.items() if len({r[2] for r in rows})>1})
