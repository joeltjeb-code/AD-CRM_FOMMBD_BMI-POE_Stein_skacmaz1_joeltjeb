// Beschriftung einer Plan-Kachel: Name + Identifier, weil Namen mehrfach
// vergeben sein können. Der Identifier (z. B. Marktnummer) macht die Kachel
// eindeutig zuordenbar.
export function kachelLabel(name, id) {
  if (!id) return name ?? '';
  if (!name) return id;
  return `${name} (${id})`;
}

// Badges einer Plan-Kachel: Händlergruppe (z. B. Emil Frey) und Multibrand-
// Kennzeichnung. Details (volle Markenliste) stehen im title-Tooltip und im
// Briefing — die Kachel selbst bleibt kompakt.
export function kachelBadges(merkmal = {}) {
  const teile = [];
  if (merkmal.gruppe) {
    teile.push(`<span class="kachel-badge" title="Händlergruppe: ${merkmal.gruppe}">${merkmal.gruppe}</span>`);
  }
  if (merkmal.multibrand) {
    const marken = (merkmal.marken ?? []).join(', ');
    teile.push(`<span class="kachel-badge kachel-badge-multibrand" title="Multibrand-Betrieb: ${marken}">MM</span>`);
  }
  return teile.join('');
}
