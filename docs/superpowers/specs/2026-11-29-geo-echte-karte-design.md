# Geo-Umstellung: Planung auf echter Karte — Design (29.11.2026)

Anlass: Team-Entscheid, dass die Planung mit einer echten Karte rechnet
(„Alles andere macht keinen Sinn"). Stand davor: synthetische x/y-Karte
(PLZ-Zentren deterministisch konstruiert, Fahrzeiten aus `erstelleDemoRouting`
über Hypot-Distanz).

## Entscheidungen (29.11., mit Nutzer abgestimmt)

1. **PLZ-Genauigkeit statt exakte Adressen:** Händler werden an ihrem echten
   PLZ-Zentrum platziert; Namen bleiben anonymisiert (Projektregel „keine
   echten Firmen-/Personendaten"). Realistische Fahrzeiten ohne echte Adressen.
2. **OSRM Demo-Server als Fahrzeit-Quelle** (`router.project-osrm.org`,
   Profil driving, OSM-Daten, ohne Live-Verkehr) — kein Key, keine Credits.
   ORS bleibt als alternative Quelle offen; Realismus beider Quellen
   vergleichbar (±5 %, beide ohne Stau).
3. **Cache vor API:** Fahrzeit-Matrizen werden einmalig pro Planungsgebiet
   geholt und als Datei abgelegt (`daten/routing-cache/<name>.json`) — die
   App liest synchron aus dem Cache, Tests laufen offline/deterministisch.

## Befund zur Datenbasis (29.11.)

Die anonymisierte Händlerliste (`daten/haendler.json`, 972) hat zu ~96 %
erfundene PLZ (nur 79 von 946 existieren real; die Präfixe je OBG sind regional
inkohärent — z. B. D01 auf 82/37/59 verteilt). **Eine echte Karte kann diese
Liste nicht sinnvoll platzieren.** Die Geo-Umstellung der Daten ist deshalb an
T20 (echte Händlerliste mit echten PLZ) gebunden.

## Bausteine

### P1 — Echte PLZ-Zentren (umgesetzt 29.11.)
`tools/plz_zentren_geo.py` → `daten/plz-zentren-geo.json`: 8.298 echte
WGS84-Zentroiden (Quelle versioniert: `daten/plz-quellen/plz_geocoord.csv`,
WZB/Destatis Gemeindeverzeichnis). Diese Tabelle ersetzt bei der Umstellung das
synthetische `plz-zentren.json` (`posAusPlz` bekommt Lookup + lat/lon).

### P2 — OSRM-Matrix-Skript (umgesetzt 29.11.)
`tools/baue_routing_matrix.py`: Punkte (aus Datei oder Demo-Region per Radius
um eine echte PLZ) → OSRM Table API (Blöcke à 95, Rate-Limit-Pausen) →
Matrix-Datei {punkte, minuten[][], km[][]}. Testregion gebaut:
`daten/routing-cache/testregion-93047.json` (100 echte PLZ im 80-km-Radius um
Regensburg; median 39 / p95 68 / max 96 min).

### P3 — Geo-Routing-Adapter (umgesetzt 29.11.)
`app/adapter/geo-routing-adapter.js`: `ladeRoutingMatrix(obg)` (Fetch mit
`null` statt Wurf, wenn kein Cache existiert) + `erstelleGeoRouting(matrix)` —
Interface identisch zum Demo-Routing (`fahrtKm`/`fahrzeitMin`), Lookup über
`geoKey` (PLZ bzw. Hotel-Id), Fallback Haversine × 1,25 + Puffer. Punkte
tragen zusätzlich `geoPos {lat, lon}`.

### P4 — Umstellung der Daten (offen, mit T20)
- Import-Skript (`import_betreuungsliste.py`): echte PLZ → `geoPos` aus
  `plz-zentren-geo.json`, `geoKey` = PLZ.
- Hotels: `geoPos` aus den vorhandenen echten Koordinaten, `geoKey` = Id;
  OBG-Zuordnung geografisch (nächstgelegenes OBG-Zentrum) statt Round-Robin.
- `starten()`: wenn Routing-Cache für das OBG existiert → Geo-Routing, sonst
  Demo-Routing (solange die Welt synthetisch ist).
- Heimat: PLZ → echtes Zentrum.

### P5 — Karte im Frontend (offen)
Leaflet + OSM-Kacheln: Plan je Tag als Polyline, Händler/Hotels als Pins.
Drag & Drop bleibt; Neubewertung mit echten Zeiten.

## Teststrategie

- Adapter-Tests offline (Fixture-Matrix + Haversine-Fallback), kein Netz nötig.
- Matrix-Skript deterministisch; Regenerieren nur bei Datenwechsel.
- Nach T20: Kalibrierung neu prüfen (echte Zeiten ersetzen die
  Demo-Kalibrierung median 30 / p95 108 min).
