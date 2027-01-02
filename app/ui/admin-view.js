// T29 — Admin-Tab für Datenquellen und Stammdaten.
// OAuth-Client IDs sind Konfiguration, keine Secrets. Tokens werden nicht in
// diesem View oder im Repo gespeichert.

function htmlWert(wert) {
  return String(wert ?? '').replace(/[&<>"']/g, (zeichen) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[zeichen]);
}

export function rendereAdmin(container, {
  config = {}, status = {}, onMicrosoft, onGcp, onStammdaten, onReset, onConfigSpeichern,
} = {}) {
  const microsoft = config.microsoft ?? {};
  const gcp = config.gcp ?? {};
  container.innerHTML = `
    <section class="admin-bereiche" aria-label="Administration">
      <h2>Admin</h2>
      <p class="eingang">Microsoft- und Google-Datenquellen verbinden sowie Stammdaten verwalten.</p>
      <div class="leiste">
        <button type="button" id="adminMsVerbinden" class="aktion">MS Office verbinden</button>
        <button type="button" id="adminGcpVerbinden" class="aktion">GCP verbinden</button>
      </div>
      <p id="adminVerbindungsstatus" role="status" class="hilfe"></p>
      <details class="admin-oauth-config">
        <summary>OAuth-Konfiguration (lokal)</summary>
        <p class="hilfe">Client IDs und Redirect-URIs werden nur lokal in dieser Browser-Session gespeichert. Es gibt bewusst kein Client-Secret-Feld.</p>
        <p class="hilfe">Setup: Microsoft Azure Portal → App registrations (SPA); Google Cloud Console → APIs &amp; Services → Credentials (OAuth Client, Web application). Für GCP zusätzlich serverseitig GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET und GOOGLE_REDIRECT_URI setzen.</p>
        <form id="adminOAuthForm">
          <div class="form-grid">
            <div class="form-feld"><label for="adminMicrosoftClientId">Microsoft Client ID</label><input id="adminMicrosoftClientId" value="${htmlWert(microsoft.clientId)}"></div>
            <div class="form-feld"><label for="adminMicrosoftTenantId">Microsoft Tenant ID oder common</label><input id="adminMicrosoftTenantId" value="${htmlWert(microsoft.tenantId ?? 'common')}"></div>
            <div class="form-feld"><label for="adminMicrosoftRedirectUri">Microsoft Redirect-URI</label><input id="adminMicrosoftRedirectUri" value="${htmlWert(microsoft.redirectUri)}"></div>
            <div class="form-feld"><label for="adminMicrosoftScope">Microsoft Scopes</label><input id="adminMicrosoftScope" value="${htmlWert(microsoft.scope ?? 'openid profile Mail.Read Files.Read')}"></div>
            <div class="form-feld"><label for="adminGoogleClientId">Google Client ID</label><input id="adminGoogleClientId" value="${htmlWert(gcp.clientId)}"></div>
            <div class="form-feld"><label for="adminGoogleRedirectUri">Google Redirect-URI</label><input id="adminGoogleRedirectUri" value="${htmlWert(gcp.redirectUri)}"></div>
            <div class="form-feld"><label for="adminGoogleScope">Google Scopes</label><input id="adminGoogleScope" value="${htmlWert(gcp.scope ?? 'openid email profile')}"></div>
          </div>
          <div class="leiste"><button type="button" id="adminOAuthSpeichern" class="aktion neben">Konfiguration speichern</button></div>
        </form>
      </details>
      <div class="leiste">
        <button type="button" id="adminStammdaten" class="aktion neben">Stammdaten</button>
        <button type="button" id="adminReset" class="aktion neben">Zurücksetzen</button>
      </div>
    </section>`;

  container.querySelector('#adminVerbindungsstatus').textContent = status.meldung ?? '';
  container.querySelector('#adminMsVerbinden').addEventListener('click', () => onMicrosoft?.());
  container.querySelector('#adminGcpVerbinden').addEventListener('click', () => onGcp?.());
  container.querySelector('#adminStammdaten').addEventListener('click', () => onStammdaten?.());
  container.querySelector('#adminReset').addEventListener('click', () => onReset?.());

  function speichereConfig() {
    onConfigSpeichern?.({
      microsoft: {
        clientId: container.querySelector('#adminMicrosoftClientId').value.trim(),
        tenantId: container.querySelector('#adminMicrosoftTenantId').value.trim() || 'common',
        redirectUri: container.querySelector('#adminMicrosoftRedirectUri').value.trim(),
        scope: container.querySelector('#adminMicrosoftScope').value.trim(),
      },
      gcp: {
        clientId: container.querySelector('#adminGoogleClientId').value.trim(),
        redirectUri: container.querySelector('#adminGoogleRedirectUri').value.trim(),
        scope: container.querySelector('#adminGoogleScope').value.trim(),
      },
    });
  }
  container.querySelector('#adminOAuthSpeichern').addEventListener('click', speichereConfig);
  container.querySelector('#adminOAuthForm').addEventListener('submit', (ereignis) => {
    ereignis.preventDefault();
    speichereConfig();
  });
}
