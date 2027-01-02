# Prompt-Log

## 2026-10-29
- [18:30] "Hi, wir müssen zu unserem Projekt eine begleitende Hausarbeit schreiben und wollen, dass du von Anfang an mitdokumentierst, was wir machen. Also was wir eingeben, wie es geklappt hat und was alles nicht funktioniert hat, damit wir später daraus die Kapitel schreiben können. Geht das mit einem eigenen Skill? Ich habe gesehen, dass wir einen Brainstorming Skill haben. Nutze den und frage erst bevor du was neues baust oder veränderst"
  → Ergebnis: Brainstorming-Prozess gestartet, Anforderungen geklärt

- [18:35] "Option A. Also nach jeder Aufgabe und wenn ich Feierabend oder Schluss für heute sage eine ergänzende Zusammenfassung. Dabei will ich das einmal ausführlich haben mit Prompts, Entscheidungen, Ergebnissen, problemen und auch Abwegen und Fehlern. Vergiss dabei aber auch nicht die Learnings und wenn du kann screenshots zu erstellen."
  → Ergebnis: Dokumentationsfrequenz und Inhalt definiert

- [18:40] "Nimm bitte Option A aber stelle sicher, dass hausarbeit ein Unterordner ist. Ich will, dass ich ein Tagebuch pro Abend und die Prompts sammel"
  → Ergebnis: Speicherort `docs/hausarbeit/` als Unterordner festgelegt

- [18:45] "Ich hätte bitte Option C: Beides. Aber ich will die Prompts bitte wörtlich mit Zeitstempel in einem Promptlog haben und im Tagebuch reicht dann eine paraphrasierte Version und nur die wichtigsten Prompts des Abends wörtlich"
  → Ergebnis: Prompt-Log-Format definiert (wörtlich + Zeitstempel)

- [18:50] "Dann nur Option D, wenn man keine richtigen Screenshots machen kann. Die Prompts werden ja schon 1:1 gespeichert"
  → Ergebnis: Keine Screenshots, nur Text-Dokumentation

- [19:00] "Können wir uns an dieser Commit-Strategie orientieren: [Strategie des Freundes]"
  → Ergebnis: Commit-Strategie angepasst (Git init check, Merge Conflict check, alle Files commiten)

- [19:05] "Das Design Dokument hat immernoch das falsche Datum im Titel"
  → Ergebnis: Spec-Dateiname korrigiert auf `2026-10-29-dokumentation-design.md`

- [19:10] "Option B"
  → Ergebnis: Inline Execution für Implementierung gewählt

- [19:15] "Ja das sieht für mich als Laien gut aus"
  → Ergebnis: Design-Dokument genehmigt, Implementierung gestartet

- [20:30] "Ja lege das bitte für heute an"
  → Ergebnis: Erste Test-Dokumentation wird erstellt

## 2026-11-16
- [20:28] "Kurze Frage vorab: Steht in der Agents.md schon drin, dass du automatisch über den Skill dokumentiertst? Und hast du schon für heute die Tagesdatei angelegt?"
  → Ergebnis: Tagesdatei `2026-11-16.md` nachgetragen (letzte vom 31.10.), AGENTS.md verweist auf Dokumentations-Skill

- [20:33] "Ich will für den Außendienst diesen Agenten bauen. Er soll auf Basis einer Händlerliste die Routenplanung übernehmen können. Was waren die anderen Aufgaben, die ich bisher skizziert hatte?"
- [20:40] "Ich werde dir eine Händlerliste mit Adressen hochladen. Dort wirst du auch die Markt Händlernummern, z.B. DEU1M150 als unique identifier eines Händlerbetriebs finden. Perspektivisch wirst du diese Daten Live aus der Google Cloud Platform abrufen, wenn der Agent in ein Ford System transferiert wird. Der Außendiener soll einmal seine Heimatadresse hinterlegen aber auch andere Startorte wählen können. Die Idee ist, dass an einem Montag die Routenplanung für die kommenden Wochen gemacht wird. Dort sollen dann pro Tag von Di bis Freitag drei Händler besucht werden und der Außendiener kann entweder im Hotel schlafen, da sollte man auch Präferenzen hinterlegen können oder wieder an seiner Heimatadresse schlafen. Es wäre super, wenn der Agent einen Vorschlag macht, den man in dem Interface per Drag & Drop nachbessern kann oder auch über Texteingaben anpassen kann. z.B. wenn man Abends nicht mehr so weit zum Hotel fahren will oder man eher in der nähe des nächsten Morgens Termin im Hotel übernachten will. Reicht dir das so an Fähigkeiten?"
- [20:50] "Man soll in der Regel drei Betriebe pro Tag besuchen. Die Besuche dauern ca 90 Minuten, manchmal auch 120. Das Pensum für eine Woche sind also 12 Händler (3 Besuche auf vier Tage von Di bis Fr). Ein Gebiet hat 85 bis 95 Betriebe und es sollen alle ca einmal pro Quartal besucht werden. Es gibt auch Prio Betriebe, die dann öfter als einmal pro Quartal angefahren werden. Die oberflächliche Routenplanung findet in der Regel immer mehrere Wochen im voraus statt"
  → Ergebnis: Planungslogik konkretisiert (12 Besuche/Woche, ~90 Betriebe/Gebiet, Quartalsrhythmus + Prio); Frage nach Auswahlogik + Hotelquelle offen

- [21:00] "Grundsätzlich nach regionalen Clustern, um die Fahrzeiten zu verringern und dort dann nach erst nach Fälligkeit und dann nach Prio. Wenn der erste Termin in der Regel so für 8:30/9:00 Uhr Morgens angesetzt ist und der letzte so gegen 15/16 Uhr startet und jeder Termin so circa 90 bis 120 Minuten lang ist haben die Fahrzeiten zwischen den Terminen auch ein natürliches Limit, um alles mit einer Marge für Staus, ggf Ladestops bei BEV Fahrzeugen zu schaffen"
  → Ergebnis: Auswahlogik (Cluster → Fälligkeit → Prio) + Tagesskelett (8:30–16:00, 3 × 90–120 min) festgelegt; letzte offene Frage: Hotelquelle/Präferenzen

- [21:15] "Kannst du für die Hotelquelle auf Google Maps, etc zugreifen? Ich habe jetzt per se keine Liste. Der ADler soll eine Präferenz hinterlegen können auf Basis fester Lieblingshotels pro region, Maximale Entfernung zum ersten Termin am nächsten Morning, Benefits bei Hotelstati oder Kreditkarten Treueprogrammen und best case auch noch nach Preis pro Nacht, wenn du über Booking.com, etc darauf Zugriff erhalten kannst"
  → Ergebnis: Kein Zugriff auf Maps/Booking möglich → fiktive Hotel-Daten mit vollständigem Präferenz-Datenmodell; Klärungsrunde abgeschlossen, Entwurf folgt

- [21:20] "Dann nehmen wir doch Ansatz B, wenn das dein Vorschlag ist"
  → Ergebnis: Architektur festgelegt: modulares HTML/JS ohne Build-Schritt; Design-Dokument folgt

- [21:30] "Das klingt für mich in Ordnung als Spec"
  → Ergebnis: Spec geschrieben (2026-11-16-routenplanung-design.md), Selbstreview + AGENTS.md-Update; Implementierungsplan folgt nach Spec-Review

- [21:50] "mach den Plan."
  → Ergebnis: Implementierungsplan erstellt (12 TDD-Tasks, docs/superpowers/plans/2026-11-16-routenplanung.md), Selbstreview durchgeführt

