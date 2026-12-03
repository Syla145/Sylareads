import json, sys
from shapely.geometry import shape
from shapely.ops import unary_union
from shapely.validation import make_valid
src = sys.argv[1]; mapfile = sys.argv[2]
feats = [(f['properties']['state'], make_valid(shape(f['geometry'])).buffer(0)) for f in json.load(open(src))['features']]
states = {}
for st, g in feats: states.setdefault(st, []).append(g)
geo = {st: unary_union(gs) for st, gs in states.items()}
ids = sorted(geo)
adj = {s: set() for s in ids}
for i, a in enumerate(ids):
    for b in ids[i + 1:]:
        if geo[a].distance(geo[b]) > 2000: continue
        shared = geo[a].buffer(1500).intersection(geo[b].buffer(1500))
        if shared.area > 2e7:  # more than a corner point
            adj[a].add(b); adj[b].add(a)
# DSATUR colouring
color = {}
while len(color) < len(ids):
    s = max((x for x in ids if x not in color), key=lambda x: (len({color[n] for n in adj[x] if n in color}), len(adj[x])))
    used = {color[n] for n in adj[s] if n in color}
    color[s] = next(c for c in range(10) if c not in used)
print('colours used', max(color.values()) + 1)
bad = [(a, b) for a in ids for b in adj[a] if color[a] == color[b]]
print('conflicts', bad)
m = json.load(open(mapfile))
for g in m['groups']: g['tint'] = color[g['id'][4:]]
json.dump(m, open(mapfile, 'w'), separators=(',', ':'), ensure_ascii=False)
print({k: sorted(v) for k, v in adj.items() if k in ('NY', 'CO', 'ON', 'MI')})
