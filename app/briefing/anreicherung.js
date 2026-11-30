// T25: Demo-Anreicherung der Händlerstammdaten im Briefing.
// Alle Werte sind ausgedacht (Projektregel: keine echten Firmen-/Personendaten)
// und werden deterministisch aus der Händler-ID abgeleitet — gleicher Händler,
// gleiche Werte, wirkt wie eine berechnete Analyse (Wunsch aus dem Team 29.11.).

const MARKEN = ['Škoda', 'Seat', 'Cupra', 'Audi', 'VW-NFZ'];
const STANDORTE = ['Großstadt', 'Mittelstadt', 'Land'];

// FNV-1a: stabil, kein Math.random — Server- und Browser-Werte identisch.
function hash(text) {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193) >>> 0;
  }
  return h;
}

function wertAus(liste, h) {
  return liste[h % liste.length];
}

export const DEMO_FOTOS = [
  'app/assets/avatar-1.svg',
  'app/assets/avatar-2.svg',
  'app/assets/avatar-3.svg',
];

export function anreicherungFuer(haendlerStamm) {
  const h = hash(haendlerStamm.id ?? haendlerStamm.name ?? '');
  const durchgaenge = Number(haendlerStamm.durchgaenge ?? 800);
  const quote = 35 + (h % 51); // 35–85 %
  // Echte Daten (T20) schlagen die Demo-Ableitung: wer "Other Brands" in der
  // Betreuungsliste hat, ist nachweislich Multibrand — inkl. echter Markenliste.
  const echteMarken = Array.isArray(haendlerStamm.andereMarken) ? haendlerStamm.andereMarken : [];
  const mehrmarken = echteMarken.length > 0 || (h >> 7) % 2 === 0;
  const potenzialTsd = Math.round((durchgaenge * 4 + (h % 900)) / 1000); // wächst mit Durchgängen
  return {
    durchlaufquote: quote,
    mehrmarken,
    mehrmarkenName: mehrmarken
      ? (echteMarken.length ? echteMarken.join(', ') : wertAus(MARKEN, h >> 3))
      : null,
    standorttyp: wertAus(STANDORTE, h >> 11),
    potenzial: `ca. ${potenzialTsd}.000 €/Jahr`,
    kontaktFoto: DEMO_FOTOS[h % DEMO_FOTOS.length],
  };
}
