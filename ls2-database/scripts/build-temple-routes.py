"""Register the original temple strokes to verified areas of the Reader renders.

python ls2-database/scripts/build-temple-routes.py "…/LifeStorm2 research"

Requires the same offline DAT dump as build_temple_maps.py, NumPy, Pillow,
OpenCV and SciPy. Does not rewrite the GIFs, WebPs or existing floor data.
"""
from hashlib import sha256
from pathlib import Path
import argparse
import json
import os
import sys

import cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy.optimize import differential_evolution

ROOT = Path(__file__).resolve().parents[1]
sys.path.insert(0, str(ROOT.parent / 'interactive-map'))
from trace_routes import trace

METHOD = 'temple-yellow-v1'
MIN_LENGTH = 13  # source pixels; reject isolated tiny patches of matching terrain
UNCERTAINTY = .36  # source pixels in either axis


def digest(file):
    return sha256(file.read_bytes()).hexdigest()


def register(rgb, yellow, ground, objects):
    yy, xx = np.where((ground != 0) & np.isin(objects, [0, 11114]))
    u, v = (xx + yy - 99).astype('float32'), (yy - xx).astype('float32')
    wall = objects[yy, xx] == 11114
    # Exclude the coloured guides from the fit. Fill pixels affected by the
    # guide before blurring; then fit using the original wall/ground contrast.
    lum = cv2.inpaint(rgb.mean(axis=2).astype('uint8'),
                     cv2.dilate(yellow.astype('uint8'), np.ones((3, 3), 'uint8')),
                     3, cv2.INPAINT_TELEA)
    lum = cv2.GaussianBlur(lum.astype('float32'), (3, 3), .65)

    def values(p):
        cx, cy, sx, sy = p
        return cv2.remap(lum, (cx + sx*u)[None], (cy + sy*v)[None],
                         cv2.INTER_LINEAR)[0]

    def score(y, mask):
        y = y[mask]
        w = wall[mask]
        return (y[~w].mean() - y[w].mean()) / max(y.std(), 1)

    train = (xx + 2*yy) % 5 != 0
    h, w = lum.shape
    bounds = [(w/2-12, w/2+12), (h/2-12, h/2+12), (1.85, 2.15), (.89, 1.12)]
    fit = differential_evolution(lambda p: -score(values(p), train), bounds,
                                 seed=42, tol=1e-5, polish=False)
    check = score(values(fit.x), ~train)
    displaced = max(score(values(fit.x + shift), ~train) for shift in
                    [(2, 0, 0, 0), (-2, 0, 0, 0), (0, 2, 0, 0), (0, -2, 0, 0)])
    assert check > 1.70 and check - displaced > .20, (check, displaced)
    return np.round(fit.x, 5), float(check), float(displaced)


def length(points):
    return float(np.linalg.norm(np.diff(points, axis=0), axis=1).sum()) if len(points) > 1 else 0.


def dense(points, spacing=.08):
    pieces = [np.linspace(a, b, max(2, int(np.ceil(np.linalg.norm(b-a)/spacing))+1))[:-1]
              for a, b in zip(points[:-1], points[1:])]
    return np.concatenate([*pieces, points[-1:]])


