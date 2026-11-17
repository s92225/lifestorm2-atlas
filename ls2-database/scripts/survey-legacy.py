"""Read-only source census for the public LifeStorm 2 archives.

Usage: python survey-legacy.py CACHE_DIRECTORY. Raw HTML stays in that directory;
copy only the generated index.json to the project for a reproducible source list.
"""
from collections import deque, Counter
from html.parser import HTMLParser
from pathlib import Path
import hashlib
import json
import re
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.parse import urljoin, urlsplit, parse_qs, quote, unquote, urlencode
from urllib.request import Request, urlopen

ROOT = 'https://omega.idv.tw'
BASE = '/gif/LIFESTORM2/'
SECTION = ROOT + '/kdb120/forumdisplay.php?forumid=40&viewm='
ARCHIVES = [
    'jacksnmn/index.htm', 'ls2_soul/index.htm', 'ls22kimo/index.htm', 'ls22kimo/best.htm',
    'ls2-mickis/data.html', 'ls2-mickis/lsdata/lsmapm.html', 'ls2_wingchord/index.html',
    'lifestorm2.tw.to/index.html', 'ls2-newtokyo/index.html', 'ls2star/start1.html',
    'ls2hk/index.html', 'jp1/ls2.html',
]
FANDOM = 'https://lifestorm2.fandom.com/zh/'
OUT = Path(sys.argv[1])
OUT.mkdir(parents=True, exist_ok=True)
queue = deque()
seen = set()
index = []
outbound = {}

class Page(HTMLParser):
    def __init__(self):
        super().__init__(convert_charrefs=True)
        self.links, self.text, self.title, self.options = [], [], [], []
        self.in_title = self.skip = False
        self.anchor = None
        self.select = None

    def handle_starttag(self, tag, attrs):
        attrs = dict(attrs)
        self.in_title |= tag == 'title'
        self.skip |= tag in ('script', 'style')
        if tag == 'a':
            self.anchor = [attrs.get('href', ''), '']
            self.links.append(self.anchor)
        elif tag in ('area', 'frame', 'iframe'):
            self.links.append([attrs.get('href') or attrs.get('src') or '', attrs.get('alt', '')])
        elif tag == 'select':
            self.select = attrs.get('name')
        elif tag == 'option' and self.select:
            self.options.append([self.select, attrs.get('value')])

    def handle_endtag(self, tag):
        if tag == 'title':
            self.in_title = False
        if tag in ('script', 'style'):
            self.skip = False
        if tag == 'a':
            self.anchor = None
        if tag == 'select':
            self.select = None

    def handle_data(self, data):
        if self.skip:
            return
        if data.strip():
            self.text.append(data.strip())
        if self.in_title:
            self.title.append(data.strip())
        if self.anchor:
            self.anchor[1] += data

def path_guide(path):
    return path.lower().startswith(BASE.lower()) and re.search(r'(?i)(?:\.html?$|/$)', path)

def add(url, parent=''):
    if url not in seen:
        seen.add(url)
        queue.append((url, parent))

def retrieve(url):
    key = hashlib.sha256(url.encode()).hexdigest()[:18]
    raw, meta = OUT / (key + '.html'), OUT / (key + '.json')
    if meta.exists() and raw.exists():
        data = json.loads(meta.read_text(encoding='utf-8'))
        return data, raw.read_text(encoding='utf-8')
    try:
        time.sleep(.18)
        with urlopen(Request(url, headers={'User-Agent': 'LifeStorm2 archive source survey (read-only)'}), timeout=9) as response:
            body = response.read(3_000_001)
            if len(body) > 3_000_000:
                return {'status': 'size limit'}, ''
            hinted = response.headers.get_content_charset()
            embedded = re.search(rb'(?i)charset\s*=\s*["\']?([\w-]+)', body[:7000])
            enc = [hinted, embedded[1].decode().lower() if embedded else None, 'utf-8', 'big5hkscs', 'cp950', 'shift_jis']
            for candidate in dict.fromkeys(x for x in enc if x):
                try:
                    decoded = body.decode('cp950' if candidate == 'big5' else candidate)
                    break
                except (UnicodeError, LookupError):
                    continue
            else:
                decoded = body.decode('big5hkscs', 'replace')
            data = {'status': response.status, 'final': response.geturl(), 'cache': key}
        raw.write_text(decoded, encoding='utf-8')
        meta.write_text(json.dumps(data), encoding='utf-8')
        return data, decoded
    except HTTPError as exc:
        return {'status': exc.code}, ''
    except (URLError, TimeoutError, OSError) as exc:
        return {'status': type(exc).__name__}, ''

