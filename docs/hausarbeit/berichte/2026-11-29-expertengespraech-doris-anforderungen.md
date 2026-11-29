# Expertengespräch Außendienst (Doris) – Anforderungen – 29.11.2026

Gespräch zwischen Doris (Außendienst), Jan und Seleyna; Notizen vom Nutzer am
29.11.2026 in den Workspace gegeben. Dieses Dokument hält die Anforderungen fest
und leitet daraus die Tasks T21–T27 ab (gepflegt in AGENTS.md „Nächste Schritte“).

## 1. Planungsrealität und Planungsgrenzen

**Beobachtung:** Doris plante Besuchsgebiete, Termine, Fahrzeiten und
Übernachtungen zunächst mit KI (Startadresse, Startzeit, 3 Termine/Tag Di–Fr,
Besuchsdauer, Rückkehr nach Bielefeld, i. d. R. 2 Übernachtungen/Woche,
Adressdaten, Ladepunkt-Bedarf → Cluster wie Bielefeld/Paderborn oder
Niedersachsen). Sie stellte wegen **kurzfristiger Absagen/Verschiebungen** und
**fehlender realistischer Fahrzeiten** auf ein selbst gebautes Excel-Reporting um
(Händler-/Gruppennummern, Standorte, Ansprechpartner, Besuchsstatus per Farbe:
erledigt / ausgefallen / geplant).

**Konsequenz für die App:**
- Die Routenplanung muss gegen Absagen und Verschiebungen robust sein — ein
  statischer Wochenplan ist in der Praxis sofort wertlos, wenn ein Termin kippt.
  → Plan muss leicht umplanbar bleiben (Textbefehl/Drag & Drop existiert schon,
  Absagen-Szenario fehlt).
- Fahrzeiten auf Dummy-Geografie sind bekanntes Manko → T20 (echte Händlerdaten)
  bleibt der Hebel; danach Kalibrierung neu prüfen.
- Das Excel-Reporting (Besuchsstatus je Händler) ist der Realitäts-Anker: eine
  Status-Pflege (erledigt/ausgefallen/geplant) im Interface entspricht Doris'
  tatsächlichem Workflow.

**Folgeaufgabe an Doris (nicht dev):** Eingaben/Parameter der ursprünglichen
KI-Routenplanung an Jan/Seleyna senden.

## 2. Händlerpriorisierung / Fokuspartner-Logik

- Betreuungsliste enthält Einteilung nach **Fokuspartnern**; Ausgangspunkt sind
  die **Durchgänge**. Größere Partner mit ca. **2.500+ Durchgängen** werden
  typischerweise **alle 4–6 Wochen** besucht.
- Die reine Größenklasse wird ergänzt durch die **individuelle Einschätzung**:
  Entwicklungs-/Unterstützungswunsch → häufiger; kein Interesse oder fehlende
  Ressourcen → seltener.
- Beispiel: kleiner Partner mit Geschäftsführerwechsel, seit April live,
  Entwicklungswunsch — C-Partner, wird aber wie B behandelt und häufiger
  besucht.
- Seleyna/Jan: Durchgänge + Fokuspartnerlogik + Doris' Einschätzung zur
  Betreuungsintensität sollen als Planungsgrundlage in die Anwendung.

**Konsequenz:** Priorisierung der Planung über `Durchgaenge` (Schwelle ~2.500 →
Besuchsrhythmus 4–6 Wochen) plus manuelle Intensitäts-Einstufung je Händler. Das
ersetzt/er konkretisiert die offene Idee „Prio-Liste als Datei“: die Prio wird
aus Daten + Einschätzung abgeleitet, nicht nur als Handliste gepflegt.

## 3. Vorbereitung (montags) — „Newsletter“/Themenübersicht

- Doris bereitet montags die Wochentermine vor: Prioritäten von Laura prüfen,
  Stichpunkte erstellen, Zusammenfassung des letzten Termins in einen neuen
  Mailentwurf übernehmen (offene Punkte vor dem Besuch verfügbar).
- **Reporting-Vergleich:** für die TVA-Entwicklung lädt sie den aktuellen und den
  vorherigen Report in ein LLM, lässt Änderungen vergleichen und nutzt das als
  tabellarische Grundlage fürs Händlergespräch. Explizit als Funktionswunsch
  benannt.
- **Informationsaufbereitung:** neue Inhalte (Mails, Webinare, FSA-Statusmeldungen
  von Norbert Gasper, Händleraktionen) automatisch sammeln und als Bullet Points
  aufbereiten, verglichen mit dem zuletzt versendeten Status. Seleyna nennt das
  einen „Newsletter“ — eine laufend aktualisierte Themenübersicht je Termin.
- Wichtig: die Inhalte sind besonders hilfreich, wenn sie **im Termin direkt**
  mit dem Händler besprochen werden.

**Konsequenz:** Vorbereitungsassistent im Briefing erweitern — Stichpunktliste
„Was ist neu seit dem letzten Termin“ (Quellen: Infopool/Postfach, FSA-Status,
Aktionen), plusReporting-Vergleich als eigene Baustelle (alt/neu → Änderungstabelle).

