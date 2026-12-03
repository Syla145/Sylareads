# Sylareads – Hinweise für Claude

Lernseite für GeoGuessr-Spieler (Schriften, Städte, Regionen, Vorwahlen). React + Vite + TypeScript, Firebase-Sync, GitHub Pages: https://syla145.github.io/Sylareads/. Details stehen in der `README.md`.

## Ablauf bei Änderungen
- Mit dem Nutzer auf Deutsch sprechen.
- Vor jedem Push alles prüfen: `npx tsc --noEmit -p .`, `npx eslint src`, `npx vitest run`, `npx vite build`. Bei größeren Oberflächenänderungen zusätzlich im Browser durchspielen (Desktop und Handygröße), ohne Konsolenfehler.
- Sind alle Prüfungen grün, **direkt auf `main` committen und pushen**. Ein Push auf `main` testet und veröffentlicht die Seite automatisch (`.github/workflows/deploy.yml`). Keine Zip-Dateien und keine Upload-Anleitungen mehr. Danach kurz sagen, was live geht.
- Neue Inhalte, Regeln und Datenquellen in der `README.md` nachtragen.

## Feste Regeln
- Das Repo ist öffentlich. Persönliche Daten des Nutzers (z. B. seine Merksprüche) gehören nie in den Code, sondern in seinen Fortschritt (Import, Notizen).
- Antworten werden exakt geprüft (nach Normalisierung). Tippfehler bleiben Fehler, kein Fuzzy-Matching. Einzige Ausnahme (Wunsch des Nutzers): Ortsnamen im Kurs „Vorwahlen“ – kleine Tippfehler zählen als richtig (mit Hinweis auf die Schreibweise), Staatskürzel und Vorwahlen bleiben exakt (`fuzzyPlace` in `src/domain/areaCodes.ts`).
- Fortschritt nie absenken, wenn Inhalte dazukommen. Neue Lernobjekte öffnen ihre Lektion wieder (siehe Vorwahlen: `areaLessonDone`).

## Kurs „Vorwahlen“
- Daten: `src/content/areacodes/data.ts`, Ort wie auf allareacodes.com („Los Angeles, CA“). Eine neue Overlay-Vorwahl bekommt den Ort ihrer Eltern-Vorwahl.
- Eine neue Overlay-Vorwahl auch in `src/content/areacodes/regions.ts` und `tools/areacode-map/overlays.py` eintragen (Gebiete der Eltern-Vorwahl); die Karte selbst bleibt gleich. Ein Test prüft, dass jede Vorwahl der USA und Kanadas Kartengebiete hat.
- Nur Vorwahlen aufnehmen, die schon in Betrieb sind. Geplant: 273 Quebec (Start 27.02.2027), 565 Savannah, GA (Overlay 912), 761 Louisville, KY (Overlay 502), 851 Nova Scotia/PE Island (Start 27.05.2028). Aufnehmen, sobald sie gestartet sind.
