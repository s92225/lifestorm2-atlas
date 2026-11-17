"""Publish a compact local source index, never cached HTML or attachment tokens.

Usage: python export-legacy-survey.py CACHE_DIRECTORY --complete
Omit --complete if the crawl did not drain its queue.
"""
from collections import Counter, defaultdict
from html.parser import HTMLParser
from pathlib import Path
from urllib.parse import urlsplit
import hashlib
import json
import re
import sys

cache = Path(sys.argv[1])
output = Path(__file__).resolve().parent.parent / 'research' / 'legacy-source-index-2026-11-16.json'
output.parent.mkdir(exist_ok=True)
run = json.loads((cache/'index.json').read_text(encoding='utf-8'))
probes_path = cache/'external-checks.json'
probes = json.loads(probes_path.read_text(encoding='utf-8')) if probes_path.exists() else []
retry = {r['url']:r for r in probes if urlsplit(r['url']).hostname == 'lifestorm2.fandom.com'}
topics = {
    '魔石與配方': r'魔(?:法)?(?:寶)?石|魔法宝石|魔法合成|召喚卡|マジックジェム',
    '任務與稱號': r'任務|稱號|任務道具|冒險者|探索家|死神|護送|紋章|クエスト',
    '地圖與通行': r'迷宮|神殿|地下道|通道|座標|坐標|傳送|樓梯|洞窟|ダンジョン|マップ',
    '物品與價目': r'武器|防具|裝備|道具店|魔法店|價目|販賣|販賣|售价|売値|アイテム',
    '怪物與掉落': r'怪物|掉落|通緝|敵人|首領|賞金首|モンスター',
    '系統與公告': r'升級|轉生|等級|復活|操作|抗性|更新|版本|節日|階級|言靈',
}
topic_counts = Counter()

class Text(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.hidden = False
        self.tokens = []
    def handle_starttag(self, tag, attrs):
        if tag in ('script','style'):
            self.hidden = True
    def handle_endtag(self, tag):
        if tag in ('script','style'):
            self.hidden = False
    def handle_data(self, data):
        if not self.hidden and data.strip():
            self.tokens.append(data.strip())

groups = defaultdict(Counter)
pages = []
for result in run['pages']:
    row = {k: result[k] for k in ('url','status','title','parent','text_chars','links','posts','revision','wiki_pages_listed','parser_warning') if k in result}
    u = urlsplit(row['url'])
    if row['status'] != 200 and row['url'] in retry and retry[row['url']]['status'] == 200:
        extra = retry[row['url']]
        key = hashlib.sha256(row['url'].encode()).hexdigest()[:18]
        wikitext = next(iter(json.loads((cache/(key+'.html')).read_text(encoding='utf-8'))['query']['pages'].values()))['revisions'][0]['slots']['main']['*']
        row.update(status=200,title=extra['title'],revision=extra['revision'],
                   text_chars=len(wikitext),first_attempt=result['status'])
    if '/kdb120/' in u.path:
        source = 'Omega forum 40'
    elif u.hostname == 'lifestorm2.fandom.com':
        source = 'Fandom'
    else:
        source = u.path.split('/')[3]
    row['source'] = source
    if row['status'] == 200:
        key = result.get('cache') or hashlib.sha256(row['url'].encode()).hexdigest()[:18]
        saved = cache/(key+'.html')
        if saved.exists():
            raw = saved.read_text(encoding='utf-8')
            corpus = ''
            if row.get('revision') is not None:
                wiki = next(iter(json.loads(raw)['query']['pages'].values()))
                corpus = wiki['revisions'][0]['slots']['main']['*']
            elif source not in ('Fandom','Omega forum 40'):
                extract = Text()
                extract.feed(raw)
                corpus = ' '.join(extract.tokens)
            row['topic_hints'] = [label for label, pattern in topics.items()
                                  if re.search(pattern,row['title']) or len(re.findall(pattern,corpus)) >= 2]
            topic_counts.update(row['topic_hints'])
    groups[source][str(row['status'])] += 1
    pages.append(row)
external = [{k:r[k] for k in ('url','status','title') if k in r} for r in probes if r['url'] not in retry]
rollup = Counter(str(r['status']) for r in pages)
data = {'survey_date':'2026-11-16','archive_link_queue_drained':'--complete' in sys.argv,
        'scope':'Public forum 40 sections and paginated threads, linked Omega game-archive HTML/frame documents, plus Fandom main-namespace API revisions. Status is reachability, not factual verification.',
        'total':len(pages),'by_status':dict(sorted(rollup.items())),
        'by_source':{k:dict(v) for k,v in sorted(groups.items())},
        'topic_hints_counts':dict(topic_counts),
        'forum_public_post_count':sum(len(r.get('posts',[])) for r in pages),
        'wiki_article_revisions':len({r['title'] for r in pages if r.get('revision') is not None}),
        'external_editorial_spot_checks':external,'pages':pages}
output.write_text(json.dumps(data,ensure_ascii=False,indent=2)+'\n',encoding='utf-8')
print(json.dumps({k:data[k] for k in ('total','archive_link_queue_drained','by_status','forum_public_post_count','wiki_article_revisions')},ensure_ascii=False))
