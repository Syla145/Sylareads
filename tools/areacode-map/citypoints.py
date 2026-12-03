import json, re
from pyproj import Transformer
from shapely.geometry import shape, Point
from shapely.affinity import translate
from shapely.validation import make_valid
m = json.load(open('src/content/areacodes/map.json'))
pr = m['projection']
tr = Transformer.from_crs('EPSG:4326', pr['proj'] + ' +datum=WGS84 +units=m', always_xy=True)
s, x0, y1, pad = pr['scale'], pr['x0'], pr['y1'], pr['pad']
dx, dy = pr['hawaiiShift']
ne = json.load(open('work/cities_ne.json'))['found']
gn = json.load(open('work/cities_gn.json'))
ours = dict(re.findall(r"\['(\d{3})', '((?:[^'\\]|\\.)*)'\]", open('src/content/areacodes/data.ts').read()))
ours = {k: v.replace("\\'", "'") for k, v in ours.items()}
cr = json.load(open('work/code_regions.json'))
simp = {f['properties']['id']: make_valid(shape(f['geometry'])).buffer(0) for f in json.load(open('work/simp.geojson'))['features']}
out = []; bad = []
for place, (lat, lon, pop) in sorted({**ne, **gn}.items()):
    X, Y = tr.transform(lon, lat)
    if place.endswith(', HI'): X, Y = X + dx, Y + dy
    codes = [c for c, p in ours.items() if p == place]
    regs = sorted({r for c in codes for r in cr.get(c, [])})
    inside = any(simp[r].buffer(3000).contains(Point(X, Y)) for r in regs)
    if not inside:
        d = min(simp[r].distance(Point(X, Y)) for r in regs)
        bad.append((place, regs, round(d / 1000, 1)))
    out.append({'place': place, 'x': round((X - x0) * s + pad, 2), 'y': round((y1 - Y) * s + pad, 2), 'pop': pop or 0})
print('outside:', bad)
json.dump(out, open('src/content/areacodes/cities.json', 'w'))
print(len(out))
