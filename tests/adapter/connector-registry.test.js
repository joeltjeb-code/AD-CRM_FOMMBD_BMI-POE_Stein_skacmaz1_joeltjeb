import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { erstelleConnectorRegistry } from '../../app/adapter/connector-registry.js';

test('T29 Registry registriert, listet und liest über gemeinsames Interface', async () => {
  const registry = erstelleConnectorRegistry();
  const connector = {
    id: 'demo-mail', typ: 'mail', titel: 'Demo Mail',
    lese: async (anfrage, kontext) => ({ items: [{ id: anfrage.id }], kontext }),
  };
  registry.registriere(connector);
  assert.deepEqual(registry.liste(), [{ id: 'demo-mail', typ: 'mail', titel: 'Demo Mail' }]);
  const ergebnis = await registry.lese('demo-mail', { id: 'm1' }, { benutzer: 'demo' });
  assert.deepEqual(ergebnis.items, [{ id: 'm1' }]);
  assert.deepEqual(ergebnis.kontext, { benutzer: 'demo' });
});

test('T29 Registry prüft Connectoren und meldet unbekannte IDs', async () => {
  const registry = erstelleConnectorRegistry();
  assert.throws(() => registry.registriere({ id: 'kaputt' }), /lese/);
  await assert.rejects(() => registry.lese('unbekannt'), /Unbekannter Connector/);
  assert.equal(registry.hole('unbekannt'), null);
});
