// Amex Platinum: Kettenprogramm-Benefits als Hotel-Gewichtung (29.11.).
// Grundlage: daten/Hotels/"Amex Platinum Hotelbenefits.docx" — Tabelle der
// Programme (Hilton Honors Gold, Marriott Bonvoy Gold, Accor ALL Gold, GHA
// Discovery Platinum, Radisson Rewards Premium, Meliá Rewards Gold) mit
// monetärem Wert und Einschränkungen. Die Gewichtung rechnet die Benefits
// als Ersparnis auf den Übernachtungspreis herunter (uebernachtung.js).

// Festwerte laut Benefits-Tabelle:
export const VORTEIL_WERT = {
  fruehstueck: 15,      // kostenloses Frühstück (1 Person) ≈ 15 €/Nacht
  upgrade: 0.03,        // Upgrade/Late-Check-out als 3 % Preis-Äquivalent
  radissonRate: 0.12,   // Member Rate (bis 20 % laut Tabelle, konservativ 12 %)
};

// Programm je Marke (Match: kleiner Gehaltensein-Test über includes).
// Reihenfolge = Priorität (längere/spezifischere Muster zuerst).
const PROGRAMME = [
  {
    programm: 'Radisson Rewards Premium',
    muster: ['Radisson Collection', 'Radisson Blu', 'Radisson RED', 'Radisson Individuals', 'Park Plaza', 'Park Inn', "art'otel"],
    ausgeschlossen: ['Prizeotel'],
    art: 'rate',
  },
  {
    programm: 'Hilton Honors Gold',
    muster: ['Waldorf Astoria', 'Conrad', 'LXR', 'Hilton', 'Curio', 'DoubleTree', 'Tapestry', 'Canopy', 'Tempo', 'Motto'],
    // Frühstück ohnehin für alle Gäste → Status bringt keinen Mehrwert
    // (Tabelle: Hampton, Tru, Homewood, Home2; Garden Inn analog).
    ausgeschlossen: ['Hampton', 'Tru ', 'Homewood', 'Home2', 'Garden Inn'],
    art: 'fruehstueck',
  },
  {
    programm: 'Marriott Bonvoy Gold Elite',
    muster: ['Marriott', 'Sheraton', 'Westin', 'Le Méridien', 'Renaissance', 'Tribute', 'Courtyard', 'Four Points', 'SpringHill', 'Fairfield', 'Aloft', 'Moxy', 'AC Hotel', 'W Hotel', 'St. Regis', 'Das Stue'],
    // Design Hotels & Ritz-Carlton/EDITION: eingeschränkte/keine Vorteile.
    ausgeschlossen: ['Design Hotel', 'Ritz-Carlton', 'EDITION', 'Protea', 'City Express'],
    art: 'upgrade',
  },
  {
    programm: 'ALL – Accor Live Limitless Gold',
    muster: ['Raffles', 'Fairmont', 'Sofitel', 'MGallery', 'Pullman', 'Swissôtel', 'Mövenpick', 'Grand Mercure', 'Novotel', 'Mercure', 'Adagio', '25hours', 'Mama Shelter', 'Hyde', 'Mondrian'],
    // Kein Upgrade bei ibis/ibis Styles/ibis budget/Adagio( Access)/greet/JO&JOE/TRIBE.
    ausgeschlossen: ['ibis', 'greet', 'JO&JOE', 'TRIBE', 'Tribe', 'Mama Shelter'],
    art: 'upgrade',
  },
  {
    programm: 'GHA DISCOVERY Platinum',
    muster: ['NH Collection', 'NH Hotel', 'nhow', 'Kempinski', 'Anantara', 'Tivoli', 'Avani', 'Pan Pacific', 'Corinthia'],
    ausgeschlossen: [],
    art: 'upgrade',
  },
  {
    programm: 'Meliá Rewards Gold',
    muster: ['Gran Meliá', 'ME by Meliá', 'Paradisus', 'Meliá', 'INNSiDE', 'INNSIDE', 'Sol by Meliá'],
    ausgeschlossen: [],
    art: 'melia', // 2-für-1-Frühstück: Einzelperson ohne Begleitung → kein Mehrwert
  },
];

export function amexVorteil(hotel) {
  // brand-Feld ist nicht überall gepflegt (z. B. "Hotel Das Stue Berlin") —
  // dann matcht der Name.
  const marke = String(hotel?.brand || hotel?.name || '');
  if (!marke) return { programm: null, wertEuro: 0, grunde: 'keine Marke' };
  for (const p of PROGRAMME) {
    const trifft = p.muster.some((m) => marke.includes(m));
    if (!trifft) continue;
    if (p.ausgeschlossen.some((m) => marke.includes(m))) {
      return { programm: p.programm, wertEuro: 0, grunde: 'Markenausschluss laut Benefits-Tabelle' };
    }
    if (p.art === 'rate') {
      return { programm: p.programm, wertEuro: hotel.preisNacht * VORTEIL_WERT.radissonRate, grunde: 'Member Rate' };
    }
    if (p.art === 'fruehstueck') {
      return { programm: p.programm, wertEuro: VORTEIL_WERT.fruehstueck, grunde: 'Frühstück inklusive' };
    }
    if (p.art === 'upgrade') {
      return { programm: p.programm, wertEuro: hotel.preisNacht * VORTEIL_WERT.upgrade, grunde: 'Upgrade / Late Check-out' };
    }
    // melia: 2-für-1-Frühstück — der Außendienst reist als Einzelperson
    return { programm: p.programm, wertEuro: 0, grunde: '2-für-1-Frühstück bringt Einzelpersonen nichts' };
  }
  return { programm: null, wertEuro: 0, grunde: 'Programm nicht in der Benefits-Tabelle' };
}

// Wirksamer Preis = preisNacht − Amex-Ersparnis (nur bei angewählter Karte).
export function wirksamerPreis(hotel, amexPlatinum) {
  if (!amexPlatinum) return hotel.preisNacht;
  const v = amexVorteil(hotel);
  return Math.max(0, Math.round(hotel.preisNacht - v.wertEuro));
}
