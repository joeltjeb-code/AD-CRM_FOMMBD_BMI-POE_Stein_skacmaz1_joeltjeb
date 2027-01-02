export function ladeAkte(wissensbasis, haendlerId) {
  return wissensbasis.akten.find((a) => a.haendlerId === haendlerId) ?? null;
}

export function fuegePersoenlicheNotizHinzu(akte, notiz) {
  return { ...akte, persoenlicheNotizen: [...akte.persoenlicheNotizen, { ...notiz }] };
}

export function uebernimmAufgabe(akte, aufgabe) {
  return { ...akte, offeneMassnahmen: [...akte.offeneMassnahmen,
    { beschreibung: '', status: 'offen', ...aufgabe }] };
}

export function setzeMassnahmenStatus(akte, titel, status) {
  return { ...akte, offeneMassnahmen:
    akte.offeneMassnahmen.map((m) => (m.titel === titel ? { ...m, status } : m)) };
}

export function speichereAkte(wissensbasis, akte) {
  const ersetzt = wissensbasis.akten.some((a) => a.haendlerId === akte.haendlerId);
  return {
    ...wissensbasis,
    akten: ersetzt
      ? wissensbasis.akten.map((a) => (a.haendlerId === akte.haendlerId ? akte : a))
      : [...wissensbasis.akten, akte],
  };
}

export function fuegeBerichtHinzu(akte, bericht, { terminId, kpi = null } = {}) {
  const historie = akte.besuchHistorie ?? [];
  const eintrag = {
    terminId: terminId ?? `b-${bericht.datum}-${historie.length + 1}`,
    datum: bericht.datum,
    teilnehmer: bericht.teilnehmer ?? [],
    themen: bericht.themen ?? [],
    kernpunkte: bericht.stichpunkte ? [bericht.stichpunkte] : (bericht.kernpunkte ?? []),
    stichpunkte: bericht.stichpunkte ?? '',
    vereinbarungen: bericht.vereinbarungen ?? [],
    aufgaben: bericht.aufgaben ?? [],
    offenePunkte: bericht.offenePunkte ?? [],
    folgetermin: bericht.folgetermin ?? null,
    tva: kpi,
  };
  return { ...akte, besuchHistorie: [...historie, eintrag] };
}
