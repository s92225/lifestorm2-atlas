"""Build a private static bundle. Never package .git, backups, or work files."""
from pathlib import Path
import argparse
import zipfile

ROOT = Path(__file__).resolve().parent.parent
ATLAS = ROOT / 'ls2-database'
LEGACY = ROOT / 'interactive-map'
HOME = b"""<!DOCTYPE html><html lang="zh-HK"><meta charset="utf-8"><title>LifeStorm 2</title>
<meta http-equiv="refresh" content="0; url=ls2-database/atlas-preview.html">
<a href="ls2-database/atlas-preview.html">LifeStorm 2</a></html>"""


def main():
    p = argparse.ArgumentParser()
    p.add_argument('output', type=Path)
    out = p.parse_args().output
    for f in ['atlas-preview.html','assets/timecastle/t01.gif','assets/govan/9500.webp']:
        if not (ATLAS/f).is_file():
            p.error('Missing local runtime file: '+f)
    files = [f for f in ATLAS.iterdir() if f.is_file() and f.suffix in {'.html','.css','.js','.md'}]
    files += [f for f in (ATLAS/'assets').rglob('*') if f.is_file() and
              f.suffix.lower() in {'.gif','.jpg','.jpeg','.png','.webp','.svg','.woff2','.txt','.json'}]
    files += [f for f in (ATLAS/'research').glob('*.json') if f.is_file()]
    files += [f for f in LEGACY.iterdir() if f.is_file() and f.suffix in {'.html','.css','.js'}]
    files += list((LEGACY/'tiles').glob('*.webp'))
    out.parent.mkdir(parents=True, exist_ok=True)
    with zipfile.ZipFile(out,'x',compression=zipfile.ZIP_DEFLATED,compresslevel=6) as z:
        z.writestr('index.html',HOME)
        for f in sorted(files):
            if not f.resolve().is_relative_to(ROOT) or f.is_symlink():
                raise RuntimeError('Unexpected linked file: '+str(f))
            rel = f.relative_to(ROOT).as_posix()
            z.write(f,rel)
    print(out, out.stat().st_size, 'bytes')


if __name__ == '__main__':
    main()
