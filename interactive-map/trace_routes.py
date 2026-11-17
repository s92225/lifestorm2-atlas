"""Private atlas asset generator; the preview itself does not need Python."""
from pathlib import Path
import argparse
import heapq
import json
import math
import sys


def thin(a, np):
    a = np.pad(a > 0, 1)
    while True:
        changed = False
        for phase in (0, 1):
            neighbors = [a[:-2, 1:-1], a[:-2, 2:], a[1:-1, 2:],
                         a[2:, 2:], a[2:, 1:-1], a[2:, :-2],
                         a[1:-1, :-2], a[:-2, :-2]]
            count = sum(x.astype("uint8") for x in neighbors)
            turns = sum((~neighbors[i] & neighbors[(i + 1) % 8]).astype("uint8") for i in range(8))
            p2, _, p4, _, p6, _, p8, _ = neighbors
            if phase == 0:
                tests = ~(p2 & p4 & p6) & ~(p4 & p6 & p8)
            else:
                tests = ~(p2 & p4 & p8) & ~(p2 & p6 & p8)
            hit = a[1:-1, 1:-1] & (count >= 2) & (count <= 6) & (turns == 1) & tests
            changed |= hit.any()
            a[1:-1, 1:-1][hit] = 0
        if not changed:
            return a[1:-1, 1:-1]


