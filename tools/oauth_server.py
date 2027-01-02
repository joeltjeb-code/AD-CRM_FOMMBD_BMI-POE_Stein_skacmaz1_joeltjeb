"""Lokaler Server für die App und den Google-OAuth-Token-Austausch.

Start: python3 tools/oauth_server.py --port 8000
Google-Zugangsdaten werden ausschließlich serverseitig aus Environment Variables
gelesen: GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET, GOOGLE_REDIRECT_URI,
GOOGLE_SCOPES (optional). Refresh Tokens bleiben im Server-Speicher.
"""

from __future__ import annotations

import argparse
import json
import os
import secrets
import time
import urllib.parse
import urllib.request
from http import cookies
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
GOOGLE_SESSIONS: dict[str, dict] = {}
GOOGLE_TOKEN_URL = 'https://oauth2.googleapis.com/token'


def google_config() -> dict[str, str]:
    """Öffentliche Google-Konfiguration; niemals das Client Secret."""
    config = {}
    for feld, variable in (
        ('clientId', 'GOOGLE_CLIENT_ID'),
        ('redirectUri', 'GOOGLE_REDIRECT_URI'),
        ('scope', 'GOOGLE_SCOPES'),
    ):
        wert = os.environ.get(variable, '')
        if wert:
            config[feld] = wert
    return config


def google_token_austausch(code: str) -> dict:
    """Tauscht einen Google-Authorization-Code serverseitig ein."""
    client_id = os.environ.get('GOOGLE_CLIENT_ID', '')
    client_secret = os.environ.get('GOOGLE_CLIENT_SECRET', '')
    redirect_uri = os.environ.get('GOOGLE_REDIRECT_URI', '')
    fehlend = [
        name for name, wert in (
            ('GOOGLE_CLIENT_ID', client_id),
            ('GOOGLE_CLIENT_SECRET', client_secret),
            ('GOOGLE_REDIRECT_URI', redirect_uri),
        ) if not wert
    ]
    if fehlend:
        raise RuntimeError('Google OAuth nicht konfiguriert: ' + ', '.join(fehlend))
    if not code:
        raise ValueError('Google OAuth code fehlt')

    daten = urllib.parse.urlencode({
        'client_id': client_id,
        'client_secret': client_secret,
        'code': code,
        'grant_type': 'authorization_code',
        'redirect_uri': redirect_uri,
    }).encode()
    anfrage = urllib.request.Request(
        GOOGLE_TOKEN_URL,
        data=daten,
        headers={'Content-Type': 'application/x-www-form-urlencoded'},
    )
    with urllib.request.urlopen(anfrage, timeout=30) as antwort:
        payload = json.loads(antwort.read().decode())
    if not payload.get('access_token'):
        raise RuntimeError('Google Token-Antwort ohne Access Token')
    payload['_erstellt'] = time.time()
    return payload


def oeffentliche_token_antwort(payload: dict) -> dict:
    """Nur Access Token und Laufzeit an das Frontend geben."""
    return {
        'access_token': payload['access_token'],
        'expires_in': payload.get('expires_in'),
    }


class OAuthHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def _json(self, status: int, payload: dict, cookie: str | None = None):
        daten = json.dumps(payload, ensure_ascii=False).encode()
        self.send_response(status)
        self.send_header('Content-Type', 'application/json; charset=utf-8')
        self.send_header('Content-Length', str(len(daten)))
        self.send_header('Cache-Control', 'no-store')
        if cookie:
            self.send_header('Set-Cookie', cookie)
        self.end_headers()
        self.wfile.write(daten)

    def _session(self):
        cookie = cookies.SimpleCookie(self.headers.get('Cookie', ''))
        morsel = cookie.get('t29_google_session')
        if not morsel:
            return None, None
        sitzung = GOOGLE_SESSIONS.get(morsel.value)
        if not sitzung:
            return morsel.value, None
        if time.time() - sitzung.get('_erstellt', 0) >= float(sitzung.get('expires_in', 3600)):
            GOOGLE_SESSIONS.pop(morsel.value, None)
            return morsel.value, None
        return morsel.value, sitzung

    @staticmethod
    def _gesperrt(pfad: str) -> bool:
        gesperrt = (
            '/.git/', '/.env', '/.vibe/', '/FOM_Data/', '/Ford Design/',
            '/unified_harness_scratchpad/', '/daten/haendler.json',
            '/daten/betreuungslisten/', '/daten/hotels-geo.json',
            '/daten/geo-projektion.json', '/daten/routing-cache/',
        )
        return any(teil in pfad for teil in gesperrt) or pfad.endswith('.zip')

    def do_GET(self):
        pfad = urllib.parse.urlparse(self.path).path
        if pfad == '/api/oauth/google/config':
            self._json(200, google_config())
            return
        if pfad == '/api/oauth/google/session':
            _, sitzung = self._session()
            if sitzung:
                self._json(200, {'connected': True, **oeffentliche_token_antwort(sitzung)})
            else:
                self._json(200, {'connected': False})
            return
        if pfad.startswith('/api/') or self._gesperrt(pfad):
            self._json(404, {'error': 'Nicht gefunden'})
            return
        super().do_GET()

    def do_POST(self):
        pfad = urllib.parse.urlparse(self.path).path
        try:
            if pfad == '/api/oauth/google/token':
                laenge = int(self.headers.get('Content-Length', '0'))
                daten = json.loads(self.rfile.read(laenge) or b'{}')
                payload = google_token_austausch(daten.get('code', ''))
                sitzungs_id = secrets.token_urlsafe(32)
                GOOGLE_SESSIONS[sitzungs_id] = payload
                secure = ' Secure' if (
                    self.headers.get('X-Forwarded-Proto') == 'https'
                    or os.environ.get('COOKIE_SECURE') == '1'
                ) else ''
                cookie = f't29_google_session={sitzungs_id}; HttpOnly; SameSite=Lax; Path=/{secure}'
                self._json(200, oeffentliche_token_antwort(payload), cookie)
                return
            if pfad == '/api/oauth/google/logout':
                sitzungs_id, _ = self._session()
                if sitzungs_id:
                    GOOGLE_SESSIONS.pop(sitzungs_id, None)
                self._json(200, {'ok': True}, 't29_google_session=; HttpOnly; SameSite=Lax; Path=/; Max-Age=0')
                return
            self._json(404, {'error': 'Nicht gefunden'})
        except RuntimeError as exc:
            self._json(503, {'error': str(exc)})
        except Exception as exc:
            self._json(400, {'error': str(exc)})


def main():
    parser = argparse.ArgumentParser(description='App + Google-OAuth lokal starten')
    parser.add_argument('--host', default='0.0.0.0')
    parser.add_argument('--port', type=int, default=8000)
    args = parser.parse_args()
    server = ThreadingHTTPServer((args.host, args.port), OAuthHandler)
    print(f'App und OAuth-Server: http://localhost:{args.port}')
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass
    finally:
        server.server_close()


if __name__ == '__main__':
    main()
