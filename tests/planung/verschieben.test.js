import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { baueFixtures } from '../fixtures.js';
import { erstelleDemoRouting } from '../../app/adapter/routing-adapter.js';
import { planeWochen, frischauf } from '../../app/planung/planer.js';
import { verschiebeTermin } from '../../app/planung/verschieben.js';

const { haendler, settings } = baueFixtures();
const r = erstelleDemoRouting();
const HOTELS = [0, 1, 2, 3, 4].flatMap((c) => [
  { id: `H${c}a`, name: `Hotel ${c} A`, ort: 'X', pos: { x: c * 40 + 2, y: c * 40 + 2 }, region: c, programme: [], preisNacht: 90 },
  { id: `H${c}b`, name: `Hotel ${c} B`, ort: 'Y', pos: { x: c * 40 + 3, y: c * 40 - 1 }, region: c, programme: [], preisNacht: 110 },
]);
const SETTINGS = {
  ...settings,
  bev: false,
  altStartorte: [],
  praferenzen: { lieblingshotelIds: [], maxFahrtErsterTerminMin: 60, programme: [] },
};

function bauePlan() {
  return planeWochen({ haendler, hotels: HOTELS, settings: SETTINGS, routing: r, startMontag: '2026-11-23' });
}
function baueKontext() {
  return {
    dealersById: Object.fromEntries(haendler.map((h) => [h.id, h])),
    settings: SETTINGS, routing: r, hotels: HOTELS,
  };
}
function findeTermin(plan, haendlerId) {
  for (let wi = 0; wi < plan.wochen.length; wi++) {
    for (let ti = 0; ti < plan.wochen[wi].tage.length; ti++) {
      const i = plan.wochen[wi].tage[ti].termine.findIndex((x) => x.haendlerId === haendlerId);
      if (i >= 0) return { wi, ti, i };
    }
  }
  return null;
}
// Invariante: keine Überlappung innerhalb eines Tages
function assertKeineUeberlappung(tag) {
  for (let i = 1; i < tag.termine.length; i++) {
    assert.ok(tag.termine[i].startMin >= tag.termine[i - 1].endeMin,
      `${tag.tag}: Termin ${i} überlappt Vorgänger`);
  }
}

test('T34: Verschieben in anderen Tag — Termin landet im Ziel, Zeiten neu gerechnet', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  const h0 = plan.wochen[0].tage[0].termine[0].haendlerId;
  const { wi, ti } = findeTermin(plan, h0);
  const { plan: p2, meldung } = verschiebeTermin(plan, h0, wi, ti + 1, ktx);
  assert.match(meldung, /verschoben/);
  assert.equal(p2.wochen[wi].tage[ti].termine.length, 2);
  const ziel = p2.wochen[wi].tage[ti + 1];
  assert.equal(ziel.termine.length, 4);
  assert.ok(ziel.termine.some((x) => x.haendlerId === h0));
  assertKeineUeberlappung(ziel);
  assertKeineUeberlappung(p2.wochen[wi].tage[ti]);
});

test('T34: Startort folgt nach Verschiebung dynamisch der ÜN-Kette', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  const h0 = plan.wochen[0].tage[0].termine[0].haendlerId;
  const { wi, ti } = findeTermin(plan, h0);
  const { plan: p2 } = verschiebeTermin(plan, h0, wi, ti + 1, ktx);
  // Jeder Folgetag ohne manuelle Vorgabe startet am Ort, den die ÜN des
  // Vortags bestimmt (Heimat oder Hotel) — nicht am stale gespeicherten Ort.
  const woche = p2.wochen[wi];
  for (let i = 1; i < woche.tage.length; i++) {
    const t = woche.tage[i];
    if (t.leer || t.startortVorgabe) continue;
    const vor = woche.tage[i - 1];
    const erwartet = (!vor.leer && vor.uebernachtung?.art === 'hotel' && !vor.uebernachtung?.vorgabe)
      ? { name: vor.uebernachtung.hotelName, pos: vor.uebernachtung.pos ?? SETTINGS.heimat.pos }
      : { name: SETTINGS.heimat.name, pos: SETTINGS.heimat.pos };
    if (vor.uebernachtung?.vorgabe && vor.uebernachtung?.art === 'hotel') {
      // manuelle Hotel-Vorgabe: Folgetag startet am Hotel
      assert.equal(t.startortName, vor.uebernachtung.hotelName);
    } else {
      assert.equal(t.startortName, erwartet.name, `${t.tag}: StartortName`);
      assert.deepEqual(t.startortPos, erwartet.pos, `${t.tag}: StartortPos`);
    }
  }
});

