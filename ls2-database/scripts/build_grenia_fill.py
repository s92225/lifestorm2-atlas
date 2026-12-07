"""Build a local, terrain-only map #1600 supplement from verified public assets.

Keep the Reader-backed image intact. Only fill cells with neither a legacy floor
nor a legacy object, and only write over the original image's blank background.
Nothing in this program deploys to the website.
"""
from argparse import ArgumentParser
from collections import Counter, defaultdict
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
from pathlib import Path
import base64
import gzip
import io
import json
import math
import re
import shutil
import struct
import subprocess

import numpy as np
from PIL import Image

ORIGIN = 'https://retrogamedeck.com/lifestorm2/play/assets/'
MAP_ID, SIZE, GATE = 1600, (1600, 1600), (1364, 187)
GATE_KEY = 'wind-grenia-1364-187'
SHA = re.compile(r'[a-f0-9]{64}\Z')
SAFE_PATH = re.compile(r'(?:maps/)?[A-Za-z0-9][A-Za-z0-9_.-]*\.(?:json|png)\Z')
BOX = Image.Resampling.BOX


def digest(data):
    return sha256(data).hexdigest()


def require(ok, message):
    if not ok:
        raise ValueError(message)


class PublicAssets:
    def __init__(self, cache):
        self.cache = cache
        cache.mkdir(parents=True, exist_ok=True)
        raw = self.fetch('manifest.json', 16_000_000)
        self.manifest = json.loads(raw)
        self.manifest_hash = digest(raw)

    @staticmethod
    def fetch(name, limit):
        require(bool(SAFE_PATH.fullmatch(name)), 'Unexpected public asset path')
        return subprocess.check_output([
            'curl', '--proto', '=https', '-fsS', '--max-time', '22', '--retry', '1',
            '--max-filesize', str(limit), ORIGIN + name,
        ], timeout=54)

    def get(self, name):
        require(bool(SAFE_PATH.fullmatch(name)), 'Unexpected catalog path')
        info = self.manifest['delivery']['files'][name]
        sha, size = info['sha256'], info['bytes']
        require(bool(SHA.fullmatch(sha)) and name.endswith(sha + Path(name).suffix), 'Unpinned asset')
        require(type(size) is int and 0 < size <= 16_000_000, 'Unexpected catalog asset size')
        f = self.cache / (sha + Path(name).suffix)
        raw = f.read_bytes() if f.is_file() else self.fetch(name, size)
        require(len(raw) == size and digest(raw) == sha, 'Asset bytes do not match catalog: ' + name)
        if not f.exists():
            f.write_bytes(raw)
        return raw


def read_planes(data, w, h, has_walk=False):
    n = w * h
    trailer = n if has_walk else 8
    require(len(data) == 8 + 4 * n + trailer and struct.unpack_from('<2I', data) == (w, h), 'Unexpected tile layout')
    if not has_walk:
        require(data[-8:] == bytes(8), 'Unexpected Reader trailer')
    return np.frombuffer(data, dtype='<u2', count=2 * n, offset=8).reshape(2, h, w)


def live_planes(assets):
    name = assets.manifest['maps'][str(MAP_ID)]
    header = json.loads(assets.get(name))
    w, h = SIZE
    require((header['id'], header['width'], header['height'], header['format']) ==
            (MAP_ID, w, h, 'ls2-map-sectors-v1'), 'Unexpected map identity')
    planes, coverage = np.zeros((2, h, w), '<u2'), np.zeros((h, w), bool)

    def load(s):
        x, y, sw, sh = (s[k] for k in ('x', 'y', 'width', 'height'))
        require(0 <= x < x+sw <= w and 0 <= y < y+sh <= h and sw <= 128 and sh <= 128, 'Sector out of bounds')
        doc = json.loads(assets.get(s['path']))
        require((doc['format'], doc['id'], doc['x'], doc['y'], doc['width'], doc['height'], doc['nativeBytes']) ==
                ('ls2-map-sector-gzip-v1', MAP_ID, x, y, sw, sh, 8+4*sw*sh), 'Wrong sector')
        raw_gzip = base64.b64decode(doc['gzipBase64'], validate=True)
        with gzip.GzipFile(fileobj=io.BytesIO(raw_gzip)) as stream:
            raw = stream.read(9+5*sw*sh)
        require(len(raw) == doc['decodedBytes'] and digest(raw) == doc['decodedSha256'], 'Unverified sector payload')
        return s, read_planes(raw, sw, sh, has_walk=True)

    with ThreadPoolExecutor(max_workers=6) as pool:
        for s, data in pool.map(load, header['sectors']):
            x, y = s['x'], s['y']
            section = np.s_[y:y+s['height'], x:x+s['width']]
            require(not coverage[section].any(), 'Overlapping verified sectors')
            coverage[section] = True
            planes[:, section[0], section[1]] = data
    require(coverage.all(), 'Incomplete verified map')
    for i, key in enumerate(('terrainSha256', 'objectsSha256')):
        require(digest(planes[i].tobytes()) == header['source'][key], 'Assembled plane digest differs: ' + key)
    return name, header, planes


