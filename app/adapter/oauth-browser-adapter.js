// T29 — Browser-OAuth für Microsoft und Google.
// Microsoft: Authorization Code + PKCE. Google: Authorization Code Redirect
// mit serverseitigem Token-Austausch über /api/oauth/google/token. Refresh
// Tokens bleiben im Server-Speicher; das Frontend erhält nur Access Tokens.

const MICROSOFT_BASIS = 'https://login.microsoftonline.com';
const GOOGLE_AUTH_URL = 'https://accounts.google.com/o/oauth2/v2/auth';
const MICROSOFT_SCOPE = 'openid profile Mail.Read Files.Read';
const GOOGLE_SCOPE = 'openid email profile';

function base64Url(buffer) {
  const bytes = buffer instanceof Uint8Array ? buffer : new Uint8Array(buffer);
  let binary = '';
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return globalThis.btoa(binary).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

function zufall(cryptoImpl, bytes) {
  if (!cryptoImpl?.getRandomValues) throw new Error('Web Crypto für OAuth nicht verfügbar');
  const werte = new Uint8Array(bytes);
  cryptoImpl.getRandomValues(werte);
  return base64Url(werte);
}

async function pkceChallenge(verifier, cryptoImpl) {
  if (!cryptoImpl?.subtle) throw new Error('Web Crypto für PKCE nicht verfügbar');
  const hash = await cryptoImpl.subtle.digest('SHA-256', new TextEncoder().encode(verifier));
  return base64Url(hash);
}

export function erstelleOAuthBrowserAdapter(opts = {}) {
  const getConfig = opts.getConfig ?? (() => globalThis.ASSISTENT_KONFIG ?? {});
  const win = opts.window ?? globalThis.window;
  const storage = opts.storage ?? globalThis.sessionStorage ?? null;
  const cryptoImpl = opts.crypto ?? globalThis.crypto;
  const fetchImpl = Object.prototype.hasOwnProperty.call(opts, 'fetchImpl')
    ? opts.fetchImpl
    : globalThis.fetch;
  const tokens = { microsoft: null, gcp: null };

  function configFuer(provider) {
    const alle = getConfig() ?? {};
    return alle[provider] ?? {};
  }

  async function verbindeMicrosoft(overrides = {}) {
    const config = { ...configFuer('microsoft'), ...overrides };
    if (!config.clientId) {
      throw new Error('Microsoft Client ID fehlt. Bitte unter Admin → OAuth-Konfiguration eintragen.');
    }
    if (!win?.location || !storage) throw new Error('Browser-Fenster oder Session Storage nicht verfügbar');
    const redirectUri = config.redirectUri || `${win.location.origin}/`;
    const tenantId = config.tenantId || 'common';
    const scope = config.scope || MICROSOFT_SCOPE;
    const verifier = zufall(cryptoImpl, 32);
    const challenge = await pkceChallenge(verifier, cryptoImpl);
    const state = zufall(cryptoImpl, 16);
    storage.setItem('t29.microsoft.verifier', verifier);
    storage.setItem('t29.microsoft.state', state);
    const parameter = new URLSearchParams({
      client_id: config.clientId,
      response_type: 'code',
      redirect_uri: redirectUri,
      response_mode: 'query',
      scope,
      state,
      code_challenge: challenge,
      code_challenge_method: 'S256',
    });
    const url = `${MICROSOFT_BASIS}/${encodeURIComponent(tenantId)}/oauth2/v2.0/authorize?${parameter}`;
    win.location.assign(url);
    return { redirect: true, url };
  }

  async function behandleGoogleRedirect(code, state) {
    const erwarteterState = storage?.getItem('t29.gcp.state');
    if (!erwarteterState || state !== erwarteterState) {
      throw new Error('Google-Login: State fehlt oder ist ungültig');
    }
    if (!fetchImpl) throw new Error('Kein Fetch für Google Token-Austausch verfügbar');
    const antwort = await fetchImpl('/api/oauth/google/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code }),
      credentials: 'same-origin',
    });
    if (!antwort?.ok) {
      let detail = '';
      try {
        const fehler = await antwort.json();
        if (fehler.error) detail = `: ${fehler.error}`;
      } catch {
        // Status reicht, wenn der Backend-Fehler nicht als JSON vorliegt.
      }
      throw new Error(`Google Token HTTP ${antwort?.status ?? 'unbekannt'}${detail}`);
    }
    const daten = await antwort.json();
    if (!daten.access_token) throw new Error('Google Token-Antwort ohne Access Token');
    tokens.gcp = daten.access_token;
    storage?.removeItem('t29.gcp.state');
    win.history?.replaceState?.({}, '', win.location.pathname);
    return tokens.gcp;
  }

  async function behandleRedirect() {
    if (!win?.location) return null;
    const parameter = new URLSearchParams(win.location.search || '');
    const fehler = parameter.get('error');
    if (fehler) throw new Error(`OAuth-Login fehlgeschlagen: ${fehler}`);
    const code = parameter.get('code');
    if (!code) return null;
    const state = parameter.get('state');
    const gcpState = storage?.getItem('t29.gcp.state');
    if (gcpState && state === gcpState) return behandleGoogleRedirect(code, state);
    if (gcpState) throw new Error('Google-Login: State fehlt oder ist ungültig');

    const erwarteterState = storage?.getItem('t29.microsoft.state');
    const verifier = storage?.getItem('t29.microsoft.verifier');
    if (!erwarteterState || !verifier || state !== erwarteterState) {
      throw new Error('Microsoft-Login: State oder PKCE-Verifier fehlt');
    }
    if (!fetchImpl) throw new Error('Kein Fetch für Microsoft Token-Austausch verfügbar');
    const config = configFuer('microsoft');
    const redirectUri = config.redirectUri || `${win.location.origin}/`;
    const body = new URLSearchParams({
      client_id: config.clientId,
      grant_type: 'authorization_code',
      code,
      redirect_uri: redirectUri,
      code_verifier: verifier,
      scope: config.scope || MICROSOFT_SCOPE,
    });
    const tenantId = config.tenantId || 'common';
    const antwort = await fetchImpl(`${MICROSOFT_BASIS}/${encodeURIComponent(tenantId)}/oauth2/v2.0/token`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body,
    });
    if (!antwort?.ok) throw new Error(`Microsoft Token HTTP ${antwort?.status ?? 'unbekannt'}`);
    const daten = await antwort.json();
    if (!daten.access_token) throw new Error('Microsoft Token-Antwort ohne Access Token');
    tokens.microsoft = daten.access_token;
    storage?.removeItem('t29.microsoft.verifier');
    storage?.removeItem('t29.microsoft.state');
    win.history?.replaceState?.({}, '', win.location.pathname);
    return tokens.microsoft;
  }

  async function verbindeGoogle(overrides = {}) {
    const config = { ...configFuer('gcp'), ...overrides };
    if (!config.clientId) {
      throw new Error('Google Client ID fehlt. Bitte unter Admin → OAuth-Konfiguration eintragen.');
    }
    if (!win?.location || !storage) throw new Error('Browser-Fenster oder Session Storage nicht verfügbar');
    const redirectUri = config.redirectUri || `${win.location.origin}/`;
    const state = zufall(cryptoImpl, 16);
    storage.setItem('t29.gcp.state', state);
    const parameter = new URLSearchParams({
      client_id: config.clientId,
      redirect_uri: redirectUri,
      response_type: 'code',
      scope: config.scope || GOOGLE_SCOPE,
      state,
      access_type: 'offline',
      prompt: 'consent',
      include_granted_scopes: 'true',
    });
    const url = `${GOOGLE_AUTH_URL}?${parameter}`;
    win.location.assign(url);
    return { redirect: true, url };
  }

  return {
    verbindeMicrosoft,
    verbindeGoogle,
    behandleRedirect,
    getToken: (provider) => tokens[provider] ?? null,
  };
}
