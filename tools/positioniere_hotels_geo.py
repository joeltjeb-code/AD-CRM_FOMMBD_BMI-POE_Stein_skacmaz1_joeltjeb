#!/usr/bin/env python3
"""Positioniert die Hotels auf der ECHTEN Geografie (T28 P4, 30.11.2026).

Liest die echten Hotelkoordinaten aus daten/hotels.json (`koordinaten`),
ordnet jedes Hotel geografisch dem OBG seines nächsten Händlers zu (echte
Händlerkoordinaten aus daten/haendler.json) und projiziert die Position mit
dem GLEICHEN Maßstab wie den Händlerimport in den OBG-Canvas-Block
(Projektionsparameter aus daten/geo-projektion.json — vom Import erzeugt).

Ergebnis: daten/hotels-geo.json (Overlay je Hotel-Id: obg, pos, geoKey, geoPos).
Die Datei ist eine Ableitung ECHTER Territorialstruktur und via .gitignore von
Git ausgeschlossen; die App merge sie lokal über daten/hotels.json. Ohne
Overlay (Repo-Klon) läuft die Demo-Welt unverändert weiter.

Aufruf:  python3 tools/positioniere_hotels_geo.py
"""

import json
import math
import sys
from pathlib import Path

REPO = Path(__file__).resolve().parent.parent
HAENDLER_PATH = REPO / "daten" / "haendler.json"
HOTELS_PATH = REPO / "daten" / "hotels.json"
PROJEKTION_PATH = REPO / "daten" / "geo-projektion.json"
ZIEL_PATH = REPO / "daten" / "hotels-geo.json"


def haversine_km(a, b):
    R = 6371.0
    p1, p2 = math.radians(a["lat"]), math.radians(b["lat"])
    dp = p2 - p1
    dl = math.radians(b["lon"] - a["lon"])
    s = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * R * math.asin(math.sqrt(s))


def pos_aus_transform(transform, lat, lon):
    ux, uy = transform["ursprung"]
    rand = transform["rand"]
    scale = transform["scale"]
    ox, oy = transform.get("offset", [0, 0])
    km_x = (lon - transform["ankerLon"]) * 111.32 * transform["cosLat"]
    km_y = (transform["ankerLat"] - lat) * 110.57
    return {
        "x": round(ux + rand + ox + km_x * scale, 1),
        "y": round(uy + rand + oy + km_y * scale, 1),
    }


def main():
    for pfad in (HAENDLER_PATH, HOTELS_PATH, PROJEKTION_PATH):
        if not pfad.exists():
            sys.exit(f"Eingabedatei fehlt: {pfad.relative_to(REPO)} (erst Händlerimport ausführen)")

    haendler = json.loads(HAENDLER_PATH.read_text(encoding="utf-8"))
    hotels = json.loads(HOTELS_PATH.read_text(encoding="utf-8"))
    projektion = json.loads(PROJEKTION_PATH.read_text(encoding="utf-8"))

    händler_geo = [h for h in haendler if h.get("geoPos")]
    if not händler_geo:
        sys.exit("Keine Händler mit geoPos — erst Import ausführen")

    overlay = {}
    ohne_obg_transform = []
    for hotel in hotels:
        koord = hotel.get("koordinaten")
        if not koord:
            continue
        # OBG = Gebiet des nächstgelegenen Händlers (echte Koordinaten)
        naechster = min(händler_geo, key=lambda h: haversine_km(koord, h["geoPos"]))
        obg = naechster["obg"]
        transform = projektion["proObg"].get(obg)
        if not transform:
            ohne_obg_transform.append(hotel["id"])
            continue
        overlay[hotel["id"]] = {
            "obg": obg,
            "pos": pos_aus_transform(transform, koord["lat"], koord["lon"]),
            "geoKey": hotel["id"],
            "geoPos": {"lat": koord["lat"], "lon": koord["lon"]},
        }

    ziel = {
        "version": 1,
        "verfahren": "OBG per nächstgelegenem Händler; Position per OBG-Projektion (echte Geografie)",
        "proHotel": overlay,
    }
    ZIEL_PATH.write_text(json.dumps(ziel, ensure_ascii=False, indent=1), encoding="utf-8")

    verteilung = {}
    for v in overlay.values():
        verteilung[v["obg"]] = verteilung.get(v["obg"], 0) + 1
    print(f"Overlays: {len(overlay)} von {len(hotels)} Hotels -> {ZIEL_PATH.relative_to(REPO)}")
    print(f"OBG-Verteilung: {dict(sorted(verteilung.items()))}")
    if ohne_obg_transform:
        print("WARNUNG — ohne OBG-Transform:", ohne_obg_transform[:10])


if __name__ == "__main__":
    main()
