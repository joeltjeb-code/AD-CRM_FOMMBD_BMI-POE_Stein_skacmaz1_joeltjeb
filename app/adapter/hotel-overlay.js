// Lokales Geo-Overlay für die Hotelbasis (T28 P4): daten/hotels-geo.json
// (gitignored, von tools/positioniere_hotels_geo.py erzeugt) ordnet jedes
// Hotel der echten Geografie zu — echtes OBG (nächster Händler) + projizierte
// Canvas-Position + geoKey/geoPos für den Geo-Routing-Adapter. Ohne Overlay
// (Repo-Klon) bleibt die geladene Hotelliste unverändert (Demo-Welt).
export function mergeHotelOverlay(hotels, overlay) {
  if (!overlay?.proHotel) return hotels;
  return hotels.map((h) => {
    const geo = overlay.proHotel[h.id];
    return geo
      ? { ...h, obg: geo.obg, pos: geo.pos, geoKey: geo.geoKey, geoPos: geo.geoPos }
      : h;
  });
}
