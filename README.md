# Sylareads

**Learn to read the world.** Ein Lesetrainer für GeoGuessr-Spieler: fremde Schriften lesen, Ortsnamen erkennen, Schilderwörter verstehen.

Stand: **Meilenstein M3 + Orte-Ausbau** – vollständige Engine und vier Kurse: *Russian Cyrillic*, *Greek*, *Thai* und *Bengali* (Bangladesch). Jeder Kurs hat 100 Städte und alle Regionen erster Ebene; jeder Ort hat Koordinaten für die spätere Karte.

## Was drin ist

- 41 Lektionen Russisch: 33 Buchstaben in didaktischer Reihenfolge (Easy Wins → False Friends → neue Formen → komplexe Zeichen), Kleinbuchstaben-Fallen, Ortsnamen-Endungen, Namensbausteine, 4 Begriffslektionen (mit „Добро пожаловать“ von Ortseingangsschildern), 11 Städte- und 13 Regionslektionen (auf der Karte)
- 100 Städte (die größten nach Einwohnerzahl) und alle 83 international anerkannten Föderationssubjekte (ohne Krim und Sewastopol), 51 GeoGuessr-Begriffe mit Abkürzungen, 35 Übungswörter, 56 Kombinationen
- Lernen, Üben, Freies Üben, alle neun Modi (Letters, Combinations, Words, Cities, Regions, GeoGuessr Terms, Weak Items, Mixed, Verwechsler), Smart Practice, Scan-Aufgabe
- Exaktes Answer Matching ohne Fuzzy-Logik: deutscher Name, englischer Name und Transliteration gleichwertig
- Leitner-SRS mit 8 Boxen, Mastery (New / Learning / Familiar / Mastered), Weak Items inklusive Verwechslungspaaren
- XP, Level, Serie (Streak), Erfolge pro Kurs in Bronze/Silber/Gold (siehe unten), Lesbarkeits-Meilenstein („31 / 100 cities readable“)
- Serie mit Schutzschild: Ein Tag zählt ab einer Lektion oder 10 Aufgaben. Für 7 Tage am Stück und für 5 Lerntage in einer Woche gibt es ein Serien-Schild (höchstens 3), das einen verpassten Tag automatisch abfängt (ab dem 16.10.2026). Die Serie wird aus den Tagesdaten berechnet (`src/domain/streak.ts`), deshalb stimmt sie auf allen Geräten überein.
- Wochenmissionen (Montag bis Sonntag, auf allen Geräten gleich): „An 5 Tagen lernen“ (gibt ein Schild) und zwei weitere aus einem Pool (Lektionen, fehlerfreie Lektionen, Aufgaben, Ortsnamen, Lesen auf Zeit, Tagesaufgabe) mit XP. Logik in `src/domain/missions.ts`, Anzeige im Profil (Flamme oben rechts führt dorthin), kurz auf der Kursseite und als „Belohnungen“ auf den Ergebnisseiten.
- 100 Level (XP für Level n: 25 · n · (n − 1), Level 100 bei 247 500 XP). Jedes Level schaltet ein Emoji frei, Level 1 und jedes 5. einen Titel, jedes 10. einen Rahmen. Seite „Level & Belohnungen“ (`#/level`, aus dem Profil): Übersicht aller 100 Level, Auswahl von Emoji, Titel und Rahmen für die „Wer ist da“-Karte (ohne Auswahl immer das neueste). Inhalte in `src/domain/rewards.ts`, Rahmen-Aussehen in `src/features/level/frames.css`.
- Reisepass (`#/pass`): Stempel für alles, was du sicher liest (Stufe 3 oder höher). Pro Land eine Seite mit einem Stempel je Division, Föderationskreis, Landesteil bzw. Region (Griechenland: Regionen mit ihren Städten) und einem Punkt je Distrikt/Provinz/Region/Stadt; dazu die Seite „Schriften“ mit Alphabet-Stempeln der Kurse und einem Stempel je Schrift aus „Schriften erkennen“. Neue Stempel werden beim nächsten Öffnen einmal „aufgedrückt“. Logik in `src/domain/passport.ts` (getestet); erreichbar über die Seitenleiste, die Kursseite, das Profil (Sammlungen) und die Ergebnisseite einer Lektion.
- DE/EN-Oberfläche, dunkles Design (Signalgelb, Karten im grünen Schilder-Look, Schriften Geist und Bricolage Grotesque), Desktop und Mobile, komplett per Tastatur bedienbar
- Navigation: auf dem Handy eine Tab-Leiste unten (Start, Lernen, Üben, Karte, Profil; bei Kursen ohne Karte Zeichen), ab 1024 px eine Seitenleiste links mit denselben Bereichen, dem Reisepass, allen Kursen und unten den Einstellungen. Die Seitenleiste scrollt nie: Auf niedrigen Bildschirmen rückt sie enger zusammen, im Notfall scrollt nur die Kursliste. Lernpfad/Zeichen und Üben/Tempo wechselt man über die Umschalter oben auf der Seite. In Lektionen und Übungen ist die Navigation ausgeblendet.
- Profil (`#/profile`): oben Emoji im Rahmen, Name, Titel und Level-Leiste, daneben das Zahnrad zu den Einstellungen; darunter „Diese Woche“ (Serie, Schilde, Wochenmissionen) und „Sammlungen“ (Reisepass, Erfolge, Level & Belohnungen). Einstellungen (`#/settings`, am PC auch unten in der Seitenleiste): Sprache, App, Konto, Daten und getrennt „Zurücksetzen und löschen“.
- Lernpfad als Weg: eine Station pro Lektion auf einer gewundenen Straße (fertig = gelb mit Haken, empfohlen = groß und hell, nichts gesperrt). Fertige Abschnitte klappen zu einem grünen Meilenstein-Schild zusammen. Geometrie in `src/features/learn/wayLayout.ts` (getestet).
- Rückmeldung nach jeder Antwort als Fenster, das von unten hochfährt (grün = richtig, rot = falsch, neutral = zweiter Versuch). Es sitzt über der Handy-Tastatur (`useSheetSpace`) und lässt Platz, damit die Aufgabe darüber lesbar bleibt.
- Fortschritt in localStorage, Export/Import als `sylareads-progress.json`
- Tagesaufgabe (Daily Challenge) und Duell (`#/<kurs>/daily`, `#/<kurs>/duel`): 10 Ortsnamen, Lesung eintippen, mehr Richtige gewinnt, bei Gleichstand die kürzere Zeit (siehe unten)
- „Wer ist da“ (`#/players`, Leiste auf der Startseite nur für Angemeldete): angemeldete Spieler, die zugestimmt haben, mit aktuellem Kurs, Fortschritt, Streak und Level; auf der Startseite als kurze Leiste (siehe „Online-Speicherung“)

### Greek

- 27 Lektionen: 24 Buchstaben (Easy Wins → False Friends wie Η, Ρ, Ν, Β → neue Formen), zwei Lektionen Buchstabenpaare (αι ει οι ου, αυ ευ μπ ντ γκ γγ), Klein- und Großschrift ohne Akzente, Namensbausteine (Άγιος, Νέα, Άνω, Κάτω), 4 Begriffslektionen, 11 Städte- und 3 Regionslektionen
- 100 Städte (die größten eigenständigen Orte; Vororte von Athen und Thessaloniki zählen zur Stadt, Piräus ausgenommen), alle 13 Regionen, 14 Inseln, 38 Schilderbegriffe
- Transliteration nach ELOT 743 wie auf griechischen Wegweisern (Athina, Irakleio); die gängige gesprochene Form gilt ebenfalls (Iraklio, Pireas). Buchstabenpaare sind eigene Leseeinheiten: ευ ist ev/ef, nie „eu“.

