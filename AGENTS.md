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
- **Nächste Schritte:** Weiter offen: T22–T24, T26–T27, T29–T33 (siehe oben), Händlerliste-Updates per Upload/OCR-Key. T18–T21, T25, T28 P1–P5 (inkl. Leaflet-Karte), T34, T35 sind abgeschlossen; **Routenparameter kalibriert 30.12.** (Geo-Adapter gegen 128.318 OSRM-Paare D01–D12: `STRASSENFAKTOR 1.32`, `kmh 95`, `Puffer 12 min`); **ÜN/Amex gegen echten Hotelbestand geprüft 30.12.** (760 Hotels: 298 mit Amex-Wert, Ausschlüsse greifen; Bug gefixt: ÜN/Reihenfolge übergeben volle Objekte mit geoKey/geoPos ans Geo-Routing, „Das Stue“ matcht Marriott); Suite 198/198. jsdom lokal via `npm i jsdom --no-save` (node_modules gitignored).
- **Expertengespräch (29.11., Doris/Jane-Team):** Anforderungen in `docs/hausarbeit/berichte/2026-11-29-expertengespraech-doris-anforderungen.md` dokumentiert; daraus neue Tasks:
  - **T21 (abgeschlossen 29.11.) — Fokuspartner-Priorisierung:** Kadenz je Händler in `app/planung/auswahl.js`: ab ~2.500 Durchgängen 40 Tage (4–6 Wochen-Rhythmus), manuelle `intensitaet` ('hoch' → 40, 'niedrig' → 120) übersteuert die Ableitung, Legacy `prio: true` bleibt kompatibel; Fälligkeits-Sortierung mit Durchgänge-Tiebreak; 5 neue Tests (136/136 grün), Smoke gegen die echte 972er-Basis ok. Datenfelder `durchgaenge`/`intensitaet` kommen mit T20/T25 in die Stammdaten — ohne sie verhält sich die Planung exakt wie vorher.
  - **T22 — Nachbereitungsmail mit Themenblöcken:** anklickbare thematische Kacheln → Textvorschläge, sprachlich aufeinander abgestimmt, zusammengefügt zu einem Mail-Entwurf; baut auf dem T18-Text-Adapter auf.
  - **T23 — Vorbereitungs-„Newsletter“:** neue Infos (Mails, Webinare, FSA-Statusmeldungen, Händleraktionen) automatisch als Stichpunktübersicht je Termin, verglichen mit dem zuletzt versendeten Status; ergänzt das Briefing.
  - **T24 — Reporting-Vergleich:** aktueller vs. vorheriger Report → Änderungstabelle als Gesprächsgrundlage (TVA-Entwicklung).
  - **T25 (abgeschlossen 29.11.) — Händler-Anreicherung (Demo):** `app/briefing/anreicherung.js` (deterministisch je Händler-ID: Durchlaufquote, Mehrmarken, Standorttyp, Potenzial) + 3 SVG-Demo-Avatare im Briefing; Suite 142/142. Echte KPI-Werte folgen mit T20.
  - **T26 — Planungsrobustheit:** kurzfristige Absagen/Verschiebungen als First-Class-Szenario (Termin kippt → Plan zieht nach); Doris' Hauptgrund, auf Excel zurückzufallen.
  - **T27 — Recherche Gesprächsaufzeichnung:** Datenschutz, Händler-Akzeptanz, Sprechererkennung als Positionspapier; kein Code im Prototyp.
  - **T28 — Geo-Umstellung: Planung auf echter Karte** (Spec: `docs/superpowers/specs/2026-11-29-geo-echte-karte-design.md`): **P1–P5 abgeschlossen.** P4 (30.11.): Händler/Hotels/Heimat mit `geoPos`/`geoKey`, OSRM-Matrizen je OBG, Geo-Routing wenn Cache da. **P5 (30.12.): Leaflet-Karte im Plan-Tab** — Leaflet 1.9.4 lokal vendored (`app/vendor/leaflet/`, Lizenz in `THIRD_PARTY_LICENSES.md`), `app/ui/karte.js` (`baueKartenDaten` rein testbar + `rendereKarte` Leaflet-Wrapper): Händler/Hotels/Heimat als Pins an ihren **echten Latitude/Longitude aus der AFSB-Liste** (gebäuustenau, nicht PLZ-Zentroid; Tooltip: Legal Name + Händlercode + Adresse + Gruppe), Farbe: im Plan / nicht im Plan / Hotel / Heimat; Tagesrouten als WGS84-Polylines je Woche farbcodiert, Pin-Klick → Briefing, OSM-Kacheln (Netz nötig, sonst Hinweis). Demo-Welt ohne Geo-Dateien zeigt nur Hinweis. **Datenschutz verifiziert 30.12.:** echte Daten (`daten/haendler.json`, `hotels-geo.json`, `geo-projektion.json`, `routing-cache/D*.json`, `betreuungslisten/*AFSB*`) sind gitignored und nicht getrackt — ins öffentliche Repo gelangen nur Demo-Daten + öffentliche PLZ-Zentroiden (WZB/Destatis). Suite 194/194.
  - **T29 — Modulare Daten-Schnittstelle (angelegt 17.12., offen):** Modulare, erweiterbare Schnittstelle zum Auslesen externer Datenquellen: **Microsoft Teams, Google Cloud Platform (GCP), Outlook, SharePoint und OneDrive**. Baut auf dem bestehenden Adapter-Muster auf (`app/adapter/`): ein Connector je Quelle hinter einem gemeinsamen Interface, damit Quellen austauschbar und später ergänzbar sind. Vorher klären: Auth pro Quelle (Microsoft Graph für Teams/Outlook/SharePoint/OneDrive, Google-APIs für GCP), Key-Handling wie bei T18 (nur Runtime-Konfig, keine Secrets im Repo), Datenschutz (keine echten Inhalte committen). Priorisierung der Quellen offen (Outlook war ursprünglich Phase 2, zurückgestellt — geht jetzt in T29 auf).
  - **T30 — Abfahrtsempfehlung „Wann fahre ich zum Termin los?" (angelegt 17.12., offen):** je Termin eine konkrete Abfahrtszeit ableiten — echte Fahrzeit aus der Geo-Matrix (T28) + Puffer (siehe T33), angezeigt in Plan-Kachel/Briefing; berücksichtigt, ob vorher ein Termin liegt oder Start von Heimat/Hotel.
  - **T31 — Spracheingabe/Sprachmemo → KI-Bericht (angelegt 17.12., offen):** im Bericht-Tab Spracheingabe (Mikrofon) oder MP3-Import eines Sprachmemos; Transkription + KI-Auswertung erzeugt Stichpunkte/Vorbelegung für den Bericht (baut auf dem T18-Text-Adapter auf, Key nur Runtime-Konfig). Randfrage: Browser-SpeechRecognition vs. Datei-Upload + Transkriptions-API.
  - **T32 — E-Mail-Personalisierung + E-Mail-Analyse (angelegt 17.12., offen):** (1) Nachbereitungsmails sprachlich an Softskills/Wissen des jeweiligen Händlers anpassen (baut auf T22 auf); (2) Analyse der E-Mails eines Händlers und Übertragung der Erkenntnisse in den Softskills-Tab. Echter Mail-Zugriff hängt an T29 (Outlook-Connector).
  - **T33 — Zusatzpuffer zwischen Terminen (angelegt 17.12., offen):** konfigurierbarer Zusatzpuffer 15–30 min zwischen den Terminen (Verzögerungen, Stau, Ladepausen, Verpflegung), zusätzlich zum bisherigen Wechselpuffer (aktuell Platzhalter 6 min); als Einstellungs-Regler, zusammen mit der Geo-Adapter-Kalibrierung abstimmen; Grundlage für die Abfahrtsempfehlung T30.
  - **T34 — Drag & Drop: Terminverschiebung robuster + Zeiten dynamisch (abgeschlossen 30.12.; konkretisiert T26):** Nutzerfeedback aus der Demo (17.12.): Verschieben von Terminen bereitete Probleme, Zeiten wurden nicht dynamisch angepasst. Relevanter Code: `onMove` in `app/app.js` (~Zeile 155, Drop in `app/ui/woche.js`) — dort wird per `besteEinsattposition` + `frischauf()` neu gerechnet; zu prüfen: zieht `frischauf` wirklich alle Folgetermine/Fahrzeiten nach (auch Ziel-Tag), werden ÜN/Startort/Heimfahrt des Ziel-Tags neu bewertet, Fehlerfälle (Quelle nicht gefunden, Verschieben auf denselben Tag, abgewählte Tage), Slot-Genauigkeit des Drops (aktuell nur Tag-Ebene). Vorgehen: Fehler im Browser reproduzieren → fixen → Regressionstests (Node) für Verschiebe-Fälle; danach T26-Fall „Termin kippt kurzfristig" mit derselben Mechanik.
  - **T35 — Schaltflächen-Audit (abgeschlossen 30.12., jsdom-Teil; manuelle Browser-Runde durch Nutzer offen):** systematischer Funktionstest ALLER interaktiven Elemente (Plan: Drag & Drop, Textbefehl, Kacheln; Briefing/Bericht: Buttons, Freigabe, Modals; Stammdaten: Import/Reset; Einstellungen: Amex-Toggle, Geo-Kontext, Abwesenheiten; Infodist: Anhängen/Entfernen; Navigation/Tab-Wechsel). Vorgehen: jsdom-Tests je Button (Handler vorhanden + Wirkung), manuelle Browser-Runde des Nutzers, Defektliste dokumentieren und abarbeiten.