## 4. Nachbereitung / Mailerstellung

- Doris hält je Fokusprodukt **Mail-Vorlagen** mit relevanten Anhängen; Inhalte
  aus Teileworkshops und Tagungen eingearbeitet. Bei Folgeterminen antwortet sie
  auf die vorherige Mail.
- Nachbereitung: Status aktualisieren, bestehende To-dos als Bullet Points
  übernehmen, Maßnahmenplan anpassen; Reststruktur bleibt, Formulierungen
  persönlich anpassen.
- **Wunsch ans Interface:** thematische Kacheln/Blöcke, anklickbar; ausgewählte
  Themen erzeugen Textvorschläge, die sich sprachlich aufeinander abstimmen und
  zu einer vollständigen Mail zusammenfügen.
- **Notizbasiert:** Notizen einfügen → Anwendung erkennt Themen (z. B.
  Windschutzscheiben, Wischerdisplays), wählt passende Textblöcke und kombiniert
  einen Entwurf. (Basis dafür: T18 text-adapter ist genau dieser Pfad —
  Stichpunkte → Felder + Themen-Klassifikation.)

## 5. Gesprächsdokumentation / Datenschutz

- Wunsch: Händlergespräche wie Teams-Meetings aufzeichnen und automatisch
  zusammenfassen (weniger manuelle Notizen in OneNote/Outlook/Notizbuch).
- Offene Punkte: Aufzeichnung wird derzeit nicht genutzt, evtl. intern wie bei
  Händlern nicht erwünscht; Umgang mit internen Daten; Vertrauen/Akzeptanz vor
  Ort.
- Sprechererkennung beim Vor-Ort-Termin (wer spricht wann?) war im Gespräch
  offen.
- **Konsequenz:** im Prototyp nicht umsetzen; nur Recherche/Positionspapier
  (Datenschutz, Akzeptanz, Sprechererkennung). Jan lenkte im Gespräch bereits in
  diese Richtung: Themen-Auswahl und -Dokumentation im Interface.

## 6. Ideen der Teampartnerin (29.11.)

1. **Händler-KPIs im Briefing:** Durchlaufquote bzw. Anteil an Durchlauf in DE,
   Mehrmarken (ja/nein bzw. welche), Standorttyp — „eine Kategorie hatten wir
   ja schon“ (Betreuungskategorie). → Anreicherung der Händlerstammdaten +
   Anzeige im Briefing; wirkt komplexer und konkreter.
2. **Kontakt-Fotos:** Foto von Ansprechpersonen hinterlegen. Real schwer zu
   beschaffen, für die Demo aber machbar: 3 Demo-Fotos mit Namen. Bei ~95
   Händlern je OBG und mehreren Ansprechpartnern hilft die visuelle Erinnerung
   im Briefing („lebedinger“ = lebendiger im Interface).
3. **Potenzial-Anzeige:** Feld wie „hat ein Potenzial von …“ — hinterlegt (nicht
   wirklich berechnet), damit es im Briefing so wirkt, als hätte die KI es
   selbst berechnet.

*Hinweis (AGENTS.md-Regel „Nur ausgedachte Daten“):* KPIs, Fotos und Potenziale
ausschließlich als Demo-Datenmodell-Pflichtfelder mit erfundenen Werten umsetzen,
keine echten Firmen-/Personendaten.

## 7. Abgeleitete Tasks (in AGENTS.md gepflegt)

| Task | Thema | Quelle |
|------|-------|--------|
| T21 | Fokuspartner-Priorisierung: Durchgänge (≥~2.500 → 4–6 Wochen-Rhythmus) + manuelle Intensitäts-Einstufung in Planung; ersetzt die Prio-Listen-Idee | Abschnitt 2 |
| T22 | Nachbereitungs-Mail mit Themenblöcken: Kacheln → Textvorschläge, sprachliche Abstimmung, Mail-Zusammenfügung; baut auf T18-Adapter | Abschnitt 4 |
| T23 | Vorbereitungs-„Newsletter“: neue Infos (Mails, Webinare, FSA-Status, Aktionen) als Stichpunkte je Termin, Vergleich mit letztem Stand | Abschnitt 3 |
| T24 | Reporting-Vergleich: alt vs. neu → Änderungstabelle als Gesprächsgrundlage | Abschnitt 3 |
| T25 | Händler-Anreicherung: KPI-Felder (Durchlaufquote, Mehrmarken, Standorttyp), Potenzial-Feld, 3 Demo-Kontakt-Fotos | Abschnitt 6 |
| T26 | Planungsrobustheit: Absagen/Verschiebungen als First-Class-Szenario (Termin kippen → Plan nachziehen) | Abschnitt 1 |
| T27 | Recherche Gesprächsaufzeichnung: Datenschutz, Akzeptanz, Sprechererkennung (Positionspapier, kein Code) | Abschnitt 5 |

Offen im Team (kein Dev-Task): Planungsparameter von Doris besorgen; Update an
Doris nach Prototyp-Fertigstellung.
