"""Turn the approved local preview into two lossless runtime map images."""
from argparse import ArgumentParser
from pathlib import Path
import json

import numpy as np
from PIL import Image

from build_grenia_fill import background_pixel, digest, require


def read_js_data(path, prefix):
    text = path.read_text(encoding='utf-8').strip()
    require(text.endswith(';') and prefix in text, 'Unexpected data script')
    return json.loads(text.split(prefix, 1)[1][:-1])


def compose(preview, out):
    root = Path(__file__).resolve().parents[1]
    release = read_js_data(root / 'grenia-terrain.js', 'window.LS2GreniaTerrain=')
    world = read_js_data(root / 'world-data.js', 'window.LS2WorldData=')
    report = json.loads((preview / 'report.json').read_text('utf-8'))
    require((report['mapId'], report['source'], report['liveManifestSha256']) ==
            (release['mapId'], release['source'], release['manifestSha256']),
            'The preview is not the approved source revision')
    gate = release['landmark']
    require(report['gate'] == {k: gate[k] for k in ('point', 'tile', 'exits', 'triggers')}
            and (gate['exits'], gate['triggers']) == (0, 0), 'Invalid landmark review')
    require(out.resolve() != root and not out.resolve().is_relative_to(root),
            'Use a separate release output folder, not the source site')
    for key, view in release['views'].items():
        label = view['preview']
        original = preview / (label + '-original.webp')
        overlay = preview / (label + '-fill.webp')
        asset = (world['regions'] if key == 'grenia' else world['places'])[key]
        require(digest(original.read_bytes()) == view['baseSha256'] == asset['sha256']
                and digest(overlay.read_bytes()) == view['approvedOverlaySha256'],
                'Approved preview file hash did not match: ' + key)
        with Image.open(original) as raw, Image.open(overlay) as top:
            base = raw.convert('RGB')
            expected = asset['width'], asset['height']
            require(base.size == top.size == expected and top.mode == 'RGBA', 'Mismatched image layout: ' + key)
            bg, added = background_pixel(base), 0
            result = base.copy()
            for y in range(0, base.height, 128):
                crop = (0, y, base.width, min(y + 128, base.height))
                pixels, patch = base.crop(crop), top.crop(crop)
                exists = np.any(np.asarray(pixels) != bg, axis=2)
                changed = np.asarray(patch)[..., 3] > 0
                require(not np.any(exists & changed), 'Approved overlay would cover original art: ' + key)
                added += int(np.count_nonzero(changed))
                result.paste(Image.alpha_composite(pixels.convert('RGBA'), patch).convert('RGB'), (0, y))
            require(added == report['views'][label]['filled_pixels'] > 0, 'Unexpected coverage: ' + key)
            target = out / view['src']
            target.parent.mkdir(parents=True, exist_ok=True)
            with target.open('xb') as output:
                result.save(output, 'WEBP', lossless=True, method=4, exact=True)
            with Image.open(target) as verify:
                require(verify.mode == 'RGB' and verify.size == expected and verify.tobytes() == result.tobytes(),
                        'Written image did not preserve the lossless composite: ' + key)
            print(view['src'], digest(target.read_bytes()), added, 'overlay pixels')


if __name__ == '__main__':
    p = ArgumentParser(description=__doc__)
    p.add_argument('approved_preview', type=Path)
    p.add_argument('runtime_output', type=Path)
    a = p.parse_args()
    compose(a.approved_preview, a.runtime_output)
