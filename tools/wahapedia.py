"""Rebuild armies.js from Wahapedia's published data export (https://wahapedia.ru/wh40k11ed/the-rules/data-export).

Takes unit names, sizes, points, detachments and enhancements. Rules text is left on Wahapedia, and every unit links there.
Run:  python3 tools/wahapedia.py            downloads the latest export and writes armies.js
      python3 tools/wahapedia.py folder     uses .csv files already in that folder
"""
import csv, io, json, re, sys, urllib.request, collections, pathlib
BASE = "https://wahapedia.ru/wh40k11ed/"
SRC = pathlib.Path(sys.argv[1]) if len(sys.argv) > 1 else None

def rows(name):
    raw = (SRC / f"{name}.csv").read_bytes() if SRC else urllib.request.urlopen(BASE + name + ".csv", timeout=90).read()
    r = csv.reader(io.StringIO(raw.decode("utf-8-sig")), delimiter="|", quoting=csv.QUOTE_NONE)
    head = next(r)
    out = []
    for x in r:
        if len(x) >= len(head) - 1 and x[0]:
            out.append(dict(zip(head, x)))
    return out

clean = lambda s: re.sub(r"\s+", " ", re.sub(r"<[^>]+>", " ", s or "")).strip()
sources = {s["id"]: s for s in rows("Source")}
factions = {f["id"]: f for f in rows("Factions")}
costs, words = collections.defaultdict(list), collections.defaultdict(set)
for k in rows("Datasheets_models_cost"): costs[k["datasheet_id"]].append(k)
chapters = collections.defaultdict(set)
for k in rows("Datasheets_keywords"):
    words[k["datasheet_id"]].add(k["keyword"])
    if k["is_faction_keyword"] == "true": chapters[k["datasheet_id"]].add(k["keyword"])
CHAPTERS = ["Black Templars", "Blood Angels", "Dark Angels", "Deathwatch", "Space Wolves", "Ultramarines", "Imperial Fists", "Crimson Fists", "Iron Hands", "Raven Guard", "Salamanders", "White Scars"]

def price(id):
    """prices as a normal unit, prices as an allied agent, wargear.  Prices: [[from which copy, [[size, points], ...]], ...]"""
    normal, allied, gear, mode, at, tiers, comp = {}, {}, [], "unit", 1, None, []
    tiers = normal
    for k in sorted(costs[id], key=lambda k: int(k["line"])):
        t, c = clean(k["description"]), k["cost"].strip()
        if not c:
            u = t.upper()
            if "ASSIGNED AGENT" in u: tiers, at, mode = allied, 1, "unit"
            elif "AGENTS OF THE IMPERIUM" in u: tiers, at, mode = normal, 1, "unit"
            elif "WARGEAR" in u: mode = "gear"
            elif "UNIT" in u and "COST" in u:
                mode = "unit"; m = re.search(r"(\d+)\s*(?:ST|ND|RD|TH)", u); at = int(m[1]) if m else 1
            elif t and not t.startswith("0 "): comp.append(t)
            continue
        if not re.fullmatch(r"\+?\d+", c): continue
        row = [re.sub(r"^per ", "", t) if mode == "gear" else t, int(c), ", ".join(comp)]
        comp = []
        into = gear if mode == "gear" else tiers.setdefault(at, [])
        if not any(x[:2] == row[:2] for x in into): into.append(row)
    def finish(tiers):
        out = []
        for a in sorted(tiers):
            seen = [r[0] for r in tiers[a]]; opts = []
            for i, (t, c, what) in enumerate(tiers[a]):
                if seen.count(t) > 1:   # same size at two prices: say what is in it
                    first = tiers[min(tiers)]; what = what or (first[i][2] if len(first) == len(tiers[a]) else "")
                    clash.append((id, t, c, what)); t = f"{t}: {what}" if what else t
                opts.append([t, c])
            out.append([a, opts])
        return out
    return finish(normal), finish(allied), [r[:2] for r in gear]

