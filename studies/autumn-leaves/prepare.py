"""Crop the sixteen photographs for the browser: prepare.py PHOTO_DIR

Each one is centre-cropped to fill a 5:4 sheet, as Picasa did in 2008.
"""
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import sys
from PIL import Image, ImageOps

W, H = 1280, 1024
SOURCE = Path(sys.argv[1])
# In colour order. The order matches mix.js.
IDS = '''3000809827 2975948403 2976792794 2975924089 2976765584 2996198050 2989495109 2996191088
3054620868 2975944055 2976771360 2975930447 2995348679 2976754992 2995350191 2996192572'''.split()


def prepare(job):
    index, photo = job
    found = [p for p in SOURCE.iterdir() if photo in p.name]
    # The composite used a different export of 3054620868. Prefer that one.
    path = max(found, key=lambda p: ('as-used' in p.name, p.stat().st_size))
    image = ImageOps.exif_transpose(Image.open(path)).convert('RGB')
    scale = max(W / image.width, H / image.height)
    w, h = min(image.width, W / scale), min(image.height, H / scale)
    x, y = (image.width - w) / 2, (image.height - h) / 2
    out = Path(__file__).parent / 'photos' / f'{index:02}-{photo}.webp'
    image.resize((W, H), Image.LANCZOS, box=(x, y, x + w, y + h)).save(out, quality=82, method=5)
    return f'{out.name} {out.stat().st_size // 1024} KB'


with ThreadPoolExecutor(6) as pool:
    print(*pool.map(prepare, enumerate(IDS)), sep='\n')
