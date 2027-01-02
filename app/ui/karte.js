import { hotelsFuerObg } from '../planung/planer.js';
import { hndNummer, kalenderwoche } from './format.js';

// T28 P5 — echte Karte (Leaflet + OSM-Kacheln) im Plan-Tab.
// Zwei Ebenen: `baueKartenDaten` (rein, testbar in Node) und `rendereKarte`
// (Leaflet-Wrapper, Browser; L per globalThis oder Injektion für Tests).

// Pure Datenaufbereitung. Liefert null, wenn keine echten Koordinaten
// vorliegen (Repo-Klon ohne gitignored Geo-Dateien = Demo-Welt ohne Karte).
export function baueKartenDaten({ haendler, hotels, heimat, plan, obg }) {
  if (!heimat?.geoPos) return null;
  const hotelsObg = hotelsFuerObg(hotels ?? [], obg).filter((h) => h.geoPos);
  const haendlerObg = (haendler ?? []).filter((h) => h.obg === obg || !h.obg);
  const mitGeo = haendlerObg.filter((h) => h.geoPos);
  if (!mitGeo.length && !hotelsObg.length) return null;

  // Wo liegt welcher Händler im Plan?
  const imPlan = {};
  for (const [wi, woche] of (plan?.wochen ?? []).entries()) {
    for (const [ti, tag] of (woche.tage ?? []).entries()) {
      (tag.termine ?? []).forEach((t, slot) => {
        (imPlan[t.haendlerId] ??= []).push({ woche: wi, tag: ti, datum: tag.datum, slot });
      });
    }
  }

  const punkte = [
    { typ: 'heimat', id: 'heimat', name: heimat.name || 'Heimat', lat: heimat.geoPos.lat, lon: heimat.geoPos.lon },
    ...mitGeo.map((h) => ({
      typ: 'haendler', id: h.id, name: h.name || h.shortName, code: hndNummer(h.id),
      adresse: h.adresse ?? '', gruppe: h.haendlergruppe ?? '',
      lat: h.geoPos.lat, lon: h.geoPos.lon, imPlan: imPlan[h.id] ?? [],
    })),
    ...hotelsObg.map((h) => ({
      typ: 'hotel', id: h.id, name: h.name, lat: h.geoPos.lat, lon: h.geoPos.lon,
    })),
  ];

  // Tagesrouten als Polylinien in WGS84: Start (Heimat oder Hotel der
  // Vorabend-ÜN) -> Termine in Reihenfolge -> Ende (Hotel oder Heimat).
  const hotelsByName = new Map(hotelsObg.map((h) => [h.name, h]));
  const routen = [];
  for (const [wi, woche] of (plan?.wochen ?? []).entries()) {
    let startGeo = heimat.geoPos;
    for (const [ti, tag] of (woche.tage ?? []).entries()) {
      if (tag.leer || !tag.termine?.length) continue;
      const weg = [{ lat: startGeo.lat, lon: startGeo.lon }];
      for (const t of tag.termine) {
        const h = mitGeo.find((x) => x.id === t.haendlerId);
        if (h) weg.push({ lat: h.geoPos.lat, lon: h.geoPos.lon, haendlerId: h.id });
      }
      const ue = tag.uebernachtung ?? { art: 'heim' };
      const zielGeo = ue.art === 'hotel' ? (hotelsByName.get(ue.hotelName)?.geoPos ?? null) : heimat.geoPos;
      if (zielGeo) weg.push({ lat: zielGeo.lat, lon: zielGeo.lon, ende: ue.art });
      routen.push({ woche: wi, tag: ti, name: tag.tag, datum: tag.datum, weg });
      startGeo = zielGeo ?? startGeo; // nächster Tag startet am ÜN-Ort
    }
  }
  const wochen = (plan?.wochen ?? []).map((w, wi) => ({
    wi, montag: w.montag, kw: w.montag ? kalenderwoche(w.montag) : null,
  }));
  return { punkte, routen, wochen };
}

const WOCHEN_FARBEN = ['#066FEF', '#1a7f37', '#b25000', '#7a3fa0'];

