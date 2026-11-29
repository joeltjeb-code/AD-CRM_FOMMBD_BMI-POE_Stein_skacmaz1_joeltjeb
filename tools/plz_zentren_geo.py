"""Echte PLZ-Zentren für die Geo-Umstellung (29.11., Workpackage P1).

Erzeugt daten/plz-zentren-geo.json aus der versionierten Quelle
daten/plz-quellen/plz_geocoord.csv (WZB Social Science Center, PLZ aus dem
Gemeindeverzeichnis des Statistischen Bundesamtes, WGS84-Zentroiden).

Format:
{
  "version": 1,
  "verfahren": "echte Zentroiden (Destatis/WZB), 1 Eintrag je PLZ",
  "quelle": "daten/plz-quellen/plz_geocoord.csv",
  "zentren": { "<PLZ>": {"lat": <float>, "lon": <float>} }
}

Diese Tabelle ist die Grundlage der echten Karte (T-Geo): Händler werden mit
echter PLZ-Genaugkeit an ihrem echten PLZ-Zentrum platziert (Entscheidung
29.11.: anonymisierte Namen, echte Geografie).

Aufruf (im Repo-Ordner):
  python3 tools/plz_zentren_geo.py [--output daten/plz-zentren-geo.json]
"""

import argparse
import csv
import json
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
QUELLE = REPO / "daten/plz-quellen/plz_geocoord.csv"


def lese():
    zentren = {}
    with open(QUELLE, encoding="utf-8") as f:
        for r in csv.DictReader(f):
            plz = (r.get("PLZ") or r.get("plz") or "").strip() or list(r.values())[0].strip()
            try:
                lat = float(r.get("lat") or r.get("breite"))
                lon = float(r.get("lng") or r.get("lon") or r.get("laenge"))
            except (TypeError, ValueError):
                continue
            if len(plz) == 5 and plz.isdigit():
                zentren[plz] = {"lat": round(lat, 7), "lon": round(lon, 7)}
    return zentren


def main():
    parser = argparse.ArgumentParser(description="Echte PLZ-Zentren erzeugen")
    parser.add_argument("--output", default="daten/plz-zentren-geo.json")
    args = parser.parse_args()

    if not QUELLE.exists():
        sys.exit(f"Quelle fehlt: {QUELLE}")
    zentren = lese()
    if len(zentren) < 8000:
        sys.exit(f"Unerwartet wenige PLZ: {len(zentren)} (8000+ erwartet)")

    ziel = REPO / args.output
    ziel.write_text(json.dumps({
        "version": 1,
        "verfahren": "echte Zentroiden (Destatis/WZB), 1 Eintrag je PLZ",
        "quelle": "daten/plz-quellen/plz_geocoord.csv",
        "zentren": dict(sorted(zentren.items())),
    }, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    print(f"{len(zentren)} echte PLZ-Zentren -> {ziel}")


if __name__ == "__main__":
    main()
