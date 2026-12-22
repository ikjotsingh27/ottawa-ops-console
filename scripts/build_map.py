#!/usr/bin/env python3
"""Shapes for the map. Writes site/wards.json, site/basemap.json and site/streets.json.

Run once, and again if the city redraws its wards or a highway opens:
    pip install "shapely>=2.1" && python3 scripts/build_map.py

Sources
  Ward limits: Ottawa Police Service open data (wards for 2022 to 2026)
  Land, roads: Statistics Canada, 2021 boundary files and road network file
  Rivers and lakes, neighbourhoods, former municipalities: City of Ottawa
"""
import gzip, json, math, os, re, urllib.parse, urllib.request
from collections import defaultdict
import numpy as np
from shapely import coverage_simplify, transform
from shapely.geometry import LineString, Point, box, shape
from shapely.ops import linemerge, unary_union

WARDS = "https://services7.arcgis.com/2vhcNzw0NfUwAD3d/arcgis/rest/services/Wards_2022_2026/FeatureServer/2"
STATCAN = "https://geo.statcan.gc.ca/geo_wa/rest/services/2021/"
CITY = "https://maps.ottawa.ca/arcgis/rest/services/"
LON0, LAT0, LON1, LAT1 = -76.95, 44.62, -74.68, 45.86
OUT = "site/"


def fetch(url, fields, where="1=1", bounds=True):
    """All features of a layer in the frame. Set MAP_CACHE to a folder to keep the answers between runs."""
    out, cache = [], os.environ.get("MAP_CACHE")
    kept = cache and os.path.join(cache, re.sub(r"\W+", "_", url[-60:]) + ".json")
    if kept and os.path.exists(kept):
        return json.load(open(kept))
    while True:
        q = dict(where=where, outFields=fields, outSR=4326, returnGeometry="true", f="geojson", geometryPrecision=5, resultOffset=len(out))
        if bounds:
            area = "-76.36,44.96,-75.24,45.54" if bounds == "town" else f"{LON0},{LAT0},{LON1},{LAT1}"
            q.update(geometry=area, geometryType="esriGeometryEnvelope", inSR=4326, spatialRel="esriSpatialRelIntersects")
        with urllib.request.urlopen(url + "/query?" + urllib.parse.urlencode(q), timeout=120) as r:
            d = json.load(r)
        if "features" not in d:
            raise SystemExit(f"{url}: {d}")
        out += d["features"]
        if not d["features"] or not (d.get("exceededTransferLimit") or d.get("properties", {}).get("exceededTransferLimit")):
            out = [f for f in out if f["geometry"]]
            if kept:
                json.dump(out, open(kept, "w"))
            return out


# The same projection as site/assets/js/geo.js: the city is 1000 wide and 737 high.
def xy(lon, lat, z=None):
    return (lon + 76.3556) * 0.704015 * 1280.816, (45.5371 - lat) * 1280.816


def geo(f):
    return transform(shape(f["geometry"]), lambda c: np.column_stack(xy(c[:, 0], c[:, 1])))


def parts(g):
    return [p for p in getattr(g, "geoms", [g]) if not p.is_empty]


def ring(points, close=True):
    """One line as a path in tenths of a map unit, each point relative to the last."""
    p = [(round(x * 10), round(y * 10)) for x, y in points]
    out, last = f"M{p[0][0]} {p[0][1]}", p[0]
    steps = []
    for q in p[1:-1] if close else p[1:]:
        dx, dy = q[0] - last[0], q[1] - last[1]
        if dx or dy:
            steps.append(f"{dx} {dy}")
            last = q
    s = " ".join(steps).replace(" -", "-")
    return out + ("l" + s if s else "") + ("z" if close else "")


def area_path(g, smallest):
    out = []
    for p in parts(g):
        if p.geom_type != "Polygon" or p.area < smallest:
            continue
        out += [ring(p.exterior.coords)] + [ring(i.coords) for i in p.interiors if box(*i.bounds).area > smallest]
    return "".join(out)


def line_path(g, shortest=0):
    return "".join(ring(l.coords, False) for l in parts(g) if l.length >= shortest)


frame = box(*xy(LON0 + 0.05, LAT1 - 0.05), *xy(LON1 - 0.05, LAT0 + 0.05))

