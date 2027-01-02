function htmlWert(wert) {
  return String(wert ?? '').replace(/[&<>"']/g, (zeichen) => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;',
  })[zeichen]);
}

const RICHTUNG_TEXT = {
  steigend: 'steigend',
  ruecklaeufig: 'rückläufig',
  stabil: 'stabil',
};

function feldEntwicklungText(entwicklung = {}) {
  const definitionen = [
    ['frunkVerkauf', 'Frunk', 'delta'],
    ['wischerVerkauf', 'Wischer', 'delta'],
    ['wischerdisplaysGekauft', 'Displays', 'delta'],
    ['mailquoteProzent', 'Mailquote', 'deltaProzentpunkte'],
  ];
  const teile = definitionen.filter(([feld]) => entwicklung[feld]).map(([feld, label, deltaFeld]) => {
    const eintrag = entwicklung[feld];
    const delta = eintrag[deltaFeld];
    const text = String(delta).replace('.', ',');
    return `${label} ${delta > 0 ? '+' : ''}${text} (${RICHTUNG_TEXT[eintrag.richtung] ?? eintrag.richtung})`;
  });
  return teile.join(' | ') || 'keine Entwicklung';
}

export function entwicklungText(entwicklung = {}) {
  const hatVergleiche = Object.prototype.hasOwnProperty.call(entwicklung, 'letzterTermin')
    || Object.prototype.hasOwnProperty.call(entwicklung, 'moM');
  if (!hatVergleiche) return feldEntwicklungText(entwicklung);
  const teile = [entwicklung.letzterTermin
    ? `Letzter Termin (${entwicklung.letzterTermin.datum}): ${feldEntwicklungText(entwicklung.letzterTermin)}`
    : 'Letzter Termin: keine Historie'];
  if (entwicklung.moM) {
    teile.push(`MoM (${entwicklung.moM.datum}): ${feldEntwicklungText(entwicklung.moM)}`);
  }
  return teile.join(' | ');
}

export function waehleDailyTag(plan, datum) {
  const tage = (plan?.wochen ?? []).flatMap((woche) => woche.tage ?? []);
  return tage.find((tag) => tag.datum === datum)
    ?? tage.find((tag) => !tag.abgewaehlt && (tag.termine?.length ?? 0) > 0)
    ?? null;
}

function werteFuer(w) {
  if (!w) return [{ label: 'Demo-Tageswerte', wert: 'nicht verfügbar' }];
  return [
    { label: 'Unzustellbare E-Mails', wert: `${w.unzustaellbareMails} (${w.mailquoteProzent} %)` },
    { label: 'Webinar empfohlen', wert: w.webinarEmpfohlen ? 'Ja' : 'Nein' },
    { label: 'WSS-Training', wert: `Buchung: ${w.wssBuchung}; Anteil: ${w.wssAnteilProzent} % (Bundesschnitt: ${w.wssBundesschnittProzent} %); Empfehlung: ${w.wssEmpfehlung === 'buchen' ? 'Ja' : 'Nein'}` },
    { label: 'VCP-Vertrag', wert: w.vcpVertrag },
    { label: 'VCP-Koordinator', wert: w.vcpKoordinator },
    { label: 'IEC', wert: w.iec },
    { label: 'CS-Webinar', wert: w.csWebinar },
    { label: 'Frunk-Verkauf', wert: w.frunkVerkauf },
    { label: 'Wischer-Verkauf', wert: w.wischerVerkauf },
    { label: 'Wischerdisplays gekauft', wert: w.wischerdisplaysGekauft },
    { label: 'CitNow-Kündigung', wert: w.citnowKuendigung },
    { label: 'AFSB-Bonus', wert: w.afsbBonus },
  ];
}

export function baueDailyDaten({ plan, haendler = [], tageswerte = [], datum }) {
  const tag = waehleDailyTag(plan, datum);
  const haendlerById = Object.fromEntries(haendler.map((h) => [h.id, h]));
  const werteById = Object.fromEntries(tageswerte.map((w) => [w.haendlerId, w]));
  const demo = tageswerte.some((w) => w.demo);
  const termine = (tag?.termine ?? []).map((termin) => {
    const stamm = haendlerById[termin.haendlerId] ?? {};
    const fahrt = tag.fahrzeiten?.find((f) => f.nach === termin.haendlerId);
    const werte = werteById[termin.haendlerId];
    return {
      haendlerId: termin.haendlerId,
      name: stamm.shortName || stamm.name || termin.haendlerId,
      start: termin.start,
      ende: termin.ende,
      fahrtMin: fahrt?.min ?? null,
      werte: werteFuer(werte),
      entwicklung: entwicklungText(werte?.entwicklung),
    };
  });
  let meldung = 'An diesem Tag sind keine Termine geplant.';
  if (!tag) meldung = 'Kein Plan-Tag mit Terminen verfügbar.';
  else if (tag.datum !== datum) meldung = 'Nächster Plan-Tag, da heute kein Plan-Tag vorliegt.';
  return {
    datum: tag?.datum ?? datum,
    istHeute: tag?.datum === datum,
    demo,
    termine,
    meldung,
  };
}

export function rendereDaily(container, daten, { onWaehl } = {}) {
  if (!container) return;
  const termine = daten.termine ?? [];
  const kennzeichnung = daten.demo ? 'Demo-Tageswerte und Demo-Entwicklung' : 'Tageswerte';
  const entwicklungLabel = daten.demo ? 'Demo-Entwicklung' : 'Entwicklung';
  container.innerHTML = `
    <section class="daily">
      <h2 class="abschnitt">Daily Briefing &ndash; ${htmlWert(daten.datum)}</h2>
      <p class="demo-markierung">${kennzeichnung}</p>
      <p>${htmlWert(daten.meldung)}</p>
      <div class="daily-grid">${termine.map((termin) => `
        <article class="karte daily-haendler">
          <h3>${htmlWert(termin.name)} (${htmlWert(termin.haendlerId)})</h3>
          <p>${htmlWert(termin.start)}–${htmlWert(termin.ende)} | Fahrt: ${htmlWert(termin.fahrtMin ?? 'unbekannt')} min</p>
          <p class="daily-entwicklung"><b>${entwicklungLabel}:</b> ${htmlWert(termin.entwicklung)}</p>
          <table><tbody>${termin.werte.map((wert) => `<tr><th>${htmlWert(wert.label)}</th><td>${htmlWert(wert.wert)}</td></tr>`).join('')}</tbody></table>
          <button type="button" class="aktion neben daily-oeffnen" data-id="${htmlWert(termin.haendlerId)}">Briefing öffnen</button>
        </article>`).join('')}</div>
    </section>`;
  container.querySelectorAll('.daily-oeffnen').forEach((button) => {
    button.addEventListener('click', () => onWaehl?.(button.dataset.id));
  });
}
