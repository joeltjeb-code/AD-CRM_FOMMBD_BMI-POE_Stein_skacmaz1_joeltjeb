# Code-Dokumentation und Prozesserklärung – 2026-11-29 17:30

Diese Datei dokumentiert den heutigen Stand detailliert auf Code-Ebene
(Module, Funktionen, Schnittstellen, Datenformate) und den Prozess der Session.
Begleitdokumente: Tagesprotokoll (`docs/hausarbeit/tagebuch/2026-11-29.md`),
Prozess-Log (`docs/hausarbeit/process/2026-11-29-17-29-actions.md`).

## 1. Session-Überblick

| Zeit | Arbeit | Ergebnis |
|------|--------|----------|
| 16:37 | Session-Start, Tagesdatei angelegt | Doku-Pflicht erfüllt |
| 16:45 | Expertengespräch (Doris) verarbeitet | Anforderungsdoku + Tasks T21–T27 |
| 16:50 | T21 Fokuspartner-Priorisierung (TDD) | Suite 136/136 |
| 17:05 | T25 Händler-Anreicherung (Demo) | Suite 142/142 |
| 17:20 | Overpass-Hotelimport | 760er-Hotelbasis, Suite 143/143 |
| 17:45 | T28 Geo-Infrastruktur (P1–P3) | Suite 149/149 |
| 18:00 | Amex Platinum Toggle | Suite **156/156** |
| 17:29 | Feierabend: Zusammenfassung + Prozess-Doku + Commits | `dcb12e5` |

Feature-Branches (alle Fast-Forward nach `main` gemerged, keine Konflikte):
`feature/t21-fokuspartner`, `feature/t25-haendler-anreicherung`,
`feature/hotels-overpass`, `feature/geo-infrastruktur`, `feature/amex-hotelbenefits`.

## 2. T21 – Fokuspartner-Priorisierung

**Datei:** `app/planung/auswahl.js` (erweitert)

```js
export const SCHWELLE_FOKUS = 2500;           // Durchgänge ab denen Fokus gilt
export const KADENZ = { standard: 85, prio: 40, fokus: 40, niedrig: 120 };

export function kadenzTage(h)                 // Besuchskadenz in Tagen je Händler
```

- **Ableitungsreihenfolge in `kadenzTage`:** (1) `intensitaet === 'hoch'` → 40,
  `'niedrig'` → 120; (2) `durchgaenge >= 2500` → 40; (3) Legacy `prio === true`
  → 40; (4) sonst 85.
