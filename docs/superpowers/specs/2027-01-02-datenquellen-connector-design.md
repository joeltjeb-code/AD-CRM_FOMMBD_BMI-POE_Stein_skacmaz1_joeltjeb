# T29 — Modulare Daten-Schnittstellen (02.01.2027)

## Ziel und Entscheidungen

T29 schafft ein gemeinsames, erweiterbares Connector-Interface für externe
Datenquellen. Die App-Logik soll Quellen austauschen können, ohne ihre
Fachlogik zu ändern.

Mit dem Nutzer abgestimmt (02.01.2027):

1. **Erste reale Quellen:** Outlook/Mail und OneDrive/SharePoint über
   Microsoft Graph. Teams, OneNote, GCP und weitere Quellen folgen über
   denselben Interface.
2. **Authentifizierung:** Microsoft verwendet Authorization Code Flow + PKCE.
   Google verwendet Authorization Code Redirect mit serverseitigem
   Token-Austausch über `tools/oauth_server.py`. Das Google Client Secret
   bleibt ausschließlich serverseitig in `GOOGLE_CLIENT_SECRET`; Refresh Tokens
   bleiben im Server-Speicher. Es wird kein Client Secret im Browser oder
   Repository abgelegt.
3. **Datenzugriff:** Zunächst Mails sowie Metadaten/Download-Links von
   OneDrive-/SharePoint-Dokumenten. Dokumentinhalte werden nicht automatisch
   übertragen. GCP-Scopes werden je Projekt und benötigten APIs konfiguriert.
4. **Datenschutz:** Zugangsdaten nur aus Runtime-Konfiguration beziehungsweise
   serverseitigen Environment Variables. Keine echten Mails, Dokumente,
   Notizen oder anderen Contents im Repo committen.

## Admin-Tab

Der Tab **Admin** enthält:

- **MS Office verbinden** für den Microsoft-Browser-Login
- **GCP verbinden** für den Google-Browser-Login
- **Stammdaten** für den bisherigen manuellen Import
- **Zurücksetzen** für den bisherigen Lösch-Dialog
- einen aufklappbaren Bereich **OAuth-Konfiguration (lokal)** für Client IDs,
  Tenant/Redirect-URIs und Scopes

Client IDs und Redirect-URIs werden lokal in `sessionStorage` gespeichert.
Für GCP liest der Server zusätzlich `GOOGLE_CLIENT_ID`,
`GOOGLE_REDIRECT_URI` und optional `GOOGLE_SCOPES` aus der Umgebung. Das
Client Secret wird nie an das Frontend geliefert. Ohne Client ID zeigt der
Tab einen Setup-Hinweis statt eines Fake-Logins.

## Connector-Vertrag

Jeder Connector stellt eine ID, einen Typ und eine asynchrone Lesefunktion
bereit:

```js
{
  id: 'outlook-mail',
  typ: 'mail',
  async lese(anfrage = {}, kontext = {}) {
    return { items: [], nextLink: null, quelle: 'microsoft-graph' };
  }
}
```

Ein Connector-Registry registriert, listet und lädt Connectoren über dieselbe
Schnittstelle. Canonical-Felder für Mails bleiben mit dem vorhandenen
`mail-adapter` kompatibel: `{ id, von, datum, betreff, text, themen[] }`.
Dokumente werden als `{ id, name, typ, quelle, datum, url }` normalisiert.

## Bausteine und Start

- `app/adapter/connector-registry.js`: Registry und gemeinsamer Aufruf.
- `app/adapter/microsoft-graph-adapter.js`: Graph-HTTP-Zugriff, Token-Injection,
  Mapping für Mails und OneDrive-/SharePoint-Dokumente.
- `app/adapter/oauth-browser-adapter.js`: Microsoft-PKCE und Google-Redirect mit
  Backend-Token-Austausch; Access Tokens nur im Arbeitsspeicher.
- `app/ui/admin-view.js` und `index.html`: Admin-Tab und Verbindungsbuttons.
- `tools/oauth_server.py`: statischer App-Server plus Google-OAuth-Endpunkte.
  Start: `python3 tools/oauth_server.py --port 8000`.
- Später: Teams-, OneNote-, GCP- und weitere Connectoren hinter derselben Registry.

## Umgesetzte TDD-Schritte

1. Registry mit Fake-Connector testen: registrieren, auflisten, lesen, Fehler bei
   unbekannter ID.
2. Microsoft-Graph-Adapter mit injiziertem `fetchImpl` und Token testen:
   Authorization-Header, Graph-URLs, Mail-Mapping, Dokument-Mapping, Pagination-
   Metadaten und HTTP-Fehler.
3. Admin-View und OAuth-Abläufe mit jsdom/Mocks testen: Buttons, lokale
   Konfiguration, Microsoft-PKCE/Redirect und Google-Redirect/Backend.
4. Python-Tests für Google-Token-Austausch, fehlende Konfiguration und den
   Ausschluss von Refresh Tokens aus Frontend-Antworten.

## Selbständige Einrichtung ohne Vorgabe durch den Entwickler

**Microsoft:** Im Azure Portal eine App Registration als **Single-Page
Application** anlegen, Redirect-URI und API-Berechtigungen eintragen und
Client ID sowie Tenant ID aus der Übersicht übernehmen. Für SharePoint können
zusätzliche Graph-Berechtigungen/Admin-Zustimmung nötig sein.

**Google:** In der Google Cloud Console ein OAuth-Client für **Web application**
anlegen, Authorized JavaScript Origin und Redirect-URI registrieren sowie die
benötigten APIs und Scopes freigeben. `GOOGLE_CLIENT_ID`,
`GOOGLE_CLIENT_SECRET` und `GOOGLE_REDIRECT_URI` werden serverseitig in der
Server-Umgebung gesetzt. Die Werte müssen nicht an den Entwickler übergeben
werden.

## Offene Punkte für echte Anbindung

- Client IDs, Tenant/Redirect-URIs und Berechtigungen in den jeweiligen
  Cloud-Konsolen einrichten und lokal beziehungsweise serverseitig speichern.
- Reale Microsoft- und Google-Logins in einem normalen Browser-Tab manuell
  prüfen; Codespace-URL und Redirect-URI müssen exakt übereinstimmen.
- Teams, OneNote, konkrete GCP-APIs und weitere Connectoren hinter der Registry
  ergänzen.
