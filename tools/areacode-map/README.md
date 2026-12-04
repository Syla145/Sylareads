# Karte der Vorwahlgebiete (USA und Kanada)

Erzeugt `src/content/areacodes/map.json` (Gebiete, Staaten/Provinzen) und
`src/content/areacodes/regions.ts` (Vorwahl → Gebiete). Aus dem Repo-Stammordner,
mit Python 3 (shapely, pyarrow) und Node (mapshaper):

```sh
mkdir -p work
pip download area-code-locator --no-deps -d work && unzip -o -j work/area_code_locator-*.whl 'area_code_locator/data/area-codes.parquet' -d work
curl -L -o work/ne_10m_admin_1_states_provinces_lakes.geojson \
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_admin_1_states_provinces_lakes.geojson
python3 tools/areacode-map/regions.py   # Grundgebiete, veraltete Splits ausschneiden, Overlays zuordnen
python3 tools/areacode-map/fill.py      # an Küsten/Grenzen (Natural Earth) zuschneiden, Lücken füllen
npx mapshaper work/filled.geojson -proj '+proj=aea +lat_1=25 +lat_2=65 +lat_0=45 +lon_0=-100 +datum=WGS84 +units=m' -o work/proj_full.geojson
# Inselteile < 150 km² (und < 8 % des Gebiets) entfernen: siehe Kommentar unten
npx mapshaper work/proj_filtered.geojson -each 'A=this.area' \
  -simplify variable interval='Math.max(150, Math.min(6000, Math.sqrt(A)/60))' keep-shapes -o work/simp.geojson precision=10
python3 tools/areacode-map/tomap.py work/simp.geojson src/content/areacodes/map.json
python3 tools/areacode-map/tints.py work/simp.geojson src/content/areacodes/map.json   # Farben: Nachbarstaaten verschieden (4 Farben)
python3 tools/areacode-map/callouts.py   # Kürzel kleiner Nordost-Staaten im Atlantik mit Linie
```

Den Schritt zwischen `proj_full` und `proj_filtered` macht ein kurzes Skript: pro Gebiet
nur Teilflächen ≥ 150 km² oder ≥ 8 % der Gebietsfläche behalten. `regions.ts` entsteht aus
`work/code_regions.json` (Vorwahl → Grundgebiete, Präfix `acr:`).

- **Grenzen:** [area-code-locator](https://pypi.org/project/area-code-locator/) (MIT, siehe
  `LICENSE-area-code-locator.txt`; abgeleitet aus öffentlichen NANP-Daten). Diese Daten
  enthalten nur die ursprünglichen Vorwahlen; einige Polygone sind älter als spätere Splits
  (z. B. 219, 520, 716) – `regions.py` schneidet die neueren Gebiete aus. Kanada ist dort
  sehr grob und Nunavut fehlt; `fill.py` schneidet alles auf die Staaten/Provinzen von
  [Natural Earth](https://www.naturalearthdata.com) 1:10m (gemeinfrei) zu und verteilt
  fehlende Flächen auf das nächstgelegene Gebiet desselben Staats.
- **Overlays:** `overlays.py` (Wikipedia-Liste der NANP-Vorwahlen, Stand Dez. 2026).
  Frühere Splits, die heute ein Overlay-Komplex sind (213/323, 602/480/623, 619/858,
  214/972, 713/281), sind je ein Gebiet. 321 = Brevard County plus Overlay über 407.
- **Neue Overlay-Vorwahl:** nur in `overlays.py` und `regions.ts` eintragen, die Karte
  bleibt gleich.

## Städte (`src/content/areacodes/cities.json`)

Alle Orte des Kurses in den USA und Kanada (≈ 230), als Punkt in Kartenkoordinaten mit
Einwohnerzahl (für die Reihenfolge der Beschriftung):

```sh
curl -L -o work/ne_10m_populated_places.geojson \
  https://raw.githubusercontent.com/nvkelso/natural-earth-vector/master/geojson/ne_10m_populated_places.geojson
python3 tools/areacode-map/cities.py        # Natural Earth (gemeinfrei) nach Name + Staat
# fehlende Orte (≈ 34) aus GeoNames über das npm-Paket cities.json (CC BY 4.0) nach work/cities_gn.json
python3 tools/areacode-map/citypoints.py    # projizieren (wie map.json), prüfen: jeder Punkt liegt in seinem Gebiet
```
