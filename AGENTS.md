# Project Guide for Vibe

This repository is a starter kit for coding with Vibe Code at a hackathon.

## Session-Start (PFLICHT, vor allem anderen)

Sobald eine Session beginnt, tue dies als Erstes, bevor irgendwelche anderen
Aufgaben laufen:

1. Prüfe, ob `docs/hausarbeit/tagebuch/[HEUTE].md` existiert (HEUTE = aktuelles
   Datum, YYYY-MM-DD). Falls nein: lege sie an, orientiere dich am Format der
   bisherigen Tagesdateien und trage die Startzeit ein.
2. Prüfe, ob `docs/hausarbeit/prompts/prompt-log.md` existiert; falls nein:
   lege es mit Header an.
3. Bestätige dem Nutzer in einem Satz, dass die Tagesdatei steht.

Eine fehlende Tagesdatei am Session-Start ist ein Fehler, kein Sonderfall.
Formate und Details: `.vibe/skills/dokumentation/SKILL.md`

## How to work here

Devstral is capable but smaller than the largest frontier models, so it does
best with structure. Follow these defaults:

- Start in plan mode. Let the agent lay out the steps before it changes files.
- Gather requirements before writing code. Use the brainstorming skill for
  anything new.
- Write a test before the implementation when you can. Use the
  test-driven-development skill.
- Do not claim something works until you have run it. Use the
  verification-before-completion skill.
- Keep prompts small and specific. One clear task beats one big vague request.

## Skills and tools

Skills live in `.vibe/skills` and are invoked when they fit the task, so this
file does not repeat their content. MCP servers (your tools for real docs, the
browser, and the web) are listed by `/mcp`. Keep secrets in `~/.vibe/.env`,
never in this repository.

## Außendienst-Assistent

- Einfache Web-App mit HTML/JS und lokalen JSON-Dateien im Codespace.
- Ein Nutzer: Außendienst.
- **Briefing vor Termin**: Letzte Gespräche, Vereinbarungen, offene Aufgaben, KPIs, korrekte Anrede (aus Wissensbasis).
- **Bericht nach Termin**: Stichpunkte eingeben → fertiger Bericht mit: Händler, Datum, Teilnehmer, Themen, Vereinbarungen, Aufgaben (Verantwortlicher + Frist), offene Punkte.
- **Freigabe & Wissensbasis**: Geprüfte Berichte werden in der Wissensbasis gespeichert und beim nächsten Briefing mitgenutzt.
- **Daten**: Nur ausgedachte Daten, keine echten Firmen- oder Personendaten.
- Die App holt Daten nur über einen Adapter, damit man später die Datenquelle austauschen kann, ohne den Rest zu ändern.
- **Routenplanung** (Spec: `docs/superpowers/specs/2026-11-16-routenplanung-design.md`): Wochenplanung Di–Fr mit je 3 Händlerbesuchen, Kaskade Cluster → Fälligkeit → Prio, Tagesskelett 8:30–16:00, Übernachtung Heimat vs. Hotel mit Präferenzen, Nachbesserung per Drag & Drop oder Textbefehl.

## Dokumentation

- Automatische Dokumentation jeder fertigen Aufgabe in `docs/hausarbeit/` (siehe `.vibe/skills/dokumentation/SKILL.md`).
- Tagesdatei wird bei Session-Start in `docs/hausarbeit/tagebuch/[heute].md` angelegt.
- Bei "Feierabend": Finale Zusammenfassung + Commit aller Änderungen (gemäß Dokumentations-Skill).

## Aktueller Stand

