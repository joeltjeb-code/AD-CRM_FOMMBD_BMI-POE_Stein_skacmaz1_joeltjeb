import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { posAusTransform, posAusGeoKontext } from '../../app/adapter/geo-projektion.js';
import { posAusPlz, setzeGeoKontext, heimatAusEingabe } from '../../app/ui/einstellungen.js';

// Paritäts-Fixture: Transform von DEU1A1B0 (Elmshorn, D01) — erzeugt von
// tools/import_betreuungsliste.py (projiziere_obg), erwartet Ergebnis aus
// dem Import-Lauf (datenschutz: keine echten Koordinaten zusätzlich hier,
// nur die bereits im Import-Tagesprotokoll dokumentierten Werte).
const TRANSFORM_D01 = {
  ursprung: [0, 0],
  rand: 16,
  scale: 0.423493,
  offset: [0.0, 12.479],
  ankerLon: 8.69907,
  ankerLat: 54.79102,
  cosLat: 0.590942,
};

test('posAusTransform: Spiegel der Python-Projektion (Parität mit dem Import)', () => {
  const pos = posAusTransform(TRANSFORM_D01, 53.74503, 9.6907);
  assert.deepEqual(pos, { x: 43.6, y: 77.5 });
});

test('posAusGeoKontext: echte PLZ + OBG-Transform → projizierte Position', () => {
  const kontext = {
    zentrenGeo: { '25337': { lat: 53.74687, lon: 9.6693 } },
    projektion: { proObg: { D01: TRANSFORM_D01 } },
  };
  const pos = posAusGeoKontext(kontext, '25337', 'D01');
  assert.ok(pos && pos.x > 0 && pos.x < 180 && pos.y > 0 && pos.y < 150, `im D01-Block: ${JSON.stringify(pos)}`);
});

test('posAusGeoKontext: null bei fehlendem Kontext, unbekannter PLZ oder OBG', () => {
  const kontext = {
    zentrenGeo: { '25337': { lat: 53.74687, lon: 9.6693 } },
    projektion: { proObg: { D01: TRANSFORM_D01 } },
  };
  assert.equal(posAusGeoKontext(null, '25337', 'D01'), null);
  assert.equal(posAusGeoKontext(kontext, '99999', 'D01'), null);
  assert.equal(posAusGeoKontext(kontext, '25337', 'D99'), null);
});

test('setzeGeoKontext: echte Geografie schlägt die Demo-Tabelle, Reset kehrt zurück', () => {
  const demo = posAusPlz('25337', 'D01');
  setzeGeoKontext({
    zentrenGeo: { '25337': { lat: 53.74687, lon: 9.6693 } },
    projektion: { proObg: { D01: TRANSFORM_D01 } },
  });
  const geo = posAusPlz('25337', 'D01');
  assert.ok(Math.abs(geo.x - demo.x) + Math.abs(geo.y - demo.y) > 1, 'geo schlägt demo');
  setzeGeoKontext(null);
  assert.deepEqual(posAusPlz('25337', 'D01'), demo);
});

test('heimatAusEingabe: geoKey/geoPos mit echter PLZ, ohne bei fehlender PLZ', () => {
  setzeGeoKontext({
    zentrenGeo: { '25337': { lat: 53.74687, lon: 9.6693 } },
    projektion: { proObg: { D01: TRANSFORM_D01 } },
  });
  const mit = heimatAusEingabe({ name: 'Heimat', plz: '25337' }, {}, 'D01');
  assert.equal(mit.geoKey, '25337');
  assert.deepEqual(mit.geoPos, { lat: 53.74687, lon: 9.6693 });
  const ohne = heimatAusEingabe({ name: 'Heimat', plz: '99999' }, {}, 'D01');
  assert.equal(ohne.geoKey, undefined);
  assert.equal(ohne.geoPos, undefined);
  setzeGeoKontext(null);
  const fallback = heimatAusEingabe({ name: 'Heimat', plz: '25337' }, {}, 'D01');
  assert.equal(fallback.geoKey, undefined);
});
