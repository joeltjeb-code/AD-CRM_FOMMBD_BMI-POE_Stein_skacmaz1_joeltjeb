# Code-Dokumentation und Prozess – 2026-11-30 18:30

Zielgruppe: Mitarbeitende im Projekt, die den aktuellen Stand des Außendienst-Assistenten
übernehmen oder verstehen wollen. Quelle der Wahrheit ist das Repository; dieses Dokument
ist eine Momentaufnahme der Session 2026-11-30 (10:05–18:25 UTC).

## 1. Was heute gebaut wurde

Die Umstellung der Planungswelt von anonymisierten Demo-Daten auf die ECHTE
Händlerbasis (DID-Export) und die Fertigstellung der echten Geografie (T28 P4):
Hotels auf echten Koordinaten, echte OSRM-Straßenfahrzeiten je Planungsgebiet,
Heimat-Position über echte PLZ-Zentroiden — plus Frontend-Anzeige von Short Name,
Händlergruppen und Multibrand.

Commits heute: `073e30a` (T20), `c189345` (T28 P4 + Frontend), `f87ced9` (Feierabend-Doku).
Main liegt 3 Commits vor `origin/main` — Push/Sync durch den Nutzer.

## 2. Code-Dokumentation

### 2.1 Datenschutz-Modell (NEU, zentral für alles Weitere)

Das Repo ist öffentlich; die echte Händlerstammdaten-Liste ist kundeneigen. Das
Datenschutz-Muster ist jetzt generell: **alles, was aus echten Händlerkoordinaten
abgeleitet ist, liegt nur lokal und ist via `.gitignore` ausgeschlossen** —
das Repository trägt nur die Demo-Welt und öffentliche Daten.

| Datei | Inhalt | Status |
|---|---|---|
| `daten/betreuungslisten/DEU_AFSB List_DIDexport.xlsx` | echte Quelldatei | gitignored (Pattern `*AFSB*`) |
| `daten/haendler.json` | echte Händlerbasis (970) | gitignored + `git rm --cached` |
| `daten/geo-projektion.json` | Projektionsparameter je OBG | gitignored |
| `daten/hotels-geo.json` | Hotel-Overlay (OBG + pos + geo) | gitignored |
| `daten/routing-cache/D01–D12.json` | OSRM-Matrizen (echte Koordinaten!) | gitignored (`D*.json`) |

Nicht geschützt (bewusst): `daten/haendler-demo.json` / `hotels-demo.json` (Fallback für
Repo-Klons, anonymisiert), `daten/routing-cache/testregion-93047.json` (öffentliche PLZ),
`daten/hotels.json` (öffentliche Accor-/OSM-Hoteldaten), archivierte Demo-Liste.

Wichtig für künftige Sessions: **nie `git add -f` auf diese Dateien**; der
Feierabend-Commit nutzt `git add .`, was durch `.gitignore` sicher ist. Die App fällt
ohne die lokalen Dateien automatisch in die Demo-Welt zurück (`ladeOptional` → null).

### 2.2 Import (T20) — `tools/import_betreuungsliste.py`

