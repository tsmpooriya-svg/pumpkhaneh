"""Export relevant products from the old Nirooxen backup into Pumpkhaneh.

Usage (one-off; the output is committed, so this only reruns on a new backup):
  1. tar -xzf nirooxen-snapshot-*.tar.gz -C <work> snapshot/media snapshot/db.dump
  2. pg_restore --data-only -f <work>/data.sql <work>/snapshot/db.dump
  3. python scripts/legacy-dump-to-json.py <work>          # -> <work>/nx.json
  4. git clone <bundle> <work>/repo and copy public/images/products/catalog/*
     into <work>/catalog (shared family photos)
  5. python scripts/import-legacy-catalog.py <work> <project-root>
  6. npx tsx scripts/cut-legacy-photos.mts   (removes the white backgrounds)

Writes src/db/legacy-catalog.json and copies each product's detail.webp to
public/images/products/legacy/<old-product-id>.webp.
"""
import json, os, re, shutil, sys
from collections import Counter

X, ROOT = sys.argv[1], sys.argv[2]
d = json.load(open(os.path.join(X, "nx.json"), encoding="utf8"))
MEDIA = os.path.join(X, "snapshot", "media")
OUT_IMG = os.path.join(ROOT, "public", "images", "products", "legacy")

cats = {c["id"]: c for c in d["categories"]}
brands = {b["id"]: b for b in d["brands"]}

# old category slug -> new category slug
CAT_MAP = {
    "centrifugal-pumps": "centrifugal-pumps",
    "self-priming-pumps": "self-priming-pumps",
    "peripheral-pumps": "peripheral-pumps",
    "twin-impeller-pumps": "twin-impeller-pumps",
    "vertical-multistage": "vertical-multistage",
    "booster-sets": "vertical-multistage",
    "submersible-pumps": "submersible-pumps",
    "engine-pumps": "engine-pumps",
    "circulators": "circulators",
    "pressure-washers": "pressure-washers",
    "fuel-transfer": "pressure-washers",
    "control-sets": "smart-controller",
    "pressure-switches": "pressure-switch",
    "pressure-gauges": "pressure-gauges",
    "instruments": "pump-accessories",
    "vessel-diaphragms": "diaphragm",
    "pressure-vessels": "pressure-tank",
    "expansion-vessels": "pressure-tank",
    "horizontal-tanks": "water-tanks",
    "vertical-tanks": "water-tanks",
    "cubic-tanks": "water-tanks",
    "booklike-tanks": "water-tanks",
    "spherical-tanks": "water-tanks",
    "underthestairs-tanks": "water-tanks",
    "check-valves": "valves",
    "gate-valves": "valves",
    "fittings": "valves",
    "filtration": "pool-chlorine",
}
PUMP_OLD = {"centrifugal-pumps", "self-priming-pumps", "peripheral-pumps", "twin-impeller-pumps",
            "vertical-multistage", "booster-sets", "submersible-pumps", "engine-pumps", "circulators",
            "pressure-washers", "fuel-transfer", "pumps"}


def pump_root_category(name: str) -> str:
    """The old generic «پمپ‌های آب» parent held a mix; route by name."""
    if "دو پروانه" in name:
        return "twin-impeller-pumps"
    if "جتی" in name or "خودمکش" in name:
        return "self-priming-pumps"
    if "محیطی" in name or "PM" in name or "پی ام" in name or "HB-" in name:
        return "peripheral-pumps"
    if "طبقاتی" in name or "کمرکش" in name:
        return "vertical-multistage"
    if "شناور" in name or "کف" in name or "لجن" in name:
        return "submersible-pumps"
    if "سیرکولاتور" in name:
        return "circulators"
    return "centrifugal-pumps"


FIXES = [
    (r"(^|\s)[یب] ک(?=\s)", r"\1یک"),
    (r"پلاست یک ی", "پلاستیکی"),
    (r"کنتاکتمسی", "کنتاکت مسی"),
    (r"دو ت یک هقابلتعمیر", "دوتیکه قابل تعمیر"),
    (r"(^|\s)کفکش", r"\1کف‌کش"),
    (r"^کفش ", "کف‌کش "),
    (r"(^|\s)لجنکش", r"\1لجن‌کش"),
    (r"\(\s+", "("),
    (r"\s+\)", ")"),
    (r"([A-Za-z0-9])\(", r"\1 ("),
    (r"\s-(?=[A-Z])", " "),
    (r"\s{2,}", " "),
]


def clean(name: str) -> str:
    n = name.strip()
    for a, b in FIXES:
        n = re.sub(a, b, n)
    return n.strip()