*Letzter Stand (22.11.2026, Branch `main`, Suite 131/131 grün):*
- **Routenplanung:** Planungslogik getestet (Cluster → Fälligkeit → Prio, Tagesskelett mit Wechselpuffer + Mittagspause, Übernachtung Heimat/Hotel mit Präferenzen), 4-Wochen-Plan, Drag & Drop mit Trickle-Down und bester Einsattposition, Textbefehle, Abwesenheiten je Tag/Woche (KW-Anzeige).
- **Briefing / Bericht / Infos:** Briefing mit KPIs + Pflichthemen + Schnellblatt, Bericht mit Feldblöcken, Händlernummer-Maske, Folgetermin-Maske, Teilnehmer-Vorschlägen, **KI-Vorschläge-Button (T18: Stichpunkte → Feldvorbelegung + Fokuspunkt-Klassifikation, Mistral-Call mit Heuristik-Fallback, Key nur Runtime-Konfig)**, Freigabe → Wissensbasis, Info-Verteilung per Postfach-Anhängen.
- **Datenbasis (T20, 30.11. abgeschlossen):** ECHTE Betreuungsliste — `daten/betreuungslisten/DEU_AFSB List_DIDexport.xlsx` (DID-Export, 970 aktive Händler, D01–D12, echte PLZ + Latitude/Longitude) importiert via `tools/import_betreuungsliste.py` (neue Spaltenzuordnung: Mkt Dlr Code → id, Legal Entity/Trade Name → name, Category → kategorie, Typ, Other Brands → `andereMarken`). **Datenschutz: `daten/haendler.json`, die echte Quelldatei und `daten/geo-projektion.json` sind via `.gitignore` ausgeschlossen (`git rm --cached` für haendler.json) — NIEMALS committen/pushen.** Die App fällt ohne `haendler.json` auf `haendler-demo.json` zurück (Klons der Repo sehen die Demo-Welt). Händler tragen jetzt `geoPos {lat, lon}` + `geoKey` (id) für T28 P4; `pos` (Canvas) = Projektion der echten relativen Geografie in den OBG-Block (isotrop, Verhältnis ~0,42 km↔LE, Parameter in `daten/geo-projektion.json`). Demo-Daten bleiben Fallback (`haendler-demo.json`); `Dummy_Data/` gelöscht. **Stammdaten-UI:** Nav-Dropdown „Stammdaten" (links neben Plan) mit „Manueller Import" (eigene Seite, KI-Spaltenzuordnung + 10-Zeilen-Vorschau) und „Zurücksetzen" (Warn-Modal, Fragen vor der Löschung).
- **PLZ-Einordnung (Spec 3.3):** `daten/plz-zentren.json` (statisch, 946 Einträge je OBG) — `posAusPlz` nutzt Lookup mit identischem JS/Python-Fallback (`tools/plz_zentren.py`), Import-Skript pflegt die Tabelle automatisch; kalibriert auf median 30 / p95 108 / max 162 min (echter Planer, alle 12 OBGs).
- **Start:** `python3 -m http.server 8000`, App im Browser; Tests: `node --test tests/` (131).
- **Hotelbasis (22.11./29.11.):** `tools/import_hotels_accor.py` importiert den Accor-Export (`daten/Hotels/Accor_Export_22112026.csv`) — nur DE + Status Open (342 Häuser); `tools/import_hotels_overpass.py` liest den Overpass-Turbo-Export (`daten/Hotels/DACH_Hoteltexport_OverpassTurbo.xlsx`, Blatt Output; DE-Filter: Land → 5-stellige PLZ → Grenzbox) und kombiniert beide in `daten/hotels.json` — **760 Häuser** (342 AC- + 418 OSM-, Overpass ohne Öffnungsstatus); App lädt `daten/hotels.json` mit `hotels-demo.json` als Fallback.
- **Übernachtung/Startort (22.11. gefixt):** Hotelauswahl ohne Cluster-Index-Abgleich (`uebernachtung.js`), Gebiets-Zuschnitt zentral über `hotelsFuerObg()` (Planer + App-Kontext); Hotels stehen an PLZ-Zonen-Ankern (`tools/positioniere_hotels.py`); Heimat-Position wird beim Start selbstheilend aus PLZ+OBG neu gerechnet. **Amex Platinum Toggle (29.11.):** Einstellungen-Checkbox; bei angewählter Karte gewichtet `app/planung/amex.js` die Hotelwahl nach Ketten-Benefits (Quelle: `daten/Hotels/Amex Platinum Hotelbenefits.docx` — inkl. Ausschlüssen wie Hampton-Frühstück, ibis-Upgrade, Meliá 2-für-1 für Einzelpersonen); Plan-ÜN-Zeile zeigt den wirksamen Vorteil.
- **Echte Geografie komplett (T28 P4, 30.11.):** **Hotels** geografisch zugeordnet + projiziert — `tools/positioniere_hotels_geo.py` erzeugt `daten/hotels-geo.json` (gitignored Overlay: OBG = Gebiet des nächstgelegenen Händlers, Canvas-`pos` per OBG-Projektion, `geoKey`/`geoPos`); App merged das Overlay über `daten/hotels.json` (`app/adapter/hotel-overlay.js`), ohne Overlay läuft die Demo-Welt. **Fahrzeiten:** OSRM-Matrizen je OBG (`tools/baue_routing_matrix.py --punkte … --name DXX` → `daten/routing-cache/D01–D12.json`, gitignored; Punkte = Händler + geo-zugeordnete Hotels) — `routingFuer()` wählt Geo-Routing, wenn die Matrix existiert: Händler↔Händler/Hotel = ECHTE Straßenwerte, Heimat↔Ziel = Haversine-Fallback (Heimat ist nicht in der Matrix). **Heimat:** PLZ → echter Zentroid + OBG-Projektion (`app/adapter/geo-projektion.js`, `setzeGeoKontext`, selbstheilend beim Start inkl. `geoPos`/`geoKey`). `daten/plz-zentren.json` (Demo-Canvas) bleibt für Repo-Klons eingefroren.
- **Frontend-Anzeige (30.11.):** Kacheln/Chip/Briefing zeigen den **Short Name (Location)**, sonst die Legal Entity (`anzeigeName`); Kachel-Badges für **Händlergruppe** (z. B. Emil Frey) und **Multibrand** („MM", Markenliste im Tooltip) via `kachelBadges`; Briefing-KPI nutzt echte `andereMarken` statt der Demo-Ableitung und listet die Händlergruppe. Brand-PNGs bewusst NICHT in der Kachel (keine Assets, Lizenzfragen, Platz) — Text-Badges, Icons höchstens mit der Leaflet-Karte (P5).
- **Nächste Schritte:** **P5 — Leaflet-Karte** (echte Karte im Plan-Tab; Basis jetzt vollständig: `geoPos`/`geoKey` für Händler, Hotels, Heimat + Matrizen). **Routenparameter kalibrieren** (kmh/Staupuffer des Geo-Adapters an die Wirklichkeit; demo-kalibrierte Werte 65 kmh/6 min sind Platzhalter). ÜN-Präferenzen/Amex am echten Hotelbestand gegenprüfen. Weiter offen: T22–T27 (siehe oben), Händlerliste-Updates per Upload/OCR-Key; danach Outlook-Anbindung (Phase 2, zurückgestellt). T18–T21, T25, T28 P1–P4 sind abgeschlossen.
- **Expertengespräch (29.11., Doris/Jane-Team):** Anforderungen in `docs/hausarbeit/berichte/2026-11-29-expertengespraech-doris-anforderungen.md` dokumentiert; daraus neue Tasks:
  - **T21 (abgeschlossen 29.11.) — Fokuspartner-Priorisierung:** Kadenz je Händler in `app/planung/auswahl.js`: ab ~2.500 Durchgängen 40 Tage (4–6 Wochen-Rhythmus), manuelle `intensitaet` ('hoch' → 40, 'niedrig' → 120) übersteuert die Ableitung, Legacy `prio: true` bleibt kompatibel; Fälligkeits-Sortierung mit Durchgänge-Tiebreak; 5 neue Tests (136/136 grün), Smoke gegen die echte 972er-Basis ok. Datenfelder `durchgaenge`/`intensitaet` kommen mit T20/T25 in die Stammdaten — ohne sie verhält sich die Planung exakt wie vorher.
  - **T22 — Nachbereitungsmail mit Themenblöcken:** anklickbare thematische Kacheln → Textvorschläge, sprachlich aufeinander abgestimmt, zusammengefügt zu einem Mail-Entwurf; baut auf dem T18-Text-Adapter auf.
  - **T23 — Vorbereitungs-„Newsletter“:** neue Infos (Mails, Webinare, FSA-Statusmeldungen, Händleraktionen) automatisch als Stichpunktübersicht je Termin, verglichen mit dem zuletzt versendeten Status; ergänzt das Briefing.
  - **T24 — Reporting-Vergleich:** aktueller vs. vorheriger Report → Änderungstabelle als Gesprächsgrundlage (TVA-Entwicklung).
  - **T25 (abgeschlossen 29.11.) — Händler-Anreicherung (Demo):** `app/briefing/anreicherung.js` (deterministisch je Händler-ID: Durchlaufquote, Mehrmarken, Standorttyp, Potenzial) + 3 SVG-Demo-Avatare im Briefing; Suite 142/142. Echte KPI-Werte folgen mit T20.
  - **T26 — Planungsrobustheit:** kurzfristige Absagen/Verschiebungen als First-Class-Szenario (Termin kippt → Plan zieht nach); Doris' Hauptgrund, auf Excel zurückzufallen.
  - **T27 — Recherche Gesprächsaufzeichnung:** Datenschutz, Händler-Akzeptanz, Sprechererkennung als Positionspapier; kein Code im Prototyp.
  - **T28 — Geo-Umstellung: Planung auf echter Karte** (Spec: `docs/superpowers/specs/2026-11-29-geo-echte-karte-design.md`): Entscheidungen 29.11. — PLZ-Genauigkeit (anonymisierte Namen, echte Geografie), OSRM Demo-Server + Matrix-Cache. **P1–P3 umgesetzt** (echte PLZ-Zentren `daten/plz-zentren-geo.json` aus WZB/Destatis, Matrix-Skript `tools/baue_routing_matrix.py` + Testregion Regensburg, Geo-Routing-Adapter mit Haversine-Fallback; Suite 149/149). **Offen: P4** — Datenumstellung (Händler `geoPos`/`geoKey`, Hotels auf echte Koordinaten + geografische OBG-Zuordnung, `starten()` wählt Geo-Routing wenn Cache existiert) und **P5** Leaflet-Karte. P4/P5 setzen T20 voraus: die aktuelle Liste hat ~96 % erfundene PLZ — echte Karte braucht echte PLZ.
