import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import {
  amexVorteil, wirksamerPreis, VORTEIL_WERT,
} from '../../app/planung/amex.js';
import { entscheideUbernachtung } from '../../app/planung/uebernachtung.js';
import { erstelleGeoRouting } from '../../app/adapter/geo-routing-adapter.js';

const ROUTING = {
  // distanzbasiert: Einheiten ≈ km bei 60 km/h — wie das Demo-Routing.
  // Objekte tragen die Position unter .pos (Interface seit 30.12.).
  fahrzeitMin: (a, b) => Math.ceil(Math.hypot((a.pos ?? a).x - (b.pos ?? b).x, (a.pos ?? a).y - (b.pos ?? b).y) * 1.15),
  fahrtKm: (a, b) => Math.round(Math.hypot((a.pos ?? a).x - (b.pos ?? b).x, (a.pos ?? a).y - (b.pos ?? b).y) * 1.15 * 10) / 10,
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

test('Amex-Match: leeres brand-Feld fällt auf den Namen zurück (Hotel Das Stue)', () => {
  const v = amexVorteil({ brand: '', name: 'Hotel Das Stue Berlin', preisNacht: 200 });
  assert.equal(v.programm, 'Marriott Bonvoy Gold Elite');
  assert.ok(v.wertEuro > 0);
});

test('ÜN mit Geo-Routing: echte Matrix-Zeiten, Hotel gewinnt bei weiter Heimat', () => {
  // Matrix: letzter Termin A, erster Morgen B, Heimat C — C doppelt so weit
  const matrix = {
    punkte: [
      { key: 'A', lat: 52.0, lon: 13.0 }, { key: 'B', lat: 53.0, lon: 13.0 },
      { key: 'C', lat: 51.0, lon: 13.0 }, { key: 'H', lat: 52.5, lon: 13.0 },
    ],
    minuten: [
      [0, 120, 60, 60], [120, 0, 120, 60], [60, 120, 0, 90], [60, 60, 90, 0],
    ],
    km: [[0, 100, 60, 55], [100, 0, 110, 55], [60, 110, 0, 80], [55, 55, 80, 0]],
  };
  const routing = erstelleGeoRouting(matrix, {});
  const letzterH = { id: 'A', geoKey: 'A', geoPos: { lat: 52.0, lon: 13.0 }, pos: { x: 0, y: 0 } };
  const ersterMorgen = { id: 'B', geoKey: 'B', geoPos: { lat: 53.0, lon: 13.0 }, pos: { x: 0, y: 10 } };
  const heimat = { name: 'Heimat', geoKey: 'C', geoPos: { lat: 51.0, lon: 13.0 }, pos: { x: 0, y: -10 } };
  const hotels = [{ id: 'H', name: 'Hotel Mitte', brand: 'Mercure', geoKey: 'H', geoPos: { lat: 52.5, lon: 13.0 }, pos: { x: 0, y: 5 }, preisNacht: 100 }];
  const settings = { heimat, praferenzen: { lieblingshotelIds: [], maxFahrtErsterTerminMin: 120 }, amexPlatinum: true };
  const e = entscheideUbernachtung({ letzterH, ersterMorgen, hotels, settings, routing });
  assert.equal(e.art, 'hotel'); // heimScore 180 > hotelScore ~130
  assert.equal(e.hotelId, 'H');
  assert.equal(e.amex?.programm, 'ALL – Accor Live Limitless Gold');
  assert.equal(e.geoKey, 'H'); // Folgetag-Start kann geo-matten
});

test('Default-Regel (Nutzer 30.12.): unklare Zuordnung -> KEINE Amex-Benefits', () => {
  // brand leer UND name matcht kein Programm -> wertEuro 0, voller Preis
  const unklar = { brand: '', name: 'Unbekanntes Privathotel', preisNacht: 120 };
  const v = amexVorteil(unklar);
  assert.equal(v.programm, null);
  assert.equal(v.wertEuro, 0);
  assert.equal(wirksamerPreis(unklar, true), 120); // volle prixNacht
  // brand leer, name eindeutig -> Match erlaubt (Das Stue), sonst nichts
  assert.equal(amexVorteil({ brand: '', name: 'Irgendwas', preisNacht: 90 }).wertEuro, 0);
  assert.equal(amexVorteil({ name: '', brand: '', preisNacht: 90 }).wertEuro, 0);
});
