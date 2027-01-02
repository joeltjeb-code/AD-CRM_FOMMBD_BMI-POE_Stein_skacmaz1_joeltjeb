import importlib.util
import json
import os
import unittest
from pathlib import Path
from unittest.mock import patch


ROOT = Path(__file__).resolve().parents[2]
SPEC = importlib.util.spec_from_file_location('oauth_server', ROOT / 'tools' / 'oauth_server.py')
oauth_server = importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(oauth_server)


class OAuthServerTest(unittest.TestCase):
    @patch.dict(os.environ, {
        'GOOGLE_CLIENT_ID': 'client-1',
        'GOOGLE_CLIENT_SECRET': 'secret-1',
        'GOOGLE_REDIRECT_URI': 'https://app.test/',
    }, clear=True)
    @patch('urllib.request.urlopen')
    def test_google_token_austausch_verwendet_secret_nur_serverseitig(self, urlopen):
        urlopen.return_value.__enter__.return_value.read.return_value = json.dumps({
            'access_token': 'access-1', 'refresh_token': 'refresh-1', 'expires_in': 3600,
        }).encode()
        result = oauth_server.google_token_austausch('code-1')
        request = urlopen.call_args.args[0]
        body = request.data.decode()
        self.assertIn('client_id=client-1', body)
        self.assertIn('client_secret=secret-1', body)
        self.assertIn('code=code-1', body)
        self.assertIn('redirect_uri=https%3A%2F%2Fapp.test%2F', body)
        self.assertEqual(result['access_token'], 'access-1')

    @patch.dict(os.environ, {}, clear=True)
    def test_fehlende_google_konfiguration_wird_erklaert(self):
        with self.assertRaisesRegex(RuntimeError, 'GOOGLE_CLIENT_ID'):
            oauth_server.google_token_austausch('code-1')

    def test_frontend_antwort_enthaelt_kein_refresh_token(self):
        antwort = oauth_server.oeffentliche_token_antwort({
            'access_token': 'access-1', 'refresh_token': 'refresh-1', 'expires_in': 3600,
        })
        self.assertEqual(antwort, {'access_token': 'access-1', 'expires_in': 3600})
        self.assertNotIn('refresh_token', antwort)


if __name__ == '__main__':
    unittest.main()
