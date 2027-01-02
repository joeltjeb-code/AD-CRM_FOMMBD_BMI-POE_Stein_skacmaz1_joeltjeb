import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { demoTageswerteFuer, ladeTageswerte } from '../../app/adapter/daily-adapter.js';

const HAENDLER = [
  { id: 'DEU1M151', name: 'Demo Autohaus A' },
  { id: 'DEU1M152', name: 'Demo Autohaus B' },
  { id: 'DEU2M211', name: 'Demo Autohaus C' },
];
const DATUM = '2027-01-02';

test('Demo-Tageswerte sind deterministisch und für jeden Händler vorhanden', async () => {
  const erste = await ladeTageswerte(HAENDLER, DATUM);
  const zweite = await ladeTageswerte(HAENDLER, DATUM);
  assert.equal(erste.length, HAENDLER.length);
  assert.deepEqual(erste, zweite);
  for (const werte of erste) {
    assert.equal(werte.demo, true);
    assert.equal(werte.datum, DATUM);
    assert.ok(werte.unzustaellbareMails >= 0 && werte.unzustaellbareMails <= 10000);
    assert.ok(werte.mailquoteProzent >= 0 && werte.mailquoteProzent <= 100);
    assert.equal(
      werte.mailquoteProzent,
      Math.round((werte.unzustaellbareMails / werte.gesamtEmailadressen) * 1000) / 10,
    );
  }
});

test('Webinarregel verlangt Quote über 10 % und absolute Zahl über 100', async () => {
  const werte = await ladeTageswerte(
    Array.from({ length: 40 }, (_, i) => ({ id: `DEU1M${200 + i}` })),
    DATUM,
  );
  for (const w of werte) {
    assert.equal(w.webinarEmpfohlen, w.mailquoteProzent > 10 && w.unzustaellbareMails > 100);
  }
  assert.ok(werte.some((w) => w.webinarEmpfohlen), 'mindestens ein Webinar-Fall');
  assert.ok(werte.some((w) => !w.webinarEmpfohlen), 'mindestens ein Nicht-Webinar-Fall');
  assert.ok(
    werte.some((w) => w.unzustaellbareMails > 100 && w.mailquoteProzent <= 10),
    'absolute Zahl allein löst kein Webinar aus',
  );
});

test('WSS-Empfehlung folgt dem Demo-Bundesschnitt', () => {
  const w = demoTageswerteFuer(HAENDLER[0], DATUM);
  assert.equal(
    w.wssEmpfehlung,
    w.wssAnteilProzent < w.wssBundesschnittProzent ? 'buchen' : 'nicht_empfohlen',
  );
  assert.ok(['ja', 'nein'].includes(w.wssBuchung));
});

test('Entwicklung vergleicht mit letztem Termin und MoM', () => {
  const h = { ...HAENDLER[0], besuchVerlauf: ['2026-11-10'] };
  const wissensbasis = { akten: [{ haendlerId: h.id, besuchHistorie: [
    { datum: '2026-12-20' }, { datum: '2027-01-03' },
  ] }] };
  const w = demoTageswerteFuer(h, DATUM, { wissensbasis });
  assert.equal(w.entwicklung.letzterTermin.datum, '2026-12-20');
  assert.equal(w.entwicklung.moM.datum, '2026-12-02');
  for (const vergleich of [w.entwicklung.letzterTermin, w.entwicklung.moM]) {
    for (const feld of ['frunkVerkauf', 'wischerVerkauf', 'wischerdisplaysGekauft']) {
      const e = vergleich[feld];
      assert.equal(e.delta, w[feld] - e.vorherigerWert);
      assert.ok(['steigend', 'ruecklaeufig', 'stabil'].includes(e.richtung));
    }
    const mail = vergleich.mailquoteProzent;
    assert.equal(mail.deltaProzentpunkte, Math.round((w.mailquoteProzent - mail.vorherigerWert) * 10) / 10);
  }
});

test('Terminakte-Fallback nutzt besuchVerlauf und ignoriert future Termine', () => {
  const h = { ...HAENDLER[0], besuchVerlauf: ['2026-11-10', '2027-01-01', '2027-01-03'] };
  const w = demoTageswerteFuer(h, DATUM);
  assert.equal(w.entwicklung.letzterTermin.datum, '2027-01-01');
});

test('Ohne Terminhistorie bleibt der letzte Termin Vergleich leer', () => {
  const w = demoTageswerteFuer(HAENDLER[0], DATUM);
  assert.equal(w.entwicklung.letzterTermin, null);
  assert.ok(w.entwicklung.moM);
});

test('MoM-Referenzdatum wird am Monatsende korrekt geklemmt', () => {
  const w = demoTageswerteFuer(HAENDLER[0], '2027-03-31');
  assert.equal(w.entwicklung.moM.datum, '2027-02-28');
});

test('Externe Datenquelle kann den Demo-Adapter ersetzen', async () => {
  const extern = [{ haendlerId: 'DEU1M151', demo: false, frunkVerkauf: 99 }];
  const ergebnis = await ladeTageswerte(HAENDLER, DATUM, {
    ladeExterneWerte: async () => extern,
  });
  assert.deepEqual(ergebnis, extern);
});
