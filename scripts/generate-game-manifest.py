#!/usr/bin/env python3
"""Scan ./games and (re)generate games.json. Hand-written metadata is preserved.
Usage: python3 scripts/generate-game-manifest.py"""
import datetime, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
GAMES, COVERS, OUT = (os.path.join(ROOT, *p) for p in (("games",), ("images", "covers"), ("games.json",)))
FILE_RE = re.compile(r"^[A-Za-z0-9][A-Za-z0-9 ._()\-]*\.(z64|n64|v64)$", re.I)
MAGIC = {b"\x80\x37\x12\x40": "z64", b"\x37\x80\x40\x12": "v64", b"\x40\x12\x37\x80": "n64"}
IMG = (".png", ".jpg", ".jpeg", ".webp")

def slug(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")[:60] or "game"

def run(quiet=False):
    log = (lambda *a: None) if quiet else print
    os.makedirs(GAMES, exist_ok=True)
    try:
        old = json.load(open(OUT, encoding="utf-8"))
    except Exception:
        old = []
    by_file = {g["file"]: g for g in old if isinstance(g, dict) and isinstance(g.get("file"), str)}
    files = sorted(f for f in os.listdir(GAMES) if f.lower().endswith((".z64", ".n64", ".v64")))
    taken, out = set(), []
    for f in files:  # keep ids of existing entries stable
        if f in by_file and by_file[f].get("id"):
            taken.add(by_file[f]["id"])
    for f in files:
        if not FILE_RE.match(f):
            log("SKIP  %s: unsafe filename (use letters, numbers, space . _ - ( ) only)" % f); continue
        with open(os.path.join(GAMES, f), "rb") as fh:
            head = fh.read(4)
        if head not in MAGIC:
            log("SKIP  %s: not an N64 ROM header" % f); continue
        if MAGIC[head] != f.rsplit(".", 1)[1].lower():
            log("NOTE  %s: header is %s byte order (fine, the core detects it)" % (f, MAGIC[head]))
        stem = os.path.splitext(f)[0]
        g = dict(by_file.get(f, {}))
        if not g.get("id"):
            base, cand, n = slug(stem), slug(stem), 2
            while cand in taken:
                log("DUP   id '%s' already used, trying '%s-%d'" % (cand, base, n)); cand = "%s-%d" % (base, n); n += 1
            g["id"] = cand; taken.add(cand)
            g["added"] = datetime.date.today().isoformat()
        g["file"] = f
        g.setdefault("title", stem.replace("_", " ").replace("-", " ").strip())
        if not g.get("cover"):
            for e in IMG:
                if os.path.exists(os.path.join(COVERS, stem + e)):
                    g["cover"] = "images/covers/" + stem + e; break
        elif not os.path.exists(os.path.join(ROOT, g["cover"])):
            log("WARN  %s: cover '%s' not found" % (f, g["cover"]))
        out.append(g)
    for f in by_file:
        if f not in files:
            log("GONE  %s is in games.json but not in games/ (removed)" % f)
    out.sort(key=lambda g: g["title"].lower())
    with open(OUT, "w", encoding="utf-8") as fh:
        json.dump(out, fh, indent=2, ensure_ascii=False); fh.write("\n")
    log("games.json written: %d game(s)" % len(out))
    return out

if __name__ == "__main__":
    run()
