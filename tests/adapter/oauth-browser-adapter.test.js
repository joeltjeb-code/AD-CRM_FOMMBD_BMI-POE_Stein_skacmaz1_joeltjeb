import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { erstelleOAuthBrowserAdapter } from '../../app/adapter/oauth-browser-adapter.js';

function speicher() {
  const daten = new Map();
  return {
    getItem: (key) => daten.get(key) ?? null,
    setItem: (key, value) => daten.set(key, String(value)),
    removeItem: (key) => daten.delete(key),
    daten,
  };
}

function fenster() {
  return {
    location: {
      origin: 'https://app.test', pathname: '/', search: '',
      assigned: null,
      assign(url) { this.assigned = url; },
    },
    history: { replaceState: () => {} },
  };
}

const CONFIG = {
  microsoft: { clientId: 'ms-client', tenantId: 'common', redirectUri: 'https://app.test/' },
  gcp: { clientId: 'google-client', redirectUri: 'https://app.test/' },
};

test('T29 Microsoft-Login startet Authorization Code + PKCE im Browser', async () => {
  const storage = speicher();
  const win = fenster();
  const adapter = erstelleOAuthBrowserAdapter({ getConfig: () => CONFIG, window: win, storage });
  await adapter.verbindeMicrosoft();
  const url = new URL(win.location.assigned);
  assert.equal(url.origin + url.pathname, 'https://login.microsoftonline.com/common/oauth2/v2.0/authorize');
  assert.equal(url.searchParams.get('client_id'), 'ms-client');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('code_challenge_method'), 'S256');
  assert.ok(url.searchParams.get('code_challenge'));
  assert.ok(url.searchParams.get('state'));
  assert.ok(storage.getItem('t29.microsoft.verifier'));
  assert.ok(storage.getItem('t29.microsoft.state'));
});

test('T29 Microsoft-Redirect tauscht Code mit PKCE und hält Token im Speicher', async () => {
  const storage = speicher();
  const win = fenster();
  const bodys = [];
  const adapter = erstelleOAuthBrowserAdapter({
    getConfig: () => CONFIG, window: win, storage,
    fetchImpl: async (url, optionen) => {
      bodys.push({ url, body: optionen.body });
      return { ok: true, json: async () => ({ access_token: 'ms-token' }) };
    },
  });
  await adapter.verbindeMicrosoft();
  const state = storage.getItem('t29.microsoft.state');
  win.location.search = `?code=auth-code&state=${encodeURIComponent(state)}`;
  const token = await adapter.behandleRedirect();
  assert.equal(token, 'ms-token');
  assert.equal(adapter.getToken('microsoft'), 'ms-token');
  assert.equal(bodys.length, 1);
  assert.match(bodys[0].url, /oauth2\/v2.0\/token/);
  assert.match(String(bodys[0].body), /code_verifier=/);
  assert.equal(storage.getItem('t29.microsoft.verifier'), null);
  assert.equal(storage.getItem('t29.microsoft.state'), null);
});

test('T29 Google-Login startet Authorization Code Redirect mit State', async () => {
  const storage = speicher();
  const win = fenster();
  const adapter = erstelleOAuthBrowserAdapter({ getConfig: () => CONFIG, window: win, storage });
  await adapter.verbindeGoogle();
  const url = new URL(win.location.assigned);
  assert.equal(url.origin + url.pathname, 'https://accounts.google.com/o/oauth2/v2/auth');
  assert.equal(url.searchParams.get('client_id'), 'google-client');
  assert.equal(url.searchParams.get('response_type'), 'code');
  assert.equal(url.searchParams.get('access_type'), 'offline');
  assert.ok(url.searchParams.get('state'));
  assert.equal(storage.getItem('t29.gcp.state'), url.searchParams.get('state'));
});

test('T29 Google-Redirect tauscht Code über Backend und hält nur Access Token', async () => {
  const storage = speicher();
  const win = fenster();
  const aufrufe = [];
  const adapter = erstelleOAuthBrowserAdapter({
    getConfig: () => CONFIG, window: win, storage,
    fetchImpl: async (url, optionen) => {
      aufrufe.push({ url, optionen });
      return { ok: true, json: async () => ({ access_token: 'gcp-token', refresh_token: 'nicht-an-frontend' }) };
    },
  });
  await adapter.verbindeGoogle();
  const state = storage.getItem('t29.gcp.state');
  win.location.search = `?code=google-code&state=${encodeURIComponent(state)}`;
  const token = await adapter.behandleRedirect();
  assert.equal(token, 'gcp-token');
  assert.equal(adapter.getToken('gcp'), 'gcp-token');
  assert.equal(aufrufe.length, 1);
  assert.equal(aufrufe[0].url, '/api/oauth/google/token');
  assert.deepEqual(JSON.parse(aufrufe[0].optionen.body), { code: 'google-code' });
  assert.equal(storage.getItem('t29.gcp.state'), null);
});

test('T29 Verbindung ohne Client ID zeigt Setup-Fehler statt Fake-Login', async () => {
  const adapter = erstelleOAuthBrowserAdapter({ getConfig: () => ({}), window: fenster(), storage: speicher() });
  await assert.rejects(() => adapter.verbindeMicrosoft(), /Client ID/);
  await assert.rejects(() => adapter.verbindeGoogle(), /Client ID/);
});
