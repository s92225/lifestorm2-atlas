# Grenia (#1600) terrain-fill preview

This is an offline-viewable comparison, not a website asset update or a deployment. It needs Python 3.11+, NumPy, Pillow, curl, tar with 7z support, the existing website's local map images, and the original `LS2Reader_20190629.7z`. From the repository root in PowerShell:

```powershell
python ls2-database/scripts/build_grenia_fill.py --site ls2-database --reader-archive 'path/to/LS2Reader_20190629.7z' --preview work/grenia-preview --cache work/grenia-cache
python ls2-database/tests/verify_grenia_fill.py work/grenia-preview
python -m http.server 8794 --bind 127.0.0.1 --directory work/grenia-preview
```

Open `http://127.0.0.1:8794/` to compare the original, composite and additions. `report.json` records the live manifest digest and map path, the original-image and overlay digests, and the count of verified source cells used for rendering. The overlay changes only original background pixels; counts describe source cells before the final pixel mask. Cells with no verified ground artwork remain unchanged.

The generator does not publish any assets or change site content, travel links or pathfinding. East 1364 / South 187 is a noninteractive comparison marker. Do not commit the preview images, cache or original Reader archive.

After preview approval, `python ls2-database/scripts/compose_grenia_fill.py work/grenia-preview work/grenia-runtime` builds the two lossless runtime images. It refuses a different manifest or overlay, and verifies that no original map artwork would be covered. Include the new files under `ls2-database/assets/world/` in a local release bundle only; keep the original WebPs as the fallback. `grenia-terrain.js` pins the approved inputs. A different base or supplement needs a new review, not a rebuild of these versioned files.
