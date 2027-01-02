# T24 – Reporting-Vergleich (02.01.2027)

## Ziel und abgestimmte Regeln
- Je Händler werden die **beiden letzten freigegebenen Berichte** nach Datum sortiert verglichen: aktueller Bericht vs. vorheriger Bericht.
- Verglichen werden **Themen, Vereinbarungen, Aufgaben, offene Punkte und Folgetermin** sowie **TVA-KPI-Werte**.
- Bei weniger als zwei Berichten wird nur ein Hinweis angezeigt; es wird kein Vergleich erfunden.

## Datenmodell
- `fuegeBerichtHinzu` in `app/wissensbasis/akte.js` ergänzt jeden freigegebenen Bericht in `besuchHistorie` um Volltextfelder und einen `tva`-Snapshot.
- Die Berichtsfreigabe in `app/app.js` speichert zusätzlich den Folgetermin und den aktuellen Scorecard-/TVA-Stand.
- Ältere Historie ohne TVA-Snapshot wird als **„nicht vorhanden“ / „nicht vergleichbar“** gekennzeichnet. Es werden keine historischen KPI-Werte geschätzt.

## Oberfläche
- `app/ui/reporting-view.js` rendert im Briefing-Tab eine Tabelle mit Feld, vorherigem Bericht, aktuellem Bericht und Änderung.
- Textlisten zeigen Hinzugefügtes und Entfallenes; numerische TVA-Werte zeigen Deltas, beispielsweise `+15 pp` bei der WKR-Quote.
- `index.html` stellt den Container `reportingVergleich` bereit; `app/app.js` rendert ihn bei jeder Händlersauswahl.

## Verifikation
- 242/242 JS-Tests und 3/3 Python-Tests grün.
- HTTP-Smoke: Index, Vergleichslogik und Reporting-View 200; sensible Händlerdatei 404.
- Smoke mit zwei Berichten: WKR-Quote 50 % zu 65 % ergibt `+15 pp`.

## Offen
- Manuelle Browser-Sichtprüfung des Reporting-Vergleichs.
- Reale TVA-/HSDB-/SharePoint-Werte und Feldmapping über T29.
- Die vorhandene Demo-Historie enthält je Händler nur einen Bericht; bis zur zweiten Freigabe erscheint bewusst der Hinweis.
