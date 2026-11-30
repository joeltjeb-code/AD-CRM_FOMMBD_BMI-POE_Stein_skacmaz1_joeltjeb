import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { mergeHotelOverlay } from '../../app/adapter/hotel-overlay.js';

const HOTELS = [
  { id: 'AC-1', name: 'Hotel A', obg: 'D11', pos: { x: 453, y: 346 } },
  { id: 'OS-2', name: 'Hotel B', obg: 'D03', pos: { x: 200, y: 100 } },
];

const OVERLAY = {
  version: 1,
  verfahren: 'test',
  proHotel: {
    'AC-1': { obg: 'D02', pos: { x: 295, y: 52.9 }, geoKey: 'AC-1', geoPos: { lat: 52.528676, lon: 13.41744 } },
  },
};

test('mergeHotelOverlay: Overlay schlägt Demo-OBG und -Position', () => {
  const gemischt = mergeHotelOverlay(HOTELS, OVERLAY);
  assert.equal(gemischt.length, 2);
  assert.equal(gemischt[0].obg, 'D02');
  assert.deepEqual(gemischt[0].pos, { x: 295, y: 52.9 });
  assert.equal(gemischt[0].geoKey, 'AC-1');
  assert.deepEqual(gemischt[0].geoPos, { lat: 52.528676, lon: 13.41744 });
});

test('mergeHotelOverlay: Hotel ohne Overlay-Eintrag bleibt unverändert', () => {
  const gemischt = mergeHotelOverlay(HOTELS, OVERLAY);
  assert.equal(gemischt[1].obg, 'D03');
  assert.equal(gemischt[1].geoKey, undefined);
});

test('mergeHotelOverlay: ohne Overlay (Repo-Klon) bleibt die Liste unverändert', () => {
  assert.deepEqual(mergeHotelOverlay(HOTELS, null), HOTELS);
  assert.deepEqual(mergeHotelOverlay(HOTELS, {}), HOTELS);
  assert.deepEqual(mergeHotelOverlay(HOTELS, { proHotel: {} }), HOTELS);
});

test('mergeHotelOverlay: verändert nicht die Eingabeliste', () => {
  const kopie = JSON.parse(JSON.stringify(HOTELS));
  mergeHotelOverlay(HOTELS, OVERLAY);
  assert.deepEqual(HOTELS, kopie);
});
