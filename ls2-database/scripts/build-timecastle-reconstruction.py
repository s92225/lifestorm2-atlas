"""Build local, generated geometry from two Reader DAT files and sanitised plugin samples.

Inputs: a directory containing 1626.dat and 1627.dat, and a JSON object keyed by
map ID with size and builds. Each build contains [x, y, walk, gate, terrain, object].
Plugin names, character positions, timestamps and raw exports are not included.
"""
import argparse
from hashlib import sha256
from pathlib import Path
import json
import struct

ASSET = Path(__file__).resolve().parents[1] / 'assets/timecastle/reconstruction.json'
FLOORS = {'1626': (100, 100), '1627': (60, 60)}


def geometry(w, height, categories):
    result = {}
    for y in range(height):
        start = 0
        last = categories[y*w]
        for x in range(1, w+1):
            current = categories[y*w + x] if x < w else None
            if current != last:
                if last is not None:
                    result.setdefault(last, []).append([start, y, x-start])
                start, last = x, current
    return result


def floor(map_id, dat, notes):
    w, h = FLOORS[map_id]
    n = w*h
    assert len(dat) == 16+4*n and struct.unpack_from('<II', dat) == (w, h)
    assert notes['size'] == [w, h]
    ground, objects = struct.unpack_from(f'<{n}H', dat, 8), struct.unpack_from(f'<{n}H', dat, 8+2*n)
    # Object tiles are not a substitute for an observed collision state.
    base = ['carpet' if 8600 <= g <= 8607 else 'object' if o else 'ground' if g else None
            for g, o in zip(ground, objects)]
    observation = [None]*n
    states = ['blocked', 'walk', 'conflict']
    flags = set()
    for build in notes['builds'].values():
        for x, y, walk, gate, g, o in build:
            assert 0<=x<w and 0<=y<h and walk in (0,1,2) and gate in (-1,0,1)
            i = y*w+x
            assert (g,o)==(ground[i],objects[i]), (map_id,x,y,'legacy/live tile mismatch')
            previous = observation[i]
            observation[i] = states[walk] if previous in (None,states[walk]) else 'conflict'
            if gate==1:
                flags.add((x,y))
    assert any(s is not None for s in observation)
    return dict(id=int(map_id), size=[w,h], legacy=geometry(w,h,base),
                observed=geometry(w,h,observation), flags=sorted(flags),
                datSha256=sha256(dat).hexdigest())


def main():
    ap = argparse.ArgumentParser(description=__doc__)
    ap.add_argument('dat_folder', type=Path)
    ap.add_argument('samples', type=Path)
    ap.add_argument('--output', type=Path, default=ASSET)
    args = ap.parse_args()
    samples = json.loads(args.samples.read_text(encoding='utf-8'))
    result = {key: floor(key,(args.dat_folder/f'{key}.dat').read_bytes(),samples[key]) for key in FLOORS}
    args.output.write_text(json.dumps(result,separators=(',',':'))+'\n',encoding='utf-8')


if __name__=='__main__':
    main()
