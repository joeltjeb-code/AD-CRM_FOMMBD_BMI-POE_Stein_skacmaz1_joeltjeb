# Daily Briefing / Newsletter (T23) — Konzept (02.01.2027)

## Ziel

Der Außendienst soll morgens eine kompakte Übersicht erhalten: die heutigen
Termine mit Fahrtstrecken und Termininfos sowie KPI-Entwicklungen, vereinbarte
und ausstehende Maßnahmen, AD-Prioritäten der Woche und Softinfos wie
Geburtstage. Priorität hat ein separater **Daily-Briefing-Tab** in der App.

## Abgestimmte Entscheidungen (02.01.2027)

1. **Daily-Tab zuerst:** Der separate Tab ist die erste Umsetzungspriorität.
   Ein Versand per Mail wird als späterer **echter Versand** vorbereitet;
   die Outlook-Anbindung hängt vom T29-Connector ab.
2. **Termine:** Im Daily Briefing stehen die **heutigen drei Termine** des
   Plan-Tags, einschließlich Fahrtstrecken und Infos zu den Terminen.
3. **Zeitplan:** Ziel ist die Erzeugung beziehungsweise der Mailversand
   **werktags um 7:00 Uhr Ortszeit**. Der technische Scheduler ist Teil der
   späteren Umsetzung, nicht der aktuellen Konzeptphase.
4. **Datenquellen:** Wissensbasis, manuelle Pflege im Tool und später
   Mails/Teams über T29. Für den Prototypen sind Demo-Daten zulässig.
5. **KPIs:** Bis zur fertigen Daten-Schnittstelle werden KPI-Entwicklungen
   als **Demo-Platzhalter** gezeigt.

## Inhalte und Datenbasis

- **Termine und Fahrtstrecken:** aus dem aktuellen Wochenplan und dem
  Routing-Adapter. Die separate Kartenaufgabe T36 behandelt echte
  Straßenrouten als Geometrie auf der Leaflet-Karte.
- **Termininfos:** aus Briefing, Wissensbasis und manuell gepflegten Infos.
- **Maßnahmen:** vereinbarte und ausstehende Maßnahmen aus Berichten,
  Wissensbasis und manueller Pflege.
- **AD-Prioritäten der Woche:** zunächst manuell bzw. aus der Wissensbasis;
  später aus Mails über T29.
- **Softinfos:** Geburtstage und ähnliche Informationen aus der Wissensbasis
  oder manueller Pflege; keine echten Personendaten ins Repo committen.
- **KPI-Entwicklungen:** vorerst mit Demo-Werten, später über die vorgesehene
  KPI-Daten-Schnittstelle.

## Umsetzungsphasen

- **Phase 1 — Daily Tab (02.01. umgesetzt):** Geplante Termine, Fahrtzeiten
  und deterministische, tagesaktuelle Demo-Tageswerte für alle Händler im
  separaten Daily-Tab. Entwicklung: letzter Termin und MoM.
- **Phase 2 — Anbindungen (offen):** Mails/Teams über T29, KPIs über die
  Datenbasis und der vorbereitete echte Mailversand mit Zeitplan.

## Phase-1-Umsetzung (02.01.2027)
- `app/adapter/daily-adapter.js`: deterministische, tagesaktuelle Demo-Werte
  für jeden Händler, inklusive Mailquote, Webinar-/WSS-Regeln sowie Vergleichen
  mit letztem Termin und MoM; keine Schreibzugriffe auf die Händlerstammdaten.
  `entwicklung.letzterTermin` nutzt das späteste `besuchHistorie`-Datum vor dem
  Anzeige-Datum, mit `besuchVerlauf` als Fallback. `entwicklung.moM` vergleicht
  mit demselben Tag im vorherigen Monat, am Monatsende geklemmt.
  `ladeExterneWerte` ist der spätere Hook für GCP-/SharePoint-Daten.