def missing_terrain(old, live):
    return (old[0] == 0) & (old[1] == 0) & (live[0] != 0)


def native_diamond():
    y, x = np.indices((47, 64), dtype=np.float32)
    return np.abs(x+.5-32)/32 + np.abs(y+.5-24)/23.5 <= 1


def terrain_sprites(assets, header, mask, ground):
    wanted = set(map(int, ground[mask]))
    defs = assets.manifest['graphics']
    by_id = {}
    for n in wanted:
        d = defs.get(str(n), {})
        # Map-plane placement, not the graphics classification, identifies ground.
        # Actual valid ground in #1600 includes tiles with graphics class 0.
        if (d.get('width'), d.get('height'), d.get('anchor')) == (64, 47, [-32, -24]):
            by_id[n] = d['key']
    by_key = defaultdict(list)
    for n, key in by_id.items():
        by_key[key].append(n)
    pages = set()
    for s in header['sectors']:
        x, y = s['x'], s['y']
        if mask[y:y+s['height'], x:x+s['width']].any():
            pages.update(s['atlasPages'])
    found = {}
    for page in sorted(pages):
        doc = json.loads(assets.get(page))
        for key in by_key.keys() & doc['frames'].keys():
            f = doc['frames'][key]
            box = f['frame']
            if not f['rotated'] and not f['trimmed'] and (box['w'], box['h']) == (64, 47):
                value = (doc['meta']['image'], box['x'], box['y'])
                require(key not in found or found[key] == value, 'Conflicting verified sprite frames')
                found[key] = value
    images, sprites = {}, {}
    valid_shape = native_diamond()
    for key, (asset, x, y) in found.items():
        if asset not in images:
            images[asset] = Image.open(io.BytesIO(assets.get(asset))).convert('RGBA')
        im = images[asset]
        require(0 <= x <= im.width-64 and 0 <= y <= im.height-47, 'Sprite outside atlas')
        sprite = np.array(im.crop((x, y, x+64, y+47)))
        sprite[..., 3][~valid_shape] = 0
        if sprite[..., 3].any():
            for n in by_key[key]:
                sprites[n] = Image.fromarray(sprite)
    return sprites


def project(asset, x, y):
    ox, oy = asset['origin']
    d = asset['divisor']
    return (32*(x+y)-ox)/d, (math.trunc(23.5*(y-x))-oy)/d


def background_pixel(image):
    sample = np.asarray(image.crop((0, 0, min(1000, image.width), min(100, image.height))))
    colours, n = np.unique(sample.reshape(-1, 3), axis=0, return_counts=True)
    i = int(np.argmax(n))
    require(n[i] > len(sample.reshape(-1, 3))*.97, 'Original background is not a stable flat colour')
    return colours[i]