### Thai

- 43 Lektionen: 42 Konsonanten, 15 Vokalzeichen und 5 Sonderzeichen (Tonzeichen, Karan, Mai Taikhu, Mai Yamok, Paiyannoi) in 11 Buchstabenlektionen, 4 Regellektionen (Silbenende, zusammengesetzte Vokale, unsichtbare Vokale, Sonderfälle in Namen: Bindesilbe ราชบุรี = Ratchaburi, stummer Endkonsonant เพชร = phet, ทร = s), Ziffern ๐–๙, Namensbausteine, 4 Begriffslektionen, 11 Städte- und 11 Provinzlektionen (auf der Karte)
- 100 Städte (alle 77 Provinzhauptstädte plus die 23 größten weiteren Städte wie Hat Yai, Pattaya, Ko Samui), alle 77 Provinzen (inkl. Bangkok), 36 Schilderbegriffe, 52 Übungswörter
- Thai wird in Silben gelesen, nicht Buchstabe für Buchstabe. Deshalb gibt es keine regelbasierte Transliteration: Jedes Wort hat eine Liste erlaubter Lesungen nach RTGS (der Umschrift auf thailändischen Schildern), dazu verbreitete Varianten (Phuket, Chiang Mai, Ayutthaya). Tonhöhen werden nicht abgefragt – sie helfen beim Lesen von Schildern nicht.
- Vokalzeichen erscheinen mit Platzhalterkreis (◌า), damit sichtbar ist, wo sie am Konsonanten sitzen.

### Bengali

- 42 Lektionen: 36 Konsonanten, 11 unabhängige Vokale, 10 Vokalzeichen und 4 Sonderzeichen in 11 Buchstabenlektionen, Phala und Reph, 2 Lektionen Ligaturen (ট্ট ল্ল ক্স ঞ্জ ঙ্গ ক্ষ ষ্ট হ্ম ন্ধ ঞ্চ স্ট স্ক), Ortsnamen-Endungen (-পুর, -গঞ্জ, -বাজার, -হাট, -গ্রাম, -খালী), dann 1 Divisionslektion, 10 Distriktlektionen, die seltenen Vokale am Wortanfang (ঈ ঊ ঋ ঐ ঔ, nur für eine Stadt nötig), 11 Städtelektionen und zuletzt 4 Begriffslektionen und die Ziffern ০–৯ (৪ = 4 und ৭ = 7 sehen aus wie 8 und 9). Reihenfolge: erst alle Zeichen, die Divisionen und Distrikte brauchen, dann Division → Distrikt → Stadt, die Begriffe (Straße, Brücke, Moschee …) am Ende; ein Test prüft, dass jede Ortslektion nur vorher gelernte Zeichen braucht. Schreibweise: Der eingebaute Vokal wird wie in den offiziellen Namen als a gelernt (রংপুর = Rangpur, -গঞ্জ = -ganj; gesprochen eher o). Beim Tippen von Namen und Wörtern gelten o und a als gleich (`looseVowels` im Kurs, nicht bei einzelnen Zeichen)
- 100 Städte (alle 64 Distrikthauptstädte plus 36 große Orte wie Savar, Sreemangal, Teknaf, Benapole), alle 8 Divisionen und alle 64 Distrikte, 32 Schilderbegriffe (viele englische Lehnwörter wie রোড, স্টেশন, কলেজ)
- Englische Namen nach der offiziellen Schreibweise von 2018 (Chattogram, Cumilla, Barishal, Jashore, Bogura); die älteren Formen (Chittagong, Comilla, Barisal, Jessore, Bogra) gelten ebenfalls. Ligaturen sind eigene Leseeinheiten, weil man sie als Ganzes erkennt.

### Karten (Bengali, Griechisch, Russian Cyrillic, Thai)

Alle vier Sprachkurse haben eine klickbare Karte mit allen Gebieten der ersten Verwaltungsebene:

| Kurs | Gebiete | Gruppiert nach | Lektionen |
|------|---------|----------------|-----------|
| Bengali | 64 Distrikte | 8 Divisionen | 10 |
| Griechisch | 13 Regionen (Mount Athos gehört hier zu Zentralmakedonien) | 7 dezentrale Verwaltungen | 3 (dazu 2 Insellektionen ohne Karte) |
| Russian Cyrillic | 83 Föderationssubjekte (ohne Krim und Sewastopol) | 8 Föderationskreise | 13 |
| Thai | 77 Provinzen | 6 Landesteile | 11 |

