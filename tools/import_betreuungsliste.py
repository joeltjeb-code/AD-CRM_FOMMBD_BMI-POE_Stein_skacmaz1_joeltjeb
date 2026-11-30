#!/usr/bin/env python3
"""Import der Betreuungsliste (XLSX) in das Händler-Datenmodell.

Design 3.2/3.4 (docs/superpowers/specs/2026-11-17-haendlerimport-obg-design.md),
erweitert um den DID-Export (T20, 30.11.2026):
- Header-Zeile automatisch finden; Spaltenzuordnung kennt sowohl das alte
  Demo-Format (Händlernummer, Händlername, …) als auch den DID-Export
  (Mkt Dlr Code, CI | Name (Legal Entity), …)
- Zeilen ohne gültige Händlernummer (Format DEU + 5 Zeichen) verwerfen, mit
  Warnung; Zeilen ohne Status "Active" überspringen
- OBG-Filter: standardmäßig nur D01–D12 (Planungsgebiete), --alle-obg übernimmt den Rest
- Position:
  * Koordinaten vorhanden (Latitude/Longitude bzw. echte PLZ-Zentroiden aus
    daten/plz-zentren-geo.json) → geoPos {lat, lon} + geoKey (= Händler-ID);
    pos (Canvas) entsteht durch Projektion der ECHTEN relativen Geografie in
    den OBG-Block (180x150, Rand 16 — Layout identisch tools/plz_zentren.py).
    Die Projektionsparameter je OBG landen in daten/geo-projektion.json
    (SEnsible Ableitung: wird NICHT committet), damit z. B. Hotels mit dem
    identischen Maßstab neu positioniert werden können.
  * Ohne jede Geografie: deterministischer Fallback über daten/plz-zentren.json
    (Demo-Welt) + Warnung. Die Demo-PLZ-Tabelle wird NICHT mehr automatisch
    ergänzt — reale Daten fließen nicht in versionierte Dateien.
- Archiv: Kopie der Quelldatei nach daten/betreuungslisten/<stamp>_<name>,
  außer die Quelle liegt dort bereits (DID-Export wird von dort geführt und
  ist über .gitignore von Git ausgeschlossen).

Aufruf:
  python3 tools/import_betreuungsliste.py [--input XLSX] [--output daten/haendler.json]
      [--alle-obg] [--prio-liste daten/prio.json]

Ausgabeobjekt: JSON-Array, stabil sortiert nach id.

WICHTIG: daten/haendler.json enthält bei echtem Import reale Stammdaten und
ist über .gitignore von Git ausgeschlossen (App fällt ohne Datei auf
daten/haendler-demo.json zurück).
"""

import argparse
import json
import math
import re
import shutil
import sys
from datetime import datetime
from pathlib import Path

try:
    import openpyxl
except ImportError:
    sys.exit("openpyxl fehlt: pip3 install --user openpyxl")

REPO = Path(__file__).resolve().parent.parent
HND_NUMMER = re.compile(r"^DEU[0-9A-Z]{5}$")
PLANUNGS_OBG = re.compile(r"^D(0[1-9]|1[0-2])$")

# PLZ-Einordnung (Demo-Welt): Lookup in daten/plz-zentren.json (Spec 3.3, von
# tools/plz_zentren.py erzeugt/gepflegt). Nur noch Fallback, wenn eine Zeile
# gar keine Geografie mitbringt.
try:
    from plz_zentren import pos_aus_plz_funktion
except ImportError:
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    from plz_zentren import pos_aus_plz_funktion

PLZ_PATH = Path(__file__).resolve().parent.parent / "daten" / "plz-zentren.json"
PLZ_GEO_PATH = Path(__file__).resolve().parent.parent / "daten" / "plz-zentren-geo.json"
PROJEKTION_PATH = Path(__file__).resolve().parent.parent / "daten" / "geo-projektion.json"

# Block-Layout: Spiegel von tools/plz_zentren.py (obg_block_ursprung) und der
# App (posAusPlzFunktion) — 180x150 je OBG, Positionen innerhalb des Blocks.
BLOCK_BREITE, BLOCK_HOEHE, BLOCK_RAND = 180, 150, 16
KM_PRO_GRAD_BREITE = 111.32
KM_PRO_GRAD_HOEHE = 110.57


def lade_plz_zentren(pfad=PLZ_PATH):
    if Path(pfad).exists():
        return json.loads(Path(pfad).read_text(encoding="utf-8")).get("zonen", {})
    return {}