- Hintergrund: Expertengespräch 29.11. — Partner mit ~2.500+ Durchgängen
  werden alle 4–6 Wochen besucht; die individuelle Einschätzung (Entwicklungswunsch)
  schlägt die Größenklasse (Doris' „C-Partner wird wie B behandelt").
- **Nutzung:** `istFaellig()` nutzt `kadenzTage` statt des alten Boolean-Vergleichs;
  `faelligeKandidaten()` sortiert bei gleichem Alter nach Durchgängen absteigend.
- **Tests:** 5 neue Fälle in `tests/planung/auswahl.test.js` (Schwelle-Grenzen
  2499/2500, Intensitäts-Override inkl. Kombination mit Legacy, Fälligkeitsverhalten,
  Sortier-Tiebreak).
- **Wichtig:** `durchgaenge`/`intensitaet` sind noch in keinem Händler-Datensatz —
  ohne Felder verhält sich die Planung exakt wie vorher (alle Standard 85). Die
  Anreicherung gehört zu T20 (echte Stammdaten) bzw. Briefing-KPIs (T25).
- Alte Idee „Prio-Liste als Datei (`daten/prio.json`)" ist damit überholt: die
  Priorität wird aus Daten + Einschätzung abgeleitet statt als Handliste gepflegt.

## 3. T25 – Händler-Anreicherung im Briefing

**Neu:** `app/briefing/anreicherung.js`

```js
export const DEMO_FOTOS = ['app/assets/avatar-1.svg', ...];   // 3 SVG-Avatare
export function anreicherungFuer(haendlerStamm)
```

- Deterministisch je Händler-ID (FNV-1a-Hash, kein Zufall): gleicher Händler
  → gleiche Werte über Sessions und Prozesse hinweg.
- Liefert: `durchlaufquote` (35–85 %), `mehrmarken` (bool) + `mehrmarkenName`
  (Škoda/Seat/Cupra/Audi/VW-NFZ), `standorttyp` (Großstadt/Mittelstadt/Land),
  `potenzial` („ca. X.000 €/Jahr", wächst mit `durchgaenge`: `durchgaenge*4 + hash%900`),
  `kontaktFoto` (1 der 3 Avatare).
- **Wiring:** `app/briefing/checkliste.js` ruft `anreicherungFuer` auf und hängt
  4 Zeilen an den KPI-Block (Durchlaufquote, Mehrmarken, Standorttyp, Potenzial);
  `app/ui/briefing-view.js` rendert eine Kontakt-Karte (`<img>` + Name) über den
  Kennzahlen; CSS `.kontakt-karte`/`.kontakt-foto` in `index.html`.
- **Bewusste Entscheidung:** Anreicherung im Code statt in `daten/haendler.json` —
  der Import-Skript-Neulauf (T20) überschreibt die JSON sonst.
- **Datensatz-Regel:** ausschließlich ausgedachte Werte (Projektregel „keine echten
  Firmen-/Personendaten"); die Potenzial-Zahl „wirkt berechnet" (Team-Wunsch), ist
  aber ein dokumentiertes Demo-Feld.
- **Tests:** `tests/briefing/anreicherung.test.js`, 6 Fälle (Determinismus, Wertebänder,
  Potenzial-Monotonie, Foto-Mapping, KPI-Block, gerendertes HTML).

## 4. Overpass-Hotelimport (Hotelbasis 342 → 760)

**Neu:** `tools/import_hotels_overpass.py`

- **Eingabe:** `daten/Hotels/DACH_Hoteltexport_OverpassTurbo.xlsx`, Blatt „Output" —
  jede Zelle enthält EINE Semikolon-CSV-Zeile:
  `@id;brand;name;addr:country;addr:postcode;addr:city;addr:street;addr:housenumber;@lat;@lon`
- **`parse_zeile`** (robsust gegen Spalten-Anomalien): Kopf = erste 3 Felder
  (@id, brand, name), Schwanz = letzte 2 (@lat, @lon), Mitte = Land, PLZ, Stadt,
  Straße, Hausnummer; überschüssige Mittelfelder sind Hausnummern-Bereiche
  („4;6") und werden mit `-` zurückgemerged.
- **DE-Filter, dreistufig** (`ist_de`): (1) `addr:country == DE`; (2) Land leer +
  5-stellige PLZ (DE-PLZ sind 5-stellig, AT/CH 4-stellig); (3) Land + PLZ leer +
  Koordinate in DE-Grenzbox (47.2–55.15 / 5.85–15.15) UND Name/Stadt ohne
  AT/CH-Städte (Regex `NICHT_DE`: Zürich, Bern, Basel, Wien, Linz, Feldkirch …).
- **Dedup:** nach OSM-Id und nach (Name+Stadt).
- **Ausgabe:** OBG-Round-Robin (sortiert nach Stadt+Id), Kartenposition/Preisband
  wie Accor-Import, echte lat/lon im Doku-Feld `koordinaten`, Adresse als Feld.
- **Merge-Modus (Default):** kombiniert mit bestehender `daten/hotels.json`
  (Dubletten nach Name+Ort fliegen) → **760 Hotels = 342 AC- + 418 OSM-**,
  OBG-Balance je ~34/35 (+ Accor-Basis), keine AT/CH-Ausreißer (verifiziert).
- **Refactor:** `tools/import_hotels_accor.py` — Positionsformel als
  `baue_position(obg, zone, code)` extrahiert und wiederverwendet; Ausgabe
  vorher/nachher byte-identisch (Idempotenz-Nachweis vor der Übernahme).
- **Tests:** `tests/planung/hotels-basis.test.js` angepasst (760, AC-/OSM-Präfixe)
  + neue OSM-Checks (keine Nicht-DE-Namen, Koordinaten vorhanden, Preisband,
  Markenbeispiele).
- **Bekannte Lücke:** Overpass-Export hat keinen Öffnungsstatus (Accor:
  Open/Closed) — geschlossene Häuser sind nicht erkennbar.

## 5. T28 – Geo-Infrastruktur für die echte Karte (P1–P3)

**Spec:** `docs/superpowers/specs/2026-11-29-geo-echte-karte-design.md`
**Entscheidungen:** PLZ-Genauigkeit (anonymisierte Namen, echte Geografie);
OSRM Demo-Server + Matrix-Cache; ORS optional; Haversine-Fallback für Tests.

**Befund (blockierend für P4):** die anonymisierte Händlerliste hat ~96 % erfundene
PLZ (79 von 946 real; Präfixe je OBG regional inkohärent — D01 verteilt auf
82/37/59 …). Die echte Karte braucht T20 (echte Händlerliste mit echten PLZ).

### P1 — `tools/plz_zentren_geo.py` → `daten/plz-zentren-geo.json`
- 8.298 echte WGS84-PLZ-Zentroiden; Quelle versioniert:
  `daten/plz-quellen/plz_geocoord.csv` (WZB Social Science Center, PLZ aus dem
  Gemeindeverzeichnis des Statistischen Bundesamtes; der frühere ADFC/OpenGeoDB-
  Spiegel `fa-technik.adfc.de` ist tot).
- Format: `{version, verfahren, quelle, zentren: {PLZ: {lat, lon}}}`.
- Diese Tabelle ersetzt bei P4 das synthetische `plz-zentren.json` (`posAusPlz`).

### P2 — `tools/baue_routing_matrix.py` → `daten/routing-cache/<name>.json`
- OSRM-Table-API (`router.project-osrm.org`, Profil driving): Blöcke à 95
  Quellen/Ziele, ~1,1 s Pause gegen Rate-Limits; Blöcke werden zur vollen
  n×n-Matrix zusammengesetzt.
- Punktquellen: `--punkte datei.json` oder `--demo-region <PLZ> --radius <km>
  --max <n>` (echte PLZ-Zentren im Radius, Flächenabdeckung durch Ausdünnung).
- Cache-Format: `{version, quelle, erzeugt, punkte: [{key, lat, lon}],
  minuten[][], km[][]}`.
- Testregion gebaut: `testregion-93047.json` — 100 echte PLZ im 80-km-Radius um
  Regensburg; **median 39,2 / p95 67,5 / max 95,8 min** (plausibel, Live-Check:
  Regensburg→München 79,7 km).
- Architektur-Grund: Matrizen werden EINMALIG gebaut — Frontend und Tests
  arbeiten synchron aus dem Cache, keine API zur Planungszeit, deterministisch.

### P3 — `app/adapter/geo-routing-adapter.js` (neu)
```js
export async function ladeRoutingMatrix(obg, opts)   // null statt Wurf ohne Cache
export function erstelleGeoRouting(matrix, opts)     // Interface identisch zum Demo-Routing
```
- Lookup über `geoKey` (PLZ bzw. Hotel-Id) in der Matrix; Punkte tragen zusätzlich
  `geoPos {lat, lon}`.
- Ohne Matrix/ohne geoKey: Haversine × 1,25 (Straßenfaktor), `fahrzeitMin =
  ceil(km/65*60) + 6` — dieselbe Signatur `fahrtKm`/`fahrzeitMin` wie
  `erstelleDemoRouting`, daher **null Änderungen in der Planungslogik**.
- **Tests:** `tests/adapter/geo-routing.test.js`, 6 Fälle (Matrix-Lookup, Asymmetrie
  der echten Zeiten, Haversine-Bandbreite, kein Wurf ohne Datei/fetch, Parsing).
- **Offen:** P4 (Datenumstellung: Händler `geoPos`/`geoKey` beim Import, Hotels auf
  echte Koordinaten + geografische OBG-Zuordnung, `starten()` wählt Geo-Routing bei
  vorhandenem Cache) und P5 (Leaflet + OSM-Kacheln im Frontend, Polyline je Tag).

## 6. Amex Platinum Toggle (Hotel-Benefits)

**Grundlage:** `daten/Hotels/Amex Platinum Hotelbenefits.docx` — 6 Programme mit
Marken, monetärem Wert und Einschränkungen.

**Neu:** `app/planung/amex.js`
```js
export const VORTEIL_WERT = { fruehstueck: 15, upgrade: 0.03, radissonRate: 0.12 };
export function amexVorteil(hotel)      // { programm, wertEuro, grunde }
export function wirksamerPreis(hotel, amexPlatinum)
```

- **Programm-Mapping** (`PROGRAMME`, Reihenfolge = Priorität, Match über
  `brand.includes`): Radisson Rewards Premium (Rate 12 %), Hilton Honors Gold
  (Frühstück 15 €/Nacht), Marriott Bonvoy Gold Elite (Upgrade-Äquivalent 3 %),
  ALL – Accor Live Limitless Gold (3 %), GHA DISCOVERY Platinum (3 %),
  Meliá Rewards Gold (**0 €** — 2-für-1-Frühstück bringt Einzelpersonen nichts,
  laut Tabelle).
- **Ausschlusslisten exakt nach Tabelle:** Hampton/Tru/Homewood/Home2/Garden Inn
  (Frühstück ohnehin inklusive), ibis/ibis budget/greet/JO&JOE/TRIBE/Mama Shelter
  (kein Upgrade), Design Hotels/Ritz-Carlton/EDITION (eingeschränkt), Prizeotel.
  Programmfremde Marken (z. B. Best Western) → kein Vorteil.
- **Score-Integration** (`app/planung/uebernachtung.js`): Hotel-Score rechnet mit
  `wirksamerPreis(ho, settings.amexPlatinum === true)` statt Rohpreis; das ÜN-
  Ergebnis trägt bei wirksamem Vorteil `amex: {programm, grunde}`.
- **UI:** Checkbox „Amex Platinum (Hotel-Benefits)" in den Einstellungen
  (`app/ui/einstellungen.js`, persistiert über `settings`/`speicher`); die
  ÜN-Zeile im Wochenplan (`app/ui/woche.js`) zeigt den wirksamen Vorteil.
- **Verifikation:** 7 Tests (Mapping, Ausschlüsse, Meliá-Regel, Score-Integration
  mit/ohne Toggle — Fixture distanzbasiert, damit die Heimfahrt nicht immer
  gewinnt); Daten-Smoke: **282/760 Hotels mit echtem Vorteil** (137 Accor,
  93 Marriott, 32 Radisson, 20 Hilton), 14 korrekt ausgeschlossen.
- **Grenzen:** Gewichte sind dokumentierte Näherungen; der Toggle wirkt nur auf
  die Hotelwahl, nicht auf Berichte/Buchung.

## 7. Testsuite und Verifikation

- Suite: `node --test tests/` — **156/156 grün** (Start: 131).
  Neue Dateien: `anreicherung.test.js` (6), `amex.test.js` (7),
  `geo-routing.test.js` (6); erweitert: `auswahl.test.js` (+5), `hotels-basis.test.js`
  (Angepasst an 760er-Basis).
- Syntax-Checks: `node --check` auf allen geänderten JS-Dateien.
- Daten-Smokes: Planer-Lauf D01 (echte 972er-Händlerbasis + 760er-Hotels,
  48 Termine, OSM-Hotels im Plan); Amex-Konto über alle 760 Hotels.
- Idempotenz: Accor-Import vor/nach Refactor byte-identisch.
- Nicht verfügbar in diesem Codespace: jsdom (deshalb node-Import-Smokes statt
  Browser-Ende-zu-Ende; Browser-Runde bleibt beim Nutzer).

## 8. Prozess (Kurzfassung)

1. Jede Arbeit auf Feature-Branch, Tests zuerst (rot → grün), dann Merge per
   `--ff-only` auf `main` (keine Konfliktmöglichkeit, `main` läuft nicht nebenher).
2. Nach jeder Aufgabe: Append in Tagesdatei + Prompt-Log (Dokumentations-Skill).
3. Feierabend: finale Zusammenfassung im Tagesprotokoll, Prozess-Doku in
   `docs/hausarbeit/process/`, Git-Check, Commit.

## 9. Offene Punkte für die nächste Session

1. **T20 (Blocker für T28 P4):** echte Händlerliste mit echten PLZ besorgen/importieren.
2. **T28 P4/P5:** Datenumstellung auf echte Koordinaten + Leaflet-Karte.
3. **T22–T24, T26, T27:** Themenblöcke-Mail, Vorbereitungs-Newsletter,
   Reporting-Vergleich, Planungsrobustheit bei Absagen, Recherche Aufzeichnung.
4. **PUSH/SYNC:** `main` ist 11+ Commits vor `origin/main`.
