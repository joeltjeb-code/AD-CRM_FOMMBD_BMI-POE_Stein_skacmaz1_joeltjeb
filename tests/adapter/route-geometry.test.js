import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { parseOsrmRoute, erstelleRoutenGeometrieLoader } from '../../app/adapter/route-geometry-adapter.js';

const WEG = [
  { lat: 52.4, lon: 13.3 },
  { lat: 52.5, lon: 13.4 },
  { lat: 52.6, lon: 13.5 },
];
const OSRM_ANTWORT = {
  code: 'Ok',
  routes: [{
    geometry: {
      coordinates: [[13.3, 52.4], [13.35, 52.45], [13.4, 52.5], [13.5, 52.6]],
    },
  }],
};

test('T36 parseOsrmRoute wandelt GeoJSON-Lon/Lat in Leaflet-Lat/Lon um', () => {
  assert.deepEqual(parseOsrmRoute(OSRM_ANTWORT), [
    [52.4, 13.3], [52.45, 13.35], [52.5, 13.4], [52.6, 13.5],
  ]);
  assert.equal(parseOsrmRoute({ code: 'NoRoute' }), null);
  assert.equal(parseOsrmRoute({ code: 'Ok', routes: [] }), null);
});

test('T36 Loader fragt eine OSRM-Route mit allen Wegpunkten in Reihenfolge ab', async () => {
  const urls = [];
  const fetchImpl = async (url) => {
    urls.push(url);
    return { ok: true, json: async () => OSRM_ANTWORT };
  };
  const loader = erstelleRoutenGeometrieLoader({ fetchImpl });
  const [route] = await loader([{ woche: 0, tag: 0, weg: WEG }]);
  assert.equal(route.fallback, false);
  assert.deepEqual(route.geometrie[0], [52.4, 13.3]);
  assert.equal(urls.length, 1);
  assert.match(urls[0], /route\/v1\/driving\/13\.3,52\.4;13\.4,52\.5;13\.5,52\.6/);
  assert.match(urls[0], /overview=full/);
  assert.match(urls[0], /geometries=geojson/);
});

test('T36 Loader cached Geometrien pro Tagesroute', async () => {
  let aufrufe = 0;
  const loader = erstelleRoutenGeometrieLoader({
    fetchImpl: async () => {
      aufrufe += 1;
      return { ok: true, json: async () => OSRM_ANTWORT };
    },
  });
  const routen = [{ woche: 0, tag: 0, weg: WEG }];
  await loader(routen);
  await loader(routen);
  assert.equal(aufrufe, 1);
});

test('T36 Loader fällt bei HTTP-Fehler auf die bisherige Luftlinie zurück', async () => {
  const loader = erstelleRoutenGeometrieLoader({
    fetchImpl: async () => ({ ok: false, status: 503 }),
  });
  const [route] = await loader([{ woche: 0, tag: 0, weg: WEG }]);
  assert.equal(route.fallback, true);
  assert.equal(route.geometrie, null);
  assert.deepEqual(route.weg, WEG);
});

test('T36 Loader ohne Fetch oder mit ungültiger Antwort bleibt ohne Wurf im Fallback', async () => {
  const ohneFetch = erstelleRoutenGeometrieLoader({ fetchImpl: null });
  const [a] = await ohneFetch([{ woche: 0, tag: 0, weg: WEG }]);
  assert.equal(a.fallback, true);
  const ungueltig = erstelleRoutenGeometrieLoader({
    fetchImpl: async () => ({ ok: true, json: async () => ({ code: 'NoRoute' }) }),
  });
  const [b] = await ungueltig([{ woche: 0, tag: 0, weg: WEG }]);
  assert.equal(b.fallback, true);
});
