"""Render the 9 x 9 Mantiqueira relief atlas from numeric elevation samples."""
from concurrent.futures import ThreadPoolExecutor
from io import BytesIO
from pathlib import Path
from urllib.request import urlopen
from time import sleep

import numpy as np
from PIL import Image
from scipy.ndimage import zoom, gaussian_filter

root = Path(__file__).resolve().parents[1]
cache = root / 'tmp' / 'altitudes'
out = root / 'public' / 'mapas'
cache.mkdir(parents=True, exist_ok=True)
out.mkdir(parents=True, exist_ok=True)


def tile(index):
    x, y = 1535 + index % 9, 2305 + index // 9
    file = cache / f'{x}_{y}.png'
    for attempt in range(4):
        try:
            if not file.exists():
                uri = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/12/{x}/{y}.png'
                raw = urlopen(uri, timeout=20).read()
                Image.open(BytesIO(raw)).verify()
                file.write_bytes(raw)
            values = np.array(Image.open(file), dtype=np.float32)
            return values[:, :, 0] * 256 + values[:, :, 1] + values[:, :, 2] / 256 - 32768
        except Exception:
            if attempt == 3:
                raise
            sleep(1 + attempt)


with ThreadPoolExecutor(max_workers=4) as pool:
    raster = list(pool.map(tile, range(81)))
(out/'dem-f3.png').write_bytes((cache/'1537_2310.png').read_bytes())
elev = np.block([raster[i:i+9] for i in range(0, 81, 9)])
print('Elevation extremes', elev.min(), elev.max(), flush=True)
elev = np.pad(gaussian_filter(elev, .66), 4, mode='edge')
palette = np.array([
    [10, 53, 76], [26, 81, 90], [57, 112, 111], [116, 148, 129],
    [175, 184, 146], [216, 210, 165], [235, 211, 155], [207, 154, 109],
    [172, 100, 80], [124, 51, 72], [78, 33, 58]
])
stops = [0, 400, 580, 760, 920, 1100, 1300, 1500, 1750, 2100, 2650]
preview = Image.new('RGB', (9*180, 9*180))


def draw(i):
    x, y = i % 9, i // 9
    patch = elev[y*256:y*256+264, x*256:x*256+264]
    h = zoom(patch, 2.5, order=3, grid_mode=True, mode='nearest')
    dy, dx = np.gradient(h, 14)
    shade = (.78 + .51 * dx + .53 * dy) / np.sqrt(1 + dx*dx + dy*dy)
    ht = .82*h + .18*np.floor(h/100)*100
    rgb = np.stack([np.interp(ht, stops, channel) for channel in palette.T], axis=-1)
    # Half-width in metres for approximately constant stroke widths.
    width = np.maximum(.2, 11*np.hypot(dx, dy))
    contour = np.clip(1.4-abs((h+25)%50-25)/width, 0, 1)
    major = np.clip(1.5-abs((h+100)%200-100)/width, 0, 1)
    light = np.clip(.5+.67*shade, .55, 1.12) - .18*contour - .16*major
    pixels = (rgb * light[..., None]).clip(0,255).astype('uint8')[10:-10,10:-10]
    image = Image.fromarray(pixels)
    name = f'{chr(65+y)}{x+1}'
    image.quantize(112, method=Image.Quantize.FASTOCTREE, dither=Image.Dither.NONE).save(out/f'{name}.png', optimize=True)
    return x,y,image.resize((180,180), Image.Resampling.LANCZOS)


with ThreadPoolExecutor(max_workers=3) as pool:
    for x,y,thumb in pool.map(draw, range(81)):
        preview.paste(thumb, (180*x, 180*y))
preview.save(out/'atlas.webp', quality=87, method=6)