def get_route(record, reader, audit):
    floor, mid = record['floor'], record['id']
    dat = reader.data / 'map' / f'{mid}.dat'
    gif, webp = [ROOT / record[k]['src'] for k in ('archive', 'terrain')]
    assert digest(dat) == record['evidence']['sourceDatSha256']
    assert digest(gif) == record['archive']['sha256'] and digest(webp) == record['terrain']['sha256']
    w, h, g, o = reader.load_map(dat)
    assert (w, h) == (100, 100)
    ground, objects = [np.array(a).reshape(h, w) for a in (g, o)]
    im = Image.open(gif).convert('RGB')
    tex = Image.open(webp).convert('RGBA')
    tex_data = np.asarray(tex)
    alpha = tex_data[:, :, 3]
    # Some floor cells are stored but hidden behind tall rendered walls.
    # Avoid making a red line look as if it runs across the dark wall top.
    visible = cv2.GaussianBlur(tex_data[:, :, :3].mean(axis=2).astype('float32'), (5, 5), .85) >= 65
    rgb = np.asarray(im).astype('int16')
    r, g, b = rgb.transpose((2, 0, 1))
    yellow = (r > 200) & (g > 205) & (b < 80) & (g-b > 145)
    fit, contrast, displaced = register(rgb, yellow, ground, objects)
    cx, cy, sx, sy = fit

    def xy(uv):
        u, v = np.asarray(uv).T
        sm, df = (u-cx)/sx + 99, (v-cy)/sy
        return np.column_stack(((sm-df)/2, (sm+df)/2))

    def terrain(uv):
        e, s = xy(uv).T
        # Same map projection as build_temple_maps.py; original is 2:1,
        # but Reader renders the 64x47 tile grid at 1/6 scale.
        return np.column_stack(((32*(e+s)+128)/6, (23.5*(s-e)+w*47//2+128)/6))

    def reason(points, uncertainty=UNCERTAINTY):
        why = np.zeros(len(points), dtype='uint8')
        grid = xy(points)
        radius = uncertainty*(1/sx+1/sy)/2
        texels = terrain(points)
        # Check every possible rounded tile in the registration allowance.
        for sign_e, sign_s in [(-1, -1), (-1, 1), (1, -1), (1, 1)]:
            e, s = np.rint(grid + np.array((sign_e, sign_s))*radius).astype(int).T
            missing = (e < 0) | (e >= w) | (s < 0) | (s >= h)
            e, s = np.clip(e, 0, w-1), np.clip(s, 0, h-1)
            missing |= (ground[s, e] == 0)
            why |= (2 * missing).astype('uint8') | (objects[s, e] != 0).astype('uint8')
        px = np.array([32/sx, 23.5/sy])*uncertainty/6
        lo, hi = np.rint(texels-px).astype(int), np.rint(texels+px).astype(int)
        nx, ny = (hi-lo).max(axis=0)
        for ix in range(nx+1):
            for iy in range(ny+1):
                tx, ty = np.minimum(lo + (ix, iy), hi).T
                tx, ty = np.clip(tx, 0, tex.width-1), np.clip(ty, 0, tex.height-1)
                why |= (2 * (alpha[ty, tx] < 128)).astype('uint8')
                why |= (16 * ~visible[ty, tx]).astype('uint8')
        return why

    n, labels, stats, _ = cv2.connectedComponentsWithStats(yellow.astype('uint8'), 8)
    main, *other = sorted(range(1, n), key=lambda i: -stats[i, 4])
    # The stroke is a single unbroken component in each GIF. Detached
    # floor numbers/markers are small and must never be connected to it.
    assert stats[main, 4] > 1200 and max([stats[i, 4] for i in other], default=0) < 35
    points = np.array(trace(labels == main, np), dtype=float)
    candidates = xy(points[[0, -1]])
    dist_in = np.linalg.norm(candidates - record['entry'], axis=1)
    assert min(dist_in) < 12 and abs(dist_in[0]-dist_in[1]) > 12, (mid, dist_in)
    if dist_in[0] > dist_in[1]:
        points = points[::-1]
    ordered = dense(points)
    start_end_tiles = xy(ordered[[0, -1]])
    end_deviation = float(np.linalg.norm(start_end_tiles[1] - record['exit']))

    why = reason(ordered, uncertainty=.48)
    reverse_length = np.r_[0, np.cumsum(np.linalg.norm(np.diff(ordered[::-1], axis=0), axis=1))][::-1]
    why[reverse_length < 7] |= 4  # don't digitise an old arrowhead's wing as walking geometry
    split_at = np.flatnonzero(np.diff(why != 0)) + 1
    runs = []
    for indices in np.split(np.arange(len(ordered)), split_at):
        if why[indices[0]]:
            continue
        if length(ordered[indices]) < MIN_LENGTH:
            why[indices] |= 8
            continue
        runs.append(indices)
    # If a break is narrower than the stroke at a mobile overview, leave
    # extra space instead of making separate segments appear joined.
    for i in range(len(runs)-1):
        before, after = runs[i:i+2]
        ends = terrain(ordered[[before[-1], after[0]]])
        if np.linalg.norm(ends[0]-ends[1]) < 16:
            for j, ix in enumerate((before, after)):
                inward = ix[::-1] if j == 0 else ix
                step = np.linalg.norm(terrain(ordered[inward]) - ends[j], axis=1)
                trim = np.flatnonzero(step >= 8)[0]
                why[inward[:trim]] |= 32
                runs[i+j] = inward[trim:][::-1] if j == 0 else inward[trim:]
    drawn = []
    for indices in runs:
        part = ordered[indices]
        if length(part) < MIN_LENGTH:
            why[indices] |= 8
            continue
        # Simplify the stair-stepped pixel trace only when the new chord
        # stays over actual source ink and passes the same Reader checks.
        distilled = cv2.approxPolyDP(part.astype('float32'), .72, False).reshape(-1, 2)
        def over_ink(samples, radius=.79):
            # Each sample stays less than one source pixel from actual
            # ink; account for interpolation at diagonal pixel corners.
            seen = np.zeros(len(samples), dtype=bool)
            near = np.rint(samples).astype(int)
            for x in (-1, 0, 1):
                for y in (-1, 0, 1):
                    u, v = (near + (x, y)).T
                    seen |= (labels[v, u] == main) & ((((samples - np.column_stack([u, v]))**2).sum(axis=1)) <= radius**2)
            return seen.all()
        selected = [distilled[0]]
        for a, b in zip(distilled, distilled[1:]):
            sample = dense([a, b])
            if np.any(reason(sample, uncertainty=.46)) or not over_ink(sample):
                ia = np.argmin(np.linalg.norm(part-a, axis=1))
                ib = np.argmin(np.linalg.norm(part-b, axis=1))
                assert ia < ib
                selected.extend(part[ia+1:ib+1])
            else:
                selected.append(b)
        selected = np.array(selected)
        projected = np.round(terrain(selected), 3)
        # Inverse the exported vector to check the actual rounded SVG path.
        u = cx + sx * ((projected[:, 0]*6-128)/32-99)
        v = cy + sy * ((projected[:, 1]*6-w*47//2-128)/23.5)
        exported = dense(np.column_stack([u, v]), spacing=.07)
        assert not np.any(reason(exported)) and over_ink(exported, radius=.84), (floor, indices[0])
        drawn.append(dict(points=projected.tolist(), gap=False, source=selected.round(3).tolist(),
                          fromSample=int(indices[0]), toSample=int(indices[-1])))

    tally = dict(missing=int(np.count_nonzero(why&2)), objects=int(np.count_nonzero(((why&1)!=0)&((why&2)==0))),
                 obscured=int(np.count_nonzero(((why&16)!=0)&((why&3)==0))),
                 arrow=int(np.count_nonzero((why==4))), small=int(np.count_nonzero(why==8)),
                 clearance=int(np.count_nonzero(why==32)))
    assert len(ordered) == sum(tally.values()) + np.count_nonzero(why==0)
    result = dict(
        floor=floor, id=mid, sourceSha256=digest(gif), readerSha256=digest(webp),
        datSha256=digest(dat), transform=fit.tolist(), contrast=round(contrast, 3),
        oneCellOffsetContrast=round(displaced, 3), originalEndpoints=start_end_tiles.round(2).tolist(),
        exitDeviation=round(end_deviation, 1), sourceLength=round(length(ordered), 1),
        shownLength=round(sum(length(ordered[s['fromSample']:s['toSample']+1]) for s in drawn), 1),
        sampleCount=len(ordered), skipped=tally, walking=drawn)
    if audit:
        source_preview = im.resize((im.width*2, im.height*2), Image.Resampling.NEAREST)
        d = ImageDraw.Draw(source_preview)
        color = ['#18ecff', '#dd31e8', '#dd31e8', '#dd31e8']
        for (u,v), val in zip(ordered, why):
            d.point((round(2*u), round(2*v)), fill=color[min(val,3)])
        dest = Image.new('RGB', tex.size, '#efede9')
        dest.paste(tex, (0,0), tex)
        dd = ImageDraw.Draw(dest)
        for segment in drawn:
            positions = [tuple(uv) for uv in segment['points']]
            dd.line(positions, fill='#211914', width=6)
            dd.line(positions, fill='#ff6150', width=3)
        source_preview.save(audit / f'b{floor}-checked.png')
        dest.save(audit / f'b{floor}-reader-red.png')
    print(f'B{floor}: {len(drawn):2d} segments, {result["shownLength"]:5g} / {result["sourceLength"]:5g} source px; '
          f'exit offset {end_deviation:.1f} tiles; withheld {tally}', flush=True)
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument('research', type=Path)
    parser.add_argument('--audit', type=Path, help='Write optional comparison images to a local scratch folder')
    args = parser.parse_args()
    research = args.research.resolve()
    os.environ['LS2_RESEARCH'] = str(research)
    sys.path.insert(0, str(research))
    import inspect_ls2 as reader
    if args.audit:
        args.audit.mkdir(parents=True, exist_ok=True)
    records = json.loads((ROOT/'temple-map-data.js').read_text(encoding='utf-8').split('=', 1)[1].strip().removesuffix(';'))
    layers = [get_route(r, reader, args.audit) for r in records]
    (ROOT/'temple-route-data.js').write_text(
        'window.LS2TempleRoutes='+json.dumps(dict(method=METHOD, floors=layers),
                                          ensure_ascii=False, separators=(',', ':'))+';\n',
        encoding='utf-8')


if __name__ == '__main__':
    main()
