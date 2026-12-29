"""Local urban demonstration. OSM geographic data (ODbL), no contributor metadata."""
import heapq
import json
import math
from pathlib import Path
from urllib.request import Request, urlopen

from shapely.geometry import Polygon, LineString, box

root = Path(__file__).resolve().parents[1]
url = 'https://api.openstreetmap.org/api/0.6/map.json?bbox=-46.660,-23.565,-46.650,-23.557'
cache = root / 'tmp' / 'city0.dat'
if not cache.exists():
    cache.parent.mkdir(exist_ok=True)
    cache.write_bytes(urlopen(Request(url, headers={'User-Agent':'MAPA-Geotecnologias-visualization/1.0'})).read())
raw = json.loads(cache.read_bytes())['elements']
nodes = {w['id']: ((w['lon']+46.660)*102000,(-23.557-w['lat'])*111000) for w in raw if w['type']=='node'}
frame = box(0,0,1020,888)
roads, parks, buildings, graph = [], [], [], {}
types = {'primary':14,'secondary':11,'tertiary':10,'residential':8,'living_street':6,'pedestrian':5,'service':4,'footway':2}

def flat(coords):
    return [round(n) for p in coords for n in p]

for way in raw:
    if way['type'] != 'way':
        continue
    tags = way.get('tags', {})
    ids = way['nodes']
    pts = [nodes[i] for i in ids]
    road = types.get(tags.get('highway'))
    if road:
        lines = LineString(pts).intersection(frame)
        for line in getattr(lines,'geoms',[lines]):
            if not line.is_empty and line.length > 4:
                roads.append([road,flat(line.simplify(.7).coords)])
        if road >= 6 and tags.get('access') != 'private':
            if tags.get('oneway') == '-1':
                ids = ids[::-1]
            for a,b in zip(ids, ids[1:]):
                if any(not (15<x<1005 and 15<y<873) for x,y in [nodes[a],nodes[b]]):
                    continue
                d = math.dist(nodes[a],nodes[b])
                graph.setdefault(a, {})[b] = d
                if tags.get('oneway') not in ['yes','1','-1']:
                    graph.setdefault(b, {})[a] = d
    elif len(pts) > 3 and (tags.get('building') or tags.get('leisure') in ['garden','park'] or tags.get('natural')=='wood'):
        face = Polygon(pts).buffer(0).intersection(frame)
        for poly in getattr(face,'geoms',[face]):
            if poly.area < 30:
                continue
            ring = flat(list(poly.simplify(1).exterior.coords)[:-1])
            if tags.get('building'):
                height = tags.get('height') or 3 * float(tags.get('building:levels', 3))
                buildings.append([max(3,round(float(str(height).split()[0]))),ring])
            else:
                parks.append(ring)

def path(start,end):
    def nearest(point):
        return min(graph,key=lambda i: math.dist(nodes[i],point))
    last = nearest(end)
    q = [(0,nearest(start),[])]
    done = {}
    while q:
        cost, i, route = heapq.heappop(q)
        if i in done:
            continue
        route = route + [nodes[i]]
        done[i] = route
        if i == last:
            return flat(route)
        for neighbour,d in graph.get(i,{}).items():
            heapq.heappush(q,(cost+d,neighbour,route))
    return flat(done[min(done, key=lambda i: math.dist(nodes[i], end))])

def traverse(start,end):
    origins = sorted(graph,key=lambda i: math.dist(nodes[i],start))
    paths = [path(nodes[i],end) for i in origins[:40]]
    return min(paths, key=lambda r: math.dist(r[:2],start)+math.dist(r[-2:],end))

routes = [traverse((95,330),(933,745)), traverse((400,790),(707,148)), traverse((130,120),(884,505))]
assert all(len(r) > 12 for r in routes), [len(r) for r in routes]
print('Buildings, parks, road segments, route vertices',len(buildings),len(parks),len(roads),[len(r)//2 for r in routes])
result = dict(source=url,credit='© OpenStreetMap contributors, ODbL 1.0',roads=sorted(roads),parks=parks,buildings=buildings,routes=routes)
(root/'public'/'paulista.json').write_text(json.dumps(result,separators=(',',':')),encoding='utf-8')