# ---- wards: simplified together, so neighbours share one edge ----
raw = fetch(WARDS, "WARD,NAME,NAME_FR", bounds=False)
assert len(raw) == 24, "Expected 24 wards"
ward_full = [geo(f).buffer(0) for f in raw]
ward_shape = coverage_simplify(ward_full, 0.22)
wards = {}
for f, g in sorted(zip(raw, ward_shape), key=lambda p: int(p[0]["properties"]["WARD"])):
    c = max(parts(g), key=lambda p: p.area).representative_point()
    wards[int(f["properties"]["WARD"])] = {"name": f["properties"]["NAME"], "nameFr": f["properties"]["NAME_FR"], "label": [round(c.x), round(c.y)], "box": [round(v) for v in g.bounds], "d": area_path(g, 0)}
ward_of = {int(f["properties"]["WARD"]): g for f, g in zip(raw, ward_full)}
city = unary_union(ward_full)
json.dump(wards, open(OUT + "wards.json", "w"), ensure_ascii=False, separators=(",", ":"))

# ---- land and water ----
land = unary_union([geo(f).buffer(0) for f in fetch(STATCAN + "Cartographic_boundary_files/MapServer/9", "CSDNAME")])
lakes = unary_union([geo(f).buffer(0) for f in fetch(CITY + "WatershedSubwatershed/MapServer/6", "WATERBODY_TYPE")])
lakes = lakes.buffer(0.15).buffer(-0.14)  # joins a river that the city stores in pieces
water = frame.difference(land).union(lakes.intersection(frame)).buffer(0)
# Small lakes stay inside the city. Outside it only the large ones do, drawn with fewer points.
near = city.buffer(12)
fine = [p for p in parts(water.intersection(near)) if p.area > 3]
coarse = [p for p in parts(water.difference(near)) if p.area > 6]
water = [unary_union(fine).simplify(0.14), unary_union(coarse).simplify(0.45)]

# ---- roads ----
SKIP = {"RAMP", ""}
SMALL = {"de", "du", "des", "la", "le", "les", "l'", "d'", "of", "the", "à"}
TYPES = {"ST": "St", "RD": "Rd", "AVE": "Ave", "DR": "Dr", "PKY": "Pkwy", "BLVD": "Blvd", "BOUL": "boul.", "CH": "ch.", "RUE": "rue", "AUT": "aut.", "ROUTE": "rte", "MONTÉE": "montée", "AV": "av.", "PONT": "pont", "WAY": "Way", "CRES": "Cres", "LINE": "Line", "SDRD": "Sideroad", "PVT": "", "HWY": "Hwy", "PROM": "prom.", "PL": "Pl", "TERR": "Terr", "LANE": "Lane", "CIR": "Cir", "GATE": "Gate", "CRT": "Crt", "DRWY": "Drwy", "HTS": "Hts", "TLINE": "Townline", "CONC": "Conc", "BDGE": "Bridge", "BRIDGE": "Bridge"}
FRENCH_FIRST = {"BOUL", "CH", "RUE", "AUT", "ROUTE", "MONTÉE", "AV", "PONT", "PROM"}


def road_name(p):
    n, ty = (p["NAME"] or "").strip(), (p["TYPE"] or "").strip()
    if not n:
        return ""
    ty2 = TYPES.get(ty, ty.capitalize())
    if ty in FRENCH_FIRST and p["PRUID_L"] == "24":
        return f"{ty2} {n}"
    return f"{n} {ty2}".strip()


def shield(p):
    """The number on the road sign, for highways. Regional Road 174 is the old Highway 17 to Orléans."""
    n, ty, q = (p["NAME"] or "").strip(), (p["TYPE"] or "").strip(), p["PRUID_L"] == "24"
    if n in ("417", "416", "401", "7", "17", "15", "16", "138", "34", "43") and ty == "HWY":
        return n
    if n == "Regional 174":
        return "174"
    if q and n == "de l'Outaouais":
        return "50"
    if q and ty == "AUT" and n == "de la Gatineau":
        return "5"
    if q and n in ("50", "5", "148", "105", "307", "309", "366", "315", "317", "323", "321"):
        return n
    return ""