- [22:00] "Inline (meine Empfehlung) — Ich arbeite die Tasks hier direkt ab, mit Teil-Commits je Task und Checkpoints."
  → Ergebnis: Alle 12 Tasks auf feature/routenplanung ausgeführt, 26 Unit-Tests grün

- [22:25] "Das klingt für mich soweit okay. Bitte merge nach main"
  → Ergebnis: Merge-Commit 7add03d, Tests nach Merge grün; nicht gepusht (Sync durch Nutzer)

- [21:14] "Schluss für heute"
  → Ergebnis: Tageszusammenfassung + Prozess-Doku (2026-11-16-21-16-actions.md), Abschluss-Commit

- [14:33] "Kurze Frage vorab: Steht in der Agents.md schon drin, dass du automatisch über den Skill dokumentierst? Und hast du schon für heute die Tagesdatei angelegt?"
  → Ergebnis: Tagesdatei 2026-11-17 angelegt, Prompt-Log geprüft (vorhanden), Status aus AGENTS.md bestätigt
- [15:17] "Ich habe gerade die Excel DEU_Betreuungsliste_20260924_GH_Dummy als Referenz hochgeladen"
  → Ergebnis: Excel analysiert (1036 Händler, 60 Spalten, eindeutige Markt Händlernummer DEUxxxxx); Mapping-Fragen ans Datenmodell dokumentiert

- [15:17] Mapping-Antworten: Cluster erst nach Region, dann OBG; Prio vom Management definiert; alle 1036 Händler wenn Performance es erlaubt; Nutzer = Außendienstler, der ein OBG betreut
  → Ergebnis: Verteilungsanalyse (D01-D12: 73-95 Händler je OBG; Sonder-OBGs DE/neu/None; Kapazität 576 Besuche/Jahr vs. 292-380 nötig bei Quartalskadenz) + Brainstorming-Kontext

- [15:17] "Dann gehen wir mit Ansatz A" (+ Antworten: Demo-Prios, nur D01-D12, PLZ-Tabelle, OBG-Auswahl mit Merken)
  → Ergebnis: Design-Doku `docs/superpowers/specs/2026-11-17-haendlerimport-obg-design.md` erstellt und committed; Spec-Selbstreview (5 mechanische Schreibfehler bereinigt)

- [16:04] "Feierabend"
  → Ergebnis: Tageszusammenfassung + Prozess-Doku (2026-11-17-16-04-actions.md), Abschluss-Commit

## 2026-11-18
- [18:12] "Steht in der Agents.md schon drin, dass du automatisch über den Skill dokumentiertst? Und hast du schon für heute die Tagesdatei angelegt?"
  → Ergebnis: Tagesdatei 2026-11-18.md angelegt, Prompt-Log geprüft (vorhanden)

- [18:15] "Interview mit Außendienstler (David) zu Vorbereitung/Nachbereitung — damit an den Skills und Elementen des Agenten arbeiten" (Highlevel-Workflow + KI-Meetingzusammenfassung übergeben)
  → Ergebnis: Brainstorming-Skill; Element-Mapping (Briefing, Bericht, Wissensbasis, Info-Verteilung, Routing-Anpassungen) präsentiert

- [18:25] "Auswertung + Spec + Plan"
  → Ergebnis: 3 Ansätze vorgeschlagen, Nutzer wählt Ansatz C (Bausteine + LLM hinter Adapter)

- [18:30] "Ansatz C. Info-Verteilung: Outlook-Postfach-Scan als phased requirement definieren"
  → Ergebnis: Spec `docs/superpowers/specs/2026-11-18-briefing-nachbereitung-design.md` geschrieben, Selbst-Review, Commit (0efe919); Plan `docs/superpowers/plans/2026-11-18-briefing-nachbereitung.md` (10 Tasks, TDD), Commit (b5f82df)

- [18:45] "Die Spec schaut für mich schlüssig aus. Bitte geh wie folgt vor: Inline — Ausführung in dieser Session mit Checkpoints"
  → Ergebnis: executing-plans-Skill, Branch `feature/briefing-nachbereitung`; alle 10 Plan-Tasks TDD-treu umgesetzt (9 Feature-Commits); Gesamt-Suite 54/54 Tests grün; Checkpoints A und B mit Testberichten; Browser-Durchlauf bleibt manuell

- [19:20] "Drei reale Gesprächszusammenfassungen als Nachbereitung erhalten — Anhänge waren allgemein, nicht Teil der spezifischen Vorlagen"
  → Ergebnis: Design-Addendum (Spec Abschnitt 9) + Plan-Addendum (Tasks 11–13) + Umsetzung TDD: Themen-Anhänge-Katalog (`daten/themen-anhaenge.json`), Anhang-Zusammenführung in `entwurf.js` (Kampagnen + Themen + TVA-Pflicht, dedupliziert), optionales folgetermin-Feld, 3 Demo-Akten im Mail-Stil; Suite 58/58 grün

- [19:33] "Interface ist zu technisch/komplex, nicht im Ford Design — Design Guidelines PDF in `Ford Design/`, bitte bestmöglich befolgen"
  → Ergebnis: PDF via pypdf extrahiert (111 S.), Design-Tokens abgeleitet; UI-Rework mit Ford-Farben/-Typo und Tab-Navigation; Spec-Addendum Abschnitt 10; Suite 58/58 grün

## 2026-11-18
- [20:00] "Ich habe mich gerade mal durch die Webanwendung geklickt. Ich habe nicht den Eindruck, dass die Tabs Briefing und Bericht und Infos funktionieren. Das Interface ändert sich nicht, wenn man diese auswählt. Woher weiß das Interface für welches Gebiet (OBG) er die Route planen soll? Woher kennt das Interface die Heimatadresse des Nutzers? Ich brauche in der Übersicht der Händler sowohl den Namen als auch den Identifier, weil Namen teilweise auch mehrfach vergeben sind. Warum ist in jeder Kachel der Start das Heimatbüro und immer eine Übernachtung? Mir gefällt das Thema Treueprogramm nicht. Das können wir auch direkt streichen. Ich muss auch irgendwo deklarieren können, dass man mal auf Urlaub, Lehrgang oder auf einem Event ist und dann nicht den regulären Verlauf machen kann. Woher weiß das Interface welchen Teil des Gebietes ich bespielen will? Das ganze sieht im Fordergrund noch recht wenig nach KI bzw KI Datenanalyse der Nutzereingaben aus. Da habe ich ein bisschen bedenken im Kontext FOM Benotung. Ich habe dir die Hintergrund Präsentationen von der FOM in den neuen Ordner FOM_Data geladen"
  → Ergebnis: Tab-Bug reproduziert (jsdom) und gefixt (app/app.js, wechsleTab); 58/58 Tests grün; Ursachenanalyse zu OBG/Heimat/Übernightung/Kacheln; Rest als geplanter Nachschlag vorbereitet
- [20:10] (Antwort auf Rückfragen) "Wie soll die KI-Komponente konkret angebunden werden?" → "Alles davon"; "Wie setzen wir OBG-Auswahl und Heimatadresse um?" → "Es gibt oben ein Dropdown für das OBG und eine Eingabemaske für die Heimatadresse"; "Wie fein soll die Abwesenheits-Deklaration sein?" → "Man kann einzelne Tage und Woche per Toggle abwählen können"
  → Ergebnis: Sofort-Fixes (Kachel-Label, Treueprogramm raus, 61/61 grün), Spec-Addendum Abschnitt 11, Plan-Addendum Tasks 14–19; Freigabe ausstehend
- [20:35] "Gehe weiter vor" (Freigabe der Addenda)
  → Ergebnis: Tasks 14–17 TDD-mäßig umgesetzt (4 Commits), jsdom-Durchlauf-Tests je Task, Suite 75/75; Checkpoint C zur manuellen Prüfung vorbereitet
