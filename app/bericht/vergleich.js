const TEXT_FELDER = [
  { label: 'Themen', feld: 'themen' },
  { label: 'Vereinbarungen', feld: 'vereinbarungen' },
  { label: 'Aufgaben', feld: 'aufgaben' },
  { label: 'Offene Punkte', feld: 'offenePunkte' },
  { label: 'Folgetermin', feld: 'folgetermin' },
];

const TVA_FELDER = [
  { label: 'WKR-Quote (%)', pfad: 'wkr.quoteProzent', typ: 'prozent' },
  { label: 'WKR-Tier', pfad: 'wkr.tier' },
  { label: 'Wischerdisplay bestellt', pfad: 'wischerdisplay.bestellt', typ: 'boolean' },
  { label: 'Wischerdisplay Datum', pfad: 'wischerdisplay.datum' },
  { label: 'AFSB-Status', pfad: 'afsb.status' },
  { label: 'AFSB Punkte bis Gold', pfad: 'afsb.punkteBisGold' },
  { label: 'STP-Punkte', pfad: 'parkplatz.stp.punkte' },
  { label: 'TVA-Stand', pfad: 'parkplatz.tva.letzterStand' },
  { label: 'ZA-Befreiung', pfad: 'parkplatz.zaBefreiung.befreit', typ: 'boolean' },
];

export function normalisiereBericht(eintrag) {
  return {
    ...eintrag,
    teilnehmer: Array.isArray(eintrag?.teilnehmer) ? eintrag.teilnehmer : [],
    themen: Array.isArray(eintrag?.themen) ? eintrag.themen : [],
    vereinbarungen: Array.isArray(eintrag?.vereinbarungen) ? eintrag.vereinbarungen : [],
    aufgaben: Array.isArray(eintrag?.aufgaben) ? eintrag.aufgaben : [],
    offenePunkte: Array.isArray(eintrag?.offenePunkte) ? eintrag.offenePunkte : [],
    folgetermin: eintrag?.folgetermin ?? null,
    stichpunkte: eintrag?.stichpunkte ?? (eintrag?.kernpunkte ?? []).join(' '),
    tva: eintrag?.tva ?? eintrag?.kpi ?? null,
  };
}

export function letzteZweiBerichte(akte) {
  return (akte?.besuchHistorie ?? [])
    .filter((eintrag) => eintrag?.datum)
    .sort((a, b) => String(b.datum).localeCompare(String(a.datum)))
    .slice(0, 2)
    .map(normalisiereBericht);
}

function listenWerte(eintrag, feld) {
  const wert = eintrag?.[feld];
  if (feld === 'aufgaben') {
    return (Array.isArray(wert) ? wert : []).map((a) => typeof a === 'string'
      ? a
      : [a?.titel, a?.verantwortlich, a?.frist].filter(Boolean).join(' | '));
  }
  if (Array.isArray(wert)) return wert.map(String);
  return wert === undefined || wert === null || wert === '' ? [] : [String(wert)];
}

function textZeile(vorheriger, aktueller, { label, feld }) {
  const alt = listenWerte(vorheriger, feld);
  const neu = listenWerte(aktueller, feld);
  return {
    gruppe: 'Text',
    label,
    feld,
    vorheriger: alt.join(', ') || 'nicht vorhanden',
    aktueller: neu.join(', ') || 'nicht vorhanden',
    hinzugefuegt: neu.filter((wert) => !alt.includes(wert)),
    entfallen: alt.filter((wert) => !neu.includes(wert)),
    änderung: JSON.stringify(alt) === JSON.stringify(neu) ? 'unverändert' : 'geändert',
  };
}

function wertAmPfad(objekt, pfad) {
  return pfad.split('.').reduce((wert, teil) => wert == null ? undefined : wert[teil], objekt);
}

function tvaText(wert, typ) {
  if (wert === undefined || wert === null || wert === '') return 'nicht vorhanden';
  if (typ === 'boolean') return wert ? 'Ja' : 'Nein';
  if (typ === 'prozent' && typeof wert === 'number') return `${wert} %`;
  return String(wert);
}

function vorzeichenZahl(wert) {
  return `${wert > 0 ? '+' : ''}${String(wert).replace('.', ',')}`;
}

function tvaZeile(vorheriger, aktueller, { label, pfad, typ }) {
  const alt = wertAmPfad(vorheriger.tva, pfad);
  const neu = wertAmPfad(aktueller.tva, pfad);
  const zeile = {
    gruppe: 'TVA',
    label,
    pfad,
    vorheriger: tvaText(alt, typ),
    aktueller: tvaText(neu, typ),
  };
  if (alt === undefined || alt === null || neu === undefined || neu === null) {
    zeile.änderung = 'nicht vergleichbar';
  } else if (typ === 'prozent' && typeof alt === 'number' && typeof neu === 'number') {
    const delta = Math.round((neu - alt) * 10) / 10;
    zeile.deltaProzentpunkte = delta;
    zeile.änderung = `${vorzeichenZahl(delta)} pp`;
  } else if (typeof alt === 'number' && typeof neu === 'number') {
    const delta = neu - alt;
    zeile.delta = delta;
    zeile.änderung = vorzeichenZahl(delta);
  } else {
    zeile.änderung = JSON.stringify(alt) === JSON.stringify(neu) ? 'unverändert' : 'geändert';
  }
  return zeile;
}

export function vergleicheBerichte(akte) {
  const berichte = letzteZweiBerichte(akte);
  if (berichte.length < 2) {
    return {
      ok: false,
      meldung: 'Für den Reporting-Vergleich werden zwei freigegebene Berichte benötigt.',
      aktuell: null,
      vorheriger: null,
      zeilen: [],
    };
  }
  const [aktuell, vorheriger] = berichte;
  return {
    ok: true,
    aktuell,
    vorheriger,
    zeilen: [
      ...TEXT_FELDER.map((feld) => textZeile(vorheriger, aktuell, feld)),
      ...TVA_FELDER.map((feld) => tvaZeile(vorheriger, aktuell, feld)),
    ],
  };
}
