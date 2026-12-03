import json, math
from shapely.geometry import shape, mapping, box
from shapely.ops import unary_union
from shapely.validation import make_valid
from shapely.strtree import STRtree

regions = json.load(open('work/regions.geojson'))['features']
ne = json.load(open('work/ne_10m_admin_1_states_provinces_lakes.geojson'))['features']
GROUP = {'NS': ['CA-NS', 'CA-PE'], 'NT': ['CA-YT', 'CA-NT', 'CA-NU']}
CA = {'AB', 'BC', 'MB', 'NB', 'NL', 'ON', 'QC', 'SK'}
west = box(-180, -90, 0, 90)
land = {}
for f in ne:
    iso = f['properties']['iso_3166_2']
    if f['properties'].get('adm0_a3') in ('USA', 'CAN'):
        land[iso] = make_valid(shape(f['geometry'])).intersection(west)
def land_of(st):
    isos = GROUP.get(st) or [('CA-' if st in CA else 'US-') + st]
    return unary_union([land[i] for i in isos])

by_state = {}
for f in regions:
    by_state.setdefault(f['properties']['state'], []).append(f)

def pieces(g):
    return [p for p in getattr(g, 'geoms', [g]) if p.geom_type == 'Polygon' and not p.is_empty]

out = []
for st, feats in sorted(by_state.items()):
    P = land_of(st)
    geoms = {f['properties']['id']: make_valid(shape(f['geometry'])).intersection(P) for f in feats}
    covered = unary_union(list(geoms.values()))
    leftover = P.difference(covered)
    add = {k: [] for k in geoms}
    ids = list(geoms)
    for piece in pieces(leftover):
        if piece.area < 1e-7: continue
        d = {k: piece.distance(geoms[k]) if not geoms[k].is_empty else 1e9 for k in ids}
        best = min(d.values())
        near = [k for k in ids if d[k] <= best + 0.3]
        if len(near) == 1:
            add[near[0]].append(piece); continue
        # split along a grid and give each cell to the nearest region
        x0, y0, x1, y1 = piece.bounds
        step = 0.08
        for i in range(math.ceil((x1 - x0) / step)):
            for j in range(math.ceil((y1 - y0) / step)):
                cell = box(x0 + i * step, y0 + j * step, x0 + (i + 1) * step, y0 + (j + 1) * step).intersection(piece)
                if cell.is_empty: continue
                k = min(near, key=lambda k: cell.distance(geoms[k]))
                add[k].append(cell)
    for f in feats:
        k = f['properties']['id']
        g = make_valid(unary_union([geoms[k]] + add[k]))
        g = unary_union([p for p in pieces(g)])
        out.append({'type': 'Feature', 'properties': f['properties'], 'geometry': mapping(g)})
    print(st, round(P.area, 2), 'leftover', round(leftover.area, 3), flush=True)
json.dump({'type': 'FeatureCollection', 'features': out}, open('work/filled.geojson', 'w'))
