export const KADENZ = { standard: 85, prio: 40, fokus: 40, niedrig: 120 };
// Fokuspartner laut Expertengespräch (29.11.): ab ~2.500 Durchgängen
// Besuchsrhythmus 4–6 Wochen → 40 Tage.
export const SCHWELLE_FOKUS = 2500;
export const PRO_WOCHE = 12;

// Besuchskadenz in Tagen je Händler:
// 1. Manuelles Override intensitaet ('hoch' | 'niedrig') — die Einschätzung
//    aus den Gesprächen schlägt die reine Größenklasse (Expertenlogik T21).
// 2. Durchgänge ab SCHWELLE_FOKUS → Fokus-Kadenz (4–6 Wochen).
// 3. Legacy prio:true → Fokus-Kadenz.
// 4. Sonst Standard (85 Tage).
export function kadenzTage(h) {
  const intensitaet = (h?.intensitaet ?? '').toString().trim().toLowerCase();
  if (intensitaet === 'hoch') return KADENZ.fokus;
  if (intensitaet === 'niedrig') return KADENZ.niedrig;
  const durchgaenge = Number(h?.durchgaenge ?? 0);
  if (Number.isFinite(durchgaenge) && durchgaenge >= SCHWELLE_FOKUS) return KADENZ.fokus;
  if (h?.prio === true) return KADENZ.prio;
  return KADENZ.standard;
}

// Planung nur über das gewählte Oberbetriebsgebiet (OBG).
// Ohne Auswahl (leer/null) bleiben alle Händler im Horizont.
export function filtereNachObg(haendler, obg) {
  const gewaehlt = (obg ?? '').trim();
  if (!gewaehlt) return [...haendler];
  return haendler.filter((h) => h.obg === gewaehlt);
}

const TAG_MS = 24 * 60 * 60 * 1000;
function tage(dIso) { return Date.parse(dIso + 'T00:00:00Z') / TAG_MS; }

export function tageSeitBesuch(h, heuteIso) {
  const v = h.besuchVerlauf || [];
  if (v.length === 0) return 9999;
  const letzter = v.reduce((a, b) => (b > a ? b : a));
  return Math.floor(tage(heuteIso) - tage(letzter));
}

export function istFaellig(h, heuteIso) {
  return tageSeitBesuch(h, heuteIso) >= kadenzTage(h);
}

export function faelligeKandidaten(haendler, heuteIso) {
  return haendler
    .filter((h) => istFaellig(h, heuteIso))
    .map((h) => ({ ...h, faelligRang: tageSeitBesuch(h, heuteIso) }))
    .sort((a, b) =>
      b.faelligRang - a.faelligRang
      || (Number(b.durchgaenge ?? 0) || 0) - (Number(a.durchgaenge ?? 0) || 0)
      || (b.prio === true) - (a.prio === true)
      || a.id.localeCompare(b.id)
    ).map(({ faelligRang, ...h }) => h);
}

export function verteileAufWochen(kandidaten, anzahlWochen = 4, proWoche = PRO_WOCHE) {
  return verteileMitKapazitaeten(kandidaten, Array.from({ length: anzahlWochen }, () => proWoche));
}

// Verteilt Kandidaten auf Wochen mit unterschiedlicher Kapazität
// (aktive Tage × 3) — Abwesenheiten schrumpfen die Wochen-Kapazität,
// der Rest wandert in die Folge-Wochen.
export function verteileMitKapazitaeten(kandidaten, kapazitaeten) {
  const rest = [...kandidaten];
  const wochen = [];
  for (const kapazitaet of kapazitaeten) {
    const woche = [];
    while (rest.length > 0 && woche.length < kapazitaet) {
      // Kandidaten des ältesten Clusters zuerst; nur wenn das Cluster kleiner
      // als die Rest-Kapazität ist, wird aus dem nächsten Cluster nachgefüllt
      const cluster = rest[0].cluster;
      const inCluster = rest.filter((h) => h.cluster === cluster);
      const nimm = inCluster.slice(0, kapazitaet - woche.length);
      woche.push(...nimm);
      const ids = new Set(nimm.map((h) => h.id));
      for (let i = rest.length - 1; i >= 0; i--) {
        if (ids.has(rest[i].id)) rest.splice(i, 1);
      }
    }
    wochen.push(woche);
  }
  return wochen;
}
