// T36 — Straßengeometrie für die Tagesrouten der Leaflet-Karte.
// Eine OSRM-Route je Tagesweg enthält alle Waypoints in der geplanten
// Reihenfolge und liefert die schnellste Geometrie auf dem Straßennetz.
// Der Cache bleibt nur im Arbeitsspeicher; echte Geo-Daten werden nicht
// im Repository abgelegt.

const STANDARD_BASIS_URL = 'https://router.project-osrm.org';

function gueltigeKoordinate(p) {
  return Number.isFinite(p?.lat) && Number.isFinite(p?.lon);
}

function wegSchluessel(weg) {
  if (!Array.isArray(weg) || weg.length < 2 || !weg.every(gueltigeKoordinate)) return null;
  return weg.map((p) => `${p.lon},${p.lat}`).join(';');
}

export function parseOsrmRoute(daten) {
  if (daten?.code !== 'Ok') return null;
  const coordinates = daten.routes?.[0]?.geometry?.coordinates;
  if (!Array.isArray(coordinates)) return null;
  const geometrie = coordinates
    .filter((c) => Array.isArray(c) && Number.isFinite(c[0]) && Number.isFinite(c[1]))
    .map(([lon, lat]) => [lat, lon]);
  return geometrie.length >= 2 ? geometrie : null;
}

export function erstelleRoutenGeometrieLoader(opts = {}) {
  const fetchImpl = Object.prototype.hasOwnProperty.call(opts, 'fetchImpl')
    ? opts.fetchImpl
    : globalThis.fetch;
  const cache = opts.cache ?? new Map();
  const basisUrl = opts.basisUrl ?? STANDARD_BASIS_URL;

  async function ladeGeometrie(weg) {
    const schluessel = wegSchluessel(weg);
    if (!schluessel || !fetchImpl) return null;
    if (cache.has(schluessel)) return cache.get(schluessel);

    const anfrage = (async () => {
      try {
        const url = `${basisUrl}/route/v1/driving/${schluessel}?overview=full&geometries=geojson&steps=false`;
        const antwort = await fetchImpl(url);
        if (!antwort?.ok) return null;
        return parseOsrmRoute(await antwort.json());
      } catch {
        return null;
      }
    })();
    cache.set(schluessel, anfrage);
    const geometrie = await anfrage;
    cache.set(schluessel, geometrie);
    return geometrie;
  }

  return async function ladeRoutenGeometrien(routen) {
    return Promise.all((routen ?? []).map(async (route) => {
      const geometrie = await ladeGeometrie(route.weg);
      return { ...route, geometrie, fallback: !geometrie };
    }));
  };
}
