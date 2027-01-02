import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { JSDOM } from 'jsdom';
import { renderePlanraster } from '../../app/ui/woche.js';

function planFixture() {
  return {
    wochen: [{
      montag: '2026-12-28',
      tage: [{
        tag: 'Dienstag', datum: '2026-12-29', ok: true, leer: false,
        termine: [{ haendlerId: 'DEU1M001', start: '08:30', ende: '10:00', startMin: 510, endeMin: 600 }],
        absagen: [{ haendlerId: 'DEU1M002', start: '10:15', ende: '11:45', status: 'ausgefallen' }],
        fahrzeiten: [], uebernachtung: { art: 'heim' }, startortName: 'Heimatbüro', startortPos: { x: 0, y: 0 },
      }],
    }],
  };
}

test('T26: Absage-Button an der Kachel ruft die richtige Position auf', () => {
  const d = new JSDOM('<!doctype html><html><body></body></html>');
  const c = d.window.document.createElement('div');
  d.window.document.body.appendChild(c);
  const aufrufe = [];
  renderePlanraster(c, planFixture(), {
    onAbsage: (...args) => aufrufe.push(args),
    heute: '2026-12-29',
  });
  const button = c.querySelector('button.termin-absage');
  assert.ok(button);
  button.dispatchEvent(new d.window.MouseEvent('click', { bubbles: true, cancelable: true }));
  assert.deepEqual(aufrufe, [['DEU1M001', 0, 0, 0]]);
  assert.match(c.innerHTML, /ausgefallen/);
});
