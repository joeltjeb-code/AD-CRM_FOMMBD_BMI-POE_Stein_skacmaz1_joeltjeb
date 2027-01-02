import { erstelleDemoRouting } from './adapter/routing-adapter.js';
import { ladeRoutingMatrix, erstelleGeoRouting } from './adapter/geo-routing-adapter.js';
import { mergeHotelOverlay } from './adapter/hotel-overlay.js';
import { erstelleSpeicher } from './adapter/speicher-adapter.js';
import { planeWochen, frischauf, hotelsFuerObg } from './planung/planer.js';
import { istPlanGueltig } from './planung/validierung.js';
import { verschiebeTermin } from './planung/verschieben.js';
import { absageTermin } from './planung/absagen.js';
import { filtereNachObg } from './planung/auswahl.js';
import { parseBefehl, wendeAn } from './planung/befehle.js';
import { renderePlanraster } from './ui/woche.js';
import { baueKartenDaten, rendereKarte } from './ui/karte.js';
import { rendereEinstellungen, rendereAbwesenheiten, posAusPlz, setzePlzZentren, setzeGeoKontext, heimatAusEingabe } from './ui/einstellungen.js';
import { rendereImport } from './ui/import-view.js';
import { baueBriefing } from './briefing/checkliste.js';
import { baueSchnellblatt } from './briefing/schnellblatt.js';
import { erstelleBericht, aufgabenAlsMassnahmen } from './bericht/vorlage.js';
import { erstelleEntwurf } from './bericht/entwurf.js';
import { vorschlaege, registriereVersand } from './infodist/selektion.js';
import { ladeAkte, fuegePersoenlicheNotizHinzu, uebernimmAufgabe, speichereAkte, fuegeBerichtHinzu } from './wissensbasis/akte.js';
import { rendereBriefing } from './ui/briefing-view.js';
import { rendereReportingVergleich } from './ui/reporting-view.js';
import { rendereBerichtFormular } from './ui/bericht-view.js';
import { rendereInfoVorschlaege } from './ui/infodist-view.js';
import { hndNummer } from './ui/format.js';
import { ladeMails } from './adapter/mail-adapter.js';
import { ladeKpiWerte } from './adapter/scorecard-adapter.js';
import { erstelleRoutenGeometrieLoader } from './adapter/route-geometry-adapter.js';
import { erstelleOAuthBrowserAdapter } from './adapter/oauth-browser-adapter.js';
import { rendereAdmin } from './ui/admin-view.js';
import { ladeTageswerte } from './adapter/daily-adapter.js';
import { baueDailyDaten, rendereDaily, waehleDailyTag } from './ui/daily-view.js';

const ladeRoutenGeometrien = erstelleRoutenGeometrieLoader();

const speicher = erstelleSpeicher();
const oauth = erstelleOAuthBrowserAdapter();

function wechsleTab(tabId) {
  for (const tab of document.querySelectorAll('[role=tab]')) {
    tab.setAttribute('aria-selected', String(tab.id === `tab-${tabId}`));
  }
  document.querySelectorAll('[role=tabpanel]').forEach((panel) => {
    panel.classList.toggle('versteckt', panel.id !== `${tabId}Tab`);
  });
  // „Stammdaten" ist kein Tab, sondern ein Dropdown — seine Überschrift
  // bekommt trotzdem die aktive Markierung, wenn die Seite offen ist.
  document.getElementById('navStammdaten')
    ?.classList.toggle('stammdaten-aktiv', tabId === 'stammdaten');
}

// Reset-Bestätigung (Modal mittig): von überall offen/zu setzen
function oeffneResetDialog() { document.getElementById('resetDialog')?.removeAttribute('hidden'); }
function schliesseResetDialog() { document.getElementById('resetDialog')?.setAttribute('hidden', ''); }

// Reset auf die Rohdaten-Basis: eigene importierte Liste verwerfen und die
// Seite neu laden — die App startet dann wieder auf dem geladenen Bestand
// aus dem Repo (bzw. auf den Demo-Daten, wenn keine Basis vorliegt).
function zuruecksetzenAufBasis() {
  speicher.entferne('importierteHaendler');
  globalThis.location?.reload?.();
}