def trace(mask, np):
    ys, xs = np.where(thin(mask, np))
    points = set(zip(map(int, xs), map(int, ys)))
    offsets = [(x, y, math.hypot(x, y)) for x in (-1, 0, 1) for y in (-1, 0, 1) if x or y]

    def farthest(start):
        costs = {start: 0}
        parents = {}
        queue = [(0, start)]
        while queue:
            dist, (x, y) = heapq.heappop(queue)
            if dist > costs[(x,y)]:
                continue
            for dx, dy, step in offsets:
                n = x + dx, y + dy
                if n in points and dist + step < costs.get(n, math.inf):
                    costs[n] = dist + step
                    parents[n] = x, y
                    heapq.heappush(queue, (dist + step, n))
        return max(costs, key=costs.get), parents

    a, _ = farthest(min(points))
    b, parents = farthest(a)
    result = [b]
    while result[-1] != a:
        result.append(parents[result[-1]])
    return result


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("research", type=Path)
    parser.add_argument("--inspect", action="store_true")
    args = parser.parse_args()
    source = args.research
    sys.path[:0] = [str(source), str(source / "pydeps")]
    import cv2
    import numpy as np
    from PIL import Image, ImageChops, ImageDraw
    from inspect_ls2 import load_map, data

    # Legacy transform x = x0 + sx*(E+S); y = y0 + sy*(S-E).
    # Fit to the dungeon wall cells, not to the red stroke. The tunnel
    # uses both known stair locations and the old map's diamond outline.
    atlas = [
        (1003, "b1", 8, (-5.281,89.031,1.41781,1.40625), [1]),
        (1001, "b2", 8, (-23.755,189.929,1.41509,1.40977), [1]),
        (1005, "sion", 16, (-4.557,355.935,1.41431,1.40771), [1]),
        (1002, "hb2", 8, (-31.339,192.988,1.41684,1.40760), [1]),
        (1004, "hb1", 6, (-4.044,113.005,1.42032,1.41339), [1,2,3,4]),
        (499, "kaitei", 12, (-9.3,411,1.411,1.46), [1,15]),
    ]
    assets = Path(__file__).with_name("tiles")
    assets.mkdir(exist_ok=True)
    result = {}
    for mid, ref, div, (x0,y0,sx,sy), chosen in atlas:
        name = ("reference-" if mid == 499 else "reference-hk-") + ref + ".jpg"
        original = Image.open(source / name).convert("RGB")
        rgb = np.asarray(original).astype(np.int16)
        r,g,b = rgb.transpose((2,0,1))
        mask = ((r >= 128) & (r - np.maximum(g,b) > 62)).astype(np.uint8)
        mask = cv2.morphologyEx(mask,cv2.MORPH_CLOSE,np.ones((3,3),np.uint8))
        count, labels, stats, _ = cv2.connectedComponentsWithStats(mask,8)
        seq = sorted([i for i in range(1,count) if stats[i,4]>16],key=lambda i:-stats[i,4])
        paths = {i: trace(labels == seq[i-1],np) for i in chosen}

        def grid(x,y):
            u,v = (x-x0)/sx,(y-y0)/sy
            return (u-v)/2,(u+v)/2

        if args.inspect:
            d = ImageDraw.Draw(original)
            for i, path in paths.items():
                d.line(path,fill="#38ffff",width=1)
                for letter,pt in zip("ab",[path[0],path[-1]]):
                    x,y = pt
                    d.ellipse((x-3,y-3,x+3,y+3),fill="white")
                    d.text((x+4,y-8),f"{i}{letter}",fill="white",stroke_width=2,stroke_fill="black")
                print(mid,i,[(pt,tuple(round(x,1) for x in grid(*pt))) for pt in [path[0],path[-1]]],len(path))
            original.save(source / f"route-skeleton-{mid}.png")
            continue
        # Orient each trace in walking order. Keep the four red fragments
        # in B1 East separate: the legacy chart does not draw walking
        # connections between them.
        paths = {
            1003: lambda: [paths[1][::-1]],
            1001: lambda: [paths[1]],
            1005: lambda: [paths[1][::-1]],
            1002: lambda: [paths[1][::-1]],
            1004: lambda: [paths[1][::-1], paths[3], paths[4], paths[2][::-1]],
            499: lambda: [paths[1] + paths[15]],
        }[mid]()
        w,h,ground,objects = load_map(data / "map" / f"{mid}.dat")
        raw = Image.open(source / f"map-{mid}.png").convert("RGB")
        expected = (math.ceil(((h+w)*32+256)/div), math.ceil(((h+w)*47/2+256)/div))
        assert raw.size == expected, (mid, raw.size, expected)

        def projected(x,y):
            e,s = grid(x,y)
            return ((32*(e+s)+128)/div, (23.5*(s-e)+w*47//2+128)/div)

        background = (14,23,28)
        box = ImageChops.difference(raw,Image.new("RGB",raw.size,background)).getbbox()
        coords = [projected(*point) for path in paths for point in path]
        bx = max(0, min(box[0],math.floor(min(x for x,y in coords))-10))
        by = max(0, min(box[1],math.floor(min(y for x,y in coords))-10))
        bw = min(raw.width, max(box[2],math.ceil(max(x for x,y in coords))+10))
        bh = min(raw.height, max(box[3],math.ceil(max(y for x,y in coords))+10))
        tile = np.array(raw.crop((bx,by,bw,bh)).convert("RGBA"))
        tile[np.all(tile[:,:,:3]==background,axis=2),3] = 0
        Image.fromarray(tile).save(assets / f"{mid}.webp",lossless=True,method=5)

        def plan(point):
            x,y = projected(*point)
            return [round(float(x-bx),2),round(float(y-by),2)]

        def split_gap(path):
            if mid != 499: return [(path,False)]
            keep = []
            for point in path:
                e,s = map(round,grid(*point))
                keep.append(any(ground[j*w+i] for j in range(max(0,s-1),min(h,s+2)) for i in range(max(0,e-1),min(w,e+2))))
            # Do not flicker between solid and dashed over isolated pixels.
            keep = [sum(keep[max(0,i-3):i+4]) > len(keep[max(0,i-3):i+4])/2 for i in range(len(keep))]
            out = []
            start = 0
            for n in range(1,len(path)):
                if keep[n] != keep[n-1]:
                    out.append((path[start:n+1], not keep[n-1]))
                    start=n
            out.append((path[start:], not keep[-1]))
            return out

        walking = []
        for pth in paths:
            for chunk, gap in split_gap(pth):
                if len(chunk) < 2: continue
                skeleton = cv2.approxPolyDP(np.array(chunk, dtype=np.float32), .85, False).reshape(-1,2)
                walking.append({"points":[plan(p) for p in skeleton],"gap":gap})
        assert walking
        result[mid] = {"width":bw-bx,"height":bh-by,"walking":walking,
                       "start": plan(paths[0][0]),"end":plan(paths[-1][-1]),
                       "portals": [plan(path[-1]) for path in paths[:-1]] if mid == 1004 else []}
        print(mid, len(walking), sum(x["gap"] for x in walking), "segments / gaps")
    if not args.inspect:
        (Path(__file__).with_name("route-geometry.js")).write_text("window.routeGeometry = " + json.dumps(result,separators=(",",":")) + ";\n", encoding="utf-8")


if __name__ == "__main__":
    main()
