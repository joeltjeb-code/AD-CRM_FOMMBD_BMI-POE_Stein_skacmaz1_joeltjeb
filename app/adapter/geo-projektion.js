// Projektion echter Geografie in die OBG-Canvas-Welt (T28 P4).
// Spiegel der Python-Logik — Konstanten/Formel nicht einseitig ändern:
// tools/import_betreuungsliste.py (projiziere_obg) und
// tools/positioniere_hotels_geo.py (pos_aus_transform).
export function posAusTransform(transform, lat, lon) {
  const [ux, uy] = transform.ursprung;
  const [ox, oy] = transform.offset ?? [0, 0];
  const kmX = (lon - transform.ankerLon) * 111.32 * transform.cosLat;
  const kmY = (transform.ankerLat - lat) * 110.57;
  return {
    x: Math.round((ux + transform.rand + ox + kmX * transform.scale) * 10) / 10,
    y: Math.round((uy + transform.rand + oy + kmY * transform.scale) * 10) / 10,
  };
}

// Heimat-Position aus echter PLZ: echter Zentroid (daten/plz-zentren-geo.json)
// + OBG-Projektion (daten/geo-projektion.json). null, wenn der Geo-Kontext
// fehlt (Repo-Klon = Demo-Welt) oder die PLZ unbekannt ist.
export function posAusGeoKontext(geoKontext, plz, obg) {
  const koord = geoKoordFuer(geoKontext, plz);
  if (!koord) return null;
  const gebiet = (/^D\d{1,2}/.exec(String(obg ?? '')) ?? ['D01'])[0];
  const transform = geoKontext.projektion?.proObg?.[gebiet];
  if (!transform) return null;
  return posAusTransform(transform, koord.lat, koord.lon);
}

export function geoKoordFuer(geoKontext, plz) {
  return geoKontext?.zentrenGeo?.[String(plz ?? '').trim()] ?? null;
}
