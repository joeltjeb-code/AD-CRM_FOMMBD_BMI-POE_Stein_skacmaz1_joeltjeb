// T23 Phase 1: deterministische Demo-Tageswerte für jeden Händler.
// Die aktuellen Werte werden pro Tag erzeugt. Vergleiche erfolgen mit dem
// letzten Termin aus der Terminakte (Fallback: besuchVerlauf) und mit MoM.
// Es werden keine Werte in die Händlerstammdaten geschrieben.

const WSS_BUNDESSchnitte = 18.5;

function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h >>> 0;
}

function zahl(id, datum, feld, min, max) {
  const h = hash(`${id}|${datum}|${feld}`);
  return min + (h % (max - min + 1));
}

function jaNein(id, datum, feld) {
  return hash(`${id}|${datum}|${feld}`) % 2 === 0 ? 'ja' : 'nein';
}

function jaAusstehend(id, datum, feld) {
  return hash(`${id}|${datum}|${feld}`) % 2 === 0 ? 'ja' : 'ausstehend';
}

function datumOderHeute(datum) {
  return datum || new Date().toISOString().slice(0, 10);
}

function datumAusEintrag(eintrag) {
  return typeof eintrag === 'string' ? eintrag : eintrag?.datum ?? eintrag?.terminDatum ?? null;
}

function letzterTerminDatum(haendler, id, wissensbasis, datum) {
  const akte = (wissensbasis?.akten ?? []).find((a) => a.haendlerId === id);
  const historie = (akte?.besuchHistorie ?? [])
    .map(datumAusEintrag)
    .filter((d) => d && d < datum)
    .sort();
  if (historie.length) return historie.at(-1);
  const fallback = (haendler.besuchVerlauf ?? [])
    .map(datumAusEintrag)
    .filter((d) => d && d < datum)
    .sort();
  return fallback.at(-1) ?? null;
}

function monatsReferenzDatum(datum) {
  const d = new Date(`${datum}T00:00:00Z`);
  if (Number.isNaN(d.getTime())) return datum;
  const tagDesMonats = d.getUTCDate();
  d.setUTCDate(1);
  d.setUTCMonth(d.getUTCMonth() - 1);
  const letzterTag = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + 1, 0)).getUTCDate();
  d.setUTCDate(Math.min(tagDesMonats, letzterTag));
  return d.toISOString().slice(0, 10);
}

function mailWerte(id, datum) {
  const gesamt = zahl(id, datum, 'gesamt-emailadressen', 2000, 7999);
  const quoteZiel = [0, 12, 25, 7][hash(`${id}|${datum}|mail-quote-ziel`) % 4];
  const absolute = Math.min(10000, Math.round((gesamt * quoteZiel) / 100));
  const quote = Math.round((absolute / gesamt) * 1000) / 10;
  return { absolute, gesamt, quote };
}

function richtung(delta) {
  if (delta > 0) return 'steigend';
  if (delta < 0) return 'ruecklaeufig';
  return 'stabil';
}

function basisWerteFuer(id, datum) {
  const mail = mailWerte(id, datum);
  const wssAnteil = zahl(id, datum, 'wss-anteil', 5, 35);
  return {
    haendlerId: id,
    datum,
    demo: true,
    unzustaellbareMails: mail.absolute,
    gesamtEmailadressen: mail.gesamt,
    mailquoteProzent: mail.quote,
    webinarEmpfohlen: mail.quote > 10 && mail.absolute > 100,
    wssAnteilProzent: wssAnteil,
    wssBundesschnittProzent: WSS_BUNDESSchnitte,
    wssBuchung: jaNein(id, datum, 'wss-buchung'),
    wssEmpfehlung: wssAnteil < WSS_BUNDESSchnitte ? 'buchen' : 'nicht_empfohlen',
    vcpVertrag: jaNein(id, datum, 'vcp-vertrag'),
    vcpKoordinator: jaAusstehend(id, datum, 'vcp-koordinator'),
    iec: jaAusstehend(id, datum, 'iec'),
    csWebinar: jaNein(id, datum, 'cs-webinar'),
    frunkVerkauf: zahl(id, datum, 'frunk', 0, 15),
    wischerVerkauf: zahl(id, datum, 'wischer', 0, 20),
    wischerdisplaysGekauft: zahl(id, datum, 'displays', 0, 5),
    citnowKuendigung: jaNein(id, datum, 'citnow'),
    afsbBonus: jaNein(id, datum, 'afsb-bonus'),
  };
}

function vergleich(aktuell, vorherigerWert) {
  const delta = aktuell - vorherigerWert;
  return { vorherigerWert, delta, richtung: richtung(delta) };
}

function entwicklungFuer(id, vergleichsDatum, aktuell) {
  const vorher = basisWerteFuer(id, vergleichsDatum);
  const mailDelta = Math.round((aktuell.mailquoteProzent - vorher.mailquoteProzent) * 10) / 10;
  return {
    datum: vergleichsDatum,
    frunkVerkauf: vergleich(aktuell.frunkVerkauf, vorher.frunkVerkauf),
    wischerVerkauf: vergleich(aktuell.wischerVerkauf, vorher.wischerVerkauf),
    wischerdisplaysGekauft: vergleich(aktuell.wischerdisplaysGekauft, vorher.wischerdisplaysGekauft),
    mailquoteProzent: {
      vorherigerWert: vorher.mailquoteProzent,
      deltaProzentpunkte: mailDelta,
      richtung: richtung(mailDelta),
    },
  };
}

export function demoTageswerteFuer(haendler, datum, { wissensbasis = { akten: [] } } = {}) {
  const tag = datumOderHeute(datum);
  const id = String(haendler?.id ?? haendler?.name ?? '');
  const werte = basisWerteFuer(id, tag);
  const letzterTermin = letzterTerminDatum(haendler, id, wissensbasis, tag);
  return {
    ...werte,
    entwicklung: {
      letzterTermin: letzterTermin ? entwicklungFuer(id, letzterTermin, werte) : null,
      moM: entwicklungFuer(id, monatsReferenzDatum(tag), werte),
    },
  };
}

export async function ladeTageswerte(haendlerListe = [], datum, {
  ladeExterneWerte = null,
  wissensbasis = { akten: [] },
} = {}) {
  const tag = datumOderHeute(datum);
  if (typeof ladeExterneWerte === 'function') {
    const externe = await ladeExterneWerte(haendlerListe, tag, { wissensbasis });
    if (Array.isArray(externe)) return externe;
  }
  return haendlerListe.map((h) => demoTageswerteFuer(h, tag, { wissensbasis }));
}
