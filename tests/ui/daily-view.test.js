import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync } from 'node:fs';
import { JSDOM } from 'jsdom';
import { demoTageswerteFuer } from '../../app/adapter/daily-adapter.js';
import { baueDailyDaten, rendereDaily } from '../../app/ui/daily-view.js';

const DATUM = '2027-01-02';
const HAENDLER = [
  { id: 'DEU1M151', name: 'Demo Autohaus A' },
  { id: 'DEU1M152', name: 'Demo Autohaus B' },
  { id: 'DEU1M153', name: 'Demo Autohaus C' },
];
const TERMINE = HAENDLER.map((h, i) => ({
  haendlerId: h.id,
  start: `${String(8 + i).padStart(2, '0')}:30`,
  ende: `${String(9 + i).padStart(2, '0')}:30`,
}));
const PLAN = {
  wochen: [{
    tage: [{
      datum: DATUM,
      termine: TERMINE,
      fahrzeiten: HAENDLER.map((h, i) => ({ von: 'Heimat', nach: h.id, min: 10 + i })),
    }],
  }],
};

const WISSENSBASIS = { akten: HAENDLER.map((h) => ({
  haendlerId: h.id,
  besuchHistorie: [{ datum: '2026-12-15' }],
})) };

function dailyDaten(plan = PLAN, datum = DATUM) {
  return baueDailyDaten({
    plan,
    haendler: HAENDLER,
    tageswerte: HAENDLER.map((h) => demoTageswerteFuer(h, datum, { wissensbasis: WISSENSBASIS })),
    datum,
  });
}

function dom() {
  const d = new JSDOM('<!doctype html><html><body></body></html>');
  const c = d.window.document.createElement('div');
  d.window.document.body.appendChild(c);
  return { d, c };
}

test('Daily-Daten enthalten die geplanten Termine mit Fahrt und allen Demo-Feldern', () => {
  const daten = dailyDaten();
  assert.equal(daten.termine.length, 3);
  assert.equal(daten.istHeute, true);
  assert.equal(daten.termine[0].fahrtMin, 10);
  const labels = daten.termine[0].werte.map((w) => w.label);
  for (const label of ['Unzustellbare E-Mails', 'Webinar empfohlen', 'WSS-Training', 'VCP-Vertrag', 'VCP-Koordinator', 'IEC', 'CS-Webinar', 'Frunk-Verkauf', 'Wischer-Verkauf', 'Wischerdisplays gekauft', 'CitNow-Kündigung', 'AFSB-Bonus']) {
    assert.ok(labels.includes(label), label);
  }
  assert.match(daten.termine[0].entwicklung, /Frunk/);
  assert.match(daten.termine[0].entwicklung, /Mailquote/);
  assert.match(daten.termine[0].entwicklung, /Letzter Termin/);
  assert.match(daten.termine[0].entwicklung, /MoM/);
});

test('Daily-Renderer zeigt Demo-Kennzeichnung und öffnet das Briefing', () => {
  const { d, c } = dom();
  let gewaehlt = null;
  rendereDaily(c, dailyDaten(), { onWaehl: (id) => { gewaehlt = id; } });
  assert.match(c.innerHTML, /Demo-Tageswerte/);
  assert.match(c.innerHTML, /Demo-Entwicklung/);
  assert.match(c.innerHTML, /MoM/);
  assert.match(c.innerHTML, /Unzustellbare E-Mails/);
  const button = c.querySelector('.daily-oeffnen');
  button.dispatchEvent(new d.window.MouseEvent('click', { bubbles: true }));
  assert.equal(gewaehlt, HAENDLER[0].id);
});

test('Daily-Daten nutzen den nächsten Plan-Tag, wenn heute keiner vorliegt', () => {
  const datum = '2027-01-02';
  const plan = { wochen: [{ tage: [{ ...PLAN.wochen[0].tage[0], datum: '2027-01-05' }] }] };
  const daten = dailyDaten(plan, datum);
  assert.equal(daten.istHeute, false);
  assert.equal(daten.datum, '2027-01-05');
  assert.match(daten.meldung, /Nächster Plan-Tag/);
});

test('Daily-Tab ist in index.html vorhanden', () => {
  const html = readFileSync(new URL('../../index.html', import.meta.url), 'utf8');
  assert.match(html, /id="tab-daily"/);
  assert.match(html, /id="dailyTab"/);
  assert.match(html, /id="daily"/);
});
