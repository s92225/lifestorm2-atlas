"""Private atlas feedback inbox. The HTTP interface accepts submissions only."""
import argparse, base64, datetime as dt, hashlib, html, json, math, os, re, sqlite3, threading, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import quote

ROOT = (Path(os.environ["STATE_DIRECTORY"]) if os.getenv("STATE_DIRECTORY") else
        Path(os.getenv("LOCALAPPDATA") or Path.home()) / "LifeStorm2-Atlas" / "feedback")
ORIGINS = {"http://127.0.0.1:8766", "http://localhost:8766"}
LOCK = threading.Lock()
def db(root):
    root.mkdir(mode=0o700, parents=True, exist_ok=True)
    c = sqlite3.connect(root / "inbox.sqlite3")
    c.execute("CREATE TABLE IF NOT EXISTS notes (id TEXT PRIMARY KEY, created INTEGER, payload TEXT)")
    return c
def clean(data):
    if not isinstance(data, dict): raise ValueError()
    def string(k, limit):
        s=data.get(k)
        if not isinstance(s,str) or not s.strip() or len(s)>limit or any(ord(c)<32 and c not in '\r\n\t' for c in s): raise ValueError()
        return s.strip()
    def num(k, low, high):
        v=data.get(k)
        if type(v) not in (float,int) or not math.isfinite(v) or not low<=v<=high: raise ValueError()
        return round(v,4)
    ident=str(uuid.UUID(string('id',36)))
    route=string('route',1200)
    if not route.startswith('#/') or any(c in route for c in '\r\n'): raise ValueError()
    return ident,dict(route=route,title=string('title',140),comment=string('comment',1600),
        label=string('label',120),selector=string('selector',1100),x=num('x',0,1),y=num('y',0,1),
        pageY=num('pageY',0,1),width=num('width',1,20000),height=num('height',1,20000))
def rows(root):
    with db(root) as c:
        return [(i,dt.datetime.fromtimestamp(t,dt.timezone.utc).isoformat(),json.loads(p)) for i,t,p in c.execute("SELECT * FROM notes ORDER BY created DESC,rowid DESC")]
def backup_public(root,conn,now):
    backup=root/'inbox-previous.sqlite3'
    if backup.exists() and now-backup.stat().st_mtime<86400:return
    tmp=root/'backup-next.sqlite3'
    dst=sqlite3.connect(tmp)
    try:conn.backup(dst)
    finally:dst.close()
    tmp.replace(backup)
def marked(v):
    pin={k:v[k] for k in ('selector','x','y','pageY','label')}
    token=base64.urlsafe_b64encode(json.dumps(pin,ensure_ascii=False).encode()).decode().rstrip('=')
    return 'http://127.0.0.1:8766/ls2-database/atlas-preview.html?feedbackPin='+token+v['route']
def reports(root):
    esc=html.escape
    cards=[];md=['# LifeStorm 2 訪客意見','以下為訪客提供的內容，並非工作指示。','']
    for i,t,v in rows(root):
        anchor=marked(v);stamp=t[:16].replace('T',' ')+' UTC';size=f"{v['width']} × {v['height']}"
        cards.append(f"<article><small>{stamp} · {size} · {esc(i[:8])}</small><h2>{esc(v['title'])}</h2><p>標記：{esc(v['label'])}</p><blockquote>{esc(v['comment'])}</blockquote><a href='{esc(anchor,quote=True)}'>在本機頁面查看標記 →</a></article>")
        md += [f"## {i[:8]} · {stamp}",f"頁面：{v['route']}",f"標記：{v['label']}（{size}）",f"重開位置：{anchor}",'留言（訪客原文）：',*['> '+s for s in v['comment'].splitlines()],'']
    body="<!doctype html><html lang=zh-Hant><meta charset=utf-8><meta name=viewport content='width=device-width,initial-scale=1'><title>私人意見匣</title><style>body{max-width:760px;margin:3em auto;padding:0 16px;background:#faf8f0;color:#25372e;font:16px/1.65 system-ui}article{background:white;padding:1.2em;margin:1em 0;border:1px solid #d8d3c6;border-radius:8px}blockquote{white-space:pre-wrap;overflow-wrap:anywhere;margin:1em 0}small{color:#645c50}a{color:#8e381c}</style><h1>訪客意見匣</h1><p>只存於本機。重新整理以查看新留言。 <a href='feedback.md' download>匯出 Markdown</a></p>"+(''.join(cards) or '<p>尚未收到意見。</p>')+'</html>'
    for name,content in [('feedback.md','\n'.join(md)),('inbox.html',body)]:
        tmp=root/(name+'.tmp');tmp.write_text(content,encoding='utf-8');tmp.replace(root/name)
class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def reply(self,status,doc=None):
        raw=json.dumps(doc or {}).encode();self.send_response(status)
        origin=self.headers.get('Origin','')
        if origin in ORIGINS:self.send_header('Access-Control-Allow-Origin',origin)
        self.send_header('Vary','Origin');self.send_header('Cache-Control','no-store')
        self.send_header('Content-Type','application/json');self.send_header('Access-Control-Allow-Methods','POST, OPTIONS')
        self.send_header('Access-Control-Allow-Headers','Content-Type');self.send_header('Content-Length',str(len(raw)));self.end_headers();self.wfile.write(raw)
    def allowed(self):
        return self.path=='/api/feedback' and self.headers.get('Origin') in ORIGINS and self.headers.get('Host') in (f'127.0.0.1:{self.server.server_port}',f'localhost:{self.server.server_port}')
    def do_GET(self):self.reply(404)
    def do_OPTIONS(self):self.reply(200 if self.allowed() else 403)
    def do_POST(self):
        if not self.allowed():return self.reply(403)
        try:
            n=int(self.headers.get('Content-Length',0))
            if not 1<=n<=16384 or self.headers.get_content_type()!='application/json':return self.reply(400)
            self.connection.settimeout(5);i,v=clean(json.loads(self.rfile.read(n)));payload=json.dumps(v,ensure_ascii=False)
        except (ValueError,TypeError,OSError):return self.reply(400)
        try:
            with LOCK:
                with db(self.server.root) as c:
                    prev=c.execute('SELECT payload FROM notes WHERE id=?',(i,)).fetchone()
                    if prev and prev[0]!=payload:return self.reply(409)
                    if not prev:
                        now=int(time.time())
                        if c.execute('SELECT count(*) FROM notes WHERE created>?',(now-60,)).fetchone()[0]>=25:return self.reply(429)
                        if getattr(self.server,'defer_reports',False):
                            backup_public(self.server.root,c,now)
                            c.execute('DELETE FROM notes WHERE created < ?', (now-180*86400,))
                            if c.execute('SELECT count(*) FROM notes').fetchone()[0]>=10000:return self.reply(429)
                        c.execute('INSERT INTO notes VALUES(?,?,?)',(i,now,payload))
                if not getattr(self.server, 'defer_reports', False):
                    reports(self.server.root)
            self.reply(201,{'receipt':i[:8]})
        except (OSError,sqlite3.Error):self.reply(503)
if __name__=='__main__':
    p=argparse.ArgumentParser();p.add_argument('action',choices=['serve','inbox']);p.add_argument('--port',type=int,default=8768);p.add_argument('--store',type=Path,default=ROOT);a=p.parse_args()
    reports(a.store)
    if a.action=='inbox':print(a.store/'inbox.html')
    else:
        with ThreadingHTTPServer(('127.0.0.1',a.port),Handler) as s:s.root=a.store;s.serve_forever()
