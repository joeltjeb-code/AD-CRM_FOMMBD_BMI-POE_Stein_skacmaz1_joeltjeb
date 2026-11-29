import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  amexVorteil, wirksamerPreis, VORTEIL_WERT,
} from '../../app/planung/amex.js';
import { entscheideUbernachtung } from '../../app/planung/uebernachtung.js';

const ROUTING = {
  // distanzbasiert: Einheiten ≈ km bei 60 km/h — wie das Demo-Routing
  fahrzeitMin: (a, b) => Math.ceil(Math.hypot(a.x - b.x, a.y - b.y) * 1.15),
  fahrtKm: (a, b) => Math.round(Math.hypot(a.x - b.x, a.y - b.y) * 1.15 * 10) / 10,
};
const BASIS_SETTINGS = {
  heimat: { name: 'Heimatbüro', pos: { x: 0, y: 0 } },
  praferenzen: { lieblingshotelIds: [], maxFahrtErsterTerminMin: 60 },
};

test('Hilton-Marken: Frühstückswert, ausgenommen Hampton & Co.', () => {
  assert.equal(amexVorteil({ brand: 'Hilton', preisNacht: 120 }).programm, 'Hilton Honors Gold');
  assert.equal(amexVorteil({ brand: 'DoubleTree by Hilton', preisNacht: 110 }).wertEuro, VORTEIL_WERT.fruehstueck);
  assert.equal(amexVorteil({ brand: 'Hampton', preisNacht: 90 }).wertEuro, 0); // Frühstück ohnehin inklusive
  assert.equal(amexVorteil({ brand: 'Hilton Garden Inn', preisNacht: 95 }).wertEuro, 0);
});

test('Radisson Premium: bis zu 20 % Rate-Rabatt, gewichtet mit 12 %', () => {
  const v = amexVorteil({ brand: 'Radisson Blu', preisNacht: 100 });
  assert.equal(v.programm, 'Radisson Rewards Premium');
  assert.ok(v.wertEuro > 0);
  assert.equal(wirksamerPreis({ brand: 'Radisson Blu', preisNacht: 100 }, true), 88);
  assert.equal(wirksamerPreis({ brand: 'Radisson Blu', preisNacht: 100 }, false), 100);
});

test('Marriott Gold: Upgrade-Nutzwert, aber kein Frühstück', () => {
  const v = amexVorteil({ brand: 'Moxy', preisNacht: 100 });
  assert.equal(v.programm, 'Marriott Bonvoy Gold Elite');
  assert.ok(v.wertEuro > 0 && v.wertEuro < VORTEIL_WERT.fruehstueck);
});

test('Accor ALL Gold: ibis ausgeschlossen, Mercure upgrade-fähig', () => {
  assert.equal(amexVorteil({ brand: 'ibis', preisNacht: 80 }).wertEuro, 0);
  assert.equal(amexVorteil({ brand: 'ibis budget', preisNacht: 70 }).wertEuro, 0);
  assert.ok(amexVorteil({ brand: 'Mercure', preisNacht: 100 }).wertEuro > 0);
});

test('Meliá 2-für-1-Frühstück bringt der Einzelperson nichts (Regel aus der Tabelle)', () => {
  assert.equal(amexVorteil({ brand: 'Meliá', preisNacht: 120 }).wertEuro, 0);
});

test('Programmfremde Marken: kein Vorteil (Best Western fehlt in der Tabelle)', () => {
  assert.equal(amexVorteil({ brand: 'Best Western', preisNacht: 90 }).programm, null);
  assert.equal(amexVorteil({ brand: 'Best Western', preisNacht: 90 }).wertEuro, 0);
  assert.equal(wirksamerPreis({ brand: 'Best Western', preisNacht: 90 }, true), 90);
});

test('ÜN-Score: Amex-Toggle verschiebt die Wahl zum Vorteil-Hotel', () => {
  const hotels = [
    { id: 'h-plain', name: 'Hotel Neutral', pos: { x: 200, y: -40 }, preisNacht: 100 },
    { id: 'h-amex', name: 'Radisson Blu Vorteil', pos: { x: 200, y: -40 }, brand: 'Radisson Blu', preisNacht: 100 },
  ];
  const rahmen = {
    letzterH: { pos: { x: 200, y: 0 } },
    ersterMorgen: { pos: { x: 200, y: -80 } }, // Folgetermin weiter südlich → ÜN lohnt
    hotels, routing: ROUTING,
  };
  const ohne = entscheideUbernachtung({ ...rahmen, settings: { ...BASIS_SETTINGS, amexPlatinum: false } });
  const mit = entscheideUbernachtung({ ...rahmen, settings: { ...BASIS_SETTINGS, amexPlatinum: true } });
  assert.equal(ohne.hotelId, 'h-plain', 'ohne Amex gewinnt das erste (gleichwertige) Hotel');
  assert.equal(mit.hotelId, 'h-amex', 'mit Amex gewinnt das Vorteil-Hotel');
});