def overlay_from(base, geometry, ground, eligible, sprites, band=192):
    require(base.size == (geometry['width'], geometry['height']), 'Original map size differs')
    scale = 2
    d = geometry['divisor']
    frames = {n: im.resize((round(64*scale/d), round(47*scale/d)), BOX) for n, im in sprites.items()}
    bands = defaultdict(list)
    counts = Counter()
    x0, y0, x1, y1 = geometry['crop']
    rows, cols = np.nonzero(eligible[y0:y1, x0:x1])
    for y, x in zip(rows + y0, cols + x0):
        frame = frames.get(int(ground[y, x]))
        if frame is None:
            counts['unrendered'] += 1
            continue
        u, v = project(geometry, int(x), int(y))
        left, top = round((u-32/d)*scale), round((v-24/d)*scale)
        from_band = max(0, top//(band*scale))
        to_band = min((base.height-1)//band, (top+frame.height-1)//(band*scale))
        require(from_band <= to_band and left < base.width*scale and left+frame.width > 0, 'Projected tile off map')
        for i in range(from_band, to_band+1):
            bands[i].append((left, top, frame))
        counts['rendered'] += 1
    background = background_pixel(base)
    output = Image.new('RGBA', base.size)
    for i, locations in bands.items():
        y = i*band
        height = min(band, base.height-y)
        strip = Image.new('RGBA', (base.width*scale, height*scale))
        for left, top, frame in sorted(locations, key=lambda a: (a[1], a[0])):
            strip.alpha_composite(frame, (left, top - y*scale))
        result = np.array(strip.resize((base.width, height), BOX))
        original = np.asarray(base.crop((0, y, base.width, y+height)))
        blank = np.all(original == background, axis=2)
        # Never replace an original non-background pixel, even for adjacent overhanging art.
        result[~blank] = 0
        counts['filled_pixels'] += int(np.count_nonzero(result[..., 3]))
        output.paste(Image.fromarray(result), (0, y))
    return output, dict(counts)


def contains(rect, point):
    x, y = point
    return rect['x0'] <= x < rect['x1'] and rect['y0'] <= y < rect['y1']


def build(site, archive, dest, cache):
    out = dest.resolve()
    require(out != site.resolve() and not out.is_relative_to(site.resolve()), 'Use a separate preview output folder')
    out.mkdir(parents=True, exist_ok=True)
    data = (site/'world-data.js').read_text(encoding='utf-8').strip()
    require(data.startswith('window.LS2WorldData=') and data.endswith(';'), 'Unexpected world metadata')
    world = json.loads(data.removeprefix('window.LS2WorldData=').removesuffix(';'))
    region, inset = world['regions']['grenia'], world['places'][GATE_KEY]
    reader = subprocess.check_output(['tar', '-xOf', str(archive), 'LS2Reader_20190629/map/1600.dat'], timeout=90)
    require(digest(reader) == region['sourceSha256'] == inset['sourceSha256'], 'Reader source does not match existing maps')
    old = read_planes(reader, *SIZE)
    assets = PublicAssets(cache)
    map_path, header, live = live_planes(assets)
    eligible = missing_terrain(old, live)
    sprites = terrain_sprites(assets, header, eligible, live[0])
    gx, gy = GATE
    require(inset['xy'] == list(GATE) and eligible[gy, gx] and int(live[0, gy, gx]) in sprites, 'Historic landmark ground not verified')
    report = dict(mapId=MAP_ID, source=map_path, liveManifestSha256=assets.manifest_hash,
                  legacySourceSha256=digest(reader), eligible=int(eligible.sum()), views={},
                  gate=dict(point=list(GATE), tile=int(live[0, gy, gx]),
                            exits=sum(contains(e['sourceRect'], GATE) for e in header['exits']),
                            triggers=sum(contains(e['sourceRect'], GATE) for e in header['entranceTriggers'])))
    require(report['gate']['exits'] == report['gate']['triggers'] == 0, 'Landmark entrance status changed; review before preview')
    for label, geometry in [('map', region), ('gate', inset)]:
        f = site / geometry['src']
        require(digest(f.read_bytes()) == geometry['sha256'], 'Original image differs from recorded base')
        with Image.open(f) as source:
            base = source.convert('RGB')
        overlay, counts = overlay_from(base, geometry, live[0], eligible, sprites)
        orig, add = out/(label+'-original.webp'), out/(label+'-fill.webp')
        shutil.copyfile(f, orig)
        overlay.save(add, 'WEBP', lossless=True, method=4, exact=True)
        report['views'][label] = dict(counts, width=base.width, height=base.height,
                                      marker=list(project(geometry, gx, gy)), original=orig.name, fill=add.name,
                                      originalSha256=digest(orig.read_bytes()), fillSha256=digest(add.read_bytes()))
    (out/'report.json').write_text(json.dumps(report, indent=2)+'\n', encoding='utf-8')
    template = Path(__file__).with_name('grenia_fill_preview.html').read_text(encoding='utf-8')
    (out/'index.html').write_text(template.replace('__REPORT_JSON__', json.dumps(report).replace('<', '\\u003c')), encoding='utf-8')
    print(json.dumps(report))


def main():
    p = ArgumentParser(description=__doc__)
    p.add_argument('--site', type=Path, required=True)
    p.add_argument('--reader-archive', type=Path, required=True)
    p.add_argument('--preview', type=Path, required=True)
    p.add_argument('--cache', type=Path, required=True)
    a = p.parse_args()
    build(a.site, a.reader_archive, a.preview, a.cache)


if __name__ == '__main__':
    main()
