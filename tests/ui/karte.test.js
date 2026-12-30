import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { baueKartenDaten, rendereKarte } from '../../app/ui/karte.js';

// T28 P5 — Tests für die Karten-Datenaufbereitung (rein) und den
// Leaflet-Wrapper (per L-Mock, kein Browser nötig).

function fixtures() {
  const haendler = [
    { id: 'DEU1M001', name: 'Autohaus Muster GmbH', shortName: 'Muster', adresse: 'Musterweg 1, 12345 Musterstadt', haendlergruppe: 'Mustergruppe', obg: 'D01', geoPos: { lat: 52.5, lon: 13.4 } },
    { id: 'DEU1M002', name: 'Autohaus B', obg: 'D01', geoPos: { lat: 52.6, lon: 13.5 } },
    { id: 'DEU1M003', name: 'Autohaus C', obg: 'D01' }, // ohne geoPos -> fällt raus
    { id: 'DEU2M001', name: 'Autohaus D', obg: 'D02', geoPos: { lat: 48.1, lon: 11.6 } }, // anderes OBG
  ];
  const hotels = [
    { id: 'H1', name: 'Hotel Eins', obg: 'D01', geoPos: { lat: 52.55, lon: 13.45 } },
    { id: 'H2', name: 'Hotel Zwei', geoPos: { lat: 53.0, lon: 14.0 } }, // ohne obg -> alle Gebiete
  ];
  const heimat = { name: 'Heimatbüro', geoPos: { lat: 52.4, lon: 13.3 } };
  const plan = {
    wochen: [{
      montag: '2026-12-28',
      tage: [
        { tag: 'Dienstag', datum: '2026-12-29', termine: [{ haendlerId: 'DEU1M001' }, { haendlerId: 'DEU1M002' }], uebernachtung: { art: 'hotel', hotelName: 'Hotel Eins' } },
        { tag: 'Mittwoch', datum: '2026-12-30', termine: [{ haendlerId: 'DEU1M002' }], uebernachtung: { art: 'heim' } },
        { tag: 'Donnerstag', datum: '2026-12-31', leer: true, termine: [] },
      ],
    }],
  };
  return { haendler, hotels, heimat, plan };
}

test('P5 baueKartenDaten: null ohne Heimat-geoPos (Demo-Welt)', () => {
  const f = fixtures();
  assert.equal(baueKartenDaten({ ...f, heimat: { name: 'Heimat' }, obg: 'D01' }), null);
});

test('P5 baueKartenDaten: Punkte nur aus aktuellem OBG + geoPos, Heimat + Hotels drin', () => {
  const f = fixtures();
  const d = baueKartenDaten({ ...f, obg: 'D01' });
  assert.ok(d);
  const byTyp = (t) => d.punkte.filter((p) => p.typ === t);
  assert.equal(byTyp('heimat').length, 1);
  assert.deepEqual(byTyp('haendler').map((p) => p.id).sort(), ['DEU1M001', 'DEU1M002']); // C ohne geoPos, D anderes OBG
  assert.deepEqual(byTyp('hotel').map((p) => p.id).sort(), ['H1', 'H2']);
  const a = d.punkte.find((p) => p.id === 'DEU1M001');
  assert.equal(a.imPlan.length, 1);
  assert.equal(a.imPlan[0].datum, '2026-12-29');
  // echte Namen + Händlercode + Adresse für den Tooltip (P5-Nachbesserung)
  assert.equal(a.name, 'Autohaus Muster GmbH');
  assert.equal(a.code, '1M001');
  assert.equal(a.adresse, 'Musterweg 1, 12345 Musterstadt');
});

