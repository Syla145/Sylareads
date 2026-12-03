import re, sys, json
sys.path.insert(0, 'tools/areacode-map')
from overlays import OVERLAY, COMPLEXES, SPECIAL
import pyarrow.parquet as pq
from shapely import wkb
from shapely.geometry import box, mapping
from shapely.ops import unary_union
from shapely.validation import make_valid

ours = dict(re.findall(r"\['(\d{3})', '((?:[^'\\]|\\.)*)'\]", open('src/content/areacodes/data.ts').read()))
ours = {k: v.replace("\\'", "'") for k, v in ours.items()}
US_CA = set('AL AK AZ AR CA CO CT DE FL GA HI ID IL IN IA KS KY LA ME MD MA MI MN MS MO MT NE NV NH NJ NM NY NC ND OH OK OR PA RI SC SD TN TX UT VT VA WA WV WI WY AB BC MB NB ON QC SK'.split())
STATE_ONLY = {'Alaska': 'AK', 'Hawaii': 'HI', 'Delaware': 'DE', 'Idaho': 'ID', 'Montana': 'MT', 'New Hampshire': 'NH', 'North Dakota': 'ND', 'South Dakota': 'SD', 'Vermont': 'VT', 'West Virginia': 'WV', 'Wyoming': 'WY', 'Manitoba': 'MB', 'New Brunswick': 'NB', 'Saskatchewan': 'SK', 'District of Columbia': 'DC', 'Newfoundland/Labrador': 'NL', 'Nova Scotia/PE Island': 'NS', 'Northern Canada': 'NT'}
def state(p):
    m = re.search(r', ([A-Z]{2})$', p)
    if m and m.group(1) in US_CA: return m.group(1)
    return STATE_ONLY.get(p)
na = {c for c, p in ours.items() if state(p)}
base = sorted(c for c in na if c not in OVERLAY)

t = pq.read_table('work/area-codes.parquet').to_pydict()
G = {}
for c, g in zip(t['area_code'], t['geometry']):
    g = make_valid(wkb.loads(g))
    G[c] = unary_union([G[c], g]) if c in G else g

west = box(-180, -90, 0, 90)  # drop Aleutian islands beyond 180°
poly = {c: G[c].intersection(west) for c in base}

# 321 = Brevard only; 407 keeps Orlando.
poly['321'] = poly['321'].difference(poly['407'])

# Region id per base code; complexes become one region.
region_of = {c: c for c in base}
for cx in COMPLEXES:
    rid = cx[0]
    merged = unary_union([poly.pop(c) for c in cx])
    poly[rid] = merged
    for c in cx: region_of[c] = rid

# Stale parents: carve smaller regions out of larger ones they overlap.
ids = sorted(poly)
from shapely.strtree import STRtree
fixed = []
changed = True
rounds = 0
while changed and rounds < 3:
    changed = False; rounds += 1
    geoms = [poly[i] for i in ids]
    tree = STRtree(geoms)
    for a_i, a in enumerate(ids):
        for b_i in tree.query(poly[a]):
            b = ids[b_i]
            if b <= a: continue
            inter = poly[a].intersection(poly[b]).area
            if inter <= 1e-9: continue
            small, big = (a, b) if poly[a].area < poly[b].area else (b, a)
            share = inter / poly[small].area
            poly[big] = make_valid(poly[big].difference(poly[small]))
            changed = True
            if share > 0.02: fixed.append((big, small, round(share, 3)))
print('carved (big, small, share of small):', fixed)

# codes per region
codes = {rid: [] for rid in poly}
for c in sorted(na):
    if c in OVERLAY:
        regs = {region_of[b] for b in OVERLAY[c]}
    elif c in SPECIAL:
        regs = {region_of[b] for b in SPECIAL[c]}
    else:
        regs = {region_of[c]}
    for r in regs: codes[r].append(c)

feats = []
for rid, g in sorted(poly.items()):
    if g.is_empty: print('EMPTY', rid); continue
    feats.append({'type': 'Feature', 'properties': {'id': rid, 'state': state(ours[rid]), 'codes': ' '.join(codes[rid])}, 'geometry': mapping(g)})
json.dump({'type': 'FeatureCollection', 'features': feats}, open('work/regions.geojson', 'w'))
json.dump({c: sorted({region_of[b] for b in (OVERLAY.get(c) or SPECIAL.get(c) or [c])}) for c in sorted(na)}, open('work/code_regions.json', 'w'), indent=0)
print('regions', len(feats))
