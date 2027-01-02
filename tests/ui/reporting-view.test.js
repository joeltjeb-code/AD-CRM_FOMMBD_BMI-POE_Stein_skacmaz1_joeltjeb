import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { JSDOM } from 'jsdom';
import { rendereReportingVergleich } from '../../app/ui/reporting-view.js';

const KPI_ALT = { wkr: { quoteProzent: 50 }, afsb: { status: 'Silber' } };
const KPI_NEU = { wkr: { quoteProzent: 65 }, afsb: { status: 'Gold' } };
const AKTE = {
  haendlerId: 'DEU90ARN',
  besuchHistorie: [
    { datum: '2026-10-01', themen: ['WKR'], vereinbarungen: [], aufgaben: [], offenePunkte: [], tva: KPI_ALT },
    { datum: '2026-11-01', themen: ['WKR', 'Wischer'], vereinbarungen: [], aufgaben: [], offenePunkte: [], tva: KPI_NEU },
  ],
};

function dom() {
  const d = new JSDOM('<!doctype html><html><body></body></html>');
  const c = d.window.document.createElement('div');
  d.window.document.body.appendChild(c);
  return c;
}

test('Reporting-Vergleich rendert Daten und TVA-Änderung', () => {
  const c = dom();
  rendereReportingVergleich(c, AKTE);
  assert.match(c.innerHTML, /Reporting-Vergleich/);
  assert.match(c.innerHTML, /2026-10-01/);
  assert.match(c.innerHTML, /2026-11-01/);
  assert.match(c.innerHTML, /WKR-Quote/);
  assert.match(c.innerHTML, /65 %/);
  assert.match(c.innerHTML, /\+15/);
});

test('Reporting-Vergleich zeigt Hinweis bei nur einem Bericht', () => {
  const c = dom();
  rendereReportingVergleich(c, { besuchHistorie: [AKTE.besuchHistorie[0]] });
  assert.match(c.innerHTML, /zwei/);
  assert.equal(c.querySelector('table'), null);
});