test('P5 baueKartenDaten: Tagesrouten als WGS84-Polylinien inkl. ÜN-Ziel', () => {
  const f = fixtures();
  const d = baueKartenDaten({ ...f, obg: 'D01' });
  assert.equal(d.routen.length, 2); // Donnerstag leer -> keine Route
  const [di, mi] = d.routen;
  // Dienstag: Heimat -> M001 -> M002 -> Hotel Eins
  assert.deepEqual(di.weg.map((w) => w.haendlerId ?? w.ende ?? 'start'),
    ['start', 'DEU1M001', 'DEU1M002', 'hotel']);
  assert.deepEqual(di.weg[0], { lat: 52.4, lon: 13.3 });
  assert.deepEqual(di.weg[3], { lat: 52.55, lon: 13.45, ende: 'hotel' });
  // Mittwoch startet am Hotel der Vorabend-ÜN und endet an der Heimat
  assert.deepEqual(mi.weg[0], { lat: 52.55, lon: 13.45 });
  assert.deepEqual(mi.weg.at(-1), { lat: 52.4, lon: 13.3, ende: 'heim' });
});

test('P5 rendereKarte: ohne Daten nur Hinweis, ohne L Fehlerhinweis', () => {
  const container = { innerHTML: '', querySelector: () => null };
  rendereKarte(container, null, {});
  assert.match(container.innerHTML, /Demo-Modus|Geo-Datenbasis/);
  const c2 = { innerHTML: '', querySelector: () => null };
  rendereKarte(c2, { punkte: [], routen: [] }, { L: null });
  assert.match(c2.innerHTML, /Leaflet nicht geladen/);
});

test('P5 rendereKarte: mit L-Mock — Marker je Punkt, Polyline je Route, Klick ruft onWaehl', () => {
  const f = fixtures();
  const d = baueKartenDaten({ ...f, obg: 'D01' });
  const calls = { map: 0, tile: 0, marker: 0, poly: 0, clicks: [], tooltips: [] };
  const layer = { clearLayers: () => {}, addTo: () => layer };
  const L = {
    map: () => { calls.map++; const m = { fitBounds: () => {} }; m.setView = () => m; return m; },
    tileLayer: () => { calls.tile++; return { addTo: () => {} }; },
    layerGroup: () => layer,
    latLngBounds: () => ({ extend: () => {}, isValid: () => true }),
    circleMarker: () => {
      calls.marker++;
      return { bindTooltip: (t) => { calls.tooltips.push(t); return { on: (ev, cb) => { if (ev === 'click') calls.clicks.push(cb); }, addTo: () => {} }; } };
    },
    polyline: () => { calls.poly++; return { bindTooltip: () => ({ addTo: () => {} }) }; },
  };
  const div = { innerHTML: '', querySelector: () => null, _leafletMap: undefined };
  // erster Aufruf legt Canvas an — querySelector nach innerHTML-Simulation
  div.querySelector = (s) => (s === '.karten-canvas' ? {} : null);
  let gewaehlt = null;
  rendereKarte(div, d, { L, onWaehl: (id) => { gewaehlt = id; } });
  assert.equal(calls.map, 1);
  assert.equal(calls.marker, d.punkte.length);
  assert.equal(calls.poly, d.routen.length);
  assert.equal(calls.clicks.length, 2); // nur die 2 Händler-Pins sind klickbar
  calls.clicks[0]();
  assert.ok(gewaehlt);
  // Tooltip trägt echten Namen + Händlercode + Adresse
  const händlerTooltip = calls.tooltips.find((t) => String(t).includes('1M001'));
  assert.match(händlerTooltip, /Autohaus Muster GmbH \(1M001\)/);
  assert.match(händlerTooltip, /Musterweg 1, 12345 Musterstadt/);
  assert.match(händlerTooltip, /Mustergruppe/);
});

