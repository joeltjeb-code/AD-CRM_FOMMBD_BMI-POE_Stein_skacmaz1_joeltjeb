import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { vergleicheBerichte } from '../../app/bericht/vergleich.js';

const KPI_ALT = {
  wkr: { tier: 2, quoteProzent: 50 },
  wischerdisplay: { bestellt: false, datum: null },
  afsb: { status: 'Silber', punkteBisGold: 40 },
  parkplatz: { stp: { punkte: 100 }, tva: { letzterStand: '2026-10-01' }, zaBefreiung: { befreit: false } },
};
const KPI_NEU = {
  wkr: { tier: 1, quoteProzent: 65 },
  wischerdisplay: { bestellt: true, datum: '2026-11-01' },
  afsb: { status: 'Gold', punkteBisGold: 0 },
  parkplatz: { stp: { punkte: 150 }, tva: { letzterStand: '2026-11-01' }, zaBefreiung: { befreit: true } },
};
const AKTE = {
  haendlerId: 'DEU90ARN',
  besuchHistorie: [
    {
      terminId: 'alt', datum: '2026-10-01', teilnehmer: ['Frau Alt'],
      themen: ['WKR'], vereinbarungen: ['Alt vereinbart'],
      aufgaben: [{ titel: 'Alt Aufgabe', verantwortlich: 'A', frist: '2026-10-10' }],
      offenePunkte: ['Offen alt'], folgetermin: '01.11.2026', stichpunkte: 'Alt Notiz', tva: KPI_ALT,
    },
    {
      terminId: 'neu', datum: '2026-11-01', teilnehmer: ['Frau Neu'],
      themen: ['WKR', 'Wischer'], vereinbarungen: ['Neu vereinbart'],
      aufgaben: [{ titel: 'Neu Aufgabe', verantwortlich: 'B', frist: '2026-11-10' }],
      offenePunkte: [], folgetermin: '15.11.2026', stichpunkte: 'Neu Notiz', tva: KPI_NEU,
    },
  ],
};

test('Vergleich nutzt die letzten zwei Berichte und zeigt Text- und TVA-Änderungen', () => {
  const ergebnis = vergleicheBerichte(AKTE);
  assert.equal(ergebnis.ok, true);
  assert.equal(ergebnis.aktuell.datum, '2026-11-01');
  assert.equal(ergebnis.vorheriger.datum, '2026-10-01');
  const themen = ergebnis.zeilen.find((z) => z.label === 'Themen');
  assert.equal(themen.vorheriger, 'WKR');
  assert.equal(themen.aktueller, 'WKR, Wischer');
  assert.deepEqual(themen.hinzugefuegt, ['Wischer']);
  const quote = ergebnis.zeilen.find((z) => z.label === 'WKR-Quote (%)');
  assert.equal(quote.vorheriger, '50 %');
  assert.equal(quote.aktueller, '65 %');
  assert.equal(quote.deltaProzentpunkte, 15);
});

test('Weniger als zwei Berichte liefern nur einen Hinweis', () => {
  const ergebnis = vergleicheBerichte({ besuchHistorie: [AKTE.besuchHistorie[0]] });
  assert.equal(ergebnis.ok, false);
  assert.match(ergebnis.meldung, /zwei/);
  assert.deepEqual(ergebnis.zeilen, []);
});

test('Fehlende TVA-Snapshots werden nicht erfunden', () => {
  const ohneTva = {
    ...AKTE,
    besuchHistorie: AKTE.besuchHistorie.map((e) => ({ ...e, tva: undefined })),
  };
  const ergebnis = vergleicheBerichte(ohneTva);
  const quote = ergebnis.zeilen.find((z) => z.label === 'WKR-Quote (%)');
  assert.equal(quote.vorheriger, 'nicht vorhanden');
  assert.equal(quote.aktueller, 'nicht vorhanden');
});
