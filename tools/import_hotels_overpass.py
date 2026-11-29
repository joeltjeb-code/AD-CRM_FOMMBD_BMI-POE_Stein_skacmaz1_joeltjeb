"""Overpass-Turbo-Export → Hotelliste für die Routenplanung (29.11.).

Quelle: daten/Hotels/DACH_Hoteltexport_OverpassTurbo.xlsx — Tabellenblatt
"Output" enthält je Zeile eine Semikolon-CSV-Zeile des Overpass-Turbo-CSV-Exports:
  @id;brand;name;addr:country;addr:postcode;addr:city;addr:street;addr:housenumber;@lat;@lon

Übernommen werden nur deutsche Häuser. Das Land ist im Export nur teils gefüllt
(daneben AT/CH), daher dreistufig:
  1. addr:country == "DE"
  2. Land leer + 5-stellige PLZ (DE-PLZ sind 5-stellig, AT/CH 4-stellig)
  3. Land + PLZ leer + Koordinate in der DE-Grenzbox und Name ohne AT/CH-Städte

Ausgabe: Kombination mit der bestehenden Accor-Basis in daten/hotels.json
(die Markenmengen überlappen praktisch nicht; Dubletten nach Name+Ort fliegen).
Position/OBG/Preis deterministisch wie in tools/import_hotels_accor.py:
OBG per Round-Robin, Zone = Stadt-Hash, Jitter aus der OSM-Id, Preisband je
Markenklasse. Echte lat/lon bleiben als Doku-Feld.

Aufruf (im Repo-Ordner):
  python3 tools/import_hotels_overpass.py [--output daten/hotels.json] [--ohne-merge]
"""

import argparse
import json
import re
import sys
from collections import defaultdict
from pathlib import Path

import openpyxl

REPO = Path(__file__).resolve().parent.parent
sys.path.insert(0, str(REPO / "tools"))

from import_hotels_accor import (  # noqa: E402
    BLOCKRAND, ZONEN, baue_position, text_hash, titel, sauber,
)

QUELLE = REPO / "daten/Hotels/DACH_Hoteltexport_OverpassTurbo.xlsx"
BLATT = "Output"

# DE-Grenzbox (grob): schließt AT/CH-Koordinaten außerhalb aus.
LAT_MIN, LAT_MAX = 47.2, 55.15
LON_MIN, LON_MAX = 5.85, 15.15
# AT/CH-Städte, die trotz DE-Grenzbox durchrutschen könnten (z. B. Zürich 47.4/8.5).
NICHT_DE = re.compile(
    r"zürich|zurich|luzern|st\.?\s?gallen|rapperswil|bern|basel|winterthur|chur|"
    r"vaduz|buchs|sargans|landquart|wien|linz|graz|salzburg|innsbruck|klagenfurt|"
    r"feldkirch|dornbirn|bregenz|bludenz|villach|wels|steyr", re.I)

# Preisbänder je Markenklasse (€/Nacht), analog Accor-Import.
PREIS = [
    (r"SHERATON|WESTIN|ST\.? REGIS|LUXURY COLLECTION|JW MARRIOTT|W HOTEL|"
     r"MERIDIEN|COURTYARD|DELTA", (110, 150)),
    (r"HILTON|DOUBLETREE|CURIO|CANOPY|WALDORF", (105, 145)),
    (r"MARRIOTT|AC HOTEL|MOXY", (95, 135)),
    (r"RADISSON|PARK INN|PARK PLAZA", (95, 135)),
    (r"CROWNE PLAZA|INTERCONTINENTAL|VOCO|HUALUXE|HOLIDAY INN", (90, 130)),
    (r"MELIÁ|MELIA|TRYP|NH ", (90, 130)),
    (r"BEST WESTERN", (80, 110)),
]


def preis_fuer(marke, osm_id):
    for muster, (unten, oben) in PREIS:
        if re.search(muster, marke, re.I):
            return unten + text_hash(osm_id, 3) % (oben - unten + 1)
    return 80 + text_hash(osm_id, 5) % 41  # unbekannte Marke: 80–120


def lese_zeilen():
    """Blatt Output lesen; je Zelle eine CSV-Zeile (Semikolon, Head 3 / Tail 2)."""
    wb = openpyxl.load_workbook(QUELLE, read_only=True)
    ws = wb[BLATT]
    zeilen = []
    for r in ws.iter_rows(values_only=True):
        if not r or not r[0]:
            continue
        zeilen.append(str(r[0]))
    return zeilen


def parse_zeile(zeile):
    """CSV-Zeile → Dict; Felder mittendrin (Straße) vertragen Semikolons."""
    p = str(zeile).split(";")
    if len(p) < 10:
        return None
    kopf = p[:3]                      # @id, brand, name
    schwanz = p[-2:]                  # @lat, @lon
    mitte = p[3:-2]                   # country, plz, city, street, housenumber
    # Überschüssige mittlere Felder sind Hausnummern-Bereiche ("4;6") —
    # sie werden in die Hausnummer zurückgemerged.
    if len(mitte) > 5:
        mitte = mitte[:4] + ["-".join(mitte[4:])]
    return {
        "osm_id": sauber(kopf[0]),
        "brand": sauber(kopf[1]),
        "name": sauber(kopf[2]),
        "land": sauber(mitte[0]).upper(),
        "plz": sauber(mitte[1]),
        "stadt": sauber(mitte[2]),
        "strasse": sauber(mitte[3]),
        "hausnr": sauber(mitte[4]),
        "lat": sauber(schwanz[0]),
        "lon": sauber(schwanz[1]),
    }