test('P5 rendereKarte: nur aktive Woche zeichnet Polylines, Umschalter ruft onWoche', () => {
  const f = fixtures();
  const d = baueKartenDaten({ ...f, obg: 'D01' });
  // zweite Woche mit einer Route ergänzen
  d.routen.push({ woche: 1, tag: 0, name: 'Dienstag', datum: '2027-01-05', weg: [{ lat: 52.5, lon: 13.4 }, { lat: 52.6, lon: 13.5, haendlerId: 'DEU1M002' }] });
  const calls = { poly: 0, woche: [] };
  const layer = { clearLayers: () => {}, addTo: () => layer };
  const L = {
    map: () => { const m = { fitBounds: () => {} }; m.setView = () => m; return m; },
    tileLayer: () => ({ addTo: () => {} }),
    layerGroup: () => layer,
    latLngBounds: () => ({ extend: () => {}, isValid: () => true }),
    circleMarker: () => ({ bindTooltip: () => ({ on: () => {}, addTo: () => {} }) }),
    polyline: () => { calls.poly++; return { bindTooltip: () => ({ addTo: () => {} }) }; },
  };
  const div = { innerHTML: '', _leafletMap: undefined };
  div.querySelector = (s) => (s === '.karten-canvas' ? {} : (s === '.karten-woche' ? wahlDiv : null));
  const wahlDiv = { innerHTML: '', querySelectorAll: () => [] };
  let aktiv = 1;
  rendereKarte(div, d, { L, aktiveWoche: aktiv, onWoche: (w) => calls.woche.push(w) });
  assert.equal(calls.poly, 1); // nur Woche 1 (eine Route)
  rendereKarte(div, d, { L, aktiveWoche: 0, onWoche: () => {} });
  assert.equal(calls.poly, 1 + 2); // Woche 0 hat 2 Routen
});

test('P5 Karten-Wochenumschalter zeigt Kalenderwoche (KW 53 für 2026-12-28)', () => {
  const f = fixtures();
  const d = baueKartenDaten({ ...f, obg: 'D01' });
  assert.deepEqual(d.wochen.map((w) => w.kw), [53]); // ISO-KW von 2026-12-28
  const layer = { clearLayers: () => {}, addTo: () => layer };
  const L = {
    map: () => { const m = { fitBounds: () => {} }; m.setView = () => m; return m; },
    tileLayer: () => ({ addTo: () => {} }),
    layerGroup: () => layer,
    latLngBounds: () => ({ extend: () => {}, isValid: () => true }),
    circleMarker: () => ({ bindTooltip: () => ({ on: () => {}, addTo: () => {} }) }),
    polyline: () => ({ bindTooltip: () => ({ addTo: () => {} }) }),
  };
  const wahlDiv = { innerHTML: '', querySelectorAll: () => [] };
  const div = { innerHTML: '', _leafletMap: undefined };
  div.querySelector = (s) => (s === '.karten-canvas' ? {} : (s === '.karten-woche' ? wahlDiv : null));
  rendereKarte(div, d, { L, aktiveWoche: 0, onWoche: () => {} });
  assert.match(wahlDiv.innerHTML, /KW 53/);
  assert.match(wahlDiv.innerHTML, /title="Woche ab 2026-12-28"/);
});

test('P5 KW-Buttons tragen die Wochenfarbe als CSS-Variable', () => {
  const f = fixtures();
  const d = baueKartenDaten({ ...f, obg: 'D01' });
  // 4 Wochen ergänzen, damit alle 4 Farben drankommen
  for (let wi = 1; wi < 4; wi++) d.wochen.push({ wi, montag: `2027-01-${4 + wi * 7}`, kw: wi });
  const layer = { clearLayers: () => {}, addTo: () => layer };
  const L = {
    map: () => { const m = { fitBounds: () => {} }; m.setView = () => m; return m; },
    tileLayer: () => ({ addTo: () => {} }),
    layerGroup: () => layer,
    latLngBounds: () => ({ extend: () => {}, isValid: () => true }),
    circleMarker: () => ({ bindTooltip: () => ({ on: () => {}, addTo: () => {} }) }),
    polyline: () => ({ bindTooltip: () => ({ addTo: () => {} }) }),
  };
  const wahlDiv = { innerHTML: '', querySelectorAll: () => [] };
  const div = { innerHTML: '', _leafletMap: undefined };
  div.querySelector = (s) => (s === '.karten-canvas' ? {} : (s === '.karten-woche' ? wahlDiv : null));
  rendereKarte(div, d, { L, aktiveWoche: 2, onWoche: () => {} });
  assert.match(wahlDiv.innerHTML, /--kw-farbe:#066FEF/);  // Woche 0 blau
  assert.match(wahlDiv.innerHTML, /--kw-farbe:#7a3fa0/);  // Woche 3 lila
  assert.match(wahlDiv.innerHTML, /class="kw-wahl aktiv" data-woche="2"/); // aktiv markiert
});
