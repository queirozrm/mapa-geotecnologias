"""Prepare a small, aligned Brazilian satellite/DEM scene from public sources.

Only needed to regenerate the committed assets. The website loads local files.
"""
from urllib.request import urlopen
from urllib.parse import urlencode
from pathlib import Path
from PIL import Image
from io import BytesIO
import math
import json

root = Path(__file__).resolve().parent.parent
latitude, longitude, zoom = -23.19, -44.72, 11
n = 2 ** zoom
x = math.floor((longitude + 180) / 360 * n)
y = math.floor((1 - math.asinh(math.tan(math.radians(latitude))) / math.pi) / 2 * n)
world = 20037508.342789244
tile_width = world * 2 / n
west = -world + x * tile_width
north = world - y * tile_width
south = north - tile_width
crop_top, crop_height = 21, 214
north -= crop_top / 256 * tile_width
south = north - crop_height / 256 * tile_width

dem_url = f'https://s3.amazonaws.com/elevation-tiles-prod/terrarium/{zoom}/{x}/{y}.png'
print('DEM:', dem_url, flush=True)
dem = Image.open(BytesIO(urlopen(dem_url, timeout=30).read())).convert('RGB')
dem = dem.crop((0, crop_top, 256, crop_top + crop_height))
dem.save(root / 'assets/terrain-dem.png', optimize=True)
heights = [r * 256 + g + b / 256 - 32768 for r,g,b in dem.getdata()]

layer = 'Landsat_WELD_CorrectedReflectance_TrueColor_Global_Annual'
params = {
    'SERVICE':'WMS', 'VERSION':'1.1.1', 'REQUEST':'GetMap',
    'LAYERS':layer, 'STYLES':'default', 'SRS':'EPSG:3857',
    'BBOX':f'{west},{south},{west+tile_width},{north}',
    'WIDTH':1280, 'HEIGHT':1070, 'FORMAT':'image/jpeg', 'TIME':'2000-12-01',
}
image_url = 'https://gibs.earthdata.nasa.gov/wms/epsg3857/best/wms.cgi?' + urlencode(params)
print('Requesting aligned Landsat image', flush=True)
response = urlopen(image_url, timeout=60).read()
image = Image.open(BytesIO(response)).convert('RGB')
image.save(root / 'assets/terrain-satellite.webp', format='WEBP', quality=90, method=6)
metadata = {
    'place':'Serra do Mar, região de Paraty, Brasil',
    'crs':'EPSG:3857', 'bounds':[west,south,west+tile_width,north],
    'center':[longitude,latitude], 'tile':{'z':zoom,'x':x,'y':y},
    'demSource':dem_url, 'demEncoding':'Terrarium: R*256 + G + B/256 - 32768 metres',
    'demCredit':'SRTM / USGS, via Mapzen Terrain Tiles / AWS Open Data',
    'landElevationRange':[0, max(heights)],
    'imagerySource':image_url, 'imageryLayer':layer, 'imageryDate':'2000-12-01',
    'imageryCredit':'Landsat / NASA GIBS / USGS',
    'groundWidthMetres':tile_width*math.cos(math.radians(latitude)),
    'verticalExaggeration':2.5,
    'renderingNote':'Oceano e valores negativos apresentados em cota zero; alturas terrestres com exagero vertical de 2,5.',
    'note':'Imagem histórica para demonstração visual; camadas temáticas ilustrativas, sem validade técnica.',
}
(root / 'assets/terrain-sources.json').write_text(json.dumps(metadata,ensure_ascii=False,indent=2),encoding='utf-8')
print('Prepared',image.size,'elevation',metadata['demHeightRange'],flush=True)