let haendler = [];
let hotels = [];
let wissensbasis = { akten: [], gesendetInfos: [] };
let bausteine = { kampagnen: [] };
let scorecard = { haendler: [] };
let themenAnhaenge = { anhaengeKatalog: [] };
let gewaehlt = null;
const STANDARD_SETTINGS = {
  obg: 'D01',
  heimat: { name: 'Heimatbüro', plz: '', pos: posAusPlz('93047', 'D01') },
  altStartorte: [], // obsolet seit OBG/Heimat-Eingabe; bleibt als Feld für Kompatibilität
  bev: false,
  praferenzen: { lieblingshotelIds: [], maxFahrtErsterTerminMin: 60 },
};
let settings = speicher.lade('einstellungen', null);
const ALTE_HEIMAT_POS = { x: -8, y: 10 }; // Demo-Welt vor der Fahrzeit-Skalierung
settings = {
  ...STANDARD_SETTINGS,
  ...(settings ?? {}),
  heimat: { ...STANDARD_SETTINGS.heimat, ...(settings?.heimat ?? {}) },
  praferenzen: { ...STANDARD_SETTINGS.praferenzen, ...(settings?.praferenzen ?? {}) },
  abwesenheiten: { wochen: {}, tage: {}, gruende: {}, ...(settings?.abwesenheiten ?? {}) },
};
// Migration: Heimat-Pos aus der alten Demo-Welt auf die neue Skalierung heben
if (settings.heimat.pos?.x === ALTE_HEIMAT_POS.x && settings.heimat.pos?.y === ALTE_HEIMAT_POS.y) {
  settings.heimat.pos = STANDARD_SETTINGS.heimat.pos;
}
let plan = null;