# Smaller streets are drawn for Ottawa and for the built-up side of Gatineau across the river.
town = unary_union([city, box(*xy(-75.90, 45.535), *xy(-75.52, 45.38))])
ranks = {i: fetch(STATCAN + f"Road_Network_File/MapServer/{i - 1}", "NAME,TYPE,DIR,RANK,CLASS,PRUID_L") for i in (1, 2, 3, 4)}
groups = {"hwy": [], "main": [], "road": [], "street": []}
labels, signs = defaultdict(list), defaultdict(list)
for rank, feats in ranks.items():
    for f in feats:
        p, g = f["properties"], geo(f).intersection(frame)
        if g.is_empty:
            continue
        s = shield(p)
        fast = s in ("417", "416", "401", "174", "50", "5")
        kind = "hwy" if fast else "main" if rank <= 2 or (rank == 3 and s) else "road" if rank == 3 else "street"
        if kind == "street" and not g.intersects(town):
            continue
        groups[kind].append(g)
        n = road_name(p)
        if s:
            signs[s].append(g)
        elif n and kind != "hwy":
            labels[(n, kind)].append(g)


def merged(lines, tolerance):
    g = unary_union([l for m in lines for l in parts(m) if l.geom_type == "LineString"])
    g = linemerge(g) if g.geom_type != "LineString" else g
    return g.simplify(tolerance)