def scan(url, raw, page):
    source = urlsplit(url)
    query = parse_qs(source.query, keep_blank_values=True)
    forum_list = source.path.endswith('forumdisplay.php')
    forum_post = source.path.endswith('viewthread.php')
    if forum_list:
        count = re.search(r'(\d+)主題符合\s*\.\s*共\s*(\d+)頁', ''.join(page.text))
        for number in range(2, int(count[2])+1) if count else []:
            add(url + '&page=' + str(number), url)
    found = []
    for link, label in page.links:
        if not link or link.startswith(('#', '?')) and (not link.startswith('?') or not (forum_list or forum_post)):
            continue
        u = urlsplit(urljoin(url, link.replace('\\', '/')))
        if not u.hostname or u.scheme not in ('http', 'https'):
            continue
        q = parse_qs(u.query, keep_blank_values=True)
        path = unquote(u.path)
        if u.hostname in ('omega.idv.tw','www.omega.idv.tw') and path_guide(path):
            target = ROOT + quote(u.path, safe="/%:!$&'()*+,;=@")
        elif u.hostname in ('omega.idv.tw','www.omega.idv.tw') and u.path == '/kdb120/viewthread.php' and 'goto' not in q and 'threadid' in q and (forum_list or forum_post and q['threadid'] == query.get('threadid')):
            if not re.fullmatch(r'\d+',q['threadid'][0]):
                continue
            n = q.get('page', ['1'])[0] or '1'
            if n != '1' and not label.strip().isdigit():
                continue  # the last-post shortcut advertises max page + 1
            target = ROOT + u.path + '?' + urlencode(dict(threadid=q['threadid'][0], page=n, viewm=''))
        elif forum_post and 'omega.idv.tw' not in u.hostname:
            ref = u._replace(fragment='').geturl()
            # Keep public editorial/document references, not forum chrome/profile links.
            if u.hostname not in ('www.phpy.com','phpy.com') and label.strip():
                outbound.setdefault(ref, set()).add(url)
            continue
        else:
            continue
        add(target, url)
        found.append(target)
    return len(set(found))

add(SECTION)
add(SECTION + 'yes')
for entry in ARCHIVES:
    add(ROOT + BASE + entry)
for item in ('wiki/Maps', 'api.php?action=query&list=allpages&aplimit=max&format=json',
             'api.php?action=query&prop=revisions&rvprop=ids%7Ctimestamp%7Ccontent&rvslots=main&revids=331&format=json'):
    add(FANDOM + item)

while queue:
    url, parent = queue.popleft()
    data, raw = retrieve(url)
    parser = Page()
    try:
        parser.feed(raw)
    except (ValueError, AssertionError):
        data['parser_warning'] = True
    data.update(url=url, parent=parent, title=' '.join(parser.title), text_chars=sum(map(len,parser.text)))
    if raw and 'list=allpages' in url:
        try:
            wiki = json.loads(raw)['query']['allpages']
            for entry in wiki:
                add(FANDOM+'api.php?'+urlencode(dict(action='query',prop='revisions',rvprop='ids|timestamp|content',rvslots='main',pageids=entry['pageid'],format='json')), url)
            data['wiki_pages_listed'] = len(wiki)
        except (KeyError, ValueError):
            data['parser_warning'] = True
    elif raw and 'prop=revisions' in url:
        try:
            wiki = next(iter(json.loads(raw)['query']['pages'].values()))
            slot = wiki['revisions'][0]['slots']['main']
            data.update(title=wiki['title'],text_chars=len(slot['*']),revision=wiki['revisions'][0]['revid'])
        except (KeyError, ValueError, StopIteration):
            data['parser_warning'] = True
    elif raw and 'fandom.com' not in url:
        data['links'] = scan(url, raw, parser)
        if '/viewthread.php?' in url:
            data['posts'] = [int(x) for x in re.findall(r'第\s*(\d+)\s*篇', ' '.join(parser.text))]
    index.append(data)
    if not queue or len(index) % 30 == 0:
        (OUT/'index.json').write_text(json.dumps({'pages': index,'outbound': {u:sorted(v) for u,v in outbound.items()}},ensure_ascii=False,indent=2),encoding='utf-8')
        print(len(index),len(queue),dict(Counter(i['status'] for i in index)),flush=True)
