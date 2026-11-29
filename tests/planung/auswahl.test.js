import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { baueFixtures } from '../fixtures.js';
import {
  tageSeitBesuch, istFaellig, faelligeKandidaten, verteileAufWochen,
  kadenzTage, SCHWELLE_FOKUS,
} from '../../app/planung/auswahl.js';

const HEUTE = '2026-11-16';

test('tageSeitBesuch berechnet Tagesdifferenz, 9999 ohne Besuch', () => {
  assert.equal(tageSeitBesuch({ besuchVerlauf: ['2026-10-01'] }, HEUTE), 46);
  assert.equal(tageSeitBesuch({ besuchVerlauf: [] }, HEUTE), 9999);
});

test('Prio-Händler ist früher fällig als Standard', () => {
  assert.equal(istFaellig({ besuchVerlauf: ['2026-10-01'], prio: false }, HEUTE), false); // 46 < 85
  assert.equal(istFaellig({ besuchVerlauf: ['2026-10-01'], prio: true }, HEUTE), true); // 46 >= 40
});

test('faelligeKandidaten: ältester Besuch zuerst, dann Prio, dann id', () => {
  const haendler = [
    { id: 'B', prio: false, besuchVerlauf: ['2026-08-01'] }, // 107 Tage
    { id: 'A', prio: true, besuchVerlauf: ['2026-10-01'] },  // 46 Tage, Prio
    { id: 'C', prio: true, besuchVerlauf: ['2026-09-01'] },  // 76 Tage, Prio
    { id: 'D', prio: false, besuchVerlauf: ['2026-10-20'] }, // 27 Tage: nicht fällig
  ];
  const k = faelligeKandidaten(haendler, HEUTE);
  assert.deepEqual(k.map((h) => h.id), ['B', 'C', 'A']);
});

// --- T21: Fokuspartner-Priorisierung (Durchgänge + Intensität) ---

test('Schwelle Fokuspartner: ab 2500 Durchgängen Fokus-Kadenz 40 Tage', () => {
  assert.equal(SCHWELLE_FOKUS, 2500);
  assert.equal(kadenzTage({ durchgaenge: 2600 }), 40);
  assert.equal(kadenzTage({ durchgaenge: 2499 }), 85);
  assert.equal(kadenzTage({}), 85); // fehlende Durchgänge → Standard
});

test('Intensität übersteuert die Ableitung aus den Durchgängen', () => {
  assert.equal(kadenzTage({ durchgaenge: 3000, intensitaet: 'niedrig' }), 120);
  assert.equal(kadenzTage({ durchgaenge: 500, intensitaet: 'hoch' }), 40);
  assert.equal(kadenzTage({ intensitaet: 'hoch' }), 40);
});

test('Legacy prio:true bleibt Fokus-Kadenz', () => {
  assert.equal(kadenzTage({ prio: true }), 40);
  assert.equal(kadenzTage({ prio: true, durchgaenge: 100, intensitaet: 'niedrig' }), 120);
});

test('Fokus-Händler (46 Tage) ist fällig, Standard-Händler nicht', () => {
  assert.equal(istFaellig({ besuchVerlauf: ['2026-10-01'], durchgaenge: 2600 }, HEUTE), true);
  assert.equal(istFaellig({ besuchVerlauf: ['2026-10-01'], durchgaenge: 2600, intensitaet: 'niedrig' }, HEUTE), false);
  assert.equal(istFaellig({ besuchVerlauf: ['2026-10-01'], durchgaenge: 500 }, HEUTE), false);
});

test('faelligeKandidaten: bei gleichem Alter gewinnt mehr Durchgänge', () => {
  const haendler = [
    { id: 'A', durchgaenge: 900, besuchVerlauf: ['2026-08-01'] },
    { id: 'B', durchgaenge: 2600, besuchVerlauf: ['2026-08-01'] },
    { id: 'C', durchgaenge: 1200, besuchVerlauf: ['2026-08-01'] },
  ];
  const k = faelligeKandidaten(haendler, HEUTE);
  assert.deepEqual(k.map((h) => h.id), ['B', 'C', 'A']);
});

test('verteileAufWochen: 12 pro Woche, maximal 2 Cluster je Woche', () => {
  const { haendler } = baueFixtures();
  const wochen = verteileAufWochen(faelligeKandidaten(haendler, HEUTE), 4);
  assert.equal(wochen.length, 4);
  for (const w of wochen) {
    assert.equal(w.length, 12);
    assert.ok(new Set(w.map((h) => h.cluster)).size <= 2, 'maximal 2 Cluster pro Woche');
  }
});