def ist_de(z):
    if z["land"] == "DE":
        return True
    if z["land"] in ("AT", "CH"):
        return False
    if NICHT_DE.search(z["name"]) or NICHT_DE.search(z["stadt"]):
        return False
    if z["plz"]:
        return len(z["plz"]) == 5
    try:
        lat, lon = float(z["lat"]), float(z["lon"])
    except ValueError:
        return False
    return LAT_MIN <= lat <= LAT_MAX and LON_MIN <= lon <= LON_MAX


def lese():
    roh = [z for z in (parse_zeile(l) for l in lese_zeilen()[1:]) if z]
    named = [z for z in roh if z["name"] and z["lat"] and z["lon"]]
    de = [z for z in named if ist_de(z)]
    codes = set()
    schlues = set()
    behalten = []
    ohne_id = 0
    dubletten = 0
    for z in sorted(de, key=lambda x: x["osm_id"]):
        if not z["osm_id"]:
            ohne_id += 1
            continue
        if z["osm_id"] in codes:
            dubletten += 1
            continue
        schl = (z["name"].lower(), z["stadt"].lower())
        if schl in schlues:
            dubletten += 1
            continue
        codes.add(z["osm_id"])
        schlues.add(schl)
        behalten.append(z)
    konto = {"roh": len(roh), "mit_name_koord": len(named), "de": len(de),
             "ohne_id": ohne_id, "dubletten": dubletten}
    return behalten, konto


def baue(zeilen):
    """OBG Round-Robin + Kartenposition (wie Accor-Import)."""
    zeilen = sorted(zeilen, key=lambda z: (z["stadt"].upper(), z["osm_id"]))
    out = []
    obg_zaehler = defaultdict(int)
    for i, z in enumerate(zeilen):
        obg = f"D{(i % 12) + 1:02d}"
        obg_zaehler[obg] += 1
        zone = text_hash(z["stadt"].upper(), 7) % len(ZONEN)
        pos = baue_position(obg, zone, z["osm_id"])
        out.append({
            "id": f"OSM-{z['osm_id']}",
            "name": z["name"],
            "ort": titel(z["stadt"]) if z["stadt"] else "",
            "brand": z["brand"] or titel(z["name"].split()[0] if z["name"].split() else ""),
            "pos": pos,
            "region": zone,
            "obg": obg,
            "preisNacht": preis_fuer(z["brand"] + " " + z["name"], z["osm_id"]),
            "koordinaten": {"lat": float(z["lat"]), "lon": float(z["lon"])},
            "adresse": ", ".join(t for t in [z["strasse"] + " " + z["hausnr"],
                                             z["plz"], z["stadt"]] if t.strip()),
        })
    out.sort(key=lambda h: h["id"])
    return out, dict(sorted(obg_zaehler.items()))


def main():
    parser = argparse.ArgumentParser(description="Overpass-Export importieren (nur DE)")
    parser.add_argument("--output", default="daten/hotels.json")
    parser.add_argument("--ohne-merge", action="store_true",
                        help="Accor-Basis nicht übernehmen, nur OSM-Hotels schreiben")
    args = parser.parse_args()

    hotels, konto = lese()
    if not hotels:
        sys.exit("Kein deutscher Datensatz gefunden.")
    osm, obg_vert = baue(hotels)

    if args.ohne_merge:
        kombiniert = osm
    else:
        basis_pfad = REPO / args.output
        basis = json.loads(basis_pfad.read_text(encoding="utf-8")) if basis_pfad.exists() else []
        schlues = {(h["name"].lower(), (h.get("ort") or "").lower()) for h in osm}
        behalten_basis = [h for h in basis
                          if (h["name"].lower(), (h.get("ort") or "").lower()) not in schlues]
        entfallen = len(basis) - len(behalten_basis)
        kombiniert = sorted(behalten_basis + osm, key=lambda h: h["id"])
        konto["basis_bekommen"] = len(basis)
        konto["basis_entfallen_dublette"] = entfallen

    ziel = REPO / args.output
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(json.dumps(kombiniert, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"Quelle: {konto['roh']} Zeilen, {konto['mit_name_koord']} mit Name+Koordinate, "
          f"{konto['de']} deutsch gefiltert, {konto['dubletten']} Dubletten verworfen")
    if "basis_bekommen" in konto:
        print(f"Merge: {konto['basis_bekommen']} bestehende, "
              f"{konto['basis_entfallen_dublette']} als Dublette entfallen")
    print(f"Übernommen: {len(osm)} OSM-Hotels, gesamt {len(kombiniert)} -> {ziel}")
    print(f"OSM-OBG-Verteilung: {obg_vert}")


if __name__ == "__main__":
    main()
