import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { kachelBadges } from '../../app/ui/kachel-label.js';

test('kachelBadges: Händlergruppe als Badge mit Tooltip', () => {
  const html = kachelBadges({ gruppe: 'Emil Frey', multibrand: false, marken: [] });
  assert.ok(html.includes('kachel-badge'));
  assert.ok(html.includes('Emil Frey'));
  assert.ok(html.includes('title="Händlergruppe: Emil Frey"'));
});

test('kachelBadges: Multibrand als MM-Badge mit Markenliste im Tooltip', () => {
  const html = kachelBadges({ gruppe: '', multibrand: true, marken: ['Ford', 'Kia'] });
  assert.ok(html.includes('>MM<'));
  assert.ok(html.includes('Multibrand-Betrieb: Ford, Kia'));
});

test('kachelBadges: keine Badges ohne Merkmale (Demo-Verlauf bleibt clean)', () => {
  assert.equal(kachelBadges({}), '');
  assert.equal(kachelBadges(), '');
  assert.equal(kachelBadges({ gruppe: '', multibrand: false, marken: [] }), '');
});