- [20:55] (Checkpoint C, Screenshot-Feedback) "Danke. Die Tabs Briefing und Bericht funktionieren jetzt. Im Tab Infos kommt immer die Meldung, dass ich im Tab Plan einen Händler auswählen soll egal ob ich das gemacht habe. Kannst du ganz rechts in die Leiste mit Plan, Briefing, Bericht, Infos ein Feld hinzufügen, wo der Händler angezeigt wird, wen man selektiert hat. Nut der Überarbeitung sieht aber alles wieder sehr chaotisch platziert aus. Bring da bitte mehr gleichmäßigkeit und Struktur rein. Ich habe dir ein aktuelles Refrenzbild angehängt. In der OBG Auswahl im Einstellungen Block reicht auch die Bezeichnung Gebiet und im Dropdown muss nicht OBG davor stehen. Zb D01 reicht auch einfach so. Ich finde die Termine sind teilweise sehr unrealistisch nach aneinander getimed. Außerdem ist nur eine Woche und da auch nur der Dienstag und Mittwoch geplant. Bennene im Tab Briefing die Kategorie Auf dem Parkplatz um in 'Performance Auswertung'"
  → Ergebnis: T20 (Infos-Laden beim Tab-Klick + Nav-Chip), T21 (Layout-Raster, „Gebiet"-Label, OBG-Optionen ohne Präfix, Abwesenheiten-Raster), T22 (Wechselpuffer + Mittagspause, Commit d8888f2), T23 (720 Händler je OBG mit Remap), Planer-Überarbeitung (Cluster-3er-Gruppen, Reserven, OBG-Hotelfilter — 4 Wochen × 12 Termine), T24 (Performance Auswertung); Suite 78/78 grün, jsdom-End-to-End-Verifikation
- [21:10] "Warum hast du gestoppt?"
  → Ergebnis: Arbeit fortgesetzt — planeWochen-Reserven, Hotel-Fix, Tests, 3 Feature-Commits (f58366b, da80b87, d4ab393), Lagebuch-Eintrag
- [21:25] (Feedback-Runde D) "Danke, das sieht schon besser aus. Kannst du bei der Woche im Tab Plan noch die Kalenderwoche als KWXX ergänzen. Wenn man im Tab Plan über die Schaltfläche Plan neu berechnen hovert soll diese auch in Ford Skyview (Hex 066FEF) eingefärbt sein. Wenn man die Abwesenheit einmal ausgeklappt hat soll man sie auch bitte wieder einklappen können. Kannst du den Demo Hotels bitte noch aussagekräftigere Namen geben, wie Hilton Dreseden; HolidayIn Leipzig; etc. Du kannst in dieser Oberfläche bei den Händlernummern den ISO3 Identifier DEU weglassen und nur zB 1M203 zeigen. Die Zeitlichen Abstände zwischen den Terminen sind immer noch sehr klein … realistische Fahrzeiten … selten weniger als 30 Minuten … 1,5 Stunden. Wenn man im Tab Bericht ist soll der aktuell selektierte Händler der sein, den man bei der Marktnummer eingibt. Marktnummer soll bitte auch zu 'Händlernummer' umbenannt werden und aus einem Feld bestehen, wo … DEU gehardcoded ist und dann nur fünf Zeichen … Diese Zeichen sind immer Caps. Kann man es so bauen, dass der Eingeber für das Feld der Teilnehmer Vorschläge bekommt sobald er tippt? Die Eingabefelder sind zu granuliert. Im Feld Folgetermin soll man das bitte auch über eine Maske eingeben. Das Feld Kampagnen Mails soll bitte umgebannt werden in 'Fokuspunkt Vorlagen'. Ich verstehe nicht mehr ganz wofür der Tab Infos gedacht ist. Warum steht im Tab Infos immernoch 'Wählen Sie im Tab Plan einen Händler aus.' obwohl ich einen Händler als selektiert angezeigt bekomme"
  → Ergebnis: alle 9 Punkte umgesetzt (KW, Hover #066FEF, Einklappbar, Hotel-Namen, HndNummer ohne DEU, Fahrzeiten 29–81 min, Bericht-Blöcke + Händlernummer-Maske + Folgetermin-Maske + Teilnehmer-Vorschläge, Fokuspunkt Vorlage, Infos-Tab-Fix mit Ad-hoc-Akte + Zwecktext); 85/85 Tests, jsdom-End-to-End 20 Checks ok, 4 Feature-Commits
- [21:50] (Feedback-Runde E) "Danke. Das sieht gut aus. Kannst du bitte auch den selektierten Tab in Ford Skyview hervorheben. Kannst du bitte bei den Abwesenheiten bei den Wochen auch die KWs ergänzen. Mir gefällt die Routenplanung noch nicht. Du hast dort stumpf einen Abstand von 29 Minuten zwischen den Terminen. Gehst du gar nicht auf realen Abstände der PLZs ein? Wenn ich Termine von einen Tag auf einen anderen Verschiebe sind im ersten Moment die Abstände auch nicht mehr existent und es kommt zu überlappungen. Das darf nicht passieren und alles andere muss sich dann per trickle down nach hinten verschieben und anpassen. Kannst du bei den Demohotels mehr Varianz in die Namen und Orte reinbringen. Danke"
  → Ergebnis: Tab-Hervorhebung (#066FEF), KW bei Abwesenheiten, Fahrzeit-Streuung (median 32, p95 69 min), Hotel-Varianz (18 Marken × Stadtteile), Trickle-Down + beste Einsattposition; 88/88 Tests, jsdom-Drag-Verifikation, 3 Feature-Commits
- [21:55] "Ich komme jetzt nicht mehr aus dieser Ansicht weiter" (Screenshot: Plan-Tab ohne Einstellungen/Wochen, nur Statik)
  → Ergebnis: Ursache = stummer Abbruch von starten() bei Fetch-Fehler; Fix mit Lade-Retry, sichtbarer Fehlermeldung + Neuladen-Button, Listener-Frühbindung und Verwerfen gealterter Pläne; 92/92 Tests, jsdom 3-Szenarien-Verifikation, Commit
- [22:05] "Ich will die restlichen Aufgaben in den kommenden Tagen machen. Bitte starte führe das aufräumen durch. Also dokumentier alles notwenige sobald noch nicht passiert und dann mergen wir auf Main. Was fehlt dann noch?"
  → Ergebnis: .gitignore + FOM_Data/, AGENTS.md aktueller Stand 18.11., README-Projektabschnitt, Merge auf main; Restliste T18 (KI text-adapter), T19 (OCR-Import), echte PLZ-Koordinaten, echte Händlerliste, Maillinbox Phase 2
- [22:08] "Feierabend"
  → Ergebnis: Finale Tageszusammenfassung im Tagebuch, alle Änderungen committed (main auf Merge-Stand 972c664, Suite 92/92), offene Punkte T18/T19 dokumentiert

- [20:31] "Hallo, ist die tagesdatei zur Dokumentation schon erstellt?"
  → Ergebnis: Tagesdatei 2026-11-22.md angelegt (Session-Start-Checkliste), Prompt-Log geprüft, Stand der letzten Session (18.11.) referenziert, offene Aufgaben T18/T19 usw. notiert

- [20:35] "Okay. Dann gehen wir mal #1 an"
  → Ergebnis: Task 18 (KI text-adapter) TDD umgesetzt auf `feature/ki-text-adapter`: strukturiereStichpunkte + klassifiziereThemen mit Mistral-Call (injizierbarer Fetch) und Heuristik-Fallback, Button „KI-Vorschläge" im Bericht mit editierbarer Vorbelegung; Suite 102/102, jsdom 9 Checks ok, 2 Feature-Commits (ccce0d9, 14a22d3)

- [21:05] "Dann merge den Branch bitte bevor wir weitergehen. Ich will unbeding Merge Konflikte verhindern"
  → Ergebnis: Fast-Forward-Merge `feature/ki-text-adapter` → `main` (`--ff-only`, keine Konflikte möglich, da main nicht divergiert war); Suite auf main 102/102 grün; AGENTS.md „Aktueller Stand" auf 22.11. aktualisiert (T18 abgeschlossen, T19 als nächstes)

- [21:20] "Super. Dann will ich jetzt bitte mit der nächsten aufgabe weitermachen, wenn das risikolos möglich ist"
  → Ergebnis: Task 19 (Händlerimport per Mistral OCR) TDD auf neuem Branch `feature/haendlerimport-ocr`: import-adapter (CSV + OCR-Pfad, Nummern-Format-Validierung, OBG-Filter D01–D12, Warnungen), Import-Kasten im Plan-Tab mit Vorschau/Übersicht/Reset; Suite 114/114, jsdom 10 Checks ok, 2 Feature-Commits (7236f05, 6e35ed0)

- [21:50] "Also ist die erste Grundlage vor einem Neuupload jetzt die Liste aus Dummy Data mit all den bestehenden Infos? ... Eine neu hochgeladene Liste überschreibt dann immer die Infos ... als Speicher abgelegt. ... mit Hilfe von KI Vorschläge für die Zuordnung von Spalten ... ersten 10 Zeilen ... Dropdown"
  → Ergebnis: alle drei Punkte umgesetzt: (1) echte Liste ist Basis — daten/haendler.json mit 972 Händlern via tools/import_betreuungsliste.py, App lädt sie mit Demo-Fallback; (2) Versionsspeicher daten/betreuungslisten/ (quelldatei versioniert), Neuupload überschreibt; (3) schlageZuordnung (KI/Heuristik) mit 10-Zeilen-Vorschau + Dropdown je Spalte; Suite 119/119, jsdom 13+5 Checks ok, Commits 0b80aed, b8f5ce7, c2d0d7f

- [22:10] "Danke, gefunden. Ich will das als neuen Button links neben Plan oben im Menü haben. Der Überpunkt soll "Stammdaten" heißen. Als ausklappbare Unterpunkte, wenn man über dem Feld mit der Maus schwebt soll "Manueller Import" und "Zurücksetzen" stehen"
  → Ergebnis: Nav-Dropdown „Stammdaten" links neben Plan (Hover/Klick), Unterpunkte Manueller Import + Zurücksetzen; Suite 119/119, jsdom-Gegenprobe vorbereitet

- [22:12] "Ich will aber, dass mich der Button Manueller Import auf eine neue Seite führt, wo dieser Import durchgeführt wird und damit das aufklapp Interface für Händlerdaten importieren aus dem Tab Plan ersetzt. Wenn ich auf Zurücksetzen klicke soll bitte ein Popup Fenster mittig vom Screen erscheinen, wo gefragt wird: 'VORSICHT DATENLÖSCHUNG [fett, rot, zentriert] ... Diese Änderung ist nicht umkehrbar' — zwei Buttons: Abbrechen (Ford Skyview) und Final Löschen (rot)"
  → Ergebnis: eigene Stammdaten-Seite (details-Kasten ersetzt), Warn-Modal mittig mit exakten Texten und beiden Buttons; Suite 119/119

- [22:18] "Das Popup Fenster funktioniert es schließt sich aber nicht, wenn man auch Abbrechen klickt. Den Button Final Löschen habe ich nicht ausprobiert"
  → Ergebnis: CSS-Bug gefunden (display:flex übersteuerte hidden-Attribut), Fix über .modal-overlay[hidden]-Regel; jsdom 19 Checks grün, Nutzer bestätigt Funktion

- [22:25] "Kannst du bitte noch die Postleitzahl einordnung für die Kalkulation der Fahrzeiten umsetzen oder gibt es da Probleme?"
  → Ergebnis: kein Problem; Spec 3.3 umgesetzt — daten/plz-zentren.json (946 Einträge, je OBG), posAusPlz mit Lookup + identischem JS/Python-Fallback, Import-Skript nutzt Lookup + pflegt Tabelle rekursiv, kalibrierte Fahrzeiten (median 30 / p95 108 / max 162 min), Suite 123/123, Python↔JS identisch

- [22:40] "Sollte ich dann nicht besser eine Liste mit korrekten PLZs hochladen?" + "Dann lasse ich die Daten erstmal so, wie sie gerade sind."
  → Ergebnis: Analyse: korrekte PLZ zu anonymisierten/erfundenen Orten bringt nichts und wäre inkonsistent; Empfehlung: anonymisierte Basis behalten, echten Geodaten-Pfad nur mit erlaubter echter Liste bauen

- [22:45] "Ich habe jetzt nur den Eindruck, dass die Logik mit Startort und Übernachtung nicht mehr passt"
  → Ergebnis: berechtigter Eindruck — Diagnose bestätigt 0 Hotelnächte/immer Heimatstart: (1) Filter region===cluster kaputt nach PLZ-Geografie, (2) frischauf bekam alle OBG-Hotels, (3) Hotels an alter Welt ausgerichtet. Fix: hotelsFuerObg + Score-Auswahl ohne Cluster-Abgleich + hotels neu positioniert + heimat selbstheilend; D01 9/7, D05 10/6 Hotelnächte; Suite 125/125

- [23:20] "Ich habe unter daten --> Hotels --> Accor_Export eine CSV mit allen Accor Standorten in Deutschland hochgeladen. Berücksichtige für die Routenplanung bitte nur Hotels mit dem Status Open. Gib im Webfrontend dann gerne auch die korrekten Namen an"
  → Ergebnis: tools/import_hotels_accor.py (nur DE + Open: 342 von 652, 310 Deleted/Closed verworfen), korrekt geschriebene Marken-/Hotelnamen (ibis, 25hours, Mövenpick …, Umlaute zurückgeschrieben), daten/hotels.json im bekannten Format; app.js lädt die echte Basis mit Demo-Fallback; neuer Test hotels-basis.test.js; zusätzlich vorbestehender Reset-Fix (entferne statt []); Suite 131/131, jsdom ALLE OK

- [23:40] "Lege mir bitte einen neuen Task an, dass ich mich nochmal drum kümmern muss richtige Händlerdaten einzupflegen. Aktuell ist die Mischung aus Demodaten und realen Hoteldaten schlecht"
  → Ergebnis: T20 (offen) in AGENTS.md angelegt — echte Händlerstammdaten einpflegen, danach Fahrzeiten-/ÜN-Kalibrierung neu prüfen; Prio-Liste/OCR-Punkte bleiben offen

- [Nachtabschluss] "1) Git-Init prüfen 2) Merge-Konflikte prüfen 3) add+commit 4) detaillierte Code-Doku und Prozesserklärung von heute in neuem Textfile mit Aktuelldatum-Titel"
  → Ergebnis: Git initialisiert (origin = github.com/joeltjeb-code/AD-CRM_FOMMBD_BMI-POE_Stein_skacmaz1_joeltjeb), kein Konflikt, Working Tree committed; Prozessdoku in docs/hausarbeit/process/2026-11-22-22-19-actions.md

- [16:45] Besprechungsnotizen aus dem Expertengespräch mit der Außendienstlerin (Doris) gegeben: Planungsgrenzen (Absagen, Dummy-Fahrzeiten → Excel-Reporting), Fokuspartner-Logik über Durchgänge (~2.500+ → 4–6 Wochen-Rhythmus) + individuelle Einschätzung, montags-Vorbereitung, Reporting-Vergleich, „Newsletter“-Themenübersicht, Nachbereitungsmail mit Themenblöcken, Gesprächsaufzeichnung (Datenschutz/Akzeptanz/Sprechererkennung offen). Plus Ideen der Teampartnerin: Durchlaufquote/Mehrmarken/Standorttyp als KPIs, 3 Demo-Kontakt-Fotos, Potenzial-Anzeige.
  → Ergebnis: Anforderungsdoku docs/hausarbeit/berichte/2026-11-29-expertengespraech-doris-anforderungen.md; Tasks T21–T27 in AGENTS.md angelegt (T21 ersetzt die Prio-Listen-Idee); Tagesdatei + Prompt-Log aktualisiert

- [16:50] "Fang mit T21 an. Ich habe nur knapp 30 Minuten in dieser Session"
  → Ergebnis: Fokuspartner-Priorisierung in app/planung/auswahl.js — kadenzTage(): ab ~2.500 Durchgängen 40 Tage (4–6 Wochen), intensitaet-Override (hoch/niedrig), Legacy prio kompatibel; Fälligkeits-Sortierung mit Durchgänge-Tiebreak; Suite 136/136 grün, Smoke gegen echte 972er-Basis ok

- [17:05] "Dann merge bitte und geh zum nächsten Punkt über"
  → Ergebnis: T21 fast-forward gemerged (main 136/136 grün); T25 umgesetzt — anreicherung.js mit Demo-KPIs (Durchlaufquote, Mehrmarken, Standorttyp), Potenzial-Angabe und 3 SVG-Demo-Avataren im Briefing; Suite 142/142, Branch feature/t25-haendler-anreicherung

- [17:20] "Ich habe das Dokument DACH_Hoteltexport_OverpassTurbo in den Ordner Hotels kopiert. Kannst du das nutzen? Der Tab Output beinhaltet die CSV Daten"
  → Ergebnis: tools/import_hotels_overpass.py — 418 deutsche OSM-Hotels aus dem Overpass-Export (DE-Filter dreistufig, Dubletten raus), kombiniert mit der Accor-Basis auf 760 Häuser; Positionsformel als baue_position() extrahiert (byte-identisch verifiziert); Suite 143/143

- [17:45] "Die Planung soll mit einer echten Karte rechnen. Alles andere macht keinen Sinn. Was braucht es dafür?"
  → Ergebnis: Entscheidungen (PLZ-Genauigkeit, OSRM + Cache) + Infrastruktur P1–P3: plz-zentren-geo.json (8.298 echte PLZ-Zentroiden), baue_routing_matrix.py (OSRM-Table, Testregion Regensburg: median 39/p95 68 min), geo-routing-adapter.js (Interface-identisch, Haversine-Fallback); Spec + T28 angelegt; Suite 149/149

- [18:00] "Ich habe die Word Amex Platinum Hotelbenefits in den Hotels Ordner hochgeladen ... Bitte baue ins Frontend einen anwählbaren Button ein, dass der Nutzer eine Amex Platinum hat und wenn der angewählt ist werden die Hotels entsprechend der Benefits nochmal anders gewichtet falls es Vorteile bringt"
  → Ergebnis: app/planung/amex.js (Programm-Mapping nach Benefits-Tabelle inkl. Ausschlüssen, wirksamer Preis), Toggle in den Einstellungen, Amex-Hinweis in der ÜN-Zeile des Plans; 282/760 Hotels mit Vorteil; Suite 156/156

## 2026-11-30
- [10:05] "Hast du schon die Tagesdatei erstellt und die Dokumentation gestartet?"
  → Ergebnis: Tagesdatei 2026-11-30.md angelegt (Session-Start-Checkliste), Prompt-Log geprüft (vorhanden), Stand der letzten Session (29.11.) referenziert, offene Aufgaben (T20 als Geo-Blocker, T28 P4/P5, T22–T27, Push) notiert

- [10:07] "Ich habe die neue Datei DEU_AFSB List_DIDexport im Ordner Betreuungslisten hochgeladen. Das sind echte Daten und sollten bitte nicht in GitHub für jeden Nutzer einsehbar sein. Damit können wir auch die alten Dummy Daten löschen, wenn sie keinen Mehrwert mehr bringen"
  → Ergebnis: T20 umgesetzt — Git-Schutz zuerst (.gitignore + git rm --cached haendler.json), Import-Skript auf DID-Export erweitert (echte Koordinaten → geoPos/geoKey, echte Geografie in OBG-Blöcke projiziert), 970 Händler importiert (156/156 grün, Smoke D01 ok), Dummy_Data gelöscht

- [10:35] Fragen-/Aufgaben-Block: GitHub-Sicherheit der AFSB-Liste verifizieren; Nutzung vom anderen Laptop mit gleichem Account; "Warum laufen die Hotels noch nicht auf ihren echten Geo Positionen? Die sollten ja vorliegen."; Dummy-XLSX in Betreuungslisten löschen oder Mehrwert + Relikte; "gibt es eine realistische Fahrtdauer zwischen Betrieben auf Basis von Straßendaten oder ist das Luftlinie?"; Short Name im Frontend (Fallback Legal Entity); Händlergruppen (z. B. Emil Frey) sichtbar; Multibrand kennzeichnen (+ Frage Brand-PNGs in der Kachel)
  → Ergebnis: T28 P4 komplett — hotels-geo-Overlay (OBG per nächstem Händler, echte Projektion), 12 OSRM-Matrizen je OBG (gitignored), Geo-Routing-Auswahl in app.js (echte Straßenzeiten), Heimat über echte PLZ-Zentroiden; Frontend: Short-Name-Anzeige, Gruppen- und MM-Badges, echte Marken im Briefing-KPI; 2 Dummy-XLSX gelöscht; Suite 170/170

- [14:55] "Warum sollte ich Rainbow CSV installieren. Was ist der Mehrwert?"
  → Ergebnis: beantwortet — Spaltenfarben/Stichproben für CSVs (Accor-Export), kein Muss, XLSX unberührt, am Projekt ändert sich nichts

- [15:00] "Kannst du den Port bitte einmal aktivieren" / [15:10] "Kannst du den Port bitte wieder aktivieren. Er hat sich in der Zwischenzeit einmal abgeschaltet"
  → Ergebnis: `python3 -m http.server 8000` als abgekoppelter Prozess gestartet und verifiziert (App + Daten + Matrizen HTTP 200); Ursache des Abschaltens: Codespace-Idle-Stop räumt Prozesse weg — Neustart ist Einzeiler

- [18:25] "Feierabend"
  → Ergebnis: Feierabend-Zusammenfassung im Tagebuch, Prozess-Doku (2026-11-30-18-25-actions.md), Git-Check (keine Konflikte, echte Daten gitignored), Abschluss-Commit

## 2026-12-17
- [14:13] "Hi, hast du die Tagesdatei erstellt und die Dokumentation für heute gestartet"
  → Ergebnis: Tagesdatei 2026-12-17.md angelegt (Session-Start-Checkliste), Prompt-Log geprüft (vorhanden), Stand der letzten Session (30.11.) referenziert, offene Aufgaben (T28 P5 Leaflet-Karte, Geo-Kalibrierung, T22–T27, Push) notiert

- [14:22] "Bitte ergänze noch den Task eine möglichst Modulare Schnittstelle zu bauen mit der ich Daten aus Teams, Google Cloud Plattform (GCP), Outlook, Sharepoint und Onedrive auslesen kann"
  → Ergebnis: T29 in AGENTS.md angelegt (modulare Daten-Schnittstelle, ein Connector je Quelle über gemeinsames Interface nach dem app/adapter-Muster; Randbedingungen Auth/Keys/Datenschutz notiert, Outlook Phase 2 geht darin auf); Tagesdatei ergänzt

- [14:41] "Mir wurde auch vorgeschlagen folgenden Themen einzubauen: [ ] Wann fahre ich zum Termin los? [ ] Spracheingabe Bericht Tab bzw MP3 Import einer Sprachmemo mit anschließender KI Auswertung für die Zusammenfassung [ ] Emails angepasst auf von Softskills/Knowledge des Händlers im Tool + Analyse der eMails eines Händlers und anschließende Übertragung in den Softskills Tab [ ] Interface Zeigt gerade primär Legal Name. Kann man auch den Short bzw Trade Name einer Location anzeigen oder ist der nicht verfügbar [ ] Immer 15 bis 30 Min Zusatzpuffer zwischen den Terminen für Verzögerungen, Stau, Ladepausen oder was zu essen"
  → Ergebnis: T30 (Abfahrtsempfehlung), T31 (Spracheingabe/Sprachmemo + KI), T32 (E-Mail-Personalisierung + -Analyse → Softskills), T33 (15–30-min-Zusatzpuffer) in AGENTS.md angelegt; Punkt Short/Trade Name bereits erledigt (anzeigeName, 30.11.) — kein Task nötig; Tagesdatei ergänzt

- [14:54] "Ich hatte bei der Demo auch den Eindruck, dass besonders bei der Routenplanung einige Sachen noch nicht funktioniert haben. Das verschieben von Terminen hat Probleme bereitet, weil Zeiten nicht dynamisch angepasst wurden, etc. Und man muss auf jeden Fall nochmal prüfen ob alle Schaltflächen funktional sind"
  → Ergebnis: T34 (Drag & Drop: Terminverschiebung robuster, Zeit-Reflow inkl. ÜN/Startort fixen + Regressionstests; konkretisiert T26) und T35 (Schaltflächen-Audit über alle Tabs, jsdom + Browser-Runde) in AGENTS.md angelegt; Vor-Analyse: onMove in app/app.js rechnet per frischauf() neu — nachziehen wo nötig ist der Verdacht; Tagesdatei ergänzt

## 2026-12-30
- [19:22] "Hi, hast du die Tagesdatei erstellt und die Dokumentation für heute gestartet"
  → Ergebnis: Tagesdatei 2026-12-30.md angelegt (Session-Start-Checkliste), Prompt-Log-Abschnitt 2026-12-30 ergänzt, Stand der letzten Session (17.12., T29–T35 angelegt) referenziert, offene Aufgaben notiert
- [19:24] "Was sind die Aufgaben die anstehen?"
  → Ergebnis: Offene Aufgaben aus AGENTS.md zusammengefasst (T22–T24, T26–T27, T28 P5, T29–T35, Geo-Kalibrierung); Vorschlag aus letzter Session: T34 → T35 → T28 P5
- [19:26] "Wir sollten nach der bestehenden Priorisierung arbeiten und fortfahren"
  → Ergebnis: T34 gestartet — Bugs in frischauf/onMove analysiert und gefixt (Startort dynamisch, leere Quell-Tage, Guards, vorgabe-ÜN), Logik als verschiebeTermin ausgelagert, 7 Regressionstests, Suite 177/177 grün
- [19:33] "Ja wir machen dann mit dem nächsten Punkt weiter"
  → Ergebnis: T35 Schaltflächen-Audit — 12 jsdom-Audit-Tests (alle Renderer + statischer Listener-Check gegen index.html), 1 Defekt gefixt (FormData in bericht-view.js), Suite 189/189 grün; manuelle Browser-Runde durch Nutzer offen
- [19:52] "Wir gehen jetzt zum nächsten Schritt über"
  → Ergebnis: T28 P5 umgesetzt — Leaflet 1.9.4 lokal vendored (app/vendor/leaflet), Karte im Plan-Tab (Händler/Hotels/Heimat als Pins, Tagesrouten als Polylines je Woche farbcodiert, Pin-Klick → Briefing), Demo-Welt ohne Geo-Dateien zeigt Hinweis; 5 Tests, Suite 194/194 grün, HTTP-Smoke ok
- [19:56] "Handelt es sich um eine echte Karte oder um eine Haluzination. Ich will eine echte Deutschlandkarte abbilden von openMaps oder anderen öffentlich verfügbaren Quellen und keine KI Haluzinationen"
  → Ergebnis: bestätigt echte Karte mit Belegen — OSM-Kacheln live (curl-Nachweis 200/PNG), PLZ-Zentroiden aus WZB/Destatis (8.298 echte, versionierte Quelle), Fahrzeiten OSRM Demo-Server (OSM-Netz, gecacht); KI generiert weder Kartenbild noch Koordinaten. Demo-Canvas bleibt synthetisch (bewusst), Leaflet-Karte nur mit lokaler Geo-Datenbasis.
- [20:01] "Die Händler haben doch akurate Geo Koordinaten. Nutze diese und die richtigen Händlernamen + Händlercodes. Die Daten sollen aber im öffentlich zugänglichen GitHub Repo nicht für andere externe GitHub Nutzer einsehbar sein"
  → Ergebnis: bestätigt — AFSB-Liste enthält echte Latitude/Longitude (gebäuustenau), haendler.json trägt geoPos daraus; Karten-Tooltip zeigt jetzt Legal Name + Händlercode (z. B. 1A140) + Adresse + Gruppe; Datenschutz verifiziert: haendler.json, hotels-geo.json, geo-projektion.json, routing-cache/D*, AFSB-Liste gitignored & nicht getrackt (git check-ignore + git ls-files), im Repo nur Demo-Daten + öffentliche PLZ-Zentroiden (WZB/Destatis); Suite 194/194
- [20:13] "Okay danke. Ich will jetzt einmal comitten um den aktuellen Zwischenstand zu speichern"
  → Ergebnis: Staging-Check (keine sensiblen Daten: haendler.json/hotels-geo/geo-projektion/routing-cache/betreuungslisten/node_modules nicht enthalten), Commit 962bab7 „feat: T34 Drag&Drop robust, T35 Schaltflächen-Audit, T28 P5 Leaflet-Karte (2026-12-30)“ — 22 Dateien, +1496/−33; Working tree sauber; Push/Sync nicht ausgeführt (auf Zuruf)
- [20:18] "Danke. Dann will ich zur nächsten Aufgabe übergehen"
  → Ergebnis: Routenparameter kalibriert — Messung gegen 128.318 echte OSRM-Paare (D01–D12): Straßenfaktor 1.32 (statt 1.25), kmh 95 + Puffer 12 min (statt 65/6); geo-routing-adapter.js + 2 Tests; Suite 196/196 grün
- [20:24] "Dann gehen wir zum nächsten Punkt Übernachtungspräferenzen/Amex am echten Hotelbestand gegenprüfen"
  → Ergebnis: Gegenprüfung gegen 760 echte Hotels + D02-Matrix: echter Bug gefixt (ÜN/Reihenfolge übergaben nur .pos an Geo-Routing → Fallback-Konstante; jetzt volle Objekte mit geoKey/geoPos, Demo-Routing pos-kompatibel), Amex-Match auf name fallback (Das Stue), 2 Tests; Suite 198/198
- [20:27] "Wenn ein Hotel nicht klar zugeordnet ist ist der Default keine Amex Benefits"
  → Ergebnis: Default-Regel bestätigt und per Test verankert (unklar/leer -> programm null, wertEuro 0, voller Preis); Suite 199/199 grün
- [20:29] "Die Aufgabe mit der Mail muss ich erstmal zurückstellen. Was ist die Aufgabe danach?"
  → Ergebnis: T22 (Nachbereitungsmail mit Themenblöcken) zurückgestellt; nächste offene Aufgabe: T23 (Vorbereitungs-Newsletter je Termin)
- [20:31] "Aktiviere bitte den Demo Port zur Prüfung"
  → Ergebnis: `python3 -m http.server 8000` neu gestartet (setsid/nohup, PID 35260, alter Zombie-Prozess war tot); verifiziert: index.html, app.js, karte.js, leaflet.js, Demo-Daten, hotels.json und routing-cache/D01.json alle HTTP 200 auf localhost:8000
- [20:34] Screenshot: "Hier ist auf jeden Fall viel schief gelaufen" (Karte 403 Access blocked, krumme Float-Uhrzeiten)
  → Ergebnis: 2 Defekte gefixt — Kacheln jetzt von tile.openstreetmap.de (tile.openstreetmap.org blockiert App-UA per 403), minZuUhr/zeitreihe runden Float-Minuten; 2 Tests; Suite 201/201 grün
- [20:38] "Die Karte funktioniert nach wie vor nicht… brauche ich eine andere Quelle als openStreetMap, weil ich deren Lizenzbedingungen verletze"
  → Ergebnis: Kachel-Quelle auf CARTO Positron (basemaps.cartocdn.com/light_all, OSM-Daten ODbL + Stil CC BY 4.0, ohne Key, curl HTTP 200/PNG) umgestellt; Lizenz in THIRD_PARTY_LICENSES.md; Suite 201/201; bitte hart neu laden (Strg+F5) wegen Browser-Cache
- [20:41] "Das klappt auch nicht" (Screenshot: CARTO-Kacheln „API KEY REQUIRED")
  → Ergebnis: Kachel-Quelle auf Wikimedia Maps (maps.wikimedia.org/osm-intl, keyfrei, curl 200/28KB echte Kachel) umgestellt; CARTO/basemaps ohne Key nicht mehr nutzbar; Lizenz/Attribution in THIRD_PARTY_LICENSES.md; Suite 201/201; bitte Strg+F5
- [20:43] "Danke. Jetzt klappt es"
  → Ergebnis: Karte bestätigt — Wikimedia-Kacheln rendern (nach Strg+F5), Pins/Routen/Tagespolylines OK; P5 damit auch visuell verifiziert
- [20:46] Screenshot: Karte rendert, aber Routen „konfus" (alle 16 Linien auf einmal)
  → Ergebnis: Karte zeigt jetzt nur die aktive Woche (Default = Woche des heutigen Datums) mit Wochen-Umschalter (Woche 1–4); 1 Test; Suite 202/202 grün
- [20:49] Screenshot: Wochen-Kacheln optisch unpassend + Klick ohne Wirkung
  → Ergebnis: Bug gefixt (aktiveKartenWoche wurde bei jedem Render auf Datums-Default zurückgesetzt — Klick wurde sofort überschrieben; Default jetzt nur einmalig), Woche-Buttons im Ford-Design (.kw-wahl statt .tipp); Suite 202/202 grün
- [20:52] "Kann der Titel in den Boxen zum Anklicken bitte auch dynamisch der der Kalenderwochen sein"
  → Ergebnis: Karten-Wochenumschalter zeigt jetzt KW (z. B. „KW 53“, ISO-8601 via kalenderwoche), Tooltip „Woche ab <Montag>“; 1 Test; Suite 203/203 grün
- [20:55] "KW-Kacheln bitte Farbe der Polygone geben, nicht ausgewählte auf 50% Transparenz"
  → Ergebnis: KW-Buttons tragen Wochenfarbe als CSS-Variable (--kw-farbe), inaktiv opacity .5, aktiv gefüllt; 1 Test; Suite 204/204 grün
- [21:19] "Feierabend"
  → Ergebnis: Session 2026-12-30 abgeschlossen — 3 Commits lokal (962bab7, b77314d, 865da9e), Suite 204/204, Doku vollständig; Push auf origin auf Zuruf
- [21:21] "Sync"
  → Ergebnis: Sicherheits-Check (keine sensiblen Daten in origin/main..HEAD), Push erfolgreich: 4fa372e..0af7ad0 auf origin/main — 4 Commits live auf GitHub
- [21:23] "Kann ich diese Daten als ZIP runterladen damit ich die absichere"
  → Ergebnis: ad-crm-sicherung-2026-12-30.zip (1,3 MB, 17 Dateien: haendler.json, AFSB-Excel, hotels-geo, geo-projektion, routing-cache D01–D12) im Workspace-Root zum Download; *.zip in .gitignore (nie im Repo); Download: Rechtsklick auf die ZIP im Explorer → Download

## 2027-01-02
- [09:37] "Starte bitte die Dokumentation für heute und erstelle die Tagesdatei"
  → Ergebnis: Tagesdatei `docs/hausarbeit/tagebuch/2027-01-02.md` angelegt; Prompt-Log geprüft
- [09:45] "Was steht jetzt alles an Aufgaben an?"
  → Ergebnis: Offene Tasks aus `AGENTS.md` aufgelistet (T22–T24, T26–T27, T29–T33, Händlerliste-Updates, T35 manuelle Browser-Runde)
- [09:45] "Dann starten wir mal mit T23. Stelle mir bei Bedarf Fragen, um das Konzept Newsletter erstmal sauber zu erfassen."
  → Ergebnis: Konzeptfragen gestellt und beantwortet: Daily-Tab priorisiert, späterer echter Mailversand vorbereitet; heute drei Termine; werktags 7:00 Uhr Ortszeit; Wissensbasis + manuelle Pflege + später Mails/Teams über T29; KPIs als Demo-Platzhalter
- [09:45] "Bitte erstelle mir davon losgelöst noch eine neue Task, dass auf der Karte der Termine nicht die Luftlinie zwischen den Polyten angezeigt wird sondern die richtige sinnvolle (schnellste) Fahrstrecke auf Straßen"
  → Ergebnis: T36 in `AGENTS.md` angelegt (echte Straßenrouten/Geometry-Cache/Fallback/Datenschutz, unabhängig von T23); T23-Spec `docs/superpowers/specs/2027-01-02-daily-briefing-newsletter-design.md` erstellt; keine Codeänderung
- [09:51] "Daten sind angefragt bei meiner Kollegin als Referenz"
  → Ergebnis: Referenzdaten bei der Kollegin angefragt; T23 Phase 1 mit Beispielen und konkreten Demo-KPIs gewählt; Umsetzung wartet auf Beispiele für Maßnahmen, AD-Prioritäten, Softinfos und KPI-Werte
- [09:56] "Du kannst gerne mit T36 starten"
  → Ergebnis: T36 umgesetzt — OSRM-Routengeometrie je aktiver Tagesroute, In-Memory-Cache, Luftlinien-Fallback mit Tooltip, Render-Version gegen veraltete Antworten; 7 neue Tests, Suite 211/211 grün, OSRM-Smoke Ok/CORS; manuelle Browser-Sichtprüfung offen
- [10:07] "Starte dann bitte mit T29.

Ich will eine oder mehrer technischen Schnittstellen haben, die es mir ermöglichen möglichst einfach auf das Microsoft Office Profil des Nutzers zuzugreifen (Mail, Teams Nachrichten, OneNote Notizen; OneDrive und SharePoint Dokumente); Zugriff auf Daten, die in der Google Cloud Platform (GCP) liegen und andere etwaige Datenquellen sollen anbindbar sein"
  → Ergebnis: T29 Design + erster TDD-Schritt — Outlook/Mail und OneDrive/Sharepoint priorisiert, Browser-OAuth, Daten Mails + Dokumente; Connector-Registry und Microsoft-Graph-Adapter mit Token-Injection/Mapping/Pagination, 6 neue Tests, Suite 217/217 grün; Azure Client ID/Tenant/Redirect-URI und OAuth/PKCE + UI offen
- [10:14] "Mir liegen diese Daten nicht vor. Ich will das erstmal so bauen, dass ich das möglichst schnell umsetzen kann und am besten nur so, dass ich mich für die Microsoft Sachen in einem Browserfenster mit dem jeweiligen Account einloggen muss und for GCP mit meinem Google Account nach dem selben Konzept. Das soll über Buttons im neuen Admin Tab möglich sein. Dieser Admin Tab soll einmal dem Button \"MS Office verbinden\" haben für Microsoft Produkte; \"GCP verbinden\" für die Google Cloud Daten und die bestehenden Stammdaten & zurücksetzen Buttons"
  → Ergebnis: Admin-Tab mit MS Office/GCP/Stammdaten/Zurücksetzen umgesetzt; Microsoft-PKCE und Google GIS Token Client, lokale OAuth-Konfiguration in sessionStorage, Tokens im Arbeitsspeicher; 6 neue Tests, Suite 223/223 grün; reale Logins mit eigener App-Registrierung manuell zu prüfen, Google-Backend für produktiven Code-Flow offen
- [10:19] "Ja bitte setz das so um"
  → Ergebnis: OAuth-Härtung umgesetzt — Microsoft-PKCE/Redirect unverändert, Google Authorization Code Redirect mit serverseitigem Token-Austausch über `tools/oauth_server.py`; Refresh Token bleibt serverseitig, sensible Pfade gesperrt, Start auf `python3 tools/oauth_server.py --port 8000` umgestellt; 224 JS-Tests + 3 Python-Tests grün, HTTP-Smoke erfolgreich; reale Logins mit eigenen Client IDs manuell zu prüfen
- [10:20] "Danke. Ich muss einmal die Arbeit pausieren. Committe bitte die bisherigen Schritte und merke dir ausstehende Arbeiten und Risiken"
  → Ergebnis: Pause dokumentiert (Tagebuch, Prozessnotiz und Pausennotiz in AGENTS.md); offene Tasks und OAuth-Risiken festgehalten; Abschluss-Commit auf `main`, kein Push.
- [13:31] "Danke. Kannst du die Dokumentation bitte fortsetzen"
  → Ergebnis: Dokumentation fortgesetzt; Session 2 im Tagesprotokoll und Fortsetzungsvermerk in AGENTS.md ergänzt; keine Codeänderung und keine Commit-Ausführung.
- [13:31] "Okay. Was ist dann die nächste Aufgabe?"
  → Ergebnis: T24 – Reporting-Vergleich als nächste eigenständig umsetzbare Aufgabe empfohlen; T23 wartet auf Referenzdaten, T29 auf eigene Cloud-Registrierungen; T22 bleibt zurückgestellt; manuelle T35/T36-Prüfung offen.
- [13:39] "Referenzdaten für T23: Bearbeitung unzustellbare E-Mailadressen (Quote 0–100 %, absolute Zahl 0–10000; Formel und Webinar-Regel), WSS-Trainings mit Buchungsempfehlung basierend auf WSS-Anteil/TVA, VCP Vertrag/Koordinator, IEC, CS Webinar, Frunk-, Wischer- und Wischerdisplay-Verkauf, CitNow-Kündigung und AFSB-Bonus-Teilnahme. Hast du Fragen dazu?"
  → Ergebnis: Rückfragen beantwortet — Tageswerte pro Händler; Mailquote anhand REACT!-Kundenstamm; Webinar bei Quote über 10 % und absolute Zahl über 100; WSS-Empfehlung unter dem TVA-Bundesschnitt; übrige Felder zunächst Demo, später GCP/HSDB und SharePoint. T23-Spec aktualisiert, keine Codeänderung.
- [13:48] "Ja bitte ordne allen Händlern Demowerte und eine kleine Entwicklung zu damit die Oberfläche gefüllt ist bis ich richtige Daten über die Schnittstelle importiere"
  → Ergebnis: T23 Phase 1 umgesetzt — deterministischer Demo-Adapter für alle Händler, kleine Vor-Tages-Entwicklung und separater Daily-Tab mit Terminen/Fahrtzeiten; 9 neue Tests, Suite 233/233 JS und 3/3 Python, 720/720 Demo-Händler im Smoke, HTTP 200; manuelle Browserprüfung und echte Datenanbindung offen, nicht committet.
- [13:54] "Die Entwicklungen der KPIs sind in der Regel keine Tagesentwicklungen. Die KPIs sollten Tagesaktuell dargestellt werden und eine Entwicklung sollte in Relation zum letzten Termin dargestellt werden und vllt als MoM Vergleich"
  → Ergebnis: Korrektur umgesetzt — tagesaktuelle KPI-Werte, Vergleich mit letztem Termin aus der Terminakte (Fallback besuchVerlauf) plus MoM mit demselben Tag im vorherigen Monat; Daily-Tests und Gesamt-Suite 236/236 JS sowie 3/3 Python grün, 720/720 Demo-Händler mit beiden Vergleichen; nicht committet.
- [14:04] "Okay. Dann auf zum nächsten Task"
  → Ergebnis: T24 Reporting-Vergleich umgesetzt — letzte zwei freigegebene Berichte, Text plus TVA-KPIs, Hinweis bei weniger als zwei Berichten; vollständige Berichtssnapshots mit TVA und Folgetermin, Änderungstabelle im Briefing; Suite 242/242 JS und 3/3 Python, HTTP-Smoke erfolgreich; manuelle Browserprüfung und reale TVA-Anbindung offen, nicht committet.
- [14:12] "Dann starten wir mit T26. Für T22 muss ich nochmal die Referenzmails von Kollegen anfordern"
  → Ergebnis: T26 umgesetzt — Absage-Button an der Kachel, Status `ausgefallen`, aktive Route neu berechnen und Lücke mit/passendem Ersatz schließen; Textverschieben auf robuste T34-Logik umgestellt; Suite 247/247 JS und 3/3 Python, HTTP- und Logik-Smoke erfolgreich; manuelle Browserprüfung offen, T22 wartet auf Referenzmails, nicht committet.
- [14:14] "Kannst du die Absage Kachel bitte analog zum Ford Design rot einfärben"
  → Ergebnis: Abgesagte Terminkacheln mit Ford-Fehlerrot, hellem rotem Hintergrund und rotem linken Rand formatiert; aktive Kacheln unverändert; Suite 247/247 JS grün, nicht committet.
- [14:15] "Feierabend"
  → Ergebnis: Finale Zusammenfassung, Prozessnotiz und Pausennotiz erstellt; Tests und Datenschutz geprüft; vollständiger Stand für den lokalen Commit auf `main` vorbereitet, kein Push.
- [14:16] "Git initialisieren/prüfen, Merge-Konflikte prüfen, alle Dateien committen und detaillierte Code-/Prozessdokumentation in [XY] mit aktueller Datumszeit anlegen"
  → Ergebnis: Git war bereits initialisiert, keine Merge-Konflikte; Remote `origin` auf GitHub konfiguriert; neue Dokumentation `docs/hausarbeit/process/2027-01-02-14-16-actions.md`; lokaler Commit folgt, kein Push.
