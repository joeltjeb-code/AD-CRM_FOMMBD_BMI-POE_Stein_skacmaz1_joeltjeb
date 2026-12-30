import { frischauf } from './planer.js';
import { besteEinsattposition } from './reihenfolge.js';

// Verschiebt einen Termin per Drag & Drop (Ziel auf Tag-Ebene) in einen
// anderen Tag. Liefert { plan, meldung } — bei Fehlern bleibt der Plan
// unverändert. T34: Zeiten, Startorte und Übernachtungen der betroffenen
// Kette werden nach dem Verschieben dynamisch neu gerechnet (frischauf).
export function verschiebeTermin(plan, haendlerId, zielWoche, zielTagIx, kontext) {
  const p = JSON.parse(JSON.stringify(plan)); // tiefe Kopie
  let quelle = null;
  let quelleIx = -1;
  for (const woche of p.wochen) {
    for (const t of woche.tage) {
      const i = (t.termine ?? []).findIndex((x) => x.haendlerId === haendlerId);
      if (i >= 0) { quelle = t; quelleIx = i; break; }
    }
    if (quelle) break;
  }
  if (!quelle) return { plan, meldung: `Händler ${haendlerId} im Plan nicht gefunden.` };
  const h = kontext.dealersById[haendlerId];
  if (!h) return { plan, meldung: `Händler ${haendlerId} nicht in den Stammdaten.` };
  const ziel = p.wochen[zielWoche]?.tage?.[zielTagIx];
  if (!ziel || ziel.abgewaehlt) return { plan, meldung: 'Zieltag ist abgewählt — dort sind keine Termine möglich.' };

  const [termin] = quelle.termine.splice(quelleIx, 1);
  // Erst nach dem Entfernen frischauf: Startorte und ÜN der Kette bewerten
  // sich neu, der Ziel-Tag trägt dann seinen korrekten Startort.
  frischauf(p, kontext);
  const zielListe = (ziel.termine ?? []).map((x) => kontext.dealersById[x.haendlerId]).filter(Boolean);
  const einsatz = besteEinsattposition(zielListe, h,
    { name: ziel.startortName, pos: ziel.startortPos, geoKey: ziel.startortGeoKey, geoPos: ziel.startortGeoPos },
    kontext.routing);
  ziel.termine.splice(einsatz, 0, termin);
  frischauf(p, kontext);
  return { plan: p, meldung: `${haendlerId} nach ${ziel.tag} verschoben.` };
}