test('T34: Quell-Tag wird nach dem Wegnehmen aller Termine leer, Folgetag startet an Heimat', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  const { wi, ti } = findeTermin(plan, plan.wochen[0].tage[0].termine[0].haendlerId);
  let p = plan;
  // alle 3 Termine des Quell-Tags einzeln in den Folgetag verschieben
  for (let k = 0; k < 3; k++) {
    const id = p.wochen[wi].tage[ti].termine[0].haendlerId;
    p = verschiebeTermin(p, id, wi, ti + 1, ktx).plan;
  }
  const quelle = p.wochen[wi].tage[ti];
  assert.equal(quelle.termine.length, 0);
  assert.equal(quelle.leer, true);
  assert.equal(quelle.uebernachtung.art, 'heim');
  // Folgetag nach dem leeren Tag startet an der Heimat
  const folge = p.wochen[wi].tage[ti + 1];
  assert.equal(folge.startortName, SETTINGS.heimat.name);
  assert.deepEqual(folge.startortPos, SETTINGS.heimat.pos);
});

test('T34: Fehlerfälle liefern den Plan unverändert zurück', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  const vorher = JSON.stringify(plan);
  // Quelle nicht gefunden
  let res = verschiebeTermin(plan, 'UNBEKANNT', 0, 1, ktx);
  assert.equal(JSON.stringify(res.plan), vorher);
  assert.match(res.meldung, /nicht gefunden/);
  // Ziel-Woche existiert nicht (abgewählte Woche hat tage: [])
  res = verschiebeTermin(plan, plan.wochen[0].tage[0].termine[0].haendlerId, 99, 0, ktx);
  assert.equal(JSON.stringify(res.plan), vorher);
  assert.match(res.meldung, /abgewählt/);
  // Ziel-Tag abgewählt
  const p2 = JSON.parse(vorher);
  p2.wochen[0].tage[1].abgewaehlt = true;
  res = verschiebeTermin(p2, plan.wochen[0].tage[0].termine[0].haendlerId, 0, 1, ktx);
  assert.equal(JSON.stringify(res.plan), JSON.stringify(p2));
  assert.match(res.meldung, /abgewählt/);
  // Händler nicht in Stammdaten
  const p3 = JSON.parse(vorher);
  p3.wochen[0].tage[0].termine[0].haendlerId = 'GHOST';
  res = verschiebeTermin(p3, 'GHOST', 0, 1, ktx);
  assert.match(res.meldung, /Stammdaten/);
});

test('T34: Verschieben auf denselben Tag behält den Termin im Tag', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  const h0 = plan.wochen[0].tage[0].termine[0].haendlerId;
  const { wi, ti } = findeTermin(plan, h0);
  const { plan: p2 } = verschiebeTermin(plan, h0, wi, ti, ktx);
  const tag = p2.wochen[wi].tage[ti];
  assert.equal(tag.termine.length, 3);
  assert.ok(tag.termine.some((x) => x.haendlerId === h0));
  assertKeineUeberlappung(tag);
});

test('T34: Gesamtplan nach Verschiebung konsistent (alle Wochen, keine Überlappungen)', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  const h0 = plan.wochen[1].tage[2].termine[1].haendlerId;
  const { plan: p2 } = verschiebeTermin(plan, h0, 1, 0, ktx);
  for (const w of p2.wochen) {
    for (const t of w.tage) {
      if (!t.leer) assert.equal(t.ok, true, `${w.montag} ${t.tag} nicht ok`);
      assertKeineUeberlappung(t);
    }
  }
});

test('T34: frischauf setzt Startort dynamisch (Regressionsschutz für planer.js)', () => {
  const plan = bauePlan();
  const ktx = baueKontext();
  // Manuelle Hotel-ÜN am ersten Tag erzwingen, dann frischauf: Folgetag
  // muss am Hotel starten, nicht an der Heimat.
  plan.wochen[0].tage[0].uebernachtung = { art: 'hotel', hotelName: 'Hotel X', pos: { x: 1, y: 1 }, vorgabe: true };
  const p = frischauf(plan, ktx);
  assert.equal(p.wochen[0].tage[1].startortName, 'Hotel X');
  assert.deepEqual(p.wochen[0].tage[1].startortPos, { x: 1, y: 1 });
});