def slug_clean(slug: str) -> str:
    s = re.sub(r"(^|-)[یب]-ک(?=-)", r"\1یک", slug)
    s = s.replace("پلاست-یک-ی", "پلاستیکی").replace("دو-ت-یک-هقابلتعمیر", "دوتیکه-قابل-تعمیر")
    return s


# Products whose old photo shows a different product (a water tank on a pressure
# tank and on a diaphragm). They fall back to the category drawing instead.
WRONG_PHOTO = {'تیوپ-منبع-تحت-فشار-35-50-lit-d90', 'منبع-۶۰-لیتری'}

items, used_brands, skipped = [], {}, Counter()
os.makedirs(OUT_IMG, exist_ok=True)
img_by = {}
for im in sorted(d["product_images"], key=lambda i: (i["is_primary"] != "t", int(i["position"] or 0))):
    img_by.setdefault(im["product_id"], []).append(im)
spec_by = {}
for s in d["product_specs"]:
    spec_by.setdefault(s["product_id"], []).append(s)

for p in d["products"]:
    old = cats[p["category_id"]]["slug"]
    if old == "pumps":
        new = pump_root_category(p["name"])
    else:
        new = CAT_MAP.get(old)
    if not new:
        skipped[old] += 1
        continue
    is_pump = old in PUMP_OLD
    # every pump goes in (drafts too); elsewhere only what was live on the old site
    if p["status"] == "ARCHIVED" or (p["status"] != "PUBLISHED" and not is_pump):
        skipped["status:" + p["status"]] += 1
        continue

    b = brands.get(p["brand_id"])
    brand_slug = None
    if b:
        brand_slug = b["slug"]
        used_brands[brand_slug] = {"slug": brand_slug, "name": b["name"], "latinName": b["latin_name"],
                                   "country": b["country"], "description": b["description"]}

    image = None
    for im in ([] if slug_clean(p["slug"]) in WRONG_PHOTO else img_by.get(p["id"], [])):
        key = im["storage_key"]
        src = os.path.join(MEDIA, *key.split("/"), "detail.webp") if key else None
        if src and os.path.exists(src):
            dst_name = f"{p['id']}.webp"
            shutil.copyfile(src, os.path.join(OUT_IMG, dst_name))
            image = {"url": f"/images/products/legacy/{dst_name}", "width": int(im["width"] or 0) or None,
                     "height": int(im["height"] or 0) or None, "backdrop": im["backdrop"]}
            break
        url = im["url"] or ""
        if not key and url.startswith("/images/products/catalog/"):
            src = os.path.join(X, "catalog", url.rsplit("/", 1)[1])
            if os.path.exists(src):
                os.makedirs(os.path.join(OUT_IMG, "catalog"), exist_ok=True)
                shutil.copyfile(src, os.path.join(OUT_IMG, "catalog", os.path.basename(src)))
                image = {"url": "/images/products/legacy/catalog/" + os.path.basename(src),
                         "width": int(im["width"] or 0) or None, "height": int(im["height"] or 0) or None,
                         "backdrop": im["backdrop"]}
                break

    specs = [
        {"group": s["group_name"] or "مشخصات فنی", "label": s["label"], "value": s["value"], "unit": s["unit"]}
        for s in sorted(spec_by.get(p["id"], []), key=lambda s: int(s["position"] or 0))
        if s["value"]
    ]
    # the old site stored pump motor power without a unit when it meant horsepower
    for s in specs:
        if s["label"] == "توان موتور" and not s["unit"]:
            s["unit"] = "اسب بخار"
    items.append({
        "slug": slug_clean(p["slug"]),
        "name": clean(p["name"]),
        "category": new,
        "brand": brand_slug,
        "sku": p["sku"],
        "model": p["model"],
        "shortDescription": p["short_description"],
        "price": p["price"],
        "unit": p["unit"] or "عدد",
        "stockStatus": p["stock_status"],
        "minOrderQty": int(p["min_order_qty"] or 1),
        "warrantyMonths": int(p["warranty_months"]) if p["warranty_months"] else None,
        "image": image,
        "specs": specs,
    })

# unique slugs
seen = Counter()
for it in items:
    seen[it["slug"]] += 1
    if seen[it["slug"]] > 1:
        it["slug"] = f"{it['slug']}-{seen[it['slug']]}"

out = {"brands": sorted(used_brands.values(), key=lambda b: b["slug"]), "items": items}
json.dump(out, open(os.path.join(ROOT, "src", "db", "legacy-catalog.json"), "w", encoding="utf8"),
          ensure_ascii=False, indent=0)

print("items", len(items), "brands", len(used_brands))
print("per category", Counter(i["category"] for i in items))
print("no image", sum(1 for i in items if not i["image"]))
print("skipped", skipped)
leftover = [i["name"] for i in items if re.search(r"(^| )[یب] ک |  |\( | \)", i["name"])]
print("name glitches left", leftover[:10])
