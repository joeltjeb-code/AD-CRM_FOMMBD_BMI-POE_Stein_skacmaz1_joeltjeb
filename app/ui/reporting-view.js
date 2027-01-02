import { vergleicheBerichte } from '../bericht/vergleich.js';

function htmlWert(wert) {
  return String(wert ?? '').replace(/[&<>"']/g, (zeichen) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[zeichen]);
}

function änderungsText(zeile) {
  return [
    zeile.änderung,
    zeile.hinzugefuegt?.length ? `neu: ${zeile.hinzugefuegt.join(', ')}` : '',
    zeile.entfallen?.length ? `entfallen: ${zeile.entfallen.join(', ')}` : '',
  ].filter(Boolean).join('; ');
}

export function rendereReportingVergleich(container, akte) {
  if (!container) return;
  const ergebnis = vergleicheBerichte(akte);
  if (!ergebnis.ok) {
    container.innerHTML = `<section class="karte reporting-vergleich"><h3>Reporting-Vergleich</h3><p>${htmlWert(ergebnis.meldung)}</p></section>`;
    return;
  }
  const { aktuell, vorheriger, zeilen } = ergebnis;
  const tvaFehlt = zeilen.some((z) => z.gruppe === 'TVA' && z.änderung === 'nicht vergleichbar');
  container.innerHTML = `
    <section class="karte reporting-vergleich">
      <h3>Reporting-Vergleich</h3>
      <p>Vorheriger Bericht: ${htmlWert(vorheriger.datum)} | Aktueller Bericht: ${htmlWert(aktuell.datum)}</p>
      ${tvaFehlt ? '<p class="hilfe">TVA-Werte ohne Snapshot werden als „nicht vorhanden“ gekennzeichnet.</p>' : ''}
      <table class="import-preview"><thead><tr><th>Feld</th><th>Vorheriger Bericht</th><th>Aktueller Bericht</th><th>Änderung</th></tr></thead>
      <tbody>${zeilen.map((zeile) => `<tr><th>${htmlWert(`${zeile.gruppe}: ${zeile.label}`)}</th><td>${htmlWert(zeile.vorheriger)}</td><td>${htmlWert(zeile.aktueller)}</td><td>${htmlWert(änderungsText(zeile))}</td></tr>`).join('')}</tbody></table>
    </section>`;
}
