# T26 – Planungsrobustheit (02.01.2027)

## Fachliche Entscheidungen
- Eine kurzfristige Absage wird direkt an der aktiven Terminkachel per Button ausgelöst.
- Der abgesagte Termin wird als `ausgefallen` in `tag.absagen` aufbewahrt und aus den aktiven `tag.termine` entfernt. Er bleibt dadurch sichtbar, gehört aber nicht mehr zu Route, Karte oder Daily Briefing.
- Die Lücke wird mit dem besten strikt gültigen Ersatz aus der noch nicht eingeplanten Händlerbasis gefüllt. Bereits aktive und bereits abgesagte Händler werden nicht sofort erneut verwendet.
- Kandidaten werden nach Fälligkeit/Priorität sortiert; Bewertung und Einsatzposition berücksichtigen OBG, Fahrzeiten und das Tagesskelett. Ohne passende Reserve bleibt die Lücke bestehen und die Meldung weist darauf hin.
- Manuelle Verschiebungen per Drag & Drop und Textbefehl verwenden weiterhin dieselbe robuste T34-Logik mit dynamischen Zeiten, Startorten und Übernachtungen. Die automatische Nachbesetzung ist für Absagen definiert.

## Datenmodell
- Aktive Termine bleiben in `tag.termine`.
- Absagen werden mit ursprünglichem Händler, Zeiten und `status: 'ausgefallen'` in `tag.absagen` gespeichert.
- Der Plan wird bei jeder Operation tief kopiert; Fehlerfälle liefern den unveränderten Ausgangsplan.

## Implementierung
- `app/planung/absagen.js`: `absageTermin` für Absage, Statushistorie und Nachbesetzung.
- `app/ui/woche.js`: Absage-Button und sichtbare Statuszeilen.
- `app/app.js`: Speichern und Neuzeichnen nach einer Absage.
- `app/planung/befehle.js`: Textverschieben über `verschiebeTermin`.
- `index.html`: Hinweis und Darstellung der Absage-Aktionen.

## Verifikation
- 247/247 JS-Tests und 3/3 Python-Tests grün.
- HTTP-Smoke: Index, Absage-Modul, Planraster und App mit 200.
- Logik-Smoke: Absage und Ersatzhändler erfolgreich.

## Offen
- Manuelle Browser-Sichtprüfung der Absage- und Nachbesetzungsoberfläche.
- T22 wartet auf die Referenzmails der Kollegen.
