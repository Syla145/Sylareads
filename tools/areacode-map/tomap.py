import json, sys
from shapely.geometry import shape
from shapely.ops import unary_union, polylabel
from shapely.affinity import translate
src = sys.argv[1]; dst = sys.argv[2]
d = json.load(open(src))
from shapely.validation import make_valid
feats = [(f['properties'], make_valid(shape(f['geometry'])).buffer(0)) for f in d['features']]
# Hawaii as an inset: move it next to southern California.
hi = [g for p, g in feats if p['state'] == 'HI'][0]
ca = unary_union([g for p, g in feats if p['state'] == 'CA'])
dx = ca.bounds[0] - 250e3 - hi.bounds[2] + 180e3
dy = ca.bounds[1] - 120e3 - hi.bounds[3]
feats = [(p, translate(g, dx, dy) if p['state'] == 'HI' else g) for p, g in feats]
allg = unary_union([g for _, g in feats])
x0, y0, x1, y1 = allg.bounds
W = 2000; pad = 10
s = (W - 2 * pad) / (x1 - x0)
H = round((y1 - y0) * s + 2 * pad)
def pt(x, y): return (round((x - x0) * s + pad, 2), round((y1 - y) * s + pad, 2))
def fmt(v, dec=2): return (('%.' + str(dec) + 'f') % v).rstrip('0').rstrip('.')
def path(g, dec=None):
    if dec is None:
        a, b, c, e = g.bounds
        dec = 1 if (c - a) * s > 30 else 2
    out = []
    for poly in getattr(g, 'geoms', [g]):
        if poly.geom_type != 'Polygon': continue
        for ring in [poly.exterior, *poly.interiors]:
            pts = [pt(x, y) for x, y in ring.coords[:-1]]
            ded = [p for i, p in enumerate(pts) if i == 0 or p != pts[i - 1]]
            if len(ded) < 3: continue
            out.append('M' + 'L'.join(fmt(x, dec) + ' ' + fmt(y, dec) for x, y in ded) + 'Z')
    return ''.join(out)
def label(g):
    big = max(getattr(g, 'geoms', [g]), key=lambda p: p.area)
    c = polylabel(big, tolerance=max(big.length / 400, 50))
    return list(pt(c.x, c.y))
def bbox(g):
    a, b, c, e = g.bounds
    p0 = pt(a, e); p1 = pt(c, b)
    return [p0[0], p0[1], p1[0], p1[1]]
shapes = [{'id': 'acr:' + p['id'], 'group': 'acs:' + p['state'], 'codes': p['codes'].split(), 'd': path(g), 'label': label(g), 'box': bbox(g)} for p, g in sorted(feats, key=lambda x: x[0]['id'])]
states = {}
for p, g in feats: states.setdefault(p['state'], []).append(g)
groups = [{'id': 'acs:' + st, 'd': path(unary_union(gs), 1), 'label': label(unary_union(gs))} for st, gs in sorted(states.items())]
m = {'source': 'Grenzen: area-code-locator (MIT; aus öffentlichen NANP-Daten, HIFLD), an Küsten und Staatsgrenzen auf Natural Earth 1:10m (Public Domain) zugeschnitten; Overlays nach NANPA/Wikipedia, Stand Dez. 2026. Hawaii verschoben.',
     'width': W, 'height': H,
     'projection': {'proj': '+proj=aea +lat_1=25 +lat_2=65 +lat_0=45 +lon_0=-100', 'scale': s, 'x0': x0, 'y1': y1, 'pad': pad, 'hawaiiShift': [dx, dy]},
     'outline': '', 'groups': groups, 'shapes': shapes}
json.dump(m, open(dst, 'w'), separators=(',', ':'), ensure_ascii=False)
import os; print(dst, W, H, os.path.getsize(dst))
