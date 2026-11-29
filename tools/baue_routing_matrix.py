"""OSRM-Fahrzeit-Matrizen für die echte Karte (29.11., Workpackage P2).

Holt echte Fahrzeiten (Auto, OSRM) für eine Punktmenge und legt sie als
Matrix-Datei ab, die der Geo-Routing-Adapter im Frontend synchron laden kann —
so muss zur Planungszeit keine API erreicht werden und Tests laufen deterministisch.

Matrix-Format (daten/routing-cache/<name>.json):
{
  "version": 1,
  "quelle": "osrm-demo (router.project-osrm.org), Profil driving",
  "erzeugt": "<ISO-Zeitpunkt>",
  "punkte": [{"key": "<geoKey>", "lat": ..., "lon": ...}, ...],
  "minuten": [[...]],
  "km": [[...]]
}

Punktquellen:
  --punkte datei.json          Datei mit [{"key","lat","lon"}, ...]
  --demo-region 93047 --radius 80 --max 100
                               echte PLZ-Zentren im Radius (km) um eine PLZ —
                               Testregion für die Geo-Infrastruktur bis die
                               echte Händlerliste da ist (T20).

OSRM-Table-Limits des Demo-Servers: ~100 Koordinaten pro Anfrage; größere
Punktmengen werden in Blöcken geholt und zusammengesetzt (mit Pausen gegen
Rate-Limits).

Aufruf (im Repo-Ordner):
  python3 tools/baue_routing_matrix.py --demo-region 93047 --radius 80 --max 100
  python3 tools/baue_routing_matrix.py --punkte punkte.json --name D01
"""

import argparse
import json
import sys
import time
import urllib.parse
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
OSRM = "https://router.project-osrm.org"
PAUSE_SEK = 1.1  # Demo-Server: ca. 1 Anfrage/s


def lade_punkte_aus_plz(plz, radius_km, max_punkte):
    z = json.loads((REPO / "daten/plz-zentren-geo.json").read_text(encoding="utf-8"))
    if plz not in z["zentren"]:
        sys.exit(f"PLZ {plz} nicht in plz-zentren-geo.json")
    mitte = z["zentren"][plz]

    def km(a, b):
        dy = (111.32 * (a["lat"] - b["lat"]))
        dx = (111.32 * 0.7 * (a["lon"] - b["lon"]))
        return (dx * dx + dy * dy) ** 0.5

    im_radius = [({"key": p, **koord}) for p, koord in z["zentren"].items()
                 if km(mitte, koord) <= radius_km]
    im_radius.sort(key=lambda p: km(mitte, p))
    gewaehlt = im_radius[:max_punkte]
    # Mittelpunkt zuerst, Rest gleichverteilt über den Radius (Flächenabdeckung)
    gewaehlt = gewaehlt[:1] + gewaehlt[1:][:: max(1, (len(gewaehlt) - 1) // max(1, max_punkte - 1))]
    return gewaehlt[:max_punkte], plz


def osrm_table(punkte, block=95):
    koords = ";".join(f"{p['lon']:.7f},{p['lat']:.7f}" for p in punkte)
    n = len(punkte)
    minuten = [[None] * n for _ in range(n)]
    km = [[None] * n for _ in range(n)]
    for start in range(0, n, block):
        quelle = list(range(start, min(start + block, n)))
        for ziel_start in range(0, n, block):
            ziel = list(range(ziel_start, min(ziel_start + block, n)))
            url = (f"{OSRM}/table/v1/driving/{koords}"
                   f"?sources={';'.join(map(str, quelle))}"
                   f"&destinations={';'.join(map(str, ziel))}"
                   f"&annotations=duration,distance")
            with urllib.request.urlopen(url, timeout=30) as antwort:
                daten = json.loads(antwort.read())
            if daten.get("code") != "Ok":
                sys.exit(f"OSRM-Fehler: {daten.get('code')}")
            for i, qi in enumerate(quelle):
                for j, zj in enumerate(ziel):
                    minuten[qi][zj] = round(daten["durations"][i][j] / 60, 1)
                    km[qi][zj] = round(daten["distances"][i][j] / 1000, 1)
            time.sleep(PAUSE_SEK)
    return minuten, km


def main():
    parser = argparse.ArgumentParser(description="OSRM-Fahrzeit-Matrix bauen")
    parser.add_argument("--punkte", help="JSON-Datei mit [{key,lat,lon}, ...]")
    parser.add_argument("--name", help="Name der Cache-Datei (ohne Endung)")
    parser.add_argument("--demo-region", help="PLZ der Testregion")
    parser.add_argument("--radius", type=float, default=80.0)
    parser.add_argument("--max", type=int, default=100)
    parser.add_argument("--output", default=None)
    args = parser.parse_args()

    if args.punkte:
        punkte = json.loads(Path(args.punkte).read_text(encoding="utf-8"))
        name = args.name or Path(args.punkte).stem
    elif args.demo_region:
        punkte, plz = lade_punkte_aus_plz(args.demo_region, args.radius, args.max)
        name = args.name or f"testregion-{plz}"
        print(f"Testregion: {len(punkte)} echte PLZ im {args.radius}-km-Radius um {plz}")
    else:
        sys.exit("--punkte oder --demo-region angeben")

    if len(punkte) > 400:
        sys.exit("Demo-Server: max ~400 Punkte sinnvoll (Blöcke à 95, Rate-Limits)")

    print(f"OSRM-Table für {len(punkte)} Punkte ...")
    minuten, km = osrm_table(punkte)

    ziel = Path(args.output) if args.output else REPO / f"daten/routing-cache/{name}.json"
    ziel.parent.mkdir(parents=True, exist_ok=True)
    ziel.write_text(json.dumps({
        "version": 1,
        "quelle": "osrm-demo (router.project-osrm.org), Profil driving",
        "erzeugt": datetime.now(timezone.utc).isoformat(timespec="seconds"),
        "punkte": [{"key": p["key"], "lat": p["lat"], "lon": p["lon"]} for p in punkte],
        "minuten": minuten,
        "km": km,
    }, ensure_ascii=False) + "\n", encoding="utf-8")

    diag = sorted(v for zeile in minuten for v in zeile if v and v > 0)
    if diag:
        mid = diag[len(diag) // 2]
        print(f"Übernommen -> {ziel} | Fahrzeiten median {mid} min, "
              f"p95 {diag[int(len(diag)*0.95)]} min, max {diag[-1]} min")


if __name__ == "__main__":
    main()
