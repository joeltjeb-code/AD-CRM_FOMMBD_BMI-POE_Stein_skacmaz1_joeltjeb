// T29 — Microsoft Graph hinter dem gemeinsamen Connector-Vertrag.
// Token und Fetch sind injizierbar: Browser-OAuth kann später einen
// tokenProvider liefern, Tests und Demo verwenden deterministische Fixtures.
// Es werden keine Tokens oder Contents im Repository gespeichert.

const STANDARD_BASIS_URL = 'https://graph.microsoft.com/v1.0';
const MAIL_SELECT = 'id,subject,from,receivedDateTime,body,importance';
const DOKUMENT_SELECT = 'id,name,lastModifiedDateTime,file,folder,webUrl,@microsoft.graph.downloadUrl';

function topWert(anfrage) {
  const top = Number(anfrage.top ?? 20);
  if (!Number.isFinite(top)) return 20;
  return Math.min(100, Math.max(1, Math.trunc(top)));
}

function mailMapping(mail) {
  return {
    id: mail.id,
    von: mail.from?.emailAddress?.address ?? '',
    datum: mail.receivedDateTime ?? '',
    betreff: mail.subject ?? '',
    text: mail.body?.content ?? '',
    themen: [],
    quelle: 'outlook',
  };
}

function dokumentMapping(item, quelle) {
  return {
    id: item.id,
    name: item.name ?? '',
    typ: item.folder ? 'ordner' : 'dokument',
    quelle,
    datum: item.lastModifiedDateTime ?? null,
    url: item.webUrl ?? null,
    downloadUrl: item['@microsoft.graph.downloadUrl'] ?? null,
  };
}

async function graphGet(url, config) {
  const fetchImpl = Object.prototype.hasOwnProperty.call(config, 'fetchImpl')
    ? config.fetchImpl
    : globalThis.fetch;
  if (!fetchImpl) throw new Error('Kein Fetch für Microsoft Graph verfügbar');
  const rohToken = typeof config.tokenProvider === 'function'
    ? await config.tokenProvider()
    : config.token;
  const token = typeof rohToken === 'string' ? rohToken : rohToken?.accessToken;
  if (!token) throw new Error('Microsoft Graph Token fehlt');

  const antwort = await fetchImpl(url, {
    headers: { Authorization: `Bearer ${token}`, Accept: 'application/json' },
  });
  if (!antwort?.ok) throw new Error(`Microsoft Graph HTTP ${antwort?.status ?? 'unbekannt'}`);
  return antwort.json();
}

export function erstelleMicrosoftGraphConnector(optionen = {}) {
  async function leseMails(anfrage = {}, kontext = {}) {
    const config = { ...optionen, ...kontext };
    const basisUrl = config.basisUrl ?? STANDARD_BASIS_URL;
    const parameter = new URLSearchParams({
      $top: String(topWert(anfrage)),
      $select: MAIL_SELECT,
    });
    const url = anfrage.nextLink ?? `${basisUrl}/me/mailFolders/inbox/messages?${parameter}`;
    const daten = await graphGet(url, config);
    return {
      items: (daten.value ?? []).map(mailMapping),
      nextLink: daten['@odata.nextLink'] ?? null,
      quelle: 'microsoft-graph',
    };
  }

  async function leseDokumente(anfrage = {}, kontext = {}) {
    const config = { ...optionen, ...kontext };
    const quelle = anfrage.quelle === 'sharepoint' ? 'sharepoint' : 'onedrive';
    let pfad;
    if (quelle === 'sharepoint') {
      if (!anfrage.siteId || !anfrage.driveId) {
        throw new Error('SharePoint benötigt siteId und driveId');
      }
      pfad = `/sites/${encodeURIComponent(anfrage.siteId)}/drives/${encodeURIComponent(anfrage.driveId)}/root/children`;
    } else {
      pfad = '/me/drive/root/children';
    }
    const basisUrl = config.basisUrl ?? STANDARD_BASIS_URL;
    const parameter = new URLSearchParams({
      $top: String(topWert(anfrage)),
      $select: DOKUMENT_SELECT,
    });
    const url = anfrage.nextLink ?? `${basisUrl}${pfad}?${parameter}`;
    const daten = await graphGet(url, config);
    return {
      items: (daten.value ?? []).map((item) => dokumentMapping(item, quelle)),
      nextLink: daten['@odata.nextLink'] ?? null,
      quelle: 'microsoft-graph',
    };
  }

  async function lese(anfrage = {}, kontext = {}) {
    const datenart = anfrage.datenart ?? 'mail';
    if (datenart === 'mail') return leseMails(anfrage, kontext);
    if (datenart === 'onedrive' || datenart === 'sharepoint') {
      return leseDokumente({ ...anfrage, quelle: datenart }, kontext);
    }
    if (datenart === 'dokument') return leseDokumente(anfrage, kontext);
    throw new Error(`Unbekannte Datenart: ${datenart}`);
  }

  return {
    id: optionen.id ?? 'microsoft-graph',
    typ: optionen.typ ?? 'microsoft-graph',
    leseMails,
    leseDokumente,
    lese,
  };
}
