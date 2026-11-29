import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { erstelleGeoRouting, ladeRoutingMatrix } from '../../app/adapter/geo-routing-adapter.js';

// Kleine echte Matrix (Ausschnitt Regensburg, aus dem OSRM-Lauf 29.11.)
const MATRIX = {
  version: 1,
  punkte: [
    { key: '93047', lat: 49.0168642, lon: 12.0974081 },
    { key: '93051', lat: 49.0134, lon: 12.1276 },
    { key: '93128', lat: 49.1443, lon: 12.2394 },
  ],
  minuten: [
    [0, 7.3, 21.9],
    [7.1, 0, 18.4],
    [22.3, 18.1, 0],
  ],
  km: [
    [0, 5.1, 19.4],
    [5.0, 0, 16.8],
    [19.6, 16.6, 0],
  ],
};

const a = { geoKey: '93047', geoPos: { lat: 49.0168642, lon: 12.0974081 } };
const b = { geoKey: '93128', geoPos: { lat: 49.1443, lon: 12.2394 } };

test('Matrix-Lookup liefert die echten OSRM-Werte', () => {
  const r = erstelleGeoRouting(MATRIX);
  assert.equal(r.hatMatrix, true);
  assert.equal(r.fahrtKm(a, b), 19.4);
  assert.equal(r.fahrzeitMin(a, b), 21.9);
});

test('Rückweg kann asymmetrisch sein (Einbahnen/Abbiegen)', () => {
  const r = erstelleGeoRouting(MATRIX);
  assert.equal(r.fahrzeitMin(b, a), 22.3);
});

test('Ohne geoKey: Haversine-Fallback (plausibel, nicht exakt)', () => {
  const r = erstelleGeoRouting(MATRIX);
  const c = { geoKey: '99999', geoPos: { lat: 49.0168642, lon: 12.0974081 } };
  const d = { geoKey: '88888', geoPos: { lat: 49.1443, lon: 12.2394 } };
  const km = r.fahrtKm(c, d);
  assert.ok(km > 15 && km < 26, `Luftlinie+Straßenfaktor plausibel: ${km}`);
  assert.ok(r.fahrzeitMin(c, d) > 10 && r.fahrzeitMin(c, d) < 40);
});

test('Ohne Matrix: alles über Fallback, hatMatrix false', () => {
  const r = erstelleGeoRouting(null);
  assert.equal(r.hatMatrix, false);
  assert.ok(r.fahrzeitMin(a, b) > 10);
});

test('ladeRoutingMatrix: null bei fehlender Datei (kein Wurf)', async () => {
  const fetchImpl = async () => ({ ok: false, status: 404 });
  const m = await ladeRoutingMatrix('D99', { fetchImpl });
  assert.equal(m, null);
  const m2 = await ladeRoutingMatrix('D99', { fetchImpl: undefined });
  assert.equal(m2, null); // kein fetch im Kontext -> null statt Abbruch
});

test('ladeRoutingMatrix: parst ok-Antworten', async () => {
  const fetchImpl = async () => ({ ok: true, json: async () => MATRIX });
  const m = await ladeRoutingMatrix('D01', { fetchImpl });
  assert.equal(m.punkte.length, 3);
});
