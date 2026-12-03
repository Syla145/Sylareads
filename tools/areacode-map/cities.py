import json, re, unicodedata
ours = dict(re.findall(r"\['(\d{3})', '((?:[^'\\]|\\.)*)'\]", open('src/content/areacodes/data.ts').read()))
ours = {k: v.replace("\\'", "'") for k, v in ours.items()}
cr = json.load(open('work/code_regions.json'))
places = sorted({p for c, p in ours.items() if c in cr and re.search(r', [A-Z]{2}$', p)})
US_CA = {'AL': 'Alabama', 'AK': 'Alaska', 'AZ': 'Arizona', 'AR': 'Arkansas', 'CA': 'California', 'CO': 'Colorado', 'CT': 'Connecticut', 'DE': 'Delaware', 'FL': 'Florida', 'GA': 'Georgia', 'HI': 'Hawaii', 'ID': 'Idaho', 'IL': 'Illinois', 'IN': 'Indiana', 'IA': 'Iowa', 'KS': 'Kansas', 'KY': 'Kentucky', 'LA': 'Louisiana', 'ME': 'Maine', 'MD': 'Maryland', 'MA': 'Massachusetts', 'MI': 'Michigan', 'MN': 'Minnesota', 'MS': 'Mississippi', 'MO': 'Missouri', 'MT': 'Montana', 'NE': 'Nebraska', 'NV': 'Nevada', 'NH': 'New Hampshire', 'NJ': 'New Jersey', 'NM': 'New Mexico', 'NY': 'New York', 'NC': 'North Carolina', 'ND': 'North Dakota', 'OH': 'Ohio', 'OK': 'Oklahoma', 'OR': 'Oregon', 'PA': 'Pennsylvania', 'RI': 'Rhode Island', 'SC': 'South Carolina', 'SD': 'South Dakota', 'TN': 'Tennessee', 'TX': 'Texas', 'UT': 'Utah', 'VT': 'Vermont', 'VA': 'Virginia', 'WA': 'Washington', 'WV': 'West Virginia', 'WI': 'Wisconsin', 'WY': 'Wyoming', 'AB': 'Alberta', 'BC': 'British Columbia', 'MB': 'Manitoba', 'NB': 'New Brunswick', 'ON': 'Ontario', 'QC': 'Québec', 'SK': 'Saskatchewan'}
def norm(s): return re.sub(r'[^a-z]', '', unicodedata.normalize('NFD', s).encode('ascii', 'ignore').decode().lower().replace('saint', 'st'))
ne = json.load(open('work/ne_10m_populated_places.geojson'))['features']
idx = {}
for f in ne:
    p = f['properties']
    if p.get('ADM0_A3') not in ('USA', 'CAN'): continue
    for nm in {p.get('NAME'), p.get('NAMEASCII'), p.get('NAMEALT')}:
        if nm:
            for part in nm.split('|'):
                idx.setdefault((norm(part), norm(p.get('ADM1NAME') or '')), []).append(p)
found, missing = {}, []
for pl in places:
    city, st = pl.rsplit(', ', 1)
    city = {'Lexington-Fayette': 'Lexington'}.get(city, city)
    hit = idx.get((norm(city), norm(US_CA[st])))
    if hit:
        p = max(hit, key=lambda p: p['POP_MAX'] or 0)
        found[pl] = (p['LATITUDE'], p['LONGITUDE'], p['POP_MAX'])
    else: missing.append(pl)
print(len(found), 'found;', len(missing), 'missing:', missing)
json.dump({'found': found, 'missing': missing}, open('work/cities_ne.json', 'w'), indent=0)