- `app/ui/daily-view.js`, `index.html` und `app/app.js`: separater Daily-Tab
  mit Terminen, Fahrtzeiten, allen Referenzfeldern und Demo-Kennzeichnung.
  Liegt heute kein Plan-Tag vor, wird der nächste Plan-Tag als Demo-Ansicht
  gezeigt.
- Verifikation: 236/236 JS-Tests, 3/3 Python-Tests; HTTP-Smoke für Index,
  neue Module und Demo-Daten erfolgreich. Manuelle Browser-Sichtprüfung bleibt
  offen.

## Offene Punkte für die Umsetzung

- Konkrete TVA-/HSDB-Feldzuordnung für echte Werte; die Demo-Definitionen sind
  oben dokumentiert.
- Datenmodell für Maßnahmen, AD-Prioritäten und Softinfos.
- Verhalten bei weniger als drei Terminen oder einem freien Tag.
- Scheduler-Umgebung, Empfänger und technischer Mailversand nach T29.
- Datenschutz: externe Inhalte nur zur Laufzeit verwenden, keine echten
  Inhalte oder Zugangsdaten ins Repository committen.

## Referenzdaten und Ableitungsregeln (02.01.2027)

### Zeitbezug und Datenbasis
- Alle Referenzwerte gelten als **Tageswerte pro Händler**.
- Für den Prototypen werden die übrigen Felder zunächst mit ausdrücklich
  gekennzeichneten Demo-Werten befüllt.
- Spätere echte Datenquelle: GCP-Tabelle der Händlerstammdatenbank (HSDB)
  sowie weitere Reportings von SharePoint; Anbindung über T29/GCP-Connector.
- Für echte Werte wird noch die konkrete TVA-/HSDB-Feldzuordnung benötigt;
  im Repository liegt derzeit keine TVA- oder Referenzdatei.

### Fachliche Felder und Regeln

| Feld | Wert/Anzeige | Ableitung oder Quelle |
| --- | --- | --- |
| Unzustellbare E-Mailadressen | Absolute Zahl 0–10000 und Quote 0–100 % | Quote = absolute unzustellbare Adressen / Gesamt-E-Mailadressen im REACT!-Kundenstamm * 100 |
| Webinar: Bearbeitung unzustellbarer Adressen | Themenaufnahme ins Webinar | Aufnahme, wenn Quote **über 10 %** und absolute Zahl **größer als 100** ist; beide Bedingungen müssen gelten |
| WSS-Trainings (Windschutzscheiben) | Ja/Nein zur Buchung plus Buchungsempfehlung | Empfehlung, wenn der WSS-Anteil in der TVA-„Teileverkaufsanalyse“ **unter dem in der TVA genannten Bundesschnitt** liegt; sonst keine Empfehlung |
| VCP-Vertrag unterzeichnen | Ja/Nein | Tageswert, zunächst Demo |
| VCP-Koordinator benennen | Ja/Ausstehend | Tageswert, zunächst Demo |
| IEC benennen | Ja/Ausstehend | Tageswert, zunächst Demo |
| CS-Webinar-Teilnahme | Ja/Nein | Tageswert, zunächst Demo |
| Frunk-Verkauf | Absolute Zahl | Tageswert, zunächst Demo |
| Wischer-Verkauf | Absolute Zahl | TVA-„Teileverkaufsanalyse“, zunächst Demo |
| Kauf von Wischerdisplays | Absolute Zahl | Tageswert, zunächst Demo |
| CitNow-Kündigung | Ja/Nein | Tageswert, zunächst Demo |
| AFSB-Bonus-Teilnahme | Ja/Nein | Tageswert, zunächst Demo |

Demo-Werte sind keine echten Händlerdaten und werden im Daily Briefing als
solche gekennzeichnet. Reale Kunden-, Händler- und Reportdaten bleiben nur
zur Laufzeit und werden nicht ins Repository committen.
