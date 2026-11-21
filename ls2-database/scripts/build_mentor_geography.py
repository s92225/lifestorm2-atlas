"""Vectorise the two local, hash-checked LS2Reader world renders.

These polygons describe visible colour regions, not DAT collision or elevation.
Keep Reader pixel space in the SVG viewBox so game XY never becomes an eyeballed pin.
Run from any directory with Python, Pillow, NumPy and OpenCV.
"""
import hashlib
import json
from pathlib import Path

import cv2
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
WORLD = json.loads((ROOT / "world-data.js").read_text(encoding="utf-8").split("=", 1)[1].strip().rstrip(";"))
OUT = ROOT / "assets" / "mentor-atlas"
OUT.mkdir(exist_ok=True)


def polygons(mask, step, cutoff, tolerance):
    contours, tree = cv2.findContours(mask.astype("uint8"), cv2.RETR_TREE, cv2.CHAIN_APPROX_SIMPLE)
    if tree is None:
        return ""
    kept = set()
    parts = []
    for i, c in enumerate(contours):
        if (tree[0, i, 3] >= 0 and tree[0, i, 3] not in kept) or cv2.contourArea(c) < cutoff:
            continue
        points = cv2.approxPolyDP(c, tolerance, True).reshape(-1, 2)
        if len(points) < 3:
            continue
        kept.add(i)
        parts.append("M" + " ".join(f"{x*step},{y*step}" for x, y in points) + "Z")
    return "".join(parts)


def build(region, step):
    meta = WORLD["regions"][region]
    file = ROOT / meta["src"]
    assert hashlib.sha256(file.read_bytes()).hexdigest() == meta["sha256"], f"Reader render changed: {region}"
    with Image.open(file) as image:
        assert image.size == (meta["width"], meta["height"])
        # An integer sampling step preserves the source pixel coordinate system.
        arr = np.asarray(image.convert("RGB"))
        arr = cv2.blur(arr, (step, step))[::step, ::step]
    r, g, b = np.moveaxis(cv2.medianBlur(arr, 3).astype("int16"), 2, 0)
    visible = (np.maximum.reduce([abs(r-15), abs(g-23), abs(b-27)]) > 24)
    water = visible & (b-r > 25) & (g-r > 22) & (r < 100) & (b > g-16)
    land = visible & ~water
    layers = [
        ("mapped", visible, 15, 0.8),
        ("land", land, 11, 0.85),
        ("sand", land & (r > 106) & (r > g*0.97) & (b < r*0.81), 38, 1.1),
        ("wood", land & (g-r > 17) & (g > b*1.30) & (r < 49), 35, 1.2),
        ("ridge", land & (abs(r-g) < 18) & (abs(g-b) < 19) & (r < 151), 20, 0.95),
        ("snow", land & (r > 146) & (b > r+4) & (g > 157), 18, 1.05),
    ]
    colours = dict(mapped="#b5d3d0", land="#cfdbb6", wood="#90b598", sand="#e4c795", ridge="#a8b1a4", snow="#f8f8ee")
    paths = []
    for name, mask, cutoff, tol in layers:
        d = polygons(mask, step, cutoff, tol)
        if d:
            stroke = ' stroke="#6e8d7f" stroke-width="1.1" vector-effect="non-scaling-stroke"' if name=="land" else ""
            paths.append(f'<path id="{name}" fill="{colours[name]}"{stroke} d="{d}"/>')
    w,h = meta["width"],meta["height"]
    svg = f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {w} {h}" fill-rule="evenodd" stroke-linejoin="round"><title>{meta["title"]} · Reader 地面向量重繪</title><desc>輪廓取自 {meta["mapId"]}.dat 的地面渲染圖，未繪步行線。</desc>'+"".join(paths)+"</svg>"
    (OUT / f"terrain-{region}.svg").write_text(svg,encoding="utf-8")
    print(region, len(svg), "characters", len(paths), "layers")


if __name__ == "__main__":
    build("grenia", 3)
    build("londinia", 1)