def sign_spots(lines):
    """Points along a highway where its number can stand, most useful first."""
    g = max(parts(merged(lines, 0.3)), key=lambda l: l.length)
    n = max(1, int(g.length // 45))
    pts = [g.interpolate((i + 0.5) / n, normalized=True) for i in range(n)]
    all_ = [p for l in parts(merged(lines, 0.3)) if l.length > 20 and l is not g for p in [l.interpolate(0.5, normalized=True)]]
    keep = []
    for p in pts + all_:
        if all(p.distance(q) > 26 for q in keep):
            keep.append(p)
    return [[round(p.x, 1), round(p.y, 1)] for p in keep]


def name_spots(lines, apart):
    """Straight stretches where a street name fits: x, y, angle, length."""
    out = []
    for l in sorted(parts(merged(lines, 0.35)), key=lambda l: -l.length):
        c = list(l.coords)
        for a, b in sorted(zip(c, c[1:]), key=lambda s: -math.dist(*s)):
            n = math.dist(a, b)
            if n < 1.6:
                break
            m = Point((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
            if any(m.distance(Point(o[0], o[1])) < apart for o in out):
                continue
            t = math.degrees(math.atan2(b[1] - a[1], b[0] - a[0]))
            t = t - 180 if t > 90 else t + 180 if t < -90 else t
            out.append([round(m.x, 1), round(m.y, 1), round(t), round(n, 1)])
        if len(out) > 14:
            break
    return out


lines = {k: line_path(merged(v, 0.1 if k in ("hwy", "main") else 0.13), 0.4) for k, v in groups.items()}
near = city.buffer(25)
names = {"road": {}, "street": {}}
for (n, kind), g in sorted(labels.items()):
    spots = [s for s in name_spots(g, 18 if kind != "street" else 10) if near.contains(Point(s[0], s[1]))]
    if spots:
        b = names["street" if kind == "street" else "road"]
        b[n] = b.get(n, []) + spots

# ---- places: tier 1 shows on the whole city, 2 and 3 as you move in ----
PLACES = [  # name, French name if different, longitude, latitude, tier, also known as
    ("Downtown", "Centre-ville", -75.6975, 45.4205, 1, "centretown parliament hill parlement colline"), ("Gatineau", "", -75.655, 45.483, 1, ""), ("Kanata", "", -75.905, 45.318, 1, ""), ("Orléans", "", -75.515, 45.468, 1, "orleans"),
    ("Nepean", "", -75.760, 45.332, 1, ""), ("Barrhaven", "", -75.752, 45.273, 1, ""), ("Stittsville", "", -75.924, 45.258, 1, "goulbourn"), ("Gloucester", "", -75.585, 45.395, 1, ""), ("Carp", "", -76.037, 45.345, 1, ""),
    ("Manotick", "", -75.685, 45.226, 1, ""), ("Richmond", "", -75.833, 45.191, 1, ""), ("Osgoode", "", -75.602, 45.147, 1, ""), ("Cumberland", "", -75.408, 45.516, 1, ""),
    ("Hull", "", -75.732, 45.436, 2, ""), ("Aylmer", "", -75.8425, 45.397, 1, ""), ("Chelsea", "", -75.796, 45.504, 1, ""), ("Cantley", "", -75.783, 45.551, 2, ""), ("Rockland", "", -75.292, 45.546, 1, ""), ("Arnprior", "", -76.358, 45.435, 1, ""), ("Almonte", "", -76.195, 45.225, 1, ""), ("Kemptville", "", -75.643, 45.017, 1, ""), ("Embrun", "", -75.277, 45.275, 1, ""), ("Carleton Place", "", -76.144, 45.139, 1, ""), ("Smiths Falls", "", -76.021, 44.903, 1, ""), ("Casselman", "", -75.089, 45.315, 2, ""), ("Winchester", "", -75.350, 45.091, 2, ""), ("Buckingham", "", -75.417, 45.588, 1, ""),
    ("Vanier", "", -75.663, 45.438, 2, ""), ("Bells Corners", "", -75.831, 45.319, 2, ""), ("Greely", "", -75.566, 45.262, 2, ""), ("Metcalfe", "", -75.466, 45.232, 2, ""), ("North Gower", "", -75.717, 45.132, 2, ""), ("Dunrobin", "", -76.024, 45.430, 2, ""), ("Constance Bay", "Baie Constance", -76.082, 45.497, 2, ""), ("Kinburn", "", -76.191, 45.388, 2, ""), ("Fitzroy Harbour", "", -76.212, 45.472, 2, ""), ("Navan", "", -75.426, 45.421, 2, ""), ("Vars", "", -75.349, 45.349, 2, ""), ("Sarsfield", "", -75.357, 45.443, 2, ""), ("Munster", "", -75.936, 45.163, 2, ""), ("Vernon", "", -75.464, 45.160, 2, ""), ("Riverside South", "", -75.680, 45.273, 2, ""), ("Findlay Creek", "", -75.608, 45.314, 2, ""), ("Alta Vista", "", -75.663, 45.386, 2, ""), ("Westboro", "", -75.753, 45.392, 2, ""), ("Britannia", "", -75.797, 45.364, 2, ""), ("Hunt Club", "", -75.668, 45.348, 2, ""), ("Blackburn Hamlet", "", -75.562, 45.432, 2, ""), ("Beacon Hill", "", -75.600, 45.449, 2, ""), ("Airport", "Aéroport", -75.669, 45.322, 2, "macdonald-cartier yow"), ("Centrepointe", "", -75.765, 45.345, 2, "algonquin"),
    ("ByWard Market", "Marché By", -75.6915, 45.4283, 3, "lowertown basse-ville"), ("The Glebe", "Le Glebe", -75.691, 45.402, 3, ""), ("Sandy Hill", "Côte-de-Sable", -75.680, 45.4245, 3, "university of ottawa"), ("Hintonburg", "", -75.7275, 45.4035, 3, "mechanicsville"), ("Little Italy", "Petite Italie", -75.7105, 45.4035, 3, "preston"), ("LeBreton Flats", "Plaines LeBreton", -75.7165, 45.4155, 3, ""), ("Chinatown", "Quartier chinois", -75.7065, 45.4113, 3, "somerset"), ("Overbrook", "", -75.644, 45.427, 3, ""), ("New Edinburgh", "", -75.685, 45.442, 3, ""), ("Rockcliffe Park", "", -75.676, 45.451, 3, ""), ("Manor Park", "", -75.655, 45.451, 3, ""), ("Carlington", "", -75.735, 45.378, 3, ""), ("Bayshore", "", -75.805, 45.349, 3, ""), ("Heron Gate", "", -75.644, 45.375, 3, ""), ("South Keys", "", -75.652, 45.357, 3, ""), ("Old Ottawa South", "Vieil-Ottawa-Sud", -75.686, 45.391, 3, "billings bridge"), ("Old Ottawa East", "Vieil-Ottawa-Est", -75.674, 45.409, 3, "main street"), ("Craig Henry", "", -75.766, 45.331, 3, ""), ("Merivale", "", -75.727, 45.345, 3, ""), ("Greenboro", "", -75.633, 45.366, 3, ""), ("Bridlewood", "", -75.857, 45.290, 3, ""), ("Kanata Lakes", "", -75.921, 45.322, 3, ""), ("Morgan's Grant", "", -75.927, 45.352, 3, ""), ("Half Moon Bay", "", -75.760, 45.248, 3, "stonebridge"), ("Chapman Mills", "", -75.715, 45.273, 3, "strandherd"), ("Leitrim", "", -75.635, 45.328, 3, ""), ("Fallingbrook", "", -75.481, 45.477, 3, ""), ("Avalon", "", -75.470, 45.457, 3, "portobello"), ("Cyrville", "", -75.626, 45.421, 3, ""), ("Elmvale Acres", "", -75.628, 45.394, 3, ""), ("Mooney's Bay", "Baie Mooney", -75.686, 45.369, 3, ""), ("Carlsbad Springs", "", -75.475, 45.367, 3, ""), ("Kars", "", -75.644, 45.150, 3, ""), ("Kenmore", "", -75.414, 45.224, 3, ""), ("Ashton", "", -76.031, 45.157, 3, ""), ("Wateridge", "", -75.633, 45.454, 3, "rockcliffe airbase"),
]
former = {f["properties"]["MUNICIPALN"]: geo(f).buffer(0) for f in fetch(CITY + "AdministrativeAreas/MapServer/1", "MUNICIPALN")}
hoods = [(f["properties"]["NAME"], geo(f).buffer(0)) for f in fetch(CITY + "Neighbourhoods/MapServer/2", "NAME")]


def wards_for(name, pt):
    """Wards that cover a place. For an old city such as Nepean, every ward that lies mostly inside it."""
    if name in ("Orléans", "Barrhaven"):
        return [n for n, w in wards.items() if name in w["name"]]
    if name in ("Nepean", "Gloucester", "Kanata", "Osgoode", "Cumberland"):
        a = former[name]
        return [n for n, w in ward_of.items() if w.intersection(a).area > 0.5 * w.area]
    area = unary_union([g for h, g in hoods if fold(name) in fold(h)]) if any(fold(name) in fold(h) for h, _ in hoods) else pt.buffer(3)
    return [n for n, w in ward_of.items() if w.intersection(area).area > 0.35 * area.area]


def fold(s):
    return re.sub(r"[^a-z]", "", s.lower().replace("é", "e").replace("the ", ""))


places = []
for en, fr, lon, lat, tier, keys in PLACES:
    x, y = xy(lon, lat)
    pt = Point(x, y)
    inside = city.contains(pt)
    e = {"n": en, "x": round(x), "y": round(y), "t": tier}
    if fr: e["fr"] = fr
    if keys: e["k"] = keys
    if inside: e["w"] = sorted(wards_for(en, pt), key=lambda n: ward_of[n].centroid.distance(pt))
    places.append(e)

base = {"water": area_path(water[0], 3) + area_path(water[1], 6), "city": area_path(city.simplify(0.2), 5), "hwy": lines["hwy"], "main": lines["main"], "road": lines["road"], "signs": {k: sign_spots(v) for k, v in signs.items()}, "names": names["road"], "places": places}
json.dump(base, open(OUT + "basemap.json", "w"), ensure_ascii=False, separators=(",", ":"))
# Local streets, in squares of 50 map units, so a phone draws only the ones in view.
local = [geo(f) for f in fetch(STATCAN + "Road_Network_File/MapServer/4", "NAME", bounds="town") if f["properties"]["NAME"]]
cells = defaultdict(list)
for g in local:
    c = g.centroid
    if town.contains(c):
        cells[f"{int(c.x // 50)},{int(c.y // 50)}"].append(g)
cells = {k: line_path(merged(v, 0.12), 0.3) for k, v in sorted(cells.items())}

json.dump({"d": lines["street"], "names": names["street"], "cells": cells}, open(OUT + "streets.json", "w"), ensure_ascii=False, separators=(",", ":"))

for f in ("wards", "basemap", "streets"):
    b = open(f"{OUT}{f}.json", "rb").read()
    print(f, len(b) // 1024, "KB,", len(gzip.compress(b)) // 1024, "KB compressed")
print({k: len(v) for k, v in base.items() if isinstance(v, str)}, {k: len(v) for k, v in base["signs"].items()})
for p in places:
    if p.get("w"): print(p["n"], [wards[w]["name"] for w in p["w"]], end="; ")
