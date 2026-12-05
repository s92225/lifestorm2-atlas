"""Build the release from the atlas entry point; exclude development and host files."""
from pathlib import Path
import argparse
import hashlib
import re
import zipfile

ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / 'ls2-database'
LEGACY = ROOT / 'interactive-map'
RESEARCH_DOWNLOADS = (
    'dungeon-image-audit.json',
    'legacy-source-index-2026-11-16.json',
    'reader-dungeon-pairing.json',
)
TIMECASTLE_ASSETS = ('reconstruction.json', 'entrances-guide.png', 'direction.gif', '1626.webp')
RETIRED_TIMECASTLE_ART = {'red.gif', 'blue.gif', *(f't{n:02}.gif' for n in range(1, 10))}
HOME = b"""<!DOCTYPE html><html lang="zh-HK"><meta charset="utf-8"><title>LifeStorm 2</title>
<meta http-equiv="refresh" content="0; url=ls2-database/atlas-preview.html">
<a href="ls2-database/atlas-preview.html">LifeStorm 2</a></html>"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('output', type=Path)
    out = p.parse_args().output
    for f in ['atlas-preview.html', 'assets/govan/9500.webp',
              *(f'assets/timecastle/{name}' for name in TIMECASTLE_ASSETS)]:
        if not (ATLAS/f).is_file():
            p.error('Missing local runtime file: '+f)
    entry = ATLAS/'atlas-preview.html'
    files = [entry] + [ATLAS / url.split('?')[0] for url in re.findall(
        r'<(?:link\s+rel="stylesheet"\s+href|script\s+src)="([^"]+)"', entry.read_text(encoding='utf-8'))]
    files += list(ATLAS.glob('LifeStorm2-*.md'))
    timecastle_art = ATLAS / 'assets/timecastle'
    files += [f for f in (ATLAS/'assets').rglob('*') if f.is_file() and
              f.suffix.lower() in {'.gif','.jpg','.jpeg','.png','.webp','.svg','.woff2','.txt','.json'} and
              not (f.parent == timecastle_art and f.name in RETIRED_TIMECASTLE_ART)]
    for name in RESEARCH_DOWNLOADS:
        evidence = ATLAS / 'research' / name
        if not evidence.is_file():
            p.error('Missing linked research download: '+name)
        files.append(evidence)
    files += list((LEGACY/'tiles').glob('*.webp'))
    files.append(LEGACY/'index.html')
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        z.writestr('index.html',HOME)
        z.writestr('ls2-database/index.html','<!doctype html><html lang="zh-HK"><meta charset="utf-8"><title>樂園圖鑑</title><a href="atlas-preview.html">開啟圖鑑</a><script>location.replace("atlas-preview.html"+location.search+location.hash)</script></html>'.encode())
        for f in sorted(set(files)):
            if not f.resolve().is_relative_to(ROOT) or f.is_symlink():
                raise RuntimeError('Unexpected linked file: '+str(f))
            rel = f.resolve().relative_to(ROOT).as_posix()
            if f == entry:
                html = f.read_text(encoding='utf-8').replace('class="local-tag">本機預覽','class="local-tag">原版資料庫')
                def version(m):
                    path=m[2].split('?')[0]
                    digest=hashlib.sha256((ATLAS/path).read_bytes()).hexdigest()[:12]
                    return m[1]+path+'?v='+digest+'"'
                html=re.sub(r'(<(?:link\s+rel="stylesheet"\s+href|script\s+src)=")([^"]+)"',version,html)
                z.writestr(rel,html.encode('utf-8'))
            else:
                z.write(f,rel)
    print(out, out.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