armies, clash, dropped = {}, [], []
for f in factions.values():
    if f["id"] not in ("TL", "UA"): armies[f["id"]] = {"n": f["name"], "slug": f["link"].rstrip("/").split("/")[-1], "units": [], "dets": [], "enh": []}
for d in rows("Datasheets"):
    a = armies.get(d["faction_id"])
    if not a or d["virtual"] == "true": continue
    p, p2, g = price(d["id"])
    if not p: dropped.append(d["name"]); continue
    w, src = words[d["id"]], sources.get(d["source_id"], {}).get("name", "")
    kind = "epic" if "Epic Hero" in w else "line" if "Battleline" in w else "transport" if "Dedicated Transport" in w else "char" if "Character" in w else ""
    group = {"epic": "Epic heroes", "char": "Characters", "line": "Battleline", "transport": "Dedicated transports"}.get(kind) or next((n for k, n in [("Fortification", "Fortifications"), ("Aircraft", "Aircraft"), ("Vehicle", "Vehicles"), ("Monster", "Monsters"), ("Mounted", "Mounted"), ("Beast", "Beasts and swarms"), ("Swarm", "Beasts and swarms")] if k in w), "Infantry")
    u = {"id": d["id"].lstrip("0"), "n": clean(d["name"]), "g": group, "k": kind, "p": p, "l": d["link"].rstrip("/").split("/")[-1]}
    if "Character" in w and kind != "char": u["c"] = 1
    if g: u["w"] = g
    if p2 and p2 != p: u["q"] = p2
    if "Legends" in src or "Forge World" in src: u["x"] = 1
    if d["faction_id"] == "SM":
        ch = [c for c in CHAPTERS if c in chapters[d["id"]]]
        if ch: u["ch"] = ch
    a["units"].append(u)
det = {}
for t in rows("Detachments"):
    if t["faction_id"] in armies and t["dp"].strip().isdigit() and not t["type"]:
        det[t["id"]] = t; armies[t["faction_id"]]["dets"].append([t["id"].lstrip("0"), clean(t["name"]), int(t["dp"]), clean(t["force_disposition"])])
for e in rows("Enhancements"):
    t = det.get(e.get("detachment_id"))
    if t and e["cost"].strip().isdigit(): armies[t["faction_id"]]["enh"].append([e["id"].lstrip("0"), clean(e["name"]), int(e["cost"]), t["id"].lstrip("0"), 1 if e.get("upgrade") == "true" else 0])
order = {g: i for i, g in enumerate(["Epic heroes", "Characters", "Battleline", "Infantry", "Mounted", "Beasts and swarms", "Monsters", "Vehicles", "Dedicated transports", "Aircraft", "Fortifications"])}
for a in armies.values():
    a["units"].sort(key=lambda u: (order[u["g"]], u["n"])); a["dets"].sort(key=lambda t: t[1])
date = rows("Last_update")[0]["last_update"][:10]
out = pathlib.Path(__file__).resolve().parent.parent / "armies.js"
if not out.parent.joinpath("index.html").exists(): out = out.parent / "site" / "armies.js"
# one record per line keeps changes readable
lines = [json.dumps({"date": date})] + [json.dumps({"army": k, **{x: a[x] for x in ("n", "slug", "dets", "enh")}}, ensure_ascii=False, separators=(",", ":")) for k, a in armies.items()] + [json.dumps({"of": k, **u}, ensure_ascii=False, separators=(",", ":")) for k, a in armies.items() for u in a["units"]]
out.write_text("/* Points data from Wahapedia, https://wahapedia.ru. Made by tools/wahapedia.py */\nwindow.ARMIES=[\n" + ",\n".join(lines) + "\n];\n", encoding="utf-8")
print(date, out, out.stat().st_size // 1024, "KB")
for k, a in armies.items(): print(f"{k:4} {a['n']:22} units {len(a['units']):4}  legends {sum('x' in u for u in a['units']):3}  detachments {len(a['dets']):3}  enhancements {len(a['enh'])}")
print("clashing prices", len(clash), clash[:12]); print("no price", dropped)