def lade_plz_zentren_geo():
    if PLZ_GEO_PATH.exists():
        daten = json.loads(PLZ_GEO_PATH.read_text(encoding="utf-8"))
        return daten.get("zentren", {})
    return {}


def pos_aus_plz(plz, obg="D01", zonen=None, warnungen=None):
    plz_norm = str(plz or "").strip()
    m = re.search(r"^D\d{1,2}", str(obg or ""))
    gebiet = m.group(0) if m else "D01"
    if plz_norm:
        eintrag = (zonen or {}).get(gebiet, {}).get(plz_norm)
        if eintrag:
            return {"x": eintrag["x"], "y": eintrag["y"]}
        if warnungen is not None:
            warnungen.append(f"PLZ {plz_norm} nicht in plz-zentren.json ({gebiet}) — deterministischer Fallback")
    return pos_aus_plz_funktion(plz_norm, gebiet)


def obg_block_ursprung(obg):
    m = re.search(r"D(\d{1,2})", str(obg or ""))
    nr = max(0, min(11, int(m.group(1)) - 1)) if m else 0
    return (nr % 4) * 180, (nr // 4) * 150


def projiziere_obg(punkte, obg):
    """Projiziert echte (lat, lon)-Punkte in den OBG-Block (Canvas-Welt).

    Echte relative Geografie: kosinuskorrigierte Grad→km-Näherung, gleich-
    bleibtig (Seitenverhältnis erhalten), zentriert im Blockinhaltsbereich.
    Rückgabe: (Liste (x, y), Transform-Parameter für gleichläufige Nutzung,
    z. B. Hotelpositionierung).
    """
    ux, uy = obg_block_ursprung(obg)
    lats = [p[0] for p in punkte]
    lons = [p[1] for p in punkte]
    lat_mean = sum(lats) / len(lats)
    cos_lat = math.cos(math.radians(lat_mean))
    anker_lon, anker_lat = min(lons), max(lats)
    km_x = [(lon - anker_lon) * KM_PRO_GRAD_BREITE * cos_lat for lon in lons]
    km_y = [(anker_lat - lat) * KM_PRO_GRAD_HOEHE for lat in lats]
    breite = BLOCK_BREITE - 2 * BLOCK_RAND
    hoehe = BLOCK_HOEHE - 2 * BLOCK_RAND
    ex = max(max(km_x), 1e-6)
    ey = max(max(km_y), 1e-6)
    scale = min(breite / ex, hoehe / ey)
    ox = (breite - ex * scale) / 2
    oy = (hoehe - ey * scale) / 2
    punkte_xy = [
        (round(ux + BLOCK_RAND + ox + x * scale, 1), round(uy + BLOCK_RAND + oy + y * scale, 1))
        for x, y in zip(km_x, km_y)
    ]
    transform = {
        "ursprung": [ux, uy],
        "rand": BLOCK_RAND,
        "scale": round(scale, 6),
        "offset": [round(ox, 3), round(oy, 3)],
        "ankerLon": round(anker_lon, 6),
        "ankerLat": round(anker_lat, 6),
        "cosLat": round(cos_lat, 6),
    }
    return punkte_xy, transform


def finde_kopfzeile(zeilen):
    for i, zeile in enumerate(zeilen):
        werte = [str(v).strip() if v is not None else "" for v in zeile]
        if any("händlernummer" in w.lower() or "dlr code" in w.lower() for w in werte):
            return i, werte
    sys.exit("Keine Kopfzeile mit 'Händlernummer' oder 'Dlr Code' gefunden")


def waehle_spalten(kopf):
    """Ordnet Spaltennamen den Zielfeldern zu (Demo-Format und DID-Export)."""
    zuordnung = {}
    for i, name in enumerate(kopf):
        t = name.lower()
        if ("markt" in t and "händlernummer" in t) or "mkt dlr code" in t:
            zuordnung.setdefault("id", i)
        elif "händlername" in t or "legal entity" in t:
            zuordnung.setdefault("name", i)
        elif "short name" in t:
            zuordnung.setdefault("shortname", i)
        elif "trade name" in t:
            zuordnung.setdefault("handelsname", i)
        elif "straße" in t or "strasse" in t or "street" in t:
            zuordnung.setdefault("strasse", i)
        elif t == "plz" or t.endswith("plz") or "post code" in t:
            zuordnung.setdefault("plz", i)
        elif t == "ort" or "town" in t:
            zuordnung.setdefault("ort", i)
        elif t == "obg":
            zuordnung.setdefault("obg", i)
        elif "händlerkategorie" in t or t == "category":
            zuordnung.setdefault("kategorie", i)
        elif t == "typ":
            zuordnung.setdefault("typ", i)
        elif "other brands" in t:
            zuordnung.setdefault("marken", i)
        elif "attached" in t:
            zuordnung.setdefault("attached", i)
        elif "latitude" in t:
            zuordnung.setdefault("lat", i)
        elif "longitude" in t:
            zuordnung.setdefault("lon", i)
        elif "status" in t:
            zuordnung.setdefault("status", i)
        elif "händlergruppe" in t:
            zuordnung.setdefault("gruppe", i)
        elif "betreuungskategorie" in t:
            zuordnung.setdefault("betreuungKategorie", i)
        elif t == "betreuung":
            zuordnung.setdefault("betreuung", i)
        elif t == "gf1":
            zuordnung.setdefault("gf1", i)
        elif t == "region":
            zuordnung.setdefault("region", i)
    fehl = [f for f in ("id", "name") if f not in zuordnung]
    if fehl:
        sys.exit(f"Unverzichtbare Spalten fehlen: {fehl}")
    return zuordnung


def zahl(wert):
    """Parst Dezimal-Koordinaten tolerant (Komma oder Punkt)."""
    if wert is None:
        return None
    s = str(wert).strip().replace(",", ".")
    try:
        return float(s)
    except ValueError:
        return None


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--input", default="daten/betreuungslisten/DEU_AFSB List_DIDexport.xlsx")
    parser.add_argument("--output", default="daten/haendler.json")
    parser.add_argument("--archiv", default="daten/betreuungslisten")
    parser.add_argument("--alle-obg", action="store_true")
    parser.add_argument("--prio-liste", default=None)
    args = parser.parse_args()

    quelle = Path(args.input)
    if not quelle.exists():
        sys.exit(f"Eingabedatei fehlt: {quelle}")

    prio = set()
    if args.prio_liste and Path(args.prio_liste).exists():
        prio = set(json.loads(Path(args.prio_liste).read_text(encoding="utf-8")))

    zonen = lade_plz_zentren()
    zentren_geo = lade_plz_zentren_geo()
    print(f"Demo-PLZ-Tabelle: {sum(len(z) for z in zonen.values())} Einträge, echte Zentroiden: {len(zentren_geo)}")

    mappe = openpyxl.load_workbook(quelle, read_only=True)
    blatt = mappe.active
    zeilen = list(blatt.iter_rows(values_only=True))
    kopf_i, kopf = finde_kopfzeile(zeilen)
    spalten = waehle_spalten(kopf)
    print(f"Kopfzeile: {kopf_i + 1}, Spalten zugeordnet: {sorted(spalten)}")

    def wert(zeile, feld, standard=""):
        i = spalten.get(feld)
        if i is None:
            return standard
        v = zeile[i] if i < len(zeile) else None
        return str(v).strip() if v is not None else standard

    # Durchgang 1: Zeilen parsen, Geografie auflösen (Liste → echte Zentroiden)
    roh = []
    warnungen = []
    verworfen = 0
    nummern = set()
    for zeile in zeilen[kopf_i + 1:]:
        nummer = wert(zeile, "id").upper()
        if not HND_NUMMER.match(nummer):
            if any(str(v).strip() for v in zeile if v is not None):
                verworfen += 1
                warnungen.append("Zeile ohne gültige Händlernummer verworfen")
            continue
        if nummer in nummern:
            warnungen.append(f"Duplikat übersprungen: {nummer}")
            continue
        status = wert(zeile, "status").lower()
        if status and status != "active":
            verworfen += 1
            warnungen.append(f"{nummer} übersprungen (Status '{status}')")
            continue
        obg = wert(zeile, "obg").upper()
        if not args.alle_obg and not PLANUNGS_OBG.match(obg):
            verworfen += 1
            warnungen.append(f"Sonder-OBG '{obg or 'leer'}' verworfen ({nummer})")
            continue
        plz = wert(zeile, "plz")
        lat, lon = zahl(zeile[spalten["lat"]]) if "lat" in spalten else None, \
            zahl(zeile[spalten["lon"]]) if "lon" in spalten else None
        geo_quelle = "liste"
        if lat is None or lon is None:
            zentrum = zentren_geo.get(plz)
            if zentrum:
                lat, lon = zentrum["lat"], zentrum["lon"]
                geo_quelle = "plz-zentroid"
            else:
                geo_quelle = None
                warnungen.append(f"{nummer}: keine Koordinaten und PLZ {plz or '?'} ohne Zentroid — Fallback-Position")
        nummern.add(nummer)
        roh.append({
            "id": nummer,
            "name": wert(zeile, "name") or nummer,
            "shortName": wert(zeile, "shortname"),
            "handelsname": wert(zeile, "handelsname"),
            "attachedCodes": [c for c in re.split(r"[,; ]+", wert(zeile, "attached")) if c and c not in ("0", "None")],
            "strasse": wert(zeile, "strasse"),
            "plz": plz,
            "ort": wert(zeile, "ort"),
            "obg": obg or "leer",
            "region": wert(zeile, "region"),
            "kategorie": wert(zeile, "kategorie"),
            "typ": wert(zeile, "typ"),
            "gruppe": wert(zeile, "gruppe"),
            "marken": [m.strip() for m in wert(zeile, "marken").split(",") if m.strip()],
            "lat": lat,
            "lon": lon,
            "geoQuelle": geo_quelle,
        })

    # Durchgang 2: echte Geografie je OBG in den Canvas-Block projizieren
    projektion = {"version": 1, "verfahren": "echte Geografie je OBG-Block (kosinuskorrigiert, gleichbleibend)",
                  "proObg": {}}
    nach_obg = {}
    for idx, r in enumerate(roh):
        if r["lat"] is not None:
            nach_obg.setdefault(r["obg"], []).append(idx)
    for obg, idxs in sorted(nach_obg.items()):
        punkte, transform = projiziere_obg([(roh[i]["lat"], roh[i]["lon"]) for i in idxs], obg)
        for i, (x, y) in zip(idxs, punkte):
            roh[i]["pos"] = {"x": x, "y": y}
        projektion["proObg"][obg] = transform
    PROJEKTION_PATH.write_text(json.dumps(projektion, ensure_ascii=False, indent=1), encoding="utf-8")

    # Fertige Datensätze; ohne Geografie: Demo-Fallback-Position, geoPos null
    händler = []
    for r in roh:
        if r["lat"] is not None:
            pos = r["pos"]
            geo_pos = {"lat": r["lat"], "lon": r["lon"]}
        else:
            pos = pos_aus_plz(r["plz"], r["obg"], zonen=zonen, warnungen=warnungen)
            geo_pos = None
        händler.append({
            "id": r["id"],
            "name": r["name"],
            "shortName": r["shortName"],
            "handelsname": r["handelsname"],
            "attachedCodes": r["attachedCodes"],
            "adresse": f"{r['strasse']}, {r['plz']} {r['ort']}".strip(", "),
            "pos": pos,
            "obg": r["obg"],
            "region": r["region"],
            "kategorie": r["kategorie"],
            "typ": r["typ"],
            "betreuung": "",
            "betreuungKategorie": "",
            "gf1": "",
            "haendlergruppe": r["gruppe"] if r["gruppe"] not in ("0", "None") else "",
            "andereMarken": r["marken"],
            "geoKey": r["id"],
            "geoPos": geo_pos,
            "dauer": 90,
            "prio": r["id"] in prio,
            "besuchVerlauf": [],
        })

    händler.sort(key=lambda h: h["id"])
    ziel = REPO / args.output
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(json.dumps(händler, ensure_ascii=False, indent=1), encoding="utf-8")

    stamp = datetime.now().strftime("%Y-%m-%d_%H%M")
    archiv = REPO / args.archiv
    archiv.mkdir(parents=True, exist_ok=True)
    if quelle.resolve().parent != archiv.resolve():
        archiv_pfad = archiv / f"{stamp}_{quelle.name}"
        shutil.copy2(quelle, archiv_pfad)
        print(f"Archiviert: {archiv_pfad.relative_to(REPO)}")
    else:
        print("Archiv: Quelle liegt bereits im Versionsordner — keine Kopie")

    mit_geo = sum(1 for h in händler if h["geoPos"])
    obg_zaehlung = {}
    for h in händler:
        obg_zaehlung[h["obg"]] = obg_zaehlung.get(h["obg"], 0) + 1
    print(f"Importiert: {len(händler)} Händler -> {ziel.relative_to(REPO)} ({mit_geo} mit geoPos)")
    print(f"Verworfen: {verworfen}")
    print(f"OBG-Verteilung: {dict(sorted(obg_zaehlung.items()))}")
    print(f"Projektion: {PROJEKTION_PATH.relative_to(REPO)} ({len(projektion['proObg'])} OBGs)")
    for w in warnungen[:10]:
        print("Hinweis:", w)
    if len(warnungen) > 10:
        print(f"... und {len(warnungen) - 10} weitere Hinweise")


if __name__ == "__main__":
    main()