- Die Lektionen sind geografisch geordnet, damit Nachbarn zusammen gelernt werden (z. B. „Moskau & Goldener Ring“, „Isan: am Mekong“).
- Aufgaben: **Wo liegt …?** (Namen in Originalschrift lesen, Gebiet anklicken), **Welche/r … ist markiert?** (markierte Fläche, Auswahl aus vier Nachbarn in Originalschrift) und das Tippen des Namens.
- Tab **Karte** zum Erkunden mit Zoom (Mausrad, Ziehen, zwei Finger, +/−) und Beschriftung in Originalschrift, Latein oder aus. In Kartenaufgaben ist die Beschriftung standardmäßig aus; das gesuchte Gebiet ist nie beschriftet.
- Zielkarte auf der Übersicht („Ziel: alle 64 Distrikte“ usw.) und „… üben“ startet eine Übung nur mit Kartengebieten (`?layer=map`).
- Grenzen: [geoBoundaries](https://www.geoboundaries.org) gbOpen ADM1/ADM2 (CC BY 4.0), vereinfacht und vorprojiziert in `src/content/<kurs>/map.json` (je ≈ 100 KB, wird nur mit dem jeweiligen Kurs geladen). Griechenland: [Natural Earth](https://www.naturalearthdata.com) admin-1 (gemeinfrei), ≈ 45 KB. Russland nutzt eine flächentreue Kegelprojektion (Albers), Thailand, Bangladesch und Griechenland eine einfache Zylinderprojektion. Jede der 100 Städte jedes Kurses liegt geprüft innerhalb ihres Gebiets (Griechenland: einige Küstenorte liegen wegen der gröberen Küstenlinie knapp außerhalb).

### Kurs „Schriften erkennen“ (`#/scripts`)

Ein Blick aufs Schild verrät oft schon das Land. Der Kurs zeigt Ortsnamen in 31 Schriften und Schrift-Varianten und 19 Gruppen lateinischer Sonderzeichen (50 Einträge); die Antwort ist immer der Ort (Land oder Region), der Name der Schrift steht als Info dabei. Nur Länder mit Street View in GeoGuessr.

| Lektion | Schriften |
|---------|-----------|
| 1 Erster Blick | Kyrillisch, Griechisch, Arabisch, Hebräisch, Thai, Devanagari |
| 2 Ostasien | Japanisch, Chinesisch (Langzeichen: Taiwan, Hongkong, Macau), Koreanisch |
| 3 Südostasien | Laotisch, Khmer (+ Thai) |
| 4 Nordindien, Bangladesch, Bhutan | Bengalisch, Assamesisch (ৰ ৱ), Gurmukhi, Gujarati, Odia, Tibetisch (+ Devanagari) |
| 5 Südindien und Sri Lanka | Tamil, Telugu, Kannada, Malayalam, Singhalesisch |
| 6 Kyrillisch I | Russisch, Ukrainisch, Bulgarisch |
| 7 Kyrillisch II | Serbisch, Mazedonisch, Kasachisch, Kirgisisch (ң ohne қ ғ ә ұ), Mongolisch (+ Russisch, Bulgarisch) |
| 8 Georgien | Georgisch (+ Griechisch, Kyrillisch, Singhalesisch) – Street View seit Juni 2026 |
| 9 Lateinisch I: Mitteleuropa | Ungarisch (ő ű), Polnisch (ł ś ź ń, ż auch in Malta), Tschechisch (ř ě ů), Slowakisch (ľ ĺ ŕ ô) |
| 10 Lateinisch II: Südosteuropa | Rumänisch (ș ț ă), Türkisch (ı İ ğ ş), Kroatisch/Bosnisch (đ ć), Albanisch (ë) (+ Tschechisch) |
| 11 Lateinisch III: Baltikum | Litauisch (ė ų į), Lettisch (ā ē ī ķ ļ ņ ģ), Estnisch (õ) (+ Polnisch) |
| 12 Lateinisch IV: Norden | Norwegisch/Dänisch (æ ø), Schwedisch (å mit ä/ö), Finnisch (nur ä ö), Isländisch (þ, ð ohne ø), Färöisch (ð mit ø) (+ Estnisch) |
| 13 Lateinisch V: Südwesten und Malta | Portugiesisch (ã), Spanisch (ñ), Maltesisch (ħ ġ ċ) (+ Rumänisch, Polnisch) |

- Jede Schrift hat zwei, drei Erkennungszeichen mit Beispielzeichen und echte Ortsnamen von Schildern. Bei den Kyrillisch-Varianten enthält jedes Beispiel sein Erkennungszeichen (ы/э, ї/є/ґ, ъ, ђ/ћ/џ, ѓ/ќ/ѕ, қ/ғ/ә/ұ/һ, ң ohne kasachische Zeichen, doppelte Vokale); ein Test prüft das. Genauso bei den lateinischen Sonderzeichen: jedes Beispiel enthält sein Zeichen und passt zu keinem anderen Land (Schweden = å zusammen mit ä/ö, Finnland = nur ä/ö). Kroatisch (lateinisch) und Serbisch (kyrillisch) werden nie gemeinsam als Antworten gezeigt, weil sich die Orte überschneiden; dasselbe gilt für Tamil und Singhalesisch (Sri Lanka schreibt beides auf dieselben Schilder). Kirgisisch und Kasachisch teilen ң und ө: Kasachische Namen haben fast immer auch қ, ғ, ә oder ұ, kirgisische nie – eine Faustregel, kein Gesetz.
- Aufgaben: **Wo bist du?** (ein Ortsname, vier Orte zur Wahl) und **Welcher Name steht in …?** (drei Namen, einer ist gesucht). Falsche Optionen kommen bevorzugt aus der Verwechslungsgruppe derselben Familie. Nach einem Fehler zeigt das Feedback das Erkennungszeichen; die Schrift kommt einmal wieder.
- Fortschritt im normalen Speicher unter dem Kurs `scripts` (SRS, XP, Streak, Fehler-Review, Online-Speicherung). Seite mit allen Schriften zum Nachschlagen, Erfolge „Schriftkenner“ (10/25/alle Schriften), „Kyrillisch-Detektiv“, „Häkchen-Kenner“ (alle lateinischen Sonderzeichen) und „Indien-Kenner“.
- Schriftarten: Noto (SIL OFL 1.1). `tools/script-fonts.mjs` kopiert nur die nötigen Teilmengen nach `src/features/scripts/fonts/`; Chinesisch, Japanisch, Koreanisch und Tibetisch werden mit `tools/subset-font.py` (fontTools) auf genau die Zeichen des Kurses zugeschnitten und zu einer Datei je Schrift zusammengefasst (zusammen ≈ 440 KB statt 1,7 MB). Nach Änderungen an `src/content/scripts/data.ts` neu ausführen (`pip install fonttools brotli`) – ein Test meldet fehlende Zeichen. Der Kurs wird erst beim Öffnen geladen.

### Kurs „Vorwahlen“ (`#/areacodes`)

Alle 454 geografischen Vorwahlen der USA, Kanadas, der Karibik und der US-Überseegebiete, die in Betrieb sind (ohne Toll-Free und N11; neu 2026: 465 New York und 471 Nord-Mississippi; geplante wie 273, 565, 761 und 851 kommen erst mit ihrem Start dazu), je Vorwahl mit dem Hauptort wie auf allareacodes.com („Los Angeles, CA“, „Nova Scotia/PE Island“). Daten in `src/content/areacodes/data.ts`, Logik ohne Oberfläche in `src/domain/areaCodes.ts` (getestet), Seiten in `src/features/areacodes/`.

- 47 Lektionen zu je etwa 10 Vorwahlen in Zahlenreihenfolge, nie über eine Hundertergrenze hinweg (jeder Hunderter ist gleichmäßig aufgeteilt; Ids wie `ac-4-2`). Eine Lektion gilt als erledigt, sobald alle ihre Vorwahlen gelernt sind (Stufe ≥ 1, auch durch Einstufung oder Import): Kommt eine neue Vorwahl dazu, wird ihre Lektion wieder vorgeschlagen, und nur die neue bekommt eine Lernkarte. Jede neue Vorwahl bekommt eine Lernkarte: Vorwahl mit den Buchstaben unter den Ziffern (0 = O, 1 = A, 2 = B, 3 = C, 4 = D, 5 = E, 6 = S, 7 = G, 8 = H, 9 = N), Ort, alle Vorwahlen desselben Orts und das Feld für den eigenen **Merkspruch**.
- Aufgaben in beide Richtungen, immer getippt: **Vorwahl → Ort** und **Ort → Vorwahl**. Bei Orten mit mehreren Vorwahlen (Overlays) zählt jede; die Frage zeigt „eine von n Vorwahlen“, und die Antwort zählt für die getippte Vorwahl (sofern schon kennengelernt), nicht für die gefragte. Beim Ort darf der Staat fehlen, wenn es den Ortsnamen nur einmal gibt; bei Portland, Springfield usw. fragt die App nach dem Staat, statt einen Fehler zu zählen. Der Staat darf auch ausgeschrieben sein („Los Angeles, California“). Ausnahme von den Antwortregeln unten: Kleine Tippfehler im Ortsnamen zählen als richtig, die Auflösung zeigt die Schreibweise (ein Fehler ab 4 Buchstaben, zwei ab 9; vertauschte Nachbarn = ein Fehler). Staatskürzel müssen exakt stimmen (MI ≠ MS), ausgeschriebene Staaten dürfen einen Tippfehler haben, wenn kein anderer Staat so nah ist. Liegt ein anderer Ort des Kurses genauso nah, zählt es nicht (Columbia ≠ Columbus).
- Der Merkspruch erscheint nie in der Frage, nur auf der Lernkarte und nach der Auflösung (richtig oder falsch), dort auch zum Ändern.
- **Merksprüche sind persönlich.** Sie stehen nicht im Code, sondern in den Notizen des Spielers (`notes` im Kurs `areacodes`, synchronisiert wie alle Eselsbrücken). Andere Spieler beginnen leer.
- **Import** auf der Kursseite: Tabelle „Vorwahl;Merkspruch;bekannt“ als CSV-Datei (Semikolon, Tab oder Komma; Excel-CSV mit Anführungszeichen geht) oder kopierte Zellen. Vorschau vor dem Import. Leere Zellen lassen vorhandene Merksprüche stehen. Mit „x“ in der dritten Spalte gilt eine Vorwahl als bekannt: Stufe „Vertraut“ (Box 3) und sofort fällig. Lektionen, deren Vorwahlen danach alle bekannt sind, gelten als eingestuft. Nichts wird abgesenkt. „Meine Merksprüche als Datei sichern“ schreibt dieselbe Tabelle zurück.
- „Wiederholen“ nimmt die fälligen Vorwahlen. „Üben“ wahlweise nur mit gelernten oder mit allen Vorwahlen; noch nicht gelernte bleiben dabei ungelernt (ihre Lernkarte kommt in der Lektion). Rundengröße 20, 50 oder alle. Beide Einstellungen merkt sich der Browser.
- „Am häufigsten falsch“: die bis zu 12 Vorwahlen mit den meisten falschen ersten Antworten pro Runde, mit „Diese üben“.
- Lernpfad in Blöcken nach Hunderten (200–299 …); fertige Blöcke klappen zu einem Meilenstein zusammen.
- Kursseite, von oben: Fortschritt mit „Wiederholen“ und „Weiterlernen“, darunter die Übungs-Einstellungen in einer Zeile („Anpassen“ klappt sie auf); „Am häufigsten falsch“ (nur mit Einträgen); drei Reiter **Lernpfad** (fertige Hunderter als Meilenstein, nur der Hunderter mit der nächsten Lektion offen, die übrigen zugeklappt) · **Karte** · **Alle Vorwahlen** (Suche über alles, sonst ein Hunderter auf einmal; ✎ = mit Merkspruch); ganz unten zugeklappt **Merksprüche** (Zifferntabelle, Import, Sichern). Reiter und Einstellungen merkt sich der Browser. Am Handy zeigt die Karte die Städte erst beim Reinzoomen. Erfolg „Vorwahlkenner“ (50 / 200 / alle auf „Sicher“).
- **Karte (USA und Kanada):** 255 Vorwahlgebiete. Overlays liegen auf den Gebieten ihrer ursprünglichen Vorwahlen (917 = 212 + 718). Neue Aufgaben: „Wo liegt diese Vorwahl?“ (Gebiet anklicken, jedes Gebiet der Vorwahl zählt; ein anderes Gebiet im richtigen Staat gibt einen Hinweis und einen neuen Versuch statt eines Fehlers) und „Welche Vorwahl hat das markierte Gebiet?“ (jede Vorwahl, die das ganze Gebiet bedient, zählt; eine andere als die gefragte wird ihr angerechnet; eine Vorwahl desselben Staats oder eine, die nur einen Teil abdeckt, gibt einen Hinweis). Lektionen fragen „Wo liegt …?“ für jede Vorwahl der USA und Kanadas; beim Üben wählt man „Gemischt“, „Tippen“ oder „Karte“ (die Karibik hat keine Karte) und das Land: alle, nur USA oder nur Kanada (gilt auch für „Wiederholen“). Die **Richtung** (Beide / Vorwahl → Ort / Ort → Vorwahl) gilt für Üben, Wiederholen und Lektionen; auf der Karte heißt „Vorwahl → Ort“ Gebiet anklicken, „Ort → Vorwahl“ Vorwahl zum markierten Gebiet tippen. Mausrad über der Karte zoomt nur die Karte, die Seite scrollt nicht mit. Lernkarten zeigen das Gebiet auf einer kleinen Karte; auf der Kursseite gibt es die ganze Karte zum Erkunden (Gebiet antippen → seine Vorwahlen). Zoom bis 80-fach, damit auch Manhattan anklickbar ist.
- Farben: benachbarte Staaten/Provinzen haben nie dieselbe Farbe (4 Farben, berechnet in `tools/areacode-map/tints.py`); die Farben unterscheiden sich auch in der Helligkeit und auf der Blau-Orange-Achse, damit sie bei Rot-Grün-Sehschwäche unterscheidbar bleiben.
- Karten-Ebenen (einzeln schaltbar, im Browser gemerkt): **Vorwahlen** (nur zum Erkunden), **Staaten** (Kürzel CA, ON …; NS/PE, Nordkanada; kleine Nordost-Staaten und NS/PE stehen, wenn sie nicht hineinpassen, mit Linie im Atlantik – `tools/areacode-map/callouts.py`) und **Städte** (alle ≈ 230 Kurs-Orte der USA und Kanadas als Punkt, große zuerst beschriftet). Erkunden: alle an; Aufgaben: Staaten an, Städte aus; Lernkarten: Staaten und Städte. Jede Karte hat einen Vollbild-Knopf ⛶ (echtes Vollbild, wo der Browser es erlaubt, sonst eine Ebene über der Seite; Esc oder ✕ schließt nur die Karte). In „Wo liegt …?“ beantwortet ein Klick im Vollbild die Aufgabe und schließt es.
- Städte: `src/content/areacodes/cities.json` (≈ 14 KB, wird mit der Karte geladen). Koordinaten aus [Natural Earth](https://www.naturalearthdata.com) populated places (gemeinfrei), 34 kleinere Orte aus [GeoNames](https://www.geonames.org) (CC BY 4.0); ein Test prüft, dass jeder Ort im Gebiet seiner Vorwahl liegt.
- Kartendaten: `src/content/areacodes/map.json` (≈ 680 KB, gezippt ≈ 240 KB, wird erst mit der Karte geladen) und `regions.ts` (Vorwahl → Gebiete). Grenzen aus [area-code-locator](https://pypi.org/project/area-code-locator/) (MIT, aus öffentlichen NANP-Daten), an Küsten und Grenzen auf [Natural Earth](https://www.naturalearthdata.com) 1:10m zugeschnitten, flächentreue Kegelprojektion, Hawaii verschoben. Aufbau und Neuerzeugung: `tools/areacode-map/README.md`.

### Schildansicht

Ortsnamen erscheinen in Übungen, Tempo-Runden, im Fehler-Review und im Kurs „Schriften erkennen“ auf nachgezeichneten Schildern im Stil des Landes (CSS, keine Fotos oder Originalgrafiken). Umschalter **Aus / Gemischt / Immer** unter „Üben“, „Tempo“ und im Schriften-Kurs (pro Gerät, Standard „Gemischt“ = etwa jede zweite Aufgabe). In Lektionen kommen Schilder erst bei der Wiederholung, nicht beim ersten Kennenlernen; die Einstufung bleibt schlicht.

| Land | Schilder |
|------|----------|
| Russland | blauer Wegweiser (Landstraße), grüner Wegweiser (Autobahn), weißes Ortsschild mit schwarzem Rand, Ortsende mit roter Schräglinie |
| Griechenland | blaues Pfeilschild, Griechisch gelb, Latein weiß; Ortsschild weiß mit blauen Streifen |
| Thailand | grüner Highway-Wegweiser (Thai oben, Latein darunter); weißer Kilometerstein mit Pyramidendach, Provinzname auf der Seite |
| Bangladesch | Ladenschild: Ladenname, Angebot, „প্রোঃ …“, Adresse „Straße, Upazila, **Distrikt**“, Handynummer (Platzhalter). Aufgabe „In welchem Distrikt ist dieser Laden?“, auch auf der Karte |

- Die Lateinzeile zweisprachiger Schilder bleibt bis zur Antwort verdeckt.
- Nur belegte Schildtypen; Wegweiser und Kilometerpfosten in Bangladesch fehlen bewusst (keine sichere Quelle), ebenso eine Farbcodierung der Thai-Kilometersteine. Das thailändische Staatswappen auf den Steinen wird nicht gezeichnet.
- Upazilas je Distrikt aus [nuhil/bangladesh-geocode](https://github.com/nuhil/bangladesh-geocode) (MIT) in `src/content/bn/upazilas.ts`. Logik in `src/domain/signs.ts`, Zeichnung in `src/features/signs/` (Galerie aller Schilder unter `#/schilder`).

### Fehler-Review („Heute falsch“)

**Stufen** eines Elements nach seiner Lernbox: Neu → Anfänger (Box 1–2) → Vertraut (3–4) → Sicher (5–6) → Meister (7). „Kennengelernt“ zählt alles ab Box 1 und sinkt nie; „vertraut“ (Städte, Kartengebiete, Schriften) heißt ab Box 3. Der Abschluss einer Lektion zeigt „x von y auf Anhieb richtig“ (erster Versuch je Element), „Fortschritt verbessert“ nur für vorher bekannte Elemente und getrennt „Noch unsicher“ für alles, was am Ende noch falsch war. Auswahlaufgaben haben vier Antworten; ein richtiger zweiter Versuch wird neutral gezeigt, nicht als Erfolg.

Auf der Übersicht fasst „Deine Problemstellen“ beides zusammen: „Heute falsch“ (Fehler-Review) und „Oft schwer“ (Schwachstellen), dazu „Verwechsler üben“. Nur die Empfehlung ist ein orangefarbener Knopf. Unter „Üben“ steht eine Liste aller Elemente, die heute falsch beantwortet wurden (am Morgen die von gestern, bis heute etwas falsch läuft). Pro Element: Originalschrift, Name, wie oft falsch und ob es inzwischen wieder richtig war. „Genau diese üben“ startet eine Übung mit genau diesen Elementen, „Nur die … offenen“ lässt die schon wieder richtigen weg.

- Fehler zählen aus Lektionen, Übungen und Tempo-Runden. Antworten der Einstufung („kann ich noch nicht“) und abgelaufene Tempo-Zeit (zu langsam, nicht falsch) zählen nicht.
- Gespeichert pro Kurs und Tag für eine Woche (`mistakes`), auch bei der Online-Speicherung zusammengeführt. Logik in `src/domain/mistakes.ts`, Karte in `src/features/mistakes/`.

### Einstufung („Kann ich schon“)

Wer eine Schrift schon lesen kann, übernimmt sein Vorwissen, statt alle Lektionen durchzuklicken. Beim ersten Öffnen eines Kurses fragt die Übersicht „Kennst du diese Schrift schon?“, auf der Lernen-Seite hat jeder Abschnitt einen Knopf „Kann ich schon“.

| Weg | Ablauf | Ergebnis |
|-----|--------|----------|
| Wiederholung | Jedes Element des Abschnitts einmal (getippt, Kartengebiete per Klick) | Gewusstes zählt als „Lernend“ (Box 2) |
| Test | 20 Aufgaben, etwa drei Viertel schwierige (False Friends, Verwechslungspaare, Ligaturen, weniger bekannte Orte) | Ab 18 / 20 gilt alles als „Vertraut“ (Box 3), Fehler kommen bald zur Wiederholung; darunter zählt nur Gewusstes |

- Abschnitte mit höchstens 20 Elementen haben nur einen Weg („Alles einmal prüfen“), weil der Test dort ohnehin alles abfragt.
- Die Einstufung hebt Fortschritt nur an. Lektionen, deren Elemente danach alle gewusst sind, gelten als „eingestuft“; gespielte Lektionen behalten ihr Ergebnis, und eine später gespielte Lektion ersetzt den Vermerk (auch geräteübergreifend). Erfolge für Lektionen gibt es nur für gespielte.
- Logik ohne React in `src/domain/placement.ts`, Seiten in `src/features/placement/`.

### Lesen auf Zeit (Tab „Tempo“)

Trainiert, Namen so schnell zu lesen wie in einer GeoGuessr-Runde. Mitmachen nur Dinge, die man schon gelernt hat (mindestens 4).

| Modus | Ablauf |
|-------|--------|
| Zeit pro Aufgabe | 20 Aufgaben, Zeit einstellbar von 1 bis 15 Sekunden; läuft sie ab, zählt die Aufgabe als nicht gewusst |
| Blitzrunde | 60 Sekunden, so viele richtige Antworten wie möglich; Bestwert pro Inhalt |
| Aufblitzen | Der Name ist nur 0,5 bis 2 Sekunden zu sehen, danach erscheinen die Antworten |

- Inhalte: **Buchstaben** (Zeichen → Lesung), **Ortsnamen** (Originalschrift → einer von vier ähnlich aussehenden Orten) und **Auf der Karte** (Name lesen, Gebiet antippen).
- Das Tempo zählt nur hier: Tempo-Runden ändern die Lernboxen nicht, langsames Lesen beim Lernen und Üben wird nie bestraft. Gespeichert werden eine geglättete Lesezeit pro Element, der Tagesdurchschnitt pro Inhalt (Verlauf auf der Tempo-Seite) und die Bestwerte. Langsame Namen kommen in den Tempo-Runden öfter dran; „Diese mit Zeit üben“ trainiert gezielt die langsamsten oder die falschen.
- Logik ohne React in `src/domain/tempo.ts` (Auswahl, Aufgaben, Ablauf, Lesezeiten, Zusammenführen bei der Online-Speicherung), Seiten in `src/features/tempo/`.

### Koordinaten und Quellen

Jeder Ort hat einen Kartenpunkt (`coords`, Breite/Länge) in `src/content/<kurs>/coords.ts`. Die Datei ist generiert: Städte stammen aus [GeoNames](https://www.geonames.org) (CC BY 4.0), Regionen sind die Label-Punkte aus [Natural Earth](https://www.naturalearthdata.com) (gemeinfrei). Jede Stadt wurde gegen das Polygon ihrer Region geprüft; einige kleinere Orte in Bangladesch und die griechischen Inseln sind von Hand gesetzt. Die Polygone aus Natural Earth sind die Grundlage für die geplante Karte.

## Lokal starten

Voraussetzung: Node.js 20 oder neuer.

```bash
npm install
npm run dev        # Entwicklungsserver auf http://localhost:5173
npm test           # Logik- und Inhaltstests
npm run build      # statischer Build nach dist/
npm run preview    # Build lokal ansehen
```

## Deployment auf GitHub Pages

1. Neues Repository auf GitHub anlegen (öffentlich oder privat mit Pages-Freigabe), z. B. `sylareads`.
2. Projekt hochladen:
   ```bash
   git init
   git add .
   git commit -m "Sylareads M1"
   git branch -M main
   git remote add origin https://github.com/<dein-name>/sylareads.git
   git push -u origin main
   ```
3. Im Repository unter **Settings → Pages → Build and deployment → Source** die Option **GitHub Actions** wählen.
4. Der Workflow `.github/workflows/deploy.yml` startet bei jedem Push auf `main`: Typecheck, Lint (ESLint mit den React-Hooks-Regeln), Tests, Build, Veröffentlichung. Nach etwa einer Minute ist die App unter `https://<dein-name>.github.io/sylareads/` erreichbar. Den Fortschritt siehst du unter **Actions**.
5. Den Link teilen. Ohne Anmeldung bleibt der Fortschritt im Browser; mit Google-Anmeldung wird er online gespeichert (siehe „Online-Speicherung“).

Weitere Hinweise:

- Der Build verwendet relative Pfade und Hash-Routing (`#/russian/learn`). Der Repository-Name ist deshalb egal, und direkte Links funktionieren ohne Server-Konfiguration.
- Schlägt ein Test fehl, wird nicht veröffentlicht. Die Inhaltstests prüfen u. a., dass jeder Ort mit allen Namen erkannt wird und keine Antwort zwei Orte gleichzeitig trifft.
- Eigene Domain: unter **Settings → Pages → Custom domain** eintragen.

## Verwechsler-Runde

Übt ähnliche Zeichen gegeneinander (`src/domain/confusers.ts`, Üben → „Verwechsler“, `?mode=confusers`). Die Paare kommen aus zwei Quellen: Zeichen, die du tatsächlich verwechselt hast (jede Antwort, die für ein anderes Zeichen richtig gewesen wäre, wird gezählt), und die festen Ähnlichkeits-Paare des Kurses (z. B. ব/র, ড/ড়), sobald beide Zeichen eingeführt sind. Paare mit gleicher Lesung (শ/ষ) fallen weg. Pro Runde bis zu 6 Paare, jedes dreimal: beide Zeichen nach Lesung, eins umgekehrt (Lesung → Zeichen); dasselbe Paar kommt nie zweimal hintereinander.

## Tagesaufgabe (Daily Challenge) und Duell

Beide nutzen denselben Ablauf (`src/domain/challenge.ts`, ohne Oberfläche): 10 Städte des Kurses (4 große, 3 mittlere, 3 kleinere), ausgewählt mit einem Startwert, sodass alle mit demselben Startwert dieselben Namen bekommen. Die Lesung wird eingetippt, ein Versuch pro Name. Gewertet wird erst nach Richtigen, dann nach Gesamtzeit; die Uhr läuft nur, solange ein Name zu sehen ist.

- **Tagesaufgabe:** Erscheint auf der Übersicht, sobald 30 % der Städte lesbar sind (oder schon einmal gespielt wurde). Startwert = Kurs + Tag. Ein Versuch pro Tag und Kurs; jede Antwort wird sofort im Fortschritt gespeichert (`courses.<kurs>.daily`, 30 Tage) und folgt dem Konto auf alle Geräte. Wer abbricht (✕, Escape oder Zurück-Geste), **unterbricht** nur: Die Antworten bleiben (`ans`), am selben Tag geht es mit dem nächsten Namen weiter. Ein Name, der beim Abbrechen gerade zu sehen war, zählt als nicht gewusst (kein Nachschlagen und Zurückkommen). Der Tag wird beim Öffnen festgehalten, eine Runde über Mitternacht bleibt also auf ihrem Tag. Das Ergebnis des Tages steht auf der öffentlichen Karte (Feld `tempo`), die Seite zeigt die Tagesliste aller, die ihre Karte zeigen.
- **Duell:** zufälliger Startwert; nach der Runde wird ein Link geteilt, der Startwert, Name und Ergebnis enthält (`#/<kurs>/duel?s=…&n=…&r=…&t=…`). Kein Konto und keine Firebase-Regeln nötig. Wer den Link öffnet, spielt dieselben 10 Namen und sieht den Vergleich; eigene Duell-Ergebnisse merkt sich das Gerät, damit ein zurückgeschickter Link direkt den Vergleich zeigt.

## Fortschritt und Datenschutz

Ohne Anmeldung bleibt alles im Browser des Nutzers (localStorage, nach einem Jahr täglicher Nutzung ca. 500 KB). Es gibt keine Tracker. Safari kann Website-Daten nach 7 Tagen ohne Besuch löschen; deshalb in den Einstellungen regelmäßig **Fortschritt exportieren** oder online speichern.

Damit nichts verloren geht (`src/store/persistence.ts`):

- **Mehrere Tabs:** Bevor ein Tab speichert, führt er zusammen, was ein anderer Tab inzwischen gespeichert hat; Änderungen anderer Tabs übernimmt er sofort (`storage`-Ereignis). Zurücksetzen und Import setzen `sylareads.replacedAt`, damit andere Tabs den neuen Stand übernehmen statt den alten zurückzumischen.
- **Kaputte Daten:** Jeder Eintrag wird beim Laden und Import einzeln geprüft (`src/store/validate.ts`) und repariert oder verworfen. Ein unlesbarer Stand bleibt 30 Tage als Kopie (`sylareads.progress.corrupt.<zeit>`), ein Hinweis bietet sie zum Herunterladen an. Stammt der Stand von einer neueren App-Version, schreibt die ältere nichts und bittet ums Neuladen.
- **Speicher voll:** Die App räumt alte Kopien weg und versucht es noch einmal; klappt es nicht, erscheint ein Hinweis mit „Fortschritt exportieren“.
- **Sicherung:** Zurücksetzen und Import behalten den alten Stand 30 Tage (`sylareads.backup`); in den Einstellungen lässt er sich wiederherstellen.
- **Fehlerseite:** Kann eine Seite nicht angezeigt werden, gibt es „Neu laden“, „Zur Startseite“ und „Fortschritt sichern“ statt einer weißen Seite (`src/ui/ErrorBoundary.tsx`).
- **Zurück-Geste:** Während Lektion, Übung, Tempo, Einstufung, Daily und Duell fragt auch die Zurück-Taste bzw. das Zurück-Wischen erst nach (`src/ui/useBackGuard.ts`).
- **Alles auf diesem Gerät löschen** (Einstellungen) entfernt alle `sylareads.*`-Einträge und meldet ab; online gespeicherte Daten bleiben.

## Erfolge

Erfolge sind nach Kursen gruppiert; die meisten haben drei Stufen (Bronze, Silber, Gold). Alle Messungen stehen ohne Oberfläche in `src/domain/achievements.ts` (jeder Erfolg hat eine Funktion `measure`, die Wert und Ziel liefert).

- **Allgemein:** Erste Schritte, Dranbleiben (Streak 7/30/100 Tage), Vielleser (1.000/5.000/10.000 Antworten).
- **Pro Sprachkurs:** Alphabet (alle Buchstaben kennengelernt / „Vertraut“ / „Sicher“), Stadtleser (10/50/100 Städte auf „Sicher“), Lernpfad (10 Lektionen / Hälfte / alle; nur gespielte, nicht eingestufte), Blitz (15/25/35 richtige in einer Blitzrunde), Fehlerfrei (1/5/15 Lektionen ohne Fehler), Kartenkenner (Hälfte auf „Sicher“ / alle auf „Sicher“ / alle auf „Meister“; nur Kurse mit Karte) und ein Sonder-Erfolg je Sprache (False Friends, Buchstabenpaare, Vokalzeichen, Ligaturen).
- **Schriften erkennen:** Schriftkenner, Kyrillisch-Detektiv, Häkchen-Kenner, Indien-Kenner.
- **Geheim:** ein Erfolg, der nur als „?“ erscheint.

Die Seite „Erfolge“ (`#/achievements`, aus dem Profil) zeigt je Erfolg ein Abzeichen mit seinen Stufen und der nächsten Stufe, oben nach Kurs filterbar. Die Kursübersicht zeigt unter „Nächste Erfolge“ die zwei nächstliegenden Ziele mit Fortschrittsbalken. Erfolge werden beim Öffnen eines Kurses und nach jeder Sitzung nachgeprüft, also auch rückwirkend vergeben. Erfolge aus der alten Liste (vor der Umstellung) werden nicht mehr angezeigt.

## Eigene Eselsbrücken

Zu jedem Zeichen (und jedem anderen Lernobjekt) kann man sich eine eigene Notiz schreiben, höchstens 280 Zeichen: auf der Lernkarte („Eigene Eselsbrücke“), nach einem Fehler („Verwechselt? Schreib dir eine Eselsbrücke“) und unter „Zeichen“ beim Antippen eines Buchstabens (Kacheln mit Notiz tragen ein ✎). Nach einem Fehler steht die eigene Eselsbrücke in der Rückmeldung, bei einer Verwechslung auch die des anderen Zeichens. Gespeichert im Fortschritt je Kurs (`notes`, wird mitsynchronisiert; die neuere Fassung gewinnt, Löschen auch). Logik ohne Oberfläche in `src/domain/notes.ts`, Oberfläche in `src/features/notes/`. Für Bengali gibt es zu jedem der 61 Zeichen einen Vorschlag (`src/content/bn/noteHints.ts`, Kursfeld `noteHints`): Er steht neben dem leeren Notizfeld mit „Übernehmen · Anpassen · Eigene schreiben“ und unter „Zeichen“ → „Eselsbrücken-Vorschläge“ als Liste zum Durchgehen. Erst Übernommenes wird zur eigenen Eselsbrücke.

## Bedeutungen abfragen

Beim Üben geht es standardmäßig nur ums Lesen. Unter „Üben“ ganz unten schaltet „Auch Bedeutungen abfragen“ (Einstellung `askMeaning`, wird mitgespeichert) die Frage „Was bedeutet das?“ für gut gelernte Begriffe dazu. Wer dort die Lesung statt der Bedeutung eintippt, bekommt einen Hinweis statt eines Fehlers.

## Rechtliches und Infos

Seiten `#/about`, `#/privacy` (Datenschutz, DE/EN), `#/impressum`, `#/credits` (Quellen und Lizenzen) in `src/features/legal/LegalPages.tsx`, verlinkt in der Fußzeile jeder Seite zusammen mit „Feedback“ (GitHub-Issues) und dem Hinweis „nicht mit der GeoGuessr AB verbunden“. Name, Anschrift und E-Mail stehen an einer Stelle in `src/content/legal.ts` – **vor dem öffentlichen Start echte Daten eintragen und `placeholder: false` setzen** (ein Test prüft, dass dann keine Musterdaten mehr drinstehen). Die OFL-Lizenztexte der Schriften liegen in `public/licenses/`.

## App und offline

Sylareads lässt sich als App installieren (Android/Chrome/Edge: „App installieren“ in den Einstellungen oder Tipp auf der Startseite; iPhone: Safari → Teilen → „Zum Home-Bildschirm“) und läuft danach ohne Netz.

- Beim Bauen schreibt das Plugin `sylareadsPwa` in `vite.config.ts` die Datei `sw.js` mit der Liste aller gebauten Dateien (Logik ohne Browser in `src/pwa/serviceWorker.ts`). Beim ersten Besuch lädt der Service Worker sie im Hintergrund (≈ 2 MB): alle Kurse, Karten, Schriften. Ausgenommen sind die Firebase-Teile (nur für Angemeldete; sie werden beim ersten Gebrauch gespeichert) und die alten `.woff`-Dateien. Bei einem Update werden nur geänderte Dateien geladen: Dateien unter `assets/` tragen einen Inhalts-Fingerabdruck im Namen und werden aus der alten Version übernommen (eine Textänderung kostet so etwa 11 statt 112 Dateien). Jede Datei wird einzeln gespeichert; reißt die Verbindung ab, geht es beim nächsten Versuch dort weiter.
- Sicherheit: Der normale Build setzt eine Content-Security-Policy und eine Referrer-Policy als `<meta>` (`src/security/csp.ts`, GitHub Pages erlaubt keine eigenen Header): Skripte nur von der eigenen Seite und `apis.google.com` (Google-Anmeldung), Verbindungen nur zu `*.googleapis.com`, Frames nur von der Firebase-Anmeldedomain. Im Entwicklungsserver und im Einzeldatei-Build gibt es keine CSP.
- Seltener genutzte Seiten (Profil, Einstellungen, Erfolge, Level, Reisepass, Wer ist da, Tempo, Tagesaufgabe, Duell, Einstufung, Rechtliches) werden erst beim Öffnen geladen. Kursinhalt und Karte werden gleichzeitig geladen; scheitert das (offline ohne gespeicherte App), zeigt die Seite „Nochmal versuchen“. Bengali und Thai laden nur ihre Schriftteile, nicht die lateinischen.
- Seitenaufrufe bekommen immer die gespeicherte `index.html` der aktiven Version, Dateien kommen aus dem Speicher. Eine neue Version lädt im Hintergrund und wartet; oben erscheint „Eine neue Version von Sylareads ist da · Neu laden“. Erst danach werden alte Dateien gelöscht, so mischen sich nie zwei Versionen.
- Ohne Netz zeigt die Kopfleiste „Offline“. Online-Speichern holt alles nach, sobald wieder Netz da ist. Installiert bittet Sylareads den Browser, den Speicher nicht zu räumen (`navigator.storage.persist`).
- Logo: Globus mit „Я“ (`LogoMark` in `src/ui/TopBar.tsx`); App-Symbole und Favicons in `public/icons/` erzeugt `tools/app-icons.mjs` (braucht Playwright), Manifest `public/manifest.webmanifest`. Im Einzeldatei-Build (`build:single`) gibt es keinen Service Worker.
- Zustand und Oberfläche: `src/pwa/pwaStore.ts`, `src/pwa/PwaParts.tsx` (Karte „App und offline“ in den Einstellungen, Tipp auf der Startseite, Update-Hinweis, Offline-Chip).

## Online-Speicherung (optional, Firebase)

In den Einstellungen erscheint „Online speichern“, sobald eine Firebase-Konfiguration eingetragen ist. Nutzer melden sich mit Google an; der Fortschritt wird beim Öffnen, beim Zurückkehren in die App, kurz nach jeder fertigen Lektion, Übung oder Challenge, beim Verlassen der App und sonst höchstens alle zwei Minuten abgeglichen (`src/sync/timing.ts`). So bleibt Firebase im kostenlosen Tageskontingent (50.000 Lese- und 20.000 Schreibzugriffe für alle zusammen); ist es doch aufgebraucht, sagt die App das und holt ab 9 Uhr deutscher Zeit nach. Fortschritt von mehreren Geräten wird **zusammengeführt** (pro Lernobjekt gilt die zuletzt beantwortete Version, Lektionen und Achievements werden vereinigt), nichts wird überschrieben. Nur „Fortschritt zurücksetzen“, „Importieren“ und „Sicherung wiederherstellen“ ersetzen bewusst auch die Online-Kopie. Firebase wird erst geladen, wenn jemand die Online-Speicherung nutzt.

Ein Gerät, mehrere Konten: Das Gerät merkt sich, zu welchem Konto sein Fortschritt gehört (`sylareads.owner`). Meldet sich ein anderes Konto an, wird nichts hochgeladen, bis die Person wählt: „Zu meinem Konto hinzufügen“ oder „Nur meinen Online-Stand“ (der Gerätestand bleibt dann 30 Tage als Sicherung). Die Zustimmung zu „Wer ist da“ wandert nie in ein anderes Konto. Beim Abmelden fragt die App, ob der Fortschritt auf dem Gerät bleiben oder gelöscht werden soll. „Konto löschen“ lässt erst Google bestätigen und löscht danach; bricht man die Bestätigung ab, bleibt alles unverändert.

Einrichtung (einmalig, kostenloser Spark-Tarif reicht):

1. [Firebase Console](https://console.firebase.google.com) → **Projekt hinzufügen**, z. B. `sylareads` (Google Analytics wird nicht gebraucht). Ein eigenes Projekt hält die Daten getrennt von anderen Seiten.
2. **Build → Authentication → Jetzt starten → Sign-in method → Google** aktivieren, Support-E-Mail wählen, speichern.
3. **Authentication → Settings → Authorized domains → Domain hinzufügen:** `<dein-name>.github.io`.
4. **Build → Firestore Database → Datenbank erstellen**, Standort `eur3 (europe-west)` (so bei Sylareads; der Datenschutztext nennt ihn), Produktionsmodus. Dann im Tab **Regeln** den kompletten Inhalt von [`firestore.rules`](firestore.rules) einfügen und **Veröffentlichen**. Die Datei im Repository ist die gültige Fassung; nach jeder Änderung dort neu einfügen.
   - `sylareads/<uid>` (Fortschritt): nur der Besitzer liest, schreibt und löscht, höchstens alle 10 Sekunden, unter 900 KB (Schutz des Tageskontingents; die App hält den Takt ein und versucht es nach einer Ablehnung einmal neu).
   - `players/<uid>` (Karten für „Wer ist da“): Angemeldete dürfen höchstens 60 Karten pro Abfrage lesen, damit niemand das Lesekontingent leerräumen kann. Schreiben nur der Besitzer, höchstens einmal pro Minute, nur Kartenversion 2 (= nach Zustimmung); die Zeit „zuletzt gesehen“ setzt der Server. Die Regeln prüfen den Namen (Zeichen und Sperrliste wie `src/domain/names.ts`), nur bekannte Kurse und Zahlen in sinnvollen Grenzen (Level 1–999 usw.) sowie Emoji, Titel und Rahmen nur so weit, wie das Level sie freischaltet (`goodLook`). Die App prüft beim Lesen dasselbe noch einmal und zeigt unpassende Karten nicht an. Anstößige Namen trotzdem in der Firebase-Konsole unter Firestore → `players` löschen.
   - Empfohlen: In der Google Cloud Console unter **APIs & Dienste → Anmeldedaten** den „Browser key (auto created by Firebase)“ auf Websites beschränken (`https://<dein-name>.github.io/*`, `https://<projekt>.firebaseapp.com/*`, `http://localhost:*`).
5. **Projekteinstellungen (Zahnrad) → Allgemein → Meine Apps → Web-App hinzufügen (`</>`)**, Name `Sylareads`, kein Firebase Hosting. Die angezeigte `firebaseConfig` in `src/sync/firebaseConfig.ts` bei `FIREBASE_CONFIG` eintragen (statt `null`). Die Werte sind öffentlich und dürfen ins Repository; geschützt wird über die Regeln oben.

**Wer ist da.** Nur nach Zustimmung (Profil → Level & Belohnungen → „Deine Karte“: Anzeigename wählen, Vorschlag „Reader 1234“, nie der Google-Name; Schalter „Ich bin mindestens 16 und möchte meine Karte zeigen“). Ältere Einstellungen ohne diese Zustimmung gelten als aus; Karten aus der Zeit, als sie standardmäßig an waren, löscht die App einmal beim Start. Namen: 2–24 Zeichen, Buchstaben jeder Schrift, Ziffern, Leerzeichen, `._-`, dazu eine kleine Sperrliste (`nameProblem` in `src/domain/names.ts`, dieselben Regeln in `firestore.rules`). Die Karte wird beim Start, kurz nach jeder Änderung und alle fünf Minuten bei geöffneter App aktualisiert; „gerade aktiv“ heißt zuletzt gesehen vor weniger als zehn Minuten. Karten, die 30 Tage nicht aktualisiert wurden, löscht jede angemeldete App beim Laden der Liste höchstens einmal am Tag (bis zu 10 Stück; die Regeln erlauben genau das, `CARD_KEEP_DAYS`). Die Liste zeigt die Karten der letzten sieben Tage und wird nur gelesen, solange sie auf dem Bildschirm ist: alle fünf Minuten, beim Seitenwechsel frühestens nach zwei Minuten wieder, auf der Startseite nur die zwölf neuesten Karten („12+ Spieler“), auf der eigenen Seite bis zu 60. Jede gelesene Karte zählt als ein Firestore-Lesezugriff. Logik ohne Oberfläche in `src/domain/presence.ts`, Firebase-Anbindung in `src/sync/presenceStore.ts`. Das Feld `tempo` in der Karte trägt das letzte Daily-Challenge-Ergebnis je Kurs; `emoji`, `title` und `frame` tragen die gewählten Belohnungen (Freischalt-Level, siehe unten).

Gespeichert wird pro Nutzer ein Dokument `sylareads/<uid>` mit dem Fortschritt als JSON (wie beim Export) und dem Zeitpunkt der letzten Speicherung. Angemeldete Spieler bekommen zusätzlich eine öffentliche Karte `players/<uid>` mit Anzeigename, aktuellem Kurs, Fortschritt je Kurs (Mastery in %, Lektionen, lesbare Städte), Streak, Level und XP. Die Karte ist standardmäßig aus; Ausschalten unter Level & Belohnungen → „Deine Karte“ löscht sie.

**Konto löschen.** In den Einstellungen unter „Online speichern“: löscht `sylareads/<uid>`, `players/<uid>` und das Firebase-Konto (Google fragt eventuell noch einmal nach der Anmeldung). Der Fortschritt im Browser bleibt.

## Projektstruktur

```
src/
  domain/      reine Logik ohne React: Normalisierung, Matching, SRS, Session-Engine,
               Lektions- und Übungs-Builder, Statistik, XP/Level/Streak, Achievements
  content/     Inhalte pro Kurs (ru/, el/, th/, bn/: Leseeinheiten, Wörter, Begriffe,
               Orte, Lektionen, Transliterationsregeln) und das Kurs-Register
  store/       Zustand-Store, localStorage (mehrere Tabs, Sicherung), Prüfung geladener Daten, Import/Export
  sync/        Online-Speicherung über Firebase (optional, lazy geladen)
  i18n/        Wörterbücher de/en und Übersetzungsfunktion
  features/    Seiten: home, dashboard, learn, practice, session, mistakes, placement, signs, tempo, map, script, scripts, profile
  ui/          Bausteine: Buttons, Balken, Top-Bar, Modal, Fehlerseite, Speicher-Hinweis, Zurück-Schutz
  styles/      Design-Tokens und Styles
```

## Einen Kurs ergänzen

1. Ordner `src/content/<kurs>/` anlegen. Für Alphabetschriften dient `ru/` oder `el/` als Muster (Segmentierungsregeln in `segments`), für Abugidas `th/` oder `bn/` (`segments: () => []`, explizite Antwortlisten, Leseeinheiten über `requiredLetters`).
2. Im Register `src/content/registry.ts` einen Eintrag in `COURSES` mit `status: 'available'` und `load` anlegen, dazu das Land in `COUNTRIES`. Erfolge pro Kurs entstehen daraus automatisch (`src/domain/achievements.ts`).
3. Mit Karte: `map.json` im Kursordner (Werkzeuge in `tools/`), im Register `hasMap: true` und `loadMap`, im Kurs `loadMap`. Kartenerfolge kommen dann von selbst.
4. Schrift: Fontsource-Paket in `src/styles/fonts.css` einbinden (nur die Teilmenge der Schrift, mit `unicode-range`) und eine Klasse `font-native-<schrift>` in `src/styles/base.css` und `fontClass` im Register. Lateinisch/Kyrillisch/Griechisch deckt Inter ab.
5. „Wer ist da“: Kurs-ID in `CARD_COURSES` (`src/domain/presence.ts`) und in `cardCourses()` in `firestore.rules` eintragen – Regeln danach in der Firebase-Konsole neu veröffentlichen.
6. Optional: gezeichnete Schilder in `src/domain/signs.ts`, Eselsbrücken-Vorschläge (`noteHints`).
7. Den Kurs in `src/content/content.test.ts` zur Liste `courses` hinzufügen. Die Tests prüfen Eindeutigkeit, Decodierbarkeit, Antwortlisten und Übersetzungen.

## Antwortregeln

Eine Antwort ist richtig, wenn sie nach der Normalisierung exakt einer definierten Form entspricht. Normalisiert werden nur Groß-/Kleinschreibung, Leerzeichen am Rand, Akzente (ä → a), Strichvarianten und Apostrophe; Bindestrich und Leerzeichen gelten als gleich. Ein Tippfehler bleibt ein Fehler.
