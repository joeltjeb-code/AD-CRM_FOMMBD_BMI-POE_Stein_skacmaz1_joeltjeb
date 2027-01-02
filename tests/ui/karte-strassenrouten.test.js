import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { rendereKarte } from '../../app/ui/karte.js';

function container() {
  const c = { innerHTML: '', _leafletMap: undefined };
  c.querySelector = (selector) => (selector === '.karten-canvas' ? {} : null);
  return c;
}

function leafletMock(calls) {
  const layer = { clearLayers: () => {}, addTo: () => layer };
  return {
    map: () => {
      const m = { setView: () => m, fitBounds: () => {} };
      return m;
    },
    tileLayer: () => ({ addTo: () => {} }),
    layerGroup: () => layer,
    latLngBounds: () => ({ extend: () => {}, isValid: () => true }),
    circleMarker: () => ({
      bindTooltip: () => ({ on: () => {}, addTo: () => {} }),
    }),
    polyline: (latlngs) => {
      calls.polylines.push(latlngs);
      return {
        bindTooltip: (tooltip) => {
          calls.tooltips.push(tooltip);
          return { addTo: () => {} };
        },
      };
    },
  };
}

const PUNKTE = [{ typ: 'heimat', id: 'heimat', name: 'Heimat', lat: 52.4, lon: 13.3 }];
const WEG = [{ lat: 52.4, lon: 13.3 }, { lat: 52.5, lon: 13.4 }];

test('T36 Karte zeichnet die geladene Straßengeometrie statt der Luftlinie', () => {
  const calls = { polylines: [], tooltips: [] };
  const geometrie = [[52.4, 13.3], [52.43, 13.32], [52.5, 13.4]];
  rendereKarte(container(), {
    punkte: PUNKTE,
    routen: [{ woche: 0, tag: 0, name: 'Dienstag', datum: '2027-01-05', weg: WEG, geometrie, fallback: false }],
    wochen: [],
  }, { L: leafletMock(calls), aktiveWoche: 0 });
  assert.deepEqual(calls.polylines[0], geometrie);
  assert.doesNotMatch(calls.tooltips[0], /Fallback/);
});

test('T36 Karte kennzeichnet den Luftlinien-Fallback im Tooltip', () => {
  const calls = { polylines: [], tooltips: [] };
  rendereKarte(container(), {
    punkte: PUNKTE,
    routen: [{ woche: 0, tag: 0, name: 'Dienstag', datum: '2027-01-05', weg: WEG, geometrie: null, fallback: true }],
    wochen: [],
  }, { L: leafletMock(calls), aktiveWoche: 0 });
  assert.deepEqual(calls.polylines[0], [[52.4, 13.3], [52.5, 13.4]]);
  assert.match(calls.tooltips[0], /Luftlinien-Fallback/);
});