// Leaflet-Wrapper. `L` default globalThis.L (index.html lädt vendor/leaflet.js).
// `aktiveWoche` (0-basiert): nur deren Tagesrouten werden gezeichnet — alle
// 16 Linien auf einmal sind unleserlich; `onWoche` rendert den Umschalter.
export function rendereKarte(container, daten, { onWaehl, aktiveWoche = 0, onWoche, L = globalThis.L } = {}) {
  if (!daten) {
    container.innerHTML = '<p class="hilfe">Echte Karte nur mit lokaler Geo-Datenbasis (gitignored) verfügbar — im Demo-Modus läuft die Canvas-Planung.</p>';
    return;
  }
  if (!L) {
    container.innerHTML = '<p class="hilfe">Leaflet nicht geladen (app/vendor/leaflet).</p>';
    return;
  }
  if (!container.querySelector('.karten-canvas')) {
    container.innerHTML = `${onWoche ? '<div class="karten-woche"></div>' : ''}<div class="karten-canvas" style="height:26rem"></div>`;
  }
  if (onWoche) {
    const wahl = container.querySelector('.karten-woche');
    const wochen = daten.wochen?.length ? daten.wochen : [];
    wahl.innerHTML = wochen.map((w) =>
      `<button type="button" class="kw-wahl${w.wi === aktiveWoche ? ' aktiv' : ''}" data-woche="${w.wi}" style="--kw-farbe:${WOCHEN_FARBEN[w.wi % WOCHEN_FARBEN.length]}" title="Woche ab ${w.montag ?? ''}">${w.kw ? `KW ${String(w.kw).padStart(2, '0')}` : `Woche ${w.wi + 1}`}</button>`).join('');
    wahl.querySelectorAll('button[data-woche]').forEach((b) => {
      b.addEventListener('click', () => onWoche(Number(b.dataset.woche)));
    });
  }
  const canvas = container.querySelector('.karten-canvas');
  if (!container._leafletMap) {
    container._leafletMap = L.map(canvas).setView([daten.punkte[0].lat, daten.punkte[0].lon], 7);
    // Wikimedia Maps (osm-intl): keyfrei, eigene Infrastruktur/Tile-Policy —
    // tile.openstreetmap.org (403) und basemaps.cartocdn.com (API-Key-Pflicht)
    // lieferten im Codespace-Browser keine Kacheln. Daten © OSM (ODbL).
    L.tileLayer('https://maps.wikimedia.org/osm-intl/{z}/{x}/{y}.png', {
      maxZoom: 19,
      attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-Mitwirkende &copy; <a href="https://wikimediafoundation.org/wiki/Policy:Maps_Terms_of_Use">Wikimedia-Karten</a>',
    }).addTo(container._leafletMap);
    container._leafletLayer = L.layerGroup().addTo(container._leafletMap);
  }
  const map = container._leafletMap;
  const layer = container._leafletLayer;
  layer.clearLayers();

  const bounds = L.latLngBounds([]);
  for (const p of daten.punkte) {
    bounds.extend([p.lat, p.lon]);
    const farbe = p.typ === 'heimat' ? '#0F0F0F' : p.typ === 'hotel' ? '#1a7f37' : (p.imPlan?.length ? '#00095B' : '#9a9a9a');
    const tooltip = p.typ === 'haendler'
      ? `${p.name} (${p.code})${p.gruppe ? ` · ${p.gruppe}` : ''}${p.adresse ? `<br>${p.adresse}` : ''}${p.imPlan?.length ? `<br>${p.imPlan.length}× im Plan` : ''}`
      : p.name;
    const marker = L.circleMarker([p.lat, p.lon], {
      radius: p.typ === 'heimat' ? 8 : 6, color: farbe, fillColor: farbe, fillOpacity: 0.85, weight: 2,
    }).bindTooltip(tooltip, { direction: 'top' });
    if (p.typ === 'haendler') marker.on('click', () => onWaehl?.(p.id));
    marker.addTo(layer);
  }
  for (const r of daten.routen.filter((x) => x.woche === aktiveWoche)) {
    const luftlinie = r.weg.map((w) => [w.lat, w.lon]);
    const linien = r.geometrie?.length ? r.geometrie : luftlinie;
    const fallback = r.fallback ? ' · Luftlinien-Fallback' : '';
    L.polyline(linien, { color: WOCHEN_FARBEN[r.woche % WOCHEN_FARBEN.length], weight: 3, opacity: 0.75 })
      .bindTooltip(`${r.name} ${r.datum ?? ''}${fallback}`, { sticky: true })
      .addTo(layer);
  }
  if (bounds.isValid()) map.fitBounds(bounds, { padding: [24, 24] });
}
