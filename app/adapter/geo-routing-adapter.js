// Geo-Routing-Adapter (T-Geo, 29.11.): echte Fahrzeiten aus einer gecachten
// OSRM-Matrix (gebaut von tools/baue_routing_matrix.py), synchron lesbar zur
// Planungszeit — keine API-Calls im Frontend. Interface identisch zum
// Demo-Routing (fahrtKm / fahrzeitMin), damit der Planer unangetastet bleibt.

// Lädt die gecachte Matrix für ein Planungsgebiet; null, wenn keine da ist
// (Demo-Welt ohne Geo-Cache läuft weiter über das Demo-Routing).
export async function ladeRoutingMatrix(obg, opts = {}) {
  const fetchImpl = opts.fetchImpl ?? globalThis.fetch;
  if (!fetchImpl) return null;
  try {
    const r = await fetchImpl(`daten/routing-cache/${obg}.json`);
    if (!r.ok) return null;
    return await r.json();
  } catch {
    return null;
  }
}

// Punkte tragen geoKey (z. B. PLZ oder Hotel-Id) und geoPos {lat, lon}.
// Ohne Matrix oder ohne geoKey fällt der Adapter auf Haversine zurück.
export function erstelleGeoRouting(matrix, opts = {}) {
  const kmh = opts.kmh ?? 65;
  const staupufferMin = opts.staupufferMin ?? 6;
  const index = new Map((matrix?.punkte ?? []).map((p, i) => [p.key, i]));

  const haversineKm = (a, b) => {
    const R = 6371;
    const dLat = (b.lat - a.lat) * Math.PI / 180;
    const dLon = (b.lon - a.lon) * Math.PI / 180;
    const s = Math.sin(dLat / 2) ** 2
      + Math.cos(a.lat * Math.PI / 180) * Math.cos(b.lat * Math.PI / 180)
        * Math.sin(dLon / 2) ** 2;
    return 2 * R * Math.asin(Math.sqrt(s)) * 1.25; // + Straßenfaktor
  };

  const fahrzeitAusKm = (km) => Math.ceil((km / kmh) * 60) + staupufferMin;

  return {
    hatMatrix: index.size > 0,
    fahrtKm: (a, b) => {
      const i = index.get(a.geoKey);
      const j = index.get(b.geoKey);
      if (i != null && j != null) return matrix.km[i][j];
      return Math.round(haversineKm(a.geoPos, b.geoPos) * 10) / 10;
    },
    fahrzeitMin: (a, b) => {
      const i = index.get(a.geoKey);
      const j = index.get(b.geoKey);
      if (i != null && j != null) return matrix.minuten[i][j];
      return fahrzeitAusKm(haversineKm(a.geoPos, b.geoPos));
    },
  };
}
