import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { erstelleMicrosoftGraphConnector } from '../../app/adapter/microsoft-graph-adapter.js';

const MAIL = {
  id: 'mail-1', subject: 'Termin', receivedDateTime: '2027-01-02T08:00:00Z',
  from: { emailAddress: { address: 'kunde@example.test' } },
  body: { content: 'Hallo' }, importance: 'normal',
};

function antwort(daten) {
  return { ok: true, json: async () => daten };
}

test('T29 Graph liest Mails mit Bearer-Token und normalisiert das Mail-SShape', async () => {
  const aufrufe = [];
  const graph = erstelleMicrosoftGraphConnector({
    token: 'test-token',
    fetchImpl: async (url, optionen) => {
      aufrufe.push({ url, optionen });
      return antwort({ value: [MAIL], '@odata.nextLink': 'https://graph.microsoft.com/v1.0/next' });
    },
  });
  const ergebnis = await graph.leseMails({ top: 2 });
  assert.equal(aufrufe.length, 1);
  assert.equal(aufrufe[0].optionen.headers.Authorization, 'Bearer test-token');
  const url = new URL(aufrufe[0].url);
  assert.equal(url.pathname, '/v1.0/me/mailFolders/inbox/messages');
  assert.equal(url.searchParams.get('$top'), '2');
  assert.equal(ergebnis.nextLink, 'https://graph.microsoft.com/v1.0/next');
  assert.deepEqual(ergebnis.items[0], {
    id: 'mail-1', von: 'kunde@example.test', datum: '2027-01-02T08:00:00Z',
    betreff: 'Termin', text: 'Hallo', themen: [], quelle: 'outlook',
  });
});

test('T29 Graph normalisiert OneDrive- und SharePoint-Dokumente', async () => {
  const urls = [];
  const graph = erstelleMicrosoftGraphConnector({
    token: 'test-token',
    fetchImpl: async (url) => {
      urls.push(url);
      return antwort({ value: [{
        id: 'doc-1', name: 'Notiz.docx', lastModifiedDateTime: '2027-01-01T10:00:00Z',
        file: { mimeType: 'application/docx' }, webUrl: 'https://example.test/doc-1',
        '@microsoft.graph.downloadUrl': 'https://example.test/download',
      }] });
    },
  });
  const oneDrive = await graph.leseDokumente({ quelle: 'onedrive' });
  assert.equal(new URL(urls[0]).pathname, '/v1.0/me/drive/root/children');
  assert.deepEqual(oneDrive.items[0], {
    id: 'doc-1', name: 'Notiz.docx', typ: 'dokument', quelle: 'onedrive',
    datum: '2027-01-01T10:00:00Z', url: 'https://example.test/doc-1',
    downloadUrl: 'https://example.test/download',
  });
  await graph.leseDokumente({ quelle: 'sharepoint', siteId: 'site-1', driveId: 'drive-1' });
  assert.match(urls[1], /\/sites\/site-1\/drives\/drive-1\/root\/children/);
});

test('T29 Graph unterstützt Pagination und gemeinsames lese()', async () => {
  const urls = [];
  const graph = erstelleMicrosoftGraphConnector({
    token: 'test-token',
    fetchImpl: async (url) => {
      urls.push(url);
      return antwort({ value: [MAIL] });
    },
  });
  const ergebnis = await graph.lese({ datenart: 'mail', nextLink: 'https://graph.microsoft.com/v1.0/next' });
  assert.deepEqual(urls, ['https://graph.microsoft.com/v1.0/next']);
  assert.equal(ergebnis.items[0].id, 'mail-1');
  await assert.rejects(() => graph.lese({ datenart: 'unbekannt' }), /Unbekannte Datenart/);
});

test('T29 Graph verlangt Token und meldet HTTP-Fehler', async () => {
  const ohneToken = erstelleMicrosoftGraphConnector({ fetchImpl: async () => antwort({ value: [] }) });
  await assert.rejects(() => ohneToken.leseMails(), /Token/);
  const fehler = erstelleMicrosoftGraphConnector({
    token: 'test-token', fetchImpl: async () => ({ ok: false, status: 401 }),
  });
  await assert.rejects(() => fehler.leseMails(), /401/);
  await assert.rejects(
    () => fehler.leseDokumente({ quelle: 'sharepoint' }),
    /siteId.*driveId/,
  );
});