function nextMondayIso() {
  const d = new Date();
  const delta = ((8 - d.getUTCDay()) % 7) || 7; // nächster Montag
  return new Date(d.getTime() + delta * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

// Anzeigename: Short Name (Location) vorziehen, sonst Legal Entity
function anzeigeName(stamm) {
  return stamm?.shortName || stamm?.name || '';
}

// Routing-Auswahl (T28 P4): liegt eine OSRM-Matrix für das Gebiet im lokalen
// Cache (daten/routing-cache/DXX.json, gitignored), rechnet der Plan mit echten
// Fahrzeiten; ohne Matrix (Repo-Klon) läuft die Demo-Welt unverändert weiter.
const matrixCache = new Map();
async function ladeMatrix(obg) {
  if (!matrixCache.has(obg)) {
    matrixCache.set(obg, await ladeRoutingMatrix(obg));
  }
  return matrixCache.get(obg);
}
function routingFuer() {
  const bev = { bevAufschlagMin: settings.bev ? 10 : 0 };
  const matrix = matrixCache.get(settings.obg);
  return matrix ? erstelleGeoRouting(matrix, bev) : erstelleDemoRouting(bev);
}

// Merkmale je Händler für die Kachel-Badges (Gruppe, Multibrand)
function haendlerMerkmal() {
  return Object.fromEntries(haendler.map((h) => [h.id, {
    gruppe: h.haendlergruppe ?? '',
    multibrand: (h.andereMarken ?? []).length > 0,
    marken: h.andereMarken ?? [],
  }]));
}

function kontext() {
  const dealersById = Object.fromEntries(haendler.map((h) => [h.id, h]));
  return {
    dealersById,
    settings,
    routing: routingFuer(),
    // nur Hotels des Planungsgebiets — sonst kann die ÜN-Entscheidung ein
    // Hotel in einem fremden OBG-Block wählen
    hotels: hotelsFuerObg(hotels, settings.obg),
  };
}

function neuPlanen() {
  plan = planeWochen({
    haendler: filtereNachObg(haendler, settings.obg),
    hotels, settings,
    routing: kontext().routing,
    startMontag: nextMondayIso(),
    anzahlWochen: 4,
  });
  speicher.speichere('plan', plan);
  zeichnen();
  zeigeAbwesenheiten();
}

function zeichnen(meldungEl, meldung) {
  if (meldungEl && meldung) meldungEl.textContent = meldung;
  const heute = new Date().toISOString().slice(0, 10);
  const verlauf = Object.fromEntries(haendler.map((h) =>
    [h.id, h.besuchVerlauf?.at(-1) ?? wissensbasis.akten.find((a) => a.haendlerId === h.id)?.besuchHistorie?.at(-1)?.datum ?? null]));
  renderePlanraster(document.getElementById('plan'), plan, {
    onWaehl: zeigeBriefing,
    haendlerVerlauf: verlauf,
    haendlerNamen: Object.fromEntries(haendler.map((h) => [h.id, anzeigeName(h)])),
    haendlerMerkmal: haendlerMerkmal(),
    heute,
    abwesenheiten: settings.abwesenheiten,
    onMove: (haendlerId, w, t) => {
      // T34: Logik testbar in verschiebeTermin — Guards für Fehlerfälle,
      // frischer Ziel-Startort, beste Einsattposition, dann frischauf.
      const { plan: p2, meldung } = verschiebeTermin(plan, haendlerId, w, t, kontext());
      plan = p2;
      speicher.speichere('plan', plan);
      zeichnen();
      const meldungEl = document.getElementById('befehlMeldung');
      if (meldungEl) meldungEl.textContent = meldung;
    },
    onAbsage: (haendlerId, w, t, slot) => {
      const { plan: p2, meldung } = absageTermin(plan, haendlerId, kontext(), { woche: w, tag: t, slot });
      plan = p2;
      speicher.speichere('plan', plan);
      zeichnen();
      const meldungEl = document.getElementById('befehlMeldung');
      if (meldungEl) meldungEl.textContent = meldung;
    },
    onBefehl: (text, meldungEl) => {
      const { plan: p2, meldung } = wendeAn(plan, parseBefehl(text), kontext());
      plan = p2;
      speicher.speichere('plan', plan);
      zeichnen(meldungEl, meldung);
    },
  });
  aktualisiereKarte();
}

// T28 P5 — echte Karte im Plan-Tab: nur mit lokaler Geo-Datenbasis (gitignored
// Geo-Dateien); in der Demo-Welt (Repo-Klon) erscheint nur der Hinweis.
// aktiveKartenWoche: nur diese Woche wird als Route gezeichnet (alle 16 Linien
// auf einmal sind unleserlich); default = Woche des heutigen Datums.
let aktiveKartenWoche = null; // null = Default (Woche des heutigen Datums) erstmalig setzen
let karteRenderId = 0;

async function aktualisiereKarte() {
  const renderId = ++karteRenderId;
  const ziel = document.getElementById('karte');
  if (!ziel || !plan) return;
  if (aktiveKartenWoche == null) {
    // Default nur einmalig — sonst überschreibt jeder Neu-Render die Nutzerwahl
    const heute = new Date().toISOString().slice(0, 10);
    const ix = plan.wochen.findIndex((w) => (w.tage?.[0]?.datum ?? '') >= heute);
    aktiveKartenWoche = ix === -1 ? plan.wochen.length - 1 : ix;
  }
  const daten = baueKartenDaten({
    haendler: filtereNachObg(haendler, settings.obg),
    hotels, heimat: settings.heimat, plan, obg: settings.obg,
  });
  const optionen = {
    onWaehl: zeigeBriefing,
    aktiveWoche: aktiveKartenWoche,
    onWoche: (wi) => { aktiveKartenWoche = wi; aktualisiereKarte(); },
  };
  // Erst den bisherigen Fallback anzeigen, dann die Straßengeometrie nachladen.
  rendereKarte(ziel, daten, optionen);
  if (!daten) return;
  const aktiveRouten = daten.routen.filter((r) => r.woche === aktiveKartenWoche);
  try {
    const mitGeometrie = await ladeRoutenGeometrien(aktiveRouten);
    if (renderId !== karteRenderId) return;
    const nachTag = new Map(mitGeometrie.map((r) => [`${r.woche}:${r.tag}`, r]));
    rendereKarte(ziel, {
      ...daten,
      routen: daten.routen.map((r) => nachTag.get(`${r.woche}:${r.tag}`) ?? r),
    }, optionen);
  } catch {
    // Der Loader fängt Netzfehler bereits; der sichtbare Fallback bleibt bestehen.
  }
}

function zeigeBriefing(haendlerId) {
  const stamm = haendler.find((h) => h.id === haendlerId);
  if (!stamm) return;
  gewaehlt = haendlerId;
  let akte = ladeAkte(wissensbasis, haendlerId);
  if (!akte) {
    akte = {
      haendlerId, stammdaten: { name: stamm.name },
      persoenlicheNotizen: [], besuchHistorie: [], offeneMassnahmen: [],
      prioThemen: stamm.prio ? ['wkr'] : [], folgeterminKadenzWochen: 6,
    };
    wissensbasis = speichereAkte(wissensbasis, akte);
    speicher.speichere('wissensbasis', wissensbasis);
  }
  const kpi = ladeKpiWerte(scorecard, haendlerId);
  const chip = document.getElementById('navHaendler');
  chip.textContent = `${anzeigeName(stamm)} (${hndNummer(stamm.id)})`;
  chip.hidden = false;
  // Berichts-Formular hält die Händlernummer der Auswahl aktuell
  const kurzFeld = document.querySelector('#feld-haendler');
  if (kurzFeld) kurzFeld.value = hndNummer(stamm.id);
  document.getElementById('briefingEingang').classList.add('versteckt');
  wechsleTab('briefing');
  rendereBriefing(document.getElementById('briefing'),
    baueBriefing({ haendlerStamm: { ...stamm, gf1: akte.stammdaten.anrede }, akte, kpi, heute: new Date().toISOString().slice(0, 10) }),
    baueSchnellblatt(kpi));
  rendereReportingVergleich(document.getElementById('reportingVergleich'), akte);
}

async function zeigeDaily() {
  const ziel = document.getElementById('daily');
  if (!ziel || !plan) return;
  const datum = new Date().toISOString().slice(0, 10);
  const tag = waehleDailyTag(plan, datum);
  const werteDatum = tag?.datum ?? datum;
  try {
    const tageswerte = await ladeTageswerte(haendler, werteDatum, { wissensbasis });
    const daten = baueDailyDaten({ plan, haendler, tageswerte, datum });
    rendereDaily(ziel, daten, { onWaehl: zeigeBriefing });
  } catch {
    ziel.textContent = 'Daily Briefing konnte nicht geladen werden.';
  }
}

function berichtFreigeben(formwerte) {
  const komma = (s) => (s ?? '').split(',').map((x) => x.trim()).filter(Boolean);
  const aufgaben = (formwerte.aufgaben ?? '').split('\n').map((zeile) => {
    const [titel, verantwortlich, frist] = zeile.split('|').map((s) => s.trim());
    return { titel, verantwortlich: verantwortlich ?? '', frist: frist || null };
  }).filter((a) => a.titel);
  const eingabe = {
    haendlerId: formwerte.haendlerId, datum: formwerte.datum,
    teilnehmer: komma(formwerte.teilnehmer),
    themen: komma(formwerte.themen),
    vereinbarungen: komma(formwerte.vereinbarungen),
    aufgaben, offenePunkte: komma(formwerte.offenePunkte),
    folgetermin: formwerte.folgetermin,
    stichpunkte: formwerte.stichpunkte,
  };
  const ergebnis = document.getElementById('berichtErgebnis');
  const r = erstelleBericht(eingabe);
  if (!r.ok) {
    ergebnis.textContent = `Unvollständig: ${r.fehlend.join(', ')}`;
    return;
  }
  let akte = ladeAkte(wissensbasis, eingabe.haendlerId);
  if (!akte) {
    akte = { haendlerId: eingabe.haendlerId, stammdaten: {}, persoenlicheNotizen: [],
      besuchHistorie: [], offeneMassnahmen: [], prioThemen: [], folgeterminKadenzWochen: 6 };
  }
  akte = fuegeBerichtHinzu(akte, { ...r.bericht, stichpunkte: eingabe.stichpunkte }, {
    terminId: `b-${eingabe.datum}-${akte.besuchHistorie.length + 1}`,
    kpi: ladeKpiWerte(scorecard, eingabe.haendlerId),
  });
  for (const m of aufgabenAlsMassnahmen(r.bericht)) akte = uebernimmAufgabe(akte, m);
  wissensbasis = speichereAkte(wissensbasis, akte);
  speicher.speichere('wissensbasis', wissensbasis);
  const e = formwerte.kampagne
    ? erstelleEntwurf(r.bericht, bausteine, formwerte.kampagne,
        { themenAnhaengeKatalog: themenAnhaenge.anhaengeKatalog }) : null;
  const themenListen = [r.bericht.folgetermin ? `Folgetermin: ${r.bericht.folgetermin} (Einladung separat)` : null]
    .filter(Boolean);
  ergebnis.innerHTML = '<p>Bericht übernommen.</p>' + (e?.ok ? `
    ${themenListen.map((x) => `<p>${x}</p>`).join('')}
    <h3>E-Mail-Entwurf (${e.entwurf.anhaenge.map((a) => a.name).join(', ')})</h3>
    <p><b>${e.entwurf.betreff}</b></p>
    <pre>${e.entwurf.text}</pre>
    ${e.entwurf.links.map((l) => `<a href="${l}">Training</a>`).join(' · ')}
    <p><i>${e.zusammenfassung.join(' · ')}</i></p>` : '');
  zeichnen();
}

function zeigeInfoVerteilung() {
  const id = gewaehlt ?? wissensbasis.akten[0]?.haendlerId;
  // Händler ohne Akte (z. B. frisch aus der Planung gewählt) bekommen eine
  // Ad-hoc-Akte aus den Stamm- und Planungsdaten — so zeigt der Tab immer die
  // passenden Vorschläge statt der „Händler wählen"-Meldung.
  const stamm = id && haendler.find((h) => h.id === id);
  const akte = (id && ladeAkte(wissensbasis, id)) ?? (stamm ? {
    haendlerId: stamm.id, stammdaten: { name: stamm.name },
    persoenlicheNotizen: [], besuchHistorie: [], offeneMassnahmen: [],
    prioThemen: stamm.prio ? ['wkr'] : [], folgeterminKadenzWochen: 6,
  } : null);
  if (!akte) return;
  document.getElementById('infosEingang').classList.add('versteckt');
  wechsleTab('infos');
  const v = vorschlaege({ mails: ladeMails(postfach), akte, gesendetInfos: wissensbasis.gesendetInfos });
  rendereInfoVorschlaege(document.getElementById('infodist'), v, (mailId) => {
    wissensbasis = registriereVersand(wissensbasis, akte.haendlerId, mailId, new Date().toISOString().slice(0, 10));
    speicher.speichere('wissensbasis', wissensbasis);
    zeigeInfoVerteilung();
  });
}

let postfach = { mails: [] };

function zeigeAbwesenheiten() {
  rendereAbwesenheiten(document.getElementById('abwesenheiten'), plan, settings.abwesenheiten, {
    onAendern: (abw) => {
      settings = { ...settings, abwesenheiten: abw };
      speicher.speichere('einstellungen', settings);
      neuPlanen();
    },
  });
}

// Lädt eine JSON-Datei mit Retry — ein kurzer Hänger des internen Servers
// (oder eine Datei, die genau während eines Regenerierens gelesen wird)
// wirft sonst einen stummen Abbruch beim Start.
async function ladeDatenMitRetry(url, versuche = 3) {
  let letzterFehler = null;
  for (let i = 0; i < versuche; i++) {
    try {
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status} für ${url}`);
      return await r.json();
    } catch (e) {
      letzterFehler = e;
      await new Promise((res) => setTimeout(res, 250 * (i + 1)));
    }
  }
  throw letzterFehler;
}

// Optionale Datei (lokale Geo-Ergänzungen): einmal versuchen, null bei Fehlen —
// kein Retry, ein 404 ist hier der Normalfall (Repo-Klon ohne echte Daten).
async function ladeOptional(url) {
  try {
    const r = await fetch(url);
    return r.ok ? await r.json() : null;
  } catch {
    return null;
  }
}

function zeigeStartfehler(fehler) {
  const ziel = document.getElementById('plan');
  if (!ziel) return;
  ziel.innerHTML = `
    <section class="fehlerhinweis" style="border:2px solid #c0272d; padding:16px; margin-top:16px; border-radius:4px;">
      <h2 style="margin-top:0">Die Daten konnten nicht geladen werden</h2>
      <p>Ursache: <code>${(fehler?.message ?? fehler).toString().replace(/[<>&]/g, '')}</code></p>
      <p>Bitte die Seite neu laden (F5). Läuft der interne Server nicht mehr, im Terminal
      <code>python3 -m http.server 8000</code> starten und dann neu laden.</p>
      <p><button id="startfehlerNeuLaden" type="button">Seite neu laden</button></p>
    </section>`;
  document.getElementById('startfehlerNeuLaden')?.addEventListener('click', () => window.location.reload());
}

function bindeStatischeListener() {
  for (const tab of document.querySelectorAll('[role=tab]')) {
    tab.addEventListener('click', () => {
      const tabId = tab.id.replace('tab-', '');
      wechsleTab(tabId);
      // Infos laden den aktuellen Vorschlag-Stand beim Betreten (nach Auswahl)
      if (tabId === 'infos') zeigeInfoVerteilung();
      if (tabId === 'daily') void zeigeDaily();
    });
  }
  // „Stammdaten"-Dropdown links neben Plan: Hover öffnet per CSS, Klick
  // toggelt (für Touch), Klick außerhalb schließt. Die Menüpunkte steuern
  // den Import-Kasten im Plan-Tab.
  const stammdaten = document.getElementById('navStammdaten');
  const stammdatenKnopf = document.getElementById('stammdatenKnopf');
  function schliesseStammdaten() {
    stammdaten?.classList.remove('open');
    stammdatenKnopf?.setAttribute('aria-expanded', 'false');
  }
  stammdatenKnopf?.addEventListener('click', (ereignis) => {
    ereignis.stopPropagation();
    const offen = stammdaten.classList.toggle('open');
    stammdatenKnopf.setAttribute('aria-expanded', String(offen));
  });
  document.addEventListener('click', (ereignis) => {
    if (stammdaten && !stammdaten.contains(ereignis.target)) schliesseStammdaten();
  });
  document.getElementById('stammdatenImport')?.addEventListener('click', () => {
    schliesseStammdaten();
    // Eigene Seite „Stammdaten – Manueller Import" (ersetzt den Kasten im Plan-Tab)
    wechsleTab('stammdaten');
  });
  document.getElementById('stammdatenReset')?.addEventListener('click', () => {
    schliesseStammdaten();
    oeffneResetDialog();
  });
  // Lösch-Bestätigung: Modal mittig, Abbrechen schließt, „Final Löschen" führt
  // das Reset (Händlerbasis auf den Rohdatensatz im Repo) wirklich aus.
  document.getElementById('resetAbbrechen')?.addEventListener('click', schliesseResetDialog);
  document.getElementById('resetFinal')?.addEventListener('click', () => {
    schliesseResetDialog();
    zuruecksetzenAufBasis();
  });
  document.getElementById('resetDialog')?.addEventListener('click', (ereignis) => {
    // Klick auf die abgedunkelte Fläche (außerhalb des Fensters) = Abbrechen
    if (ereignis.target.id === 'resetDialog') schliesseResetDialog();
  });
  document.getElementById('neuPlanen').addEventListener('click', () => {
    if (!haendler.length) return; // Daten noch nicht (bzw. fehlerhaft) geladen
    neuPlanen();
  });
  document.getElementById('exportJson').addEventListener('click', () => {
    if (!plan) return;
    const blob = new Blob([speicher.exportJson(plan)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `routenplan-${new Date().toISOString().slice(0, 10)}.json`;
    a.click();
  });
}

const OAUTH_CONFIG_KEY = 't29.oauth.config';
let adminMeldung = '';

async function ladeOAuthConfig() {
  try {
    const roh = globalThis.sessionStorage?.getItem(OAUTH_CONFIG_KEY);
    if (roh) {
      const gespeicherteConfig = JSON.parse(roh);
      const aktuell = globalThis.ASSISTENT_KONFIG ?? {};
      globalThis.ASSISTENT_KONFIG = {
        ...aktuell,
        microsoft: { ...aktuell.microsoft, ...gespeicherteConfig.microsoft },
        gcp: { ...aktuell.gcp, ...gespeicherteConfig.gcp },
      };
    }
  } catch {
    // Ungültige lokale Konfiguration wird ignoriert; Runtime-Werte bleiben aktiv.
  }
  try {
    const fetchImpl = globalThis.fetch;
    if (!fetchImpl) return;
    const antwort = await fetchImpl('/api/oauth/google/config');
    if (!antwort.ok) return;
    const remote = await antwort.json();
    const aktuelle = globalThis.ASSISTENT_KONFIG ?? {};
    const vorhandeneWerte = Object.fromEntries(Object.entries(remote).filter(([, wert]) => wert));
    globalThis.ASSISTENT_KONFIG = {
      ...aktuelle,
      gcp: { ...aktuelle.gcp, ...vorhandeneWerte },
    };
  } catch {
    // ohne OAuth-Backend bleibt die lokale Konfiguration aktiv
  }
}

function speichereOAuthConfig(config) {
  const aktuell = globalThis.ASSISTENT_KONFIG ?? {};
  globalThis.ASSISTENT_KONFIG = {
    ...aktuell,
    microsoft: { ...aktuell.microsoft, ...config.microsoft },
    gcp: { ...aktuell.gcp, ...config.gcp },
  };
  try {
    globalThis.sessionStorage?.setItem(OAUTH_CONFIG_KEY, JSON.stringify({
      microsoft: globalThis.ASSISTENT_KONFIG.microsoft,
      gcp: globalThis.ASSISTENT_KONFIG.gcp,
    }));
  } catch {
    // Session Storage kann im Browser deaktiviert sein; Runtime-Konfig bleibt aktiv.
  }
}

function adminStatus(text) {
  adminMeldung = text;
  const element = document.getElementById('adminVerbindungsstatus');
  if (element) element.textContent = text;
}

function zeigeAdmin() {
  const container = document.getElementById('adminBereich');
  if (!container) return;
  rendereAdmin(container, {
    config: globalThis.ASSISTENT_KONFIG ?? {},
    status: { meldung: adminMeldung },
    onMicrosoft: () => { void microsoftVerbinden(); },
    onGcp: () => { void gcpVerbinden(); },
    onStammdaten: () => wechsleTab('stammdaten'),
    onReset: oeffneResetDialog,
    onConfigSpeichern: (config) => {
      speichereOAuthConfig(config);
      adminStatus('OAuth-Konfiguration lokal gespeichert.');
      zeigeAdmin();
    },
  });
}

async function microsoftVerbinden() {
  adminStatus('Microsoft-Anmeldung wird geöffnet …');
  try {
    await oauth.verbindeMicrosoft();
  } catch (fehler) {
    adminStatus(fehler?.message ?? String(fehler));
  }
}

async function gcpVerbinden() {
  adminStatus('Google-Anmeldung wird geöffnet …');
  try {
    const ergebnis = await oauth.verbindeGoogle();
    if (ergebnis?.redirect) {
      adminStatus('Google-Anmeldung wird im Browser fortgesetzt …');
      return;
    }
    adminStatus('Google verbunden.');
  } catch (fehler) {
    adminStatus(fehler?.message ?? String(fehler));
  }
}

async function initialisiereAdmin() {
  await ladeOAuthConfig();
  zeigeAdmin();
  const googleRedirect = Boolean(globalThis.sessionStorage?.getItem('t29.gcp.state'));
  try {
    const token = await oauth.behandleRedirect();
    if (token) adminStatus(googleRedirect ? 'Google verbunden.' : 'Microsoft verbunden.');
  } catch (fehler) {
    adminStatus(fehler?.message ?? String(fehler));
  }
}

async function starten() {
  // Listener VOR dem Datenladen binden — soll das Laden scheitern, bleiben
  // die Buttons trotzdem bedienbar und die Fehlermeldung sichtbar.
  bindeStatischeListener();
  void initialisiereAdmin();
  try {
    [haendler, hotels, wissensbasis, bausteine, scorecard, postfach, themenAnhaenge] = await Promise.all([
      ladeDatenMitRetry('daten/haendler-demo.json'),
      ladeDatenMitRetry('daten/hotels-demo.json'),
      ladeDatenMitRetry('daten/wissensbasis.json'),
      ladeDatenMitRetry('daten/kampagnen-bausteine.json'),
      ladeDatenMitRetry('daten/scorecard-demo.json'),
      ladeDatenMitRetry('daten/postfach-demo.json'),
      ladeDatenMitRetry('daten/themen-anhaenge.json'),
    ]);
  } catch (e) {
    zeigeStartfehler(e);
    return;
  }
  // PLZ-Mittelpunkt-Tabelle (Spec 3.3): Lookup für die Positionsbestimmung
  // aus Postleitzahlen. Fehlt sie, greift der deterministische Fallback.
  let plzZentren = null;
  // Als Grundlage (Design 3.5): die importierte Betreuungsliste, solange sie
  // im Repo liegt — fehlt sie, bleibt die Demo-Welt aktiv (sichtbar im
  // Import-Kasten vermerkt).
  let datenBasis = 'real';
  try {
    [haendler, plzZentren] = await Promise.all([
      ladeDatenMitRetry('daten/haendler.json'),
      ladeDatenMitRetry('daten/plz-zentren.json').catch(() => null),
    ]);
  } catch {
    datenBasis = 'demo';
  }
  // Hotels: echte Accor-Basis (nur Status "Open") vorziehen — fehlt sie,
  // bleibt die Demo-Hotelliste aktiv (gleicher Mechanismus wie datenBasis).
  try {
    hotels = await ladeDatenMitRetry('daten/hotels.json');
  } catch {
    // hotels-demo.json bleibt als Fallback geladen
  }
  // Echte Geografie (T28 P4): Overlay, PLZ-Zentroiden, Projektion und
  // Routing-Matrix sind lokal (gitignored) — fehlen sie (Repo-Klon), läuft
  // die Demo-Welt unverändert weiter.
  const [hotelOverlay, zentrenGeoDaten, geoProjektion] = await Promise.all([
    ladeOptional('daten/hotels-geo.json'),
    ladeOptional('daten/plz-zentren-geo.json'),
    ladeOptional('daten/geo-projektion.json'),
  ]);
  if (hotelOverlay) hotels = mergeHotelOverlay(hotels, hotelOverlay);
  if (zentrenGeoDaten && geoProjektion) {
    setzeGeoKontext({ zentrenGeo: zentrenGeoDaten.zentren, projektion: geoProjektion });
  }
  await ladeMatrix(settings.obg);
  setzePlzZentren(plzZentren);
  // Heimat-Position selbstheilend: gespeicherte Einstellungen tragen noch
  // Positionen aus der alten Welt — nach jeder Positions-Änderung wird beim
  // Start aus PLZ+OBG neu gerechnet und gespeichert (nun inkl. geoKey/geoPos
  // für den Geo-Routing-Adapter, wenn die echte Geografie lokal vorliegt).
  if (settings.heimat?.plz) {
    settings.heimat = heimatAusEingabe(
      { name: settings.heimat.name, plz: settings.heimat.plz }, settings.heimat, settings.obg);
    speicher.speichere('einstellungen', settings);
  }
  wissensbasis = speicher.lade('wissensbasis', wissensbasis);
  // Importierte Betreuungsliste (Task 19) schlägt die Demo-Daten, solange
  // eine vorhanden ist (leer = Demo zurück).
  const importiert = speicher.lade('importierteHaendler', []);
  if (Array.isArray(importiert) && importiert.length) { haendler = importiert; datenBasis = 'real'; }
  rendereImport(document.getElementById('importBereich'), {
    basis: datenBasis,
    onUebernehmen: (liste) => {
      if (!liste?.length) return;
      haendler = liste;
      speicher.speichere('importierteHaendler', liste);
      neuPlanen();
    },
    onResetFordern: oeffneResetDialog,
  });
  rendereEinstellungen(document.getElementById('einstellungen'), settings, {
    onSpeichern: async (neu) => {
      const obgGeaendert = neu.obg !== settings.obg;
      settings = neu;
      speicher.speichere('einstellungen', settings);
      // Matrix für ein neues Gebiet nachladen, bevor neu geplant wird
      if (obgGeaendert) await ladeMatrix(neu.obg);
      neuPlanen();
    },
  });
  zeigeAbwesenheiten();
  plan = speicher.lade('plan', null);
  // Gealterten Plan verwerfen: referenziert er Händler, die es im aktuellen
  // Datensatz nicht mehr gibt (Demo-Re-Generierung), lieber neu planen als
  // Geister-Termine zu rendern.
  const dealers = Object.fromEntries(haendler.map((h) => [h.id, h]));
  if (plan && !istPlanGueltig(plan, dealers)) plan = null;
  if (plan) { plan = frischauf(plan, kontext()); zeichnen(); } else neuPlanen();
  rendereBerichtFormular(document.getElementById('bericht'), berichtFreigeben, {
    wissensbasis: wissensbasis,
    // KI-Klassifikation (Task 18) kennt beide Kataloge — ohne Key greift die
    // Heuristik auf dieselben Daten zu.
    kampagnen: bausteine.kampagnen,
    anhaengeKatalog: themenAnhaenge.anhaengeKatalog,
    // Händlernummer im Bericht wählt den global selektierten Händler —
    // wir bleiben aber im Bericht (kein Tab-Wechsel wie beim Klick in den Plan).
    onWaehl: (haendlerId) => {
      const stamm = haendler.find((h) => h.id === haendlerId);
      if (!stamm) return;
      gewaehlt = haendlerId;
      const chip = document.getElementById('navHaendler');
      chip.textContent = `${anzeigeName(stamm)} (${hndNummer(stamm.id)})`;
      chip.hidden = false;
      const kurzFeld = document.querySelector('#feld-haendler');
      if (kurzFeld) kurzFeld.value = hndNummer(stamm.id);
    },
  });
  void zeigeDaily();
}

starten();
