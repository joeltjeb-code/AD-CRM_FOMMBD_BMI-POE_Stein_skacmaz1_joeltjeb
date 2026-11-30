import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { anreicherungFuer, DEMO_FOTOS } from '../../app/briefing/anreicherung.js';
import { baueBriefing } from '../../app/briefing/checkliste.js';
import { rendereBriefing } from '../../app/ui/briefing-view.js';

const H = { id: 'DEU907PW', name: 'Autohaus Bernhain GmbH', gf1: 'Fabian Bergfeld', durchgaenge: 2600 };

test('anreicherungFuer: deterministisch je Händler-ID', () => {
  const a1 = anreicherungFuer(H);
  const a2 = anreicherungFuer({ ...H });
  assert.deepEqual(a1, a2);
});

test('anreicherungFuer: KPI-Felder mit plausiblen Werten', () => {
  const a = anreicherungFuer(H);
  assert.ok(a.durchlaufquote >= 35 && a.durchlaufquote <= 85, `Quote im Band: ${a.durchlaufquote}`);
  assert.equal(typeof a.mehrmarken, 'boolean');
  if (a.mehrmarken) assert.ok(a.mehrmarkenName && a.mehrmarkenName.length > 0);
  assert.ok(['Großstadt', 'Mittelstadt', 'Land'].includes(a.standorttyp));
  assert.match(a.potenzial, /^ca\. \d+\.000 €\/Jahr$/);
});

test('anreicherungFuer: Potenzial wächst mit Durchgängen (wirkt berechnet)', () => {
  const klein = anreicherungFuer({ ...H, durchgaenge: 500 });
  const gross = anreicherungFuer({ ...H, durchgaenge: 3000 });
  const zahl = (a) => Number(a.potenzial.match(/\d+/)[0]);
  assert.ok(zahl(gross) > zahl(klein), `${gross.potenzial} > ${klein.potenzial}`);
});

test('anreicherungFuer: Kontakt-Foto aus den 3 Demo-Avataren', () => {
  assert.equal(DEMO_FOTOS.length, 3);
  const a = anreicherungFuer(H);
  assert.ok(DEMO_FOTOS.includes(a.kontaktFoto));
});

test('anreicherungFuer: echte Marken aus der Betreuungsliste schlagen die Demo-Ableitung (T20)', () => {
  const echt = anreicherungFuer({ ...H, andereMarken: ['Ford', 'Dacia', 'Kia'] });
  assert.equal(echt.mehrmarken, true);
  assert.equal(echt.mehrmarkenName, 'Ford, Dacia, Kia');
  // leere echte Liste → Demo-Verhalten unverändert
  const ohne = anreicherungFuer({ ...H, andereMarken: [] });
  assert.equal(typeof ohne.mehrmarken, 'boolean');
  if (ohne.mehrmarken) assert.ok(!['Ford'].includes(ohne.mehrmarkenName));
});

test('baueBriefing: echte Händlergruppe landet im KPI-Block', () => {
  const b = baueBriefing({ haendlerStamm: { ...H, haendlergruppe: 'Emil Frey' }, akte: { stammdaten: {} }, kpi: null, heute: '2026-11-30' });
  const gruppe = b.kpiBlock.find((k) => k.titel === 'Händlergruppe');
  assert.ok(gruppe, 'Gruppe im KPI-Block');
  assert.equal(gruppe.wert, 'Emil Frey');
  const b2 = baueBriefing({ haendlerStamm: H, akte: { stammdaten: {} }, kpi: null, heute: '2026-11-30' });
  assert.ok(!b2.kpiBlock.some((k) => k.titel === 'Händlergruppe'), 'kein Gruppen-Eintrag ohne Gruppe');
});

test('baueBriefing: Anreicherung landet im KPI-Block und am Kontakt', () => {
  const b = baueBriefing({ haendlerStamm: H, akte: { stammdaten: {} }, kpi: null, heute: '2026-11-29' });
  const titel = b.kpiBlock.map((k) => k.titel).join('|');
  assert.ok(titel.includes('Durchlaufquote'));
  assert.ok(titel.includes('Mehrmarken'));
  assert.ok(titel.includes('Standorttyp'));
  assert.ok(titel.includes('Potenzial'));
  assert.ok(b.kontakt.foto.includes('avatar-'));
  assert.equal(b.kontakt.name, 'Fabian Bergfeld');
});

test('rendereBriefing zeigt Foto und Anreicherungs-KPIs', () => {
  const b = baueBriefing({ haendlerStamm: H, akte: { stammdaten: {}, offeneMassnahmen: [], besuchHistorie: [], persoenlicheNotizen: [], prioThemen: [] }, kpi: null, heute: '2026-11-29' });
  const container = { innerHTML: '' };
  rendereBriefing(container, b, null);
  assert.ok(container.innerHTML.includes('<img'), 'Foto gerendert');
  assert.ok(container.innerHTML.includes('Durchlaufquote'));
  assert.ok(container.innerHTML.includes('Potenzial'));
});