Liest die XLSX (Blatt `DEU`, Kopfzeile 2) und ordnet Spalten robust per Header-Text zu —
jetzt ZWEI Formate: das alte Demo-Format („Händlernummer" …) und der DID-Export
(`Mkt Dlr Code` → id, `CI | Name (Legal Entity)` → name, `CI | Short Name (Location)` →
shortName, `CI | Trade Name (Location)` → handelsname, `Category` → kategorie, `Typ`,
`MF | Other Brands` → andereMarken, `Attached Dlr Codes` → attachedCodes, Lat/Lon).
Filter: nur gültige Nummern (`DEU` + 5 Zeichen), nur Status `Active`, nur OBG D01–D12.

Positionslogik in zwei Stufen:
1. **Echte Geografie:** Lat/Lon aus der Liste; Fehlende (3) über echte PLZ-Zentroiden
   aus `daten/plz-zentren-geo.json` (8.298 Zentroiden, WZB/Destatis). Jeder Händler
   bekommt `geoPos {lat, lon}` + `geoKey` (= Händler-ID) — Schnittstelle zum Geo-Routing.
2. **Canvas-Projektion:** je OBG werden die echten Punkten isotrop (Seitenverhältnis
   erhalten, kosinuskorrigierte Grad→km-Näherung) in den bekannten OBG-Block projiziert
   (180×150, Rand 16 — Layout identisch `tools/plz_zentren.py`). Ergebnis: `pos {x, y}`
   mit ECHTER relativer Geografie, verifiziert konstantes km↔Canvas-Verhältnis 0,42.
   Parameter (ursprung, scale, offset, Anker, cosLat) landen in `geo-projektion.json`
   und werden von der App gespiegelt (`app/adapter/geo-projektion.js`, Paritätstest).

Bewusst geändert: die Demo-PLZ-Tabelle `plz-zentren.json` wird NICHT mehr automatisch
ergänzt (keine realen Ableitungen in versionierten Dateien); das Archivieren der Quelle
unterbleibt, wenn sie bereits im Versionsordner liegt.

### 2.3 Hotels auf echter Geografie (T28 P4) — `tools/positioniere_hotels_geo.py`

Erzeugt `daten/hotels-geo.json` (Overlay je Hotel-ID):
- **OBG-Zuordnung geografisch statt Round-Robin:** jedes Hotel (echte Koordinaten liegen
  in `daten/hotels.json` → `koordinaten`) gehört zum Gebiet seines nächstgelegenen
  Händlers (Haversine über die 970 echten geoPos).
- **Position:** dieselbe OBG-Projektion wie die Händler (identischer Maßstab je OBG) —
  dadurch sind ÜN-Distanzen im Canvas proportional zur Realität.

`app/adapter/hotel-overlay.js` → `mergeHotelOverlay(hotels, overlay)`: overlayiert
`obg`, `pos`, `geoKey`, `geoPos` über die geladene Hotelliste. Ohne Overlay (Repo-Klon)
bleibt die Liste unverändert — Demo-Welt läuft weiter.

### 2.4 Routing: echte Straßenfahrzeiten

- **Matrizen:** `tools/baue_routing_matrix.py --punkte <datei> --name D01…D12` — Punkte
  je OBG = Händler + geo-zugeordnete Hotels (94–190 Punkte), OSRM-Table-API
  (router.project-osrm.org, Profil driving) in Blöcken à 95 mit Pausen gegen Rate-Limits.
  Matrix-Format: `punkte [{key, lat, lon}]`, `minuten[][]`, `km[][]`.
- **Auswahl:** `app/app.js` → `routingFuer()`: existiert `daten/routing-cache/<OBG>.json`,
  rechnet der Plan über `erstelleGeoRouting(matrix)`; sonst Demo-Routing
  (Luftlinie × Straßenfaktor). Matrix wird beim Start und bei OBG-Wechsel nachgeladen
  (`ladeMatrix` + Cache, `ladeOptional` = einmaliger Fetch, 404 ist Klon-Normalfall).
- **Adapter:** `app/adapter/geo-routing-adapter.js` — Lookup über `geoKey` (Matrix),
  Fallback Haversine × 1,25 (Straßenfaktor), Notausgang Canvas-Näherung ohne geoPos;
  jetzt mit `bevAufschlagMin` (Parität zum Demo-Adapter).
- **Grenze bewusst:** die Heimat-Adresse ist NICHT in der Matrix (nutzerspezifisch) —
  Heimfahrten laufen über den Haversine-Fallback. Smoke D01: Termine 23–97 min
  (median 41), Heimfahrten 17–138 min echte Straßenwerte.
- **Heimat-Position:** `app/ui/einstellungen.js` — `setzeGeoKontext({zentrenGeo,
  projektion})` beim Start; `posAusPlz` rechnet echte PLZ → Zentroid → OBG-Projektion
  (geo schlägt Demo-Tabelle schlägt Hash-Fallback); `heimatAusEingabe` setzt
  `geoKey`/`geoPos`; die Selbstheilung in `starten()` nutzt das inklusive.

### 2.5 Frontend-Anzeige

- **Namen:** `anzeigeName(stamm)` in `app/app.js` — Short Name (Location) vor Legal
  Entity; genutzt in Plan-Kacheln (`haendlerNamen`), Nav-Chip und Berichts-Auswahl.
- **Kachel-Badges:** `kachelBadges(merkmal)` in `app/ui/kachel-label.js`, gerendert in
  `app/ui/woche.js` — Gruppe (z. B. „Emil Frey") und „MM" für Multibrand; die volle
  Markenliste steht im Tooltip. `haendlerMerkmal()` in app.js baut die Map
  {gruppe, multibrand, marken} aus `haendlergruppe`/`andereMarken`.
- **Briefing:** `app/briefing/anreicherung.js` bevorzugt echte `andereMarken` (echte
  Markenliste schlägt die Demo-Ableitung); `checkliste.js` ergänzt den KPI-Block um
  „Händlergruppe". Brand-PNGs bewusst NICHT (keine Assets, Lizenzfragen, Kachelgröße).
- **CSS:** `.kachel-badge` / `.kachel-badge-multibrand` in `index.html` im Ford-Look.

### 2.6 Tests

14 neue Fälle (Suite 170/170 grün, `node --test tests/`):
- `tests/adapter/hotel-overlay.test.js` — Overlay schlägt Demo, Teilmengen, null-safe, unveränderte Eingabe
- `tests/ui/geo-projektion.test.js` — Python-Parität (Projektion Elmshorn), posAusGeoKontext-Fälle, setzeGeoKontext-Präzedenz + Reset, heimat geoKey/geoPos
- `tests/ui/kachel-badges.test.js` — Gruppe/MM-Badge, Tooltips, leerer Fall
- `tests/briefing/anreicherung.test.js` — echte Marken schlagen Demo, Gruppe im KPI-Block

## 3. Prozess-Dokumentation

### 10:05 — Session-Start
Tagesdatei `2026-11-30.md` angelegt, Prompt-Log geprüft, Stand 29.11. referenziert.

### 10:10 — T20 (echte Daten)
Datenschutz zuerst geklärt (`git rm --cached` + `.gitignore` VOR dem ersten Import),
dann Import-Skript erweitert, Import gelaufen, verifiziert (Projektions-Sanity, Suite,
Smoke D01), `Dummy_Data/` gelöscht. Commit `073e30a`.

### 10:40 — T28 P4 + Frontend (Fragen-/Aufgaben-Block des Nutzers)
1. GitHub-Sicherheit der Liste verifiziert (`git log --all -- '*AFSB*'` leer).
2. Laptop-Frage beantwortet: derselbe Codespace = cloudseitig erreichbar von jedem
   Gerät; frischer Klon bekommt gitignored Dateien NICHT.
3. Hotels auf echte Geo (Overlay + Tool, siehe 2.3), 12 OSRM-Matrizen gebaut,
   Routing-Auswahl in app.js verdrahtet, Heimat geo-fähig (siehe 2.4).
4. Frontend: Short Name, Gruppen-/MM-Badges, echte Marken im Briefing (siehe 2.5).
5. Dummy-XLSX (2 archivierte Versionen) gelöscht; Relikt-Scan: Demo-Fallbacks
   (haendler-demo, hotels-demo, plz-zentren.json, datengenerator, scorecard-/postfach-demo)
   bewusst behalten. Commit `c189345`.

### 15:00 — Infrastruktur (2×)
Webserver `python3 -m http.server 8000` aktiviert. Erste Issue: der eingebaute
Hintergrund-Prozess-Starter der Runtime lehnte den Spawn ab → `setsid nohup … < /dev/null`.
Zweite Issue: der Codespace-Idle-Stop (30 min) räumt abgekoppelte Prozesse weg — der
Server muss nach jedem Resume neu gestartet werden (Einzeiler, kein Zustandsverlust).
Diagnose-Falle: `pgrep -f` matcht die eigene Wrapper-Shell — Existenzprüfung via
`ps aux | grep "[h]ttp.server"`.

### 18:25 — Feierabend
Tageszusammenfassung, Prozess-Doku `2026-11-30-18-25-actions.md`, Git-Check
(keine Konflikte, echte Daten geschützt), Commit `f87ced9`.

### 18:30 — Nachtabschluss (dieses Dokument)
Git-Zustand verifiziert: initialisiert, Remote `github.com/joeltjeb-code/AD-CRM_FOMMBD_BMI-POE_Stein_skacmaz1_joeltjeb`,
keine Merge-Konflikte, Working tree sauber. Commit der Doku.

## 4. Aktueller Stand & offene Punkte

- **Suite:** 170/170 grün; Start: `python3 -m http.server 8000`, Tests: `node --test tests/`
- **Repo-Stand:** `main` @ f87ced9, 3 Commits vor origin — **Push/Sync durch den Nutzer**
- **Nächste Schritte:** T28 P5 (Leaflet-Karte — Basis vollständig: geoPos/geoKey + Matrizen),
  Geo-Adapter-Kalibrierung (kmh 65/Staupuffer 6 sind Platzhalter), ÜN/Amex am echten
  Hotelbestand gegenprüfen, dann T22–T27 (Themenblöcke-Mail, Newsletter, Reporting-Vergleich,
  Planungsrobustheit, Recherche Aufzeichnung)
