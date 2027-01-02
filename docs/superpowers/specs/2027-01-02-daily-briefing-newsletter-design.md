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

- **Phase 1 — Daily Tab:** Heute-Termine, Fahrtstrecken, Termininfos,
  Maßnahmen, AD-Prioritäten, Softinfos und KPI-Demo-Platzhalter mit
  manuellen/Demo-Daten.
- **Phase 2 — Anbindungen:** Mails/Teams über T29, KPIs über die Datenbasis
  und der vorbereitete echte Mailversand mit Zeitplan.

## Offene Punkte für die Umsetzung

- Konkrete KPI-Definitionen und ihre Datenquelle.
- Datenmodell für Maßnahmen, AD-Prioritäten und Softinfos.
- Verhalten bei weniger als drei Terminen oder einem freien Tag.
- Scheduler-Umgebung, Empfänger und technischer Mailversand nach T29.
- Datenschutz: externe Inhalte nur zur Laufzeit verwenden, keine echten
  Inhalte oder Zugangsdaten ins Repository committen.
