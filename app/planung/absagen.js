import { frischauf } from './planer.js';
import { faelligeKandidaten } from './auswahl.js';
import { SKELETT, validiereReihenfolge } from './reihenfolge.js';

function findeTermin(plan, haendlerId, position = null) {
  for (let wi = 0; wi < plan.wochen.length; wi++) {
    const woche = plan.wochen[wi];
    for (let ti = 0; ti < (woche.tage ?? []).length; ti++) {
      const tag = woche.tage[ti];
      const termine = tag.termine ?? [];
      const exakt = position && position.woche === wi && position.tag === ti;
      const slot = exakt
        ? (position.slot != null && termine[position.slot]?.haendlerId === haendlerId ? position.slot : -1)
        : termine.findIndex((x) => x.haendlerId === haendlerId);
      if (slot >= 0) return { woche: wi, tag: ti, slot, tagObjekt: tag };
      if (exakt) return null;
    }
  }
  return null;
}

// Bereits aktive Termine und bereits abgesagte Händler werden nicht sofort
// erneut als Ersatz eingesetzt. So bleibt eine Absage auch in der Historie
// sichtbar und der Plan enthält keine doppelten Händler.
function ermittleKandidaten(plan, kontext) {
  const referenzDatum = plan.wochen?.[0]?.montag;
  if (!referenzDatum) return [];
  const bereitsVergeben = new Set();
  for (const woche of plan.wochen ?? []) {
    for (const tag of woche.tage ?? []) {
      for (const termin of tag.termine ?? []) bereitsVergeben.add(termin.haendlerId);
      for (const absage of tag.absagen ?? []) bereitsVergeben.add(absage.haendlerId);
    }
  }
  const obg = kontext.settings?.obg;
  const basis = Object.values(kontext.dealersById ?? {}).filter((h) =>
    h && !bereitsVergeben.has(h.id) && (!obg || !h.obg || h.obg === obg));
  return faelligeKandidaten(basis, referenzDatum);
}

function startVonTag(tag) {
  return {
    name: tag.startortName,
    pos: tag.startortPos,
    geoKey: tag.startortGeoKey,
    geoPos: tag.startortGeoPos,
  };
}

// Bewertet jeden Kandidaten und jede Einsatzposition gegen das Tagesskelett.
// Nur strikt gültige Touren werden als Ersatz akzeptiert; ein späterer
// Überlauf wird nicht stillschweigend als erfolgreiche Nachbesetzung gebucht.
function bestesEinsetzen(liste, kandidaten, start, routing, skelett) {
  let best = null;
  for (const h of kandidaten) {
    for (let i = 0; i <= liste.length; i++) {
      const kandidat = [...liste.slice(0, i), h, ...liste.slice(i)];
      const res = validiereReihenfolge(kandidat, start, routing, skelett);
      if (!res.ok) continue;
      const fahrSumme = res.fahrzeiten.reduce((summe, fahrt) => summe + fahrt.min, 0);
      if (!best || fahrSumme < best.fahrSumme) best = { h, index: i, fahrSumme };
    }
  }
  return best;
}

// Kurzfristige Absage: Der Termin bleibt als „ausgefallen“ im Tag sichtbar,
// wird aber nicht mehr in Route, Karte oder Daily verwendet. Anschließend
// wird die Lücke mit dem besten strikt gültigen, noch nicht vergebenen Händler
// gefüllt. Ohne passende Reserve bleibt der Tag bewusst mit einer Lücke.
export function absageTermin(plan, haendlerId, kontext, position = null) {
  const p = JSON.parse(JSON.stringify(plan));
  const fund = findeTermin(p, haendlerId, position);
  if (!fund) return { plan, meldung: `Händler ${haendlerId} im Plan nicht gefunden.`, ersatz: null };
  if (!kontext.dealersById?.[haendlerId]) {
    return { plan, meldung: `Händler ${haendlerId} nicht in den Stammdaten.`, ersatz: null };
  }
  const quelle = fund.tagObjekt;
  if (quelle.abgewaehlt) {
    return { plan, meldung: 'Abgewählter Tag — dort kann kein Termin abgesagt werden.', ersatz: null };
  }

  const [termin] = quelle.termine.splice(fund.slot, 1);
  termin.status = 'ausgefallen';
  quelle.absagen = [...(quelle.absagen ?? []), termin];
  frischauf(p, kontext);

  // frischauf markiert einen jetzt leeren Tag als leer. Für die mögliche
  // Nachbesetzung muss dieser Flag vor dem erneuten Rechnen entfernt werden.
  delete quelle.leer;
  const liste = (quelle.termine ?? [])
    .map((x) => kontext.dealersById[x.haendlerId])
    .filter(Boolean);
  const skelett = {
    ...SKELETT,
    ...(quelle.letzterStartMin !== undefined ? { letzterStartMin: quelle.letzterStartMin } : {}),
    ...(quelle.wechselpufferMin !== undefined ? { wechselpufferMin: quelle.wechselpufferMin } : {}),
  };
  const best = bestesEinsetzen(
    liste,
    ermittleKandidaten(p, kontext),
    startVonTag(quelle),
    kontext.routing,
    skelett,
  );
  if (!best) {
    if (liste.length === 0) quelle.leer = true;
    return {
      plan: p,
      meldung: `${haendlerId} als ausgefallen markiert; keine passende Reserve verfügbar.`,
      ersatz: null,
    };
  }

  quelle.termine.splice(best.index, 0, { haendlerId: best.h.id });
  delete quelle.leer;
  frischauf(p, kontext);
  return {
    plan: p,
    meldung: `${haendlerId} als ausgefallen markiert; Ersatz: ${best.h.id}.`,
    ersatz: best.h.id,
  };
}
