import { test } from 'node:test';
import { strict as assert } from 'node:assert';
import { readFileSync, readdirSync, statSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { JSDOM } from 'jsdom';
import { renderePlanraster } from '../../app/ui/woche.js';
import { rendereBerichtFormular } from '../../app/ui/bericht-view.js';
import { rendereInfoVorschlaege } from '../../app/ui/infodist-view.js';
import { rendereEinstellungen, rendereAbwesenheiten } from '../../app/ui/einstellungen.js';
import { rendereImport } from '../../app/ui/import-view.js';

// T35 Schaltflächen-Audit: jsdom-Tests feuern echte Events gegen die Renderer
// und prüfen Handler + Wirkung; plus statischer Check, dass jedes
// interaktive Element aus index.html in app/ einen Listener bekommt.

const wurzel = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');

function dom() {
  return new JSDOM('<!doctype html><html><body></body></html>');
}
function container(d) {
  const c = d.window.document.createElement('div');
  d.window.document.body.appendChild(c);
  return c;
}
function klick(d, el) {
  el.dispatchEvent(new d.window.MouseEvent('click', { bubbles: true, cancelable: true }));
}

function planFixture() {
  const tag = (tag, datum, ids, extra = {}) => ({
    tag, datum, ok: true, termine: ids.map((id, i) => ({ haendlerId: id, start: '08:30', ende: '10:00', startMin: 510 + i * 120, endeMin: 600 + i * 120 })),
    fahrzeiten: [], uebernachtung: { art: 'heim' }, startortName: 'Heimatbüro', startortPos: { x: 0, y: 0 }, ...extra,
  });
  return {
    wochen: [{
      montag: '2026-12-28',
      tage: [
        tag('Dienstag', '2026-12-29', ['DEU1M001', 'DEU1M002']),
        tag('Mittwoch', '2026-12-30', ['DEU1M003']),
        tag('Donnerstag', '2026-12-31', [], { abgewaehlt: true, leer: true }),
      ],
    }],
  };
}

test('Audit Planraster: Klick auf Termin ruft onWaehl mit Händler-ID', () => {
  const d = dom();
  let gewaehlt = null;
  renderePlanraster(container(d), planFixture(), { onWaehl: (id) => { gewaehlt = id; }, heute: '2026-12-30' });
  const li = d.window.document.querySelector('li[data-id="DEU1M001"]');
  klick(d, li);
  assert.equal(gewaehlt, 'DEU1M001');
});

test('Audit Planraster: Drag & Drop auf anderen Tag ruft onMove (Ziel-Tag)', () => {
  const d = dom();
  const moves = [];
  renderePlanraster(container(d), planFixture(), { onMove: (id, w, t) => moves.push([id, w, t]), heute: '2026-12-30' });
  const li = d.window.document.querySelector('li[data-id="DEU1M001"]');
  li.dispatchEvent(new d.window.Event('dragstart', { bubbles: true }));
  const ziel = d.window.document.querySelector('section.tag[data-woche="0"][data-tag="1"]');
  ziel.dispatchEvent(new d.window.Event('dragover', { bubbles: true, cancelable: true }));
  ziel.dispatchEvent(new d.window.Event('drop', { bubbles: true, cancelable: true }));
  assert.deepEqual(moves, [['DEU1M001', 0, 1]]);
});

test('Audit Planraster: abgewählter Tag nimmt keinen Drop an', () => {
  const d = dom();
  const moves = [];
  renderePlanraster(container(d), planFixture(), { onMove: (...a) => moves.push(a), heute: '2026-12-30' });
  const li = d.window.document.querySelector('li[data-id="DEU1M001"]');
  li.dispatchEvent(new d.window.Event('dragstart', { bubbles: true }));
  const abgewaehlt = d.window.document.querySelector('section.tag[data-abgewaehlt="1"]');
  assert.ok(abgewaehlt, 'abgewählter Tag wird gerendert');
  abgewaehlt.dispatchEvent(new d.window.Event('drop', { bubbles: true, cancelable: true }));
  assert.equal(moves.length, 0);
});

test('Audit Planraster: Textbefehl-Formular ruft onBefehl', () => {
  const d = dom();
  const befehle = [];
  const c = container(d);
  renderePlanraster(c, planFixture(), { onBefehl: (text, meldungEl) => befehle.push([text, !!meldungEl]), heute: '2026-12-30' });
  c.querySelector('#befehlForm input[name=befehl]').value = 'übernachte am Mittwoch im Hotel';
  c.querySelector('#befehlForm').dispatchEvent(new d.window.Event('submit', { bubbles: true, cancelable: true }));
  assert.deepEqual(befehle, [['übernachte am Mittwoch im Hotel', true]]);
});

test('Audit Bericht: Freigabe-Submit liefert onFreigeben mit DEU-Präfix und Folgetermin', () => {
  const d = dom();
  let freigegeben = null;
  const c = container(d);
  rendereBerichtFormular(c, (werte) => { freigegeben = werte; }, { wissensbasis: { akten: [] } });
  c.querySelector('#feld-haendler').value = '1M203';
  c.querySelector('#feld-datum').value = '2026-12-30';
  c.querySelector('#feld-folge-datum').value = '2027-01-15';
  c.querySelector('#feld-folge-start').value = '10:00';
  c.querySelector('#berichtForm').dispatchEvent(new d.window.Event('submit', { bubbles: true, cancelable: true }));
  assert.equal(freigegeben.haendlerId, 'DEU1M203');
  assert.equal(freigegeben.datum, '2026-12-30');
  assert.match(freigegeben.folgetermin, /15\.01\.2027/);
});

test('Audit Bericht: KI-Vorschläge ohne Stichpunkte zeigt Hinweis (kein Absturz)', async () => {
  const d = dom();
  const c = container(d);
  rendereBerichtFormular(c, () => {}, { wissensbasis: { akten: [] } });
  klick(d, c.querySelector('#kiVorschlaege'));
  await new Promise((res) => setTimeout(res, 20));
  const hinweis = c.querySelector('#kiHinweis');
  assert.equal(hinweis.hidden, false);
  assert.match(hinweis.textContent, /Stichpunkte/);
});

test('Audit Bericht: Händlernummer wird uppercase, Change wählt Händler global', () => {
  const d = dom();
  let gewaehlt = null;
  const c = container(d);
  rendereBerichtFormular(c, () => {}, { wissensbasis: { akten: [] }, onWaehl: (id) => { gewaehlt = id; } });
  const feld = c.querySelector('#feld-haendler');
  feld.value = '1m203';
  feld.dispatchEvent(new d.window.Event('input', { bubbles: true }));
  assert.equal(feld.value, '1M203');
  feld.dispatchEvent(new d.window.Event('change', { bubbles: true }));
  assert.equal(gewaehlt, 'DEU1M203');
});

test('Audit Infos: „Als gesendet markieren" ruft onSenden mit mailId', () => {
  const d = dom();
  const gesendet = [];
  const c = container(d);
  rendereInfoVorschlaege(c, [{ mailId: 'mail-1', begruendung: 'passt thematisch' }], (id) => gesendet.push(id));
  klick(d, c.querySelector('button.versand'));
  assert.deepEqual(gesendet, ['mail-1']);
});

test('Audit Einstellungen: Speichern liest alle Felder inkl. Amex-Toggle', () => {
  const d = dom();
  let gespeichert = null;
  const settings = {
    obg: 'D01', heimat: { name: 'Heimatbüro', plz: '', pos: { x: -8, y: 10 } },
    bev: false, praferenzen: { lieblingshotelIds: [], maxFahrtErsterTerminMin: 60 },
  };
  const c = container(d);
  rendereEinstellungen(c, settings, { onSpeichern: (neu) => { gespeichert = neu; } });
  c.querySelector('[name=amexPlatinum]').checked = true;
  c.querySelector('[name=maxFahrt]').value = '45';
  klick(d, c.querySelector('[name=speichern]'));
  assert.equal(gespeichert.amexPlatinum, true);
  assert.equal(gespeichert.praferenzen.maxFahrtErsterTerminMin, 45);
  assert.equal(gespeichert.obg, 'D01');
});

test('Audit Abwesenheiten: Anwenden liefert gesetzte Tage + Gründe', () => {
  const d = dom();
  let geaendert = null;
  const c = container(d);
  rendereAbwesenheiten(c, planFixture(), {}, { onAendern: (abw) => { geaendert = abw; } });
  c.querySelector('input[data-key="w0-d1"]').checked = true;
  c.querySelector('input[data-grund="w0-d1"]').value = 'Urlaub';
  klick(d, c.querySelector('[name=abwSpeichern]'));
  assert.equal(geaendert.tage['w0-d1'], true);
  assert.equal(geaendert.gruende['w0-d1'], 'Urlaub');
  assert.equal(geaendert.tage['w0-d0'], undefined);
});

test('Audit Import: Zurücksetzen ruft onResetFordern, Import-Start ohne Datei disabled', () => {
  const d = dom();
  let resetGefordert = false;
  const c = container(d);
  rendereImport(c, { onUebernehmen: () => {}, onResetFordern: () => { resetGefordert = true; }, basis: 'demo' });
  assert.equal(c.querySelector('#importStart').disabled, true);
  klick(d, c.querySelector('#importReset'));
  assert.equal(resetGefordert, true);
});

test('Audit statisch: jedes interaktive Element aus index.html hat Listener in app/', () => {
  const html = readFileSync(path.join(wurzel, 'index.html'), 'utf8');
  const ids = [...html.matchAll(/id="([^"]+)"/g)].map((m) => m[1]);
  const interaktiv = ids.filter((id) => {
    const re = new RegExp(`<(button|input|select|form|a|summary)[^>]*id="${id}"`);
    return re.test(html) || id.startsWith('tab-');
  });
  // alle app-Quellen als ein Text
  function sammle(dir) {
    let out = '';
    for (const e of readdirSync(dir)) {
      const p = path.join(dir, e);
      if (statSync(p).isDirectory()) out += sammle(p);
      else if (e.endsWith('.js')) out += readFileSync(p, 'utf8') + '\n';
    }
    return out;
  }
  const appText = sammle(path.join(wurzel, 'app'));
  const ohneListener = interaktiv.filter((id) => !appText.includes(`'${id}'`) && !appText.includes(`"${id}"`) && !appText.includes(`#${id}`) && !appText.includes('`' + '${' + `id}`));
  // Tabs werden generisch über [role=tab] gebunden
  const tabsOk = appText.includes('[role=tab]');
  const fehlt = ohneListener.filter((id) => !(id.startsWith('tab-') && tabsOk));
  assert.deepEqual(fehlt, [], `Elemente ohne Listener: ${fehlt.join(', ')}`);
});
