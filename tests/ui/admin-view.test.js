import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { JSDOM } from 'jsdom';
import { rendereAdmin } from '../../app/ui/admin-view.js';

function dom() {
  const d = new JSDOM('<!doctype html><html><body></body></html>');
  const c = d.window.document.createElement('div');
  d.window.document.body.appendChild(c);
  return { d, c };
}

const CONFIG = {
  microsoft: { clientId: 'ms-client', tenantId: 'common', redirectUri: 'https://app.test/' },
  gcp: { clientId: 'google-client', redirectUri: 'https://app.test/' },
};

test('T29 Admin-Tab enthält Verbindungs-, Stammdaten- und Reset-Buttons', () => {
  const { d, c } = dom();
  const aufrufe = [];
  rendereAdmin(c, {
    config: CONFIG,
    status: { meldung: 'Bereit' },
    onMicrosoft: () => aufrufe.push('ms'),
    onGcp: () => aufrufe.push('gcp'),
    onStammdaten: () => aufrufe.push('stammdaten'),
    onReset: () => aufrufe.push('reset'),
  });
  assert.equal(c.querySelector('#adminMsVerbinden').textContent, 'MS Office verbinden');
  assert.equal(c.querySelector('#adminGcpVerbinden').textContent, 'GCP verbinden');
  assert.equal(c.querySelector('#adminStammdaten').textContent, 'Stammdaten');
  assert.equal(c.querySelector('#adminReset').textContent, 'Zurücksetzen');
  assert.match(c.querySelector('#adminVerbindungsstatus').textContent, /Bereit/);
  for (const id of ['adminMsVerbinden', 'adminGcpVerbinden', 'adminStammdaten', 'adminReset']) {
    c.querySelector(`#${id}`).dispatchEvent(new d.window.MouseEvent('click', { bubbles: true }));
  }
  assert.deepEqual(aufrufe, ['ms', 'gcp', 'stammdaten', 'reset']);
});

test('T29 Admin-Tab speichert OAuth-Konfiguration lokal ohne Secret-Feld', () => {
  const { d, c } = dom();
  let gespeichert = null;
  rendereAdmin(c, {
    config: CONFIG,
    onConfigSpeichern: (config) => { gespeichert = config; },
  });
  c.querySelector('#adminMicrosoftClientId').value = 'neue-ms-client';
  c.querySelector('#adminMicrosoftTenantId').value = 'tenant-1';
  c.querySelector('#adminGoogleClientId').value = 'neue-google-client';
  c.querySelector('#adminOAuthSpeichern').dispatchEvent(new d.window.MouseEvent('click', { bubbles: true }));
  assert.equal(gespeichert?.microsoft?.clientId, 'neue-ms-client');
  assert.equal(gespeichert?.microsoft?.tenantId, 'tenant-1');
  assert.equal(gespeichert?.gcp?.clientId, 'neue-google-client');
  assert.equal(c.querySelector('#adminClientSecret'), null);
});
