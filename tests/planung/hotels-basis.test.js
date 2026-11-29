import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';

// Reale Hotelbasis: Accor (tools/import_hotels_accor.py, 342) + OSM/Overpass
// (tools/import_hotels_overpass.py, 418) kombiniert in daten/hotels.json.
const hotels = JSON.parse(readFileSync(new URL('../../daten/hotels.json', import.meta.url), 'utf8'));

test('Hotelbasis: 760 Häuser (342 Accor + 418 OSM)', () => {
  assert.equal(hotels.length, 760);
  assert.equal(hotels.filter((h) => h.id.startsWith('AC-')).length, 342);
  assert.equal(hotels.filter((h) => h.id.startsWith('OSM-')).length, 418);
});

test('Hotelbasis: eindeutige Ids mit Präfix AC- oder OSM-', () => {
  const ids = new Set(hotels.map((h) => h.id));
  assert.equal(ids.size, hotels.length);
  assert.ok(hotels.every((h) => /^(AC-|OSM-)/.test(h.id)));
});

test('Accor-Basis: OBG-Zuweisung ausgeglichen über D01–D12', () => {
  const z = {};
  hotels.forEach((h) => { z[h.obg] = (z[h.obg] || 0) + 1; });
  assert.deepEqual(Object.keys(z).sort(), ['D01','D02','D03','D04','D05','D06','D07','D08','D09','D10','D11','D12']);
  Object.values(z).forEach((n) => assert.ok(n >= 20, `OBG nur ${n} Hotels`));
});

test('Accor-Basis: korrekt geschriebene Namen statt GROSSBUCHSTABEN', () => {
  hotels.forEach((h) => {
    assert.ok(h.name && h.name !== h.name.toUpperCase(), `Name ungeschönt: ${h.name}`);
  });
  assert.ok(hotels.some((h) => h.name.startsWith('ibis ')), 'ibis sollte kleingeschrieben sein');
  assert.ok(hotels.some((h) => h.name.includes('Nürnberg')), 'Umlaute sollten zurückgeschrieben sein');
});

test('OSM-Basis: keine AT/CH-Häuser, Koordinaten als Doku-Feld', () => {
  const osm = hotels.filter((h) => h.id.startsWith('OSM-'));
  assert.ok(osm.length >= 400);
  const verdächtig = /zürich|zurich|basel|bern|wien|salzburg|innsbruck|luzern|graz|linz|st\.? gallen/i;
  osm.forEach((h) => {
    assert.ok(!verdächtig.test(h.name + ' ' + (h.ort || '')), `Nicht-DE verdächtig: ${h.name}`);
    assert.ok(h.koordinaten?.lat && h.koordinaten?.lon, `Koordinaten fehlen: ${h.id}`);
    assert.ok(h.preisNacht >= 65 && h.preisNacht <= 165, `Preis außerhalb: ${h.id}`);
  });
  assert.ok(osm.some((h) => h.brand === 'Radisson Blu'));
  assert.ok(osm.some((h) => h.brand.startsWith('Holiday Inn')));
});

test('Accor-Basis: Positionen innerhalb des OBG-Blocks', () => {
  hotels.forEach((h) => {
    const nr = Number(h.obg.slice(1)) - 1;
    const ox = (nr % 4) * 180;
    const oy = Math.floor(nr / 4) * 150;
    assert.ok(h.pos.x >= ox + 18 && h.pos.x <= ox + 160, `x außerhalb bei ${h.id}`);
    assert.ok(h.pos.y >= oy + 18 && h.pos.y <= oy + 130, `y außerhalb bei ${h.id}`);
    assert.ok(h.region >= 0 && h.region <= 4);
  });
});

test('Accor-Basis: Preise im Markenband (65–165 €)', () => {
  hotels.forEach((h) => {
    assert.ok(h.preisNacht >= 65 && h.preisNacht <= 165, `Preis außerhalb bei ${h.id}`);
  });
});
