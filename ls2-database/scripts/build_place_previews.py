"""Small, uncropped UI previews of existing ground maps; no invented game artwork."""
from pathlib import Path
import argparse, json, sys

parser = argparse.ArgumentParser()
parser.add_argument('--pillow-path', help='Optional existing local Pillow dependency directory')
args = parser.parse_args()
if args.pillow_path:
    sys.path.insert(0, args.pillow_path)
from PIL import Image, ImageOps

root = Path(__file__).resolve().parents[1]
data = json.loads((root / 'world-data.js').read_text(encoding='utf-8').split('=', 1)[1].strip().removesuffix(';'))
dest = root / 'assets' / 'world-previews'
dest.mkdir(exist_ok=True)
count = total = 0
for key, asset in data['places'].items():
    if not asset['hasGroundAtCoordinate']:
        continue  # Do not turn an unverified/empty landing point into a place portrait.
    source = Image.open(root / asset['src']).convert('RGB')
    preview = ImageOps.pad(source, (240, 180), method=Image.Resampling.LANCZOS, color='#0d171b')
    target = dest / (key + '.webp')
    preview.save(target, 'WEBP', quality=84, method=6)
    count += 1
    total += target.stat().st_size
print(f'{count} existing ground maps resized to 240 x 180; {total:,} bytes total.')
