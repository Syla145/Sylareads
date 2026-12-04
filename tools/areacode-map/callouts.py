# Label placement for small states: callouts in the Atlantic (with a leader line) for the small
# north-eastern states when their label does not fit inside, and a few moved label points so
# neighbouring labels do not collide. Run after tomap.py/tints.py.
import json, sys
p = sys.argv[1] if len(sys.argv) > 1 else 'src/content/areacodes/map.json'
m = json.load(open(p))
by = {g['id'][4:]: g for g in m['groups']}
for i, st in enumerate(['VT', 'NH', 'MA', 'RI', 'CT', 'NJ', 'DE', 'MD', 'DC']):
    by[st]['callout'] = [1800, 1030 + i * 48]
by['NS']['callout'] = [1878, 1050]
for st, xy in {'WV': [1562, 1262], 'VA': [1650, 1275], 'KY': [1470, 1290], 'NB': [1752, 915], 'NS': [1866, 960]}.items():
    by[st]['label'] = xy
json.dump(m, open(p, 'w'), separators=(',', ':'), ensure_ascii=False)
