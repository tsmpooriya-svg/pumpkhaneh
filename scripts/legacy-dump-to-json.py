"""Parse COPY blocks from the old Nirooxen data dump into JSON."""
import json, re, sys, os

X = sys.argv[1]
src = open(os.path.join(X, "data.sql"), encoding="utf8").read().split("\n")

def unesc(v):
    if v == r"\N":
        return None
    return re.sub(r"\\(.)", lambda m: {"t": "\t", "n": "\n", "r": "\r", "\\": "\\"}.get(m.group(1), m.group(1)), v)

tables = {}
i = 0
while i < len(src):
    m = re.match(r"COPY public\.(\w+) \((.*)\) FROM stdin;", src[i])
    if m:
        name, cols = m.group(1), [c.strip().strip('"') for c in m.group(2).split(",")]
        rows = []
        i += 1
        while src[i] != "\\.":
            vals = src[i].split("\t")
            rows.append(dict(zip(cols, [unesc(v) for v in vals])))
            i += 1
        tables[name] = rows
    i += 1

keep = ["products", "categories", "brands", "product_images", "product_specs"]
out = {k: tables.get(k, []) for k in keep}
json.dump(out, open(os.path.join(X, "nx.json"), "w", encoding="utf8"), ensure_ascii=False)
for k in keep:
    print(k, len(out[k]))

cats = {c["id"]: c for c in out["categories"]}
from collections import Counter
cnt = Counter(p["category_id"] for p in out["products"])
def path(cid):
    names = []
    while cid:
        c = cats[cid]; names.append(c["name"]); cid = c["parent_id"]
    return " > ".join(reversed(names))
for cid, n in sorted(cnt.items(), key=lambda x: path(x[0])):
    print(f"{n:4d}  {path(cid)}  [{cats[cid]['slug']}]")
print("status:", Counter(p["status"] for p in out["products"]))
