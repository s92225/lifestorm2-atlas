"""Offline unit checks and verification of the actual generated preview."""
from pathlib import Path
import json
import sys
import unittest

import numpy as np
from PIL import Image

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'scripts'))
from build_grenia_fill import digest, missing_terrain, overlay_from  # noqa: E402


class TerrainFillTests(unittest.TestCase):
    def test_only_missing_ground_not_objects_or_old_floor(self):
        old = np.array([[[1, 0, 0], [0, 1, 0]], [[0, 0, 8], [0, 0, 0]]])
        live = np.array([[[9, 2, 3], [0, 0, 7]], [[0, 0, 0], [4, 0, 4]]])
        np.testing.assert_array_equal(missing_terrain(old, live), [[False, True, False], [False, False, True]])

    def test_exact_base_art_pixel_remains_visible(self):
        base = Image.new('RGB', (128, 110), (15, 23, 27))
        base.putpixel((64, 55), (93, 70, 61))
        meta = dict(width=128, height=110, origin=[-64, -55], divisor=1, crop=[0, 0, 1, 1])
        sprite = Image.new('RGBA', (64, 47), (201, 155, 101, 255))
        top, count = overlay_from(base, meta, np.array([[5]]), np.array([[True]]), {5: sprite})
        self.assertGreater(count['filled_pixels'], 2000)
        self.assertEqual(top.getpixel((64, 55))[3], 0)
        self.assertEqual(top.getpixel((65, 55)), (201, 155, 101, 255))


def verify_preview(folder):
    data = json.loads((folder/'report.json').read_text(encoding='utf-8'))
    assert data['mapId'] == 1600
    assert data['gate']['point'] == [1364, 187]
    assert data['gate']['exits'] == data['gate']['triggers'] == 0
    for mode, v in data['views'].items():
        raw = folder / v['original']
        top = folder / v['fill']
        assert digest(raw.read_bytes()) == v['originalSha256']
        assert digest(top.read_bytes()) == v['fillSha256']
        with Image.open(raw) as ref, Image.open(top) as overlay:
            assert ref.size == overlay.size == (v['width'], v['height']) and overlay.mode == 'RGBA'
            from build_grenia_fill import background_pixel
            bg = background_pixel(ref.convert('RGB'))
            filled = 0
            for y in range(0, ref.height, 128):
                rect = (0, y, ref.width, min(y+128, ref.height))
                base = np.asarray(ref.crop(rect).convert('RGB'))
                alpha = np.asarray(overlay.crop(rect))[...,3]
                coloured = np.any(base != bg, axis=2)
                assert not np.any((alpha != 0) & coloured), 'An original non-background pixel was covered'
                filled += int(np.count_nonzero(alpha))
            assert filled == v['filled_pixels'] > 0
            if mode == 'gate':
                x, y = map(round, v['marker'])
                assert overlay.getpixel((x, y))[3] > 0, 'No ground at the historic marker'
    print('PASS actual preview: original image hashes intact, all new pixels on legacy background, historic ground visible, no entrance')


if __name__ == '__main__':
    if len(sys.argv) == 2 and Path(sys.argv[1]).is_dir():
        verify_preview(Path(sys.argv[1]))
        unittest.main(argv=[sys.argv[0]])
    else:
        unittest.main()
