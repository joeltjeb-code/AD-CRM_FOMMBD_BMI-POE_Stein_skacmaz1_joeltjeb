import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { baueFixtures } from '../fixtures.js';
import { erstelleDemoRouting } from '../../app/adapter/routing-adapter.js';
import { planeWochen } from '../../app/planung/planer.js';
import { absageTermin } from '../../app/planung/absagen.js';

const { haendler, settings } = baueFixtures();
const routing = erstelleDemoRouting();
const HOTELS = [0, 1, 2, 3, 4].flatMap((c) => [
  { id: `H${c}a`, name: `Hotel ${c} A`, pos: { x: c * 40 + 2, y: c * 40 + 2 }, programme: [], preisNacht: 90 },
]);
const SETTINGS = {
  ...settings,
  bev: false,
  altStartorte: [],
  praferenzen: { lieblingshotelIds: [], maxFahrtErsterTerminMin: 60, programme: [] },
};

function bauePlan() {
  return planeWochen({ haendler, hotels: HOTELS, settings: SETTINGS, routing, startMontag: '2026-11-23' });
}
function baueKontext() {
  return {
    dealersById: Object.fromEntries(haendler.map((h) => [h.id, h])),
    settings: SETTINGS,
    routing,
    hotels: HOTELS,
  };
}
function findeTermin(plan, haendlerId) {
  for (let wi = 0; wi < plan.wochen.length; wi++) {
    for (let ti = 0; ti < plan.wochen[wi].tage.length; ti++) {
      const slot = plan.wochen[wi].tage[ti].termine.findIndex((x) => x.haendlerId === haendlerId);
      if (slot >= 0) return { wi, ti, slot };
    }
  }
  return null;
}
function alleAktivenIds(plan) {
  return plan.wochen.flatMap((w) => w.tage.flatMap((t) => t.termine.map((x) => x.haendlerId)));
}
function assertKeineUeberlappung(tag) {
  for (let i = 1; i < tag.termine.length; i++) {
    assert.ok(tag.termine[i].startMin >= tag.termine[i - 1].endeMin,
      `${tag.tag}: Termin ${i} überlappt Vorgänger`);
  }
}

test('T26: Absage markiert den Termin und besetzt die Lücke mit einem nicht geplanten Händler', () => {
  const plan = bauePlan();
  const kontext = baueKontext();
  const position = findeTermin(plan, plan.wochen[0].tage[0].termine[0].haendlerId);
  const abgesagt = plan.wochen[position.wi].tage[position.ti].termine[position.slot].haendlerId;
  const vorherGeplant = new Set(alleAktivenIds(plan));
  const original = JSON.stringify(plan);

  const { plan: p2, ersatz } = absageTermin(plan, abgesagt, kontext, position);

  assert.equal(JSON.stringify(plan), original, 'Der Ausgangsplan bleibt unverändert');
  const quelle = p2.wochen[position.wi].tage[position.ti];
  assert.equal(quelle.termine.length, 3, 'Die Lücke wird wieder besetzt');
  assert.equal(quelle.absagen.length, 1);
  assert.equal(quelle.absagen[0].haendlerId, abgesagt);
  assert.equal(quelle.absagen[0].status, 'ausgefallen');
  assert.ok(ersatz, 'Ein Ersatzhändler wird zurückgemeldet');
  assert.ok(!vorherGeplant.has(ersatz),
    'Der Ersatz kommt nicht aus dem bereits aktiven Plan');
  assert.ok(!quelle.termine.some((x) => x.haendlerId === abgesagt));
  const ids = alleAktivenIds(p2);
  assert.equal(new Set(ids).size, ids.length, 'Kein Händler ist doppelt eingeplant');
  assertKeineUeberlappung(quelle);
});

test('T26: Ohne passende Reserve bleibt die Absage sichtbar und der Tag bleibt konsistent', () => {
  const plan = bauePlan();
  const kontext = baueKontext();
  const position = findeTermin(plan, plan.wochen[0].tage[0].termine[0].haendlerId);
  const abgesagt = plan.wochen[position.wi].tage[position.ti].termine[position.slot].haendlerId;
  const planned = new Set(alleAktivenIds(plan));
  const nurGeplante = Object.fromEntries([...planned].map((id) => [id, kontext.dealersById[id]]));
  const { plan: p2, ersatz } = absageTermin(plan, abgesagt, { ...kontext, dealersById: nurGeplante }, position);

  const quelle = p2.wochen[position.wi].tage[position.ti];
  assert.equal(ersatz, null);
  assert.equal(quelle.termine.length, 2);
  assert.equal(quelle.absagen[0].status, 'ausgefallen');
  assertKeineUeberlappung(quelle);
});

test('T26: Der letzte Termin eines Tages ohne Reserve lässt den Tag als leer markiert', () => {
  const plan = bauePlan();
  const kontext = baueKontext();
  const tag = plan.wochen[0].tage[0];
  const id = tag.termine[0].haendlerId;
  tag.termine = tag.termine.filter((x) => x.haendlerId === id);
  const planned = new Set(alleAktivenIds(plan));
  const nurGeplante = Object.fromEntries([...planned].map((x) => [x, kontext.dealersById[x]]));
  const { plan: p2 } = absageTermin(plan, id, { ...kontext, dealersById: nurGeplante }, { woche: 0, tag: 0, slot: 0 });
  const quelle = p2.wochen[0].tage[0];
  assert.equal(quelle.termine.length, 0);
  assert.equal(quelle.leer, true);
  assert.equal(quelle.absagen.length, 1);
});

test('T26: Unbekannter Händler verändert den Plan nicht', () => {
  const plan = bauePlan();
  const { plan: p2, meldung } = absageTermin(plan, 'UNBEKANNT', baueKontext());
  assert.equal(p2, plan);
  assert.match(meldung, /nicht gefunden/);
});
