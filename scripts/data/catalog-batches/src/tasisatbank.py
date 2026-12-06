"""Convert product data fetched from the tasisatbank.com WooCommerce store API (2026-12-06)
into batch JSONs: Shimge, Ebara, Taifu and Electrogen pumps, Aras pump adapters, package-boiler spare parts.
Only values the store lists (attributes, or "key: value" lines in the short description) become specs.
Usage: python3 -I tasisatbank.py /path/to/raw.json"""
import json, os, re, sys, html
RAW = json.load(open(sys.argv[1]))
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..")
FA = str.maketrans("۰۱۲۳۴۵۶۷۸۹٫", "0123456789.")


def clean(s):
    s = html.unescape(html.unescape(s or "")).replace("‏", "").replace("&lt;/li&gt;", "")
    s = re.sub(r"<[^>]*>", "", s)
    return re.sub(r"\s+", " ", s).strip()


def num_text(s):
    return clean(s).translate(FA)


def dump(name, code, brands, cats, products):
    seen = set()
    for p in products:
        assert p["slug"] not in seen, p["slug"]
        seen.add(p["slug"])
    json.dump({"code": code, "brands": brands, "categories": cats, "products": products},
              open(os.path.join(OUT, name + ".json"), "w"), ensure_ascii=False, indent=1)
    print(name, len(products))


WORDNUM = {"یک و نیم": 1.5, "یک‌ونیم": 1.5, "نیم": 0.5, "ربع": 0.25, "سه چهارم": 0.75, "یک": 1, "دو": 2,
           "سه": 3, "چهار": 4, "پنج": 5, "شش": 6, "هفت": 7, "هشت": 8, "ده": 10}


def first_num(s):
    s = num_text(s)
    m = re.search(r"\d+(?:\.\d+)?", s)
    if m:
        return float(m.group())
    for w, v in sorted(WORDNUM.items(), key=lambda kv: -len(kv[0])):
        if re.search(r"(^|\s)" + w + r"(\s|$)", s):
            return v
    return None


def fmt(x):
    return ("%.3f" % x).rstrip("0").rstrip(".")


def inch(s):
    """'1 1/2 اینچ', '1 و ¼ اینچ', '2.5' -> decimal inches"""
    s = num_text(s).replace("¼", "1/4").replace("½", "1/2").replace("¾", "3/4").replace(" و ", " ")
    m = re.fullmatch(r"(\d)\.(\d) (\d)", s.strip())  # store typo: '1.4 1' means 1 1/4
    if m:
        return int(m.group(3)) + int(m.group(1)) / int(m.group(2))
    m = re.search(r"(\d+)[\s.\-]+(\d)/(\d)", s)
    if m:
        return int(m.group(1)) + int(m.group(2)) / int(m.group(3))
    m = re.search(r"(?<![\d.])(\d)/(\d)", s)
    if m:
        return int(m.group(1)) / int(m.group(2))
    m = re.search(r"\d+(?:\.\d+)?", s)
    return float(m.group()) if m else None


SKIP_KEY = re.compile(r"برند|ارسال|^مناسب$|قابلیت ارسال|محصولات")
JUNK_VAL = re.compile(r"طبق تعرفه|^دارد به اقصی")


def pairs(item):
    out = [(clean(k), clean(v)) for k, v in item["attrs"].items()]
    for line in clean_lines(item["short"]):
        m = re.match(r"([^:]{2,32}?)\s*:\s*(.{1,80})$", line)
        if m:
            out.append((m.group(1).strip(), m.group(2).strip()))
    return out


def clean_lines(s):
    return [clean(x) for x in html.unescape(s or "").split("\n") if clean(x)]


def pump_specs(item):
    specs, have, model = [], set(), None

    def add(label, value, unit=None):
        if label in have or value in (None, ""):
            return
        have.add(label)
        specs.append([label, value, unit] if unit else [label, value])

    for k, v in pairs(item):
        if not v or SKIP_KEY.search(k) or JUNK_VAL.search(v):
            continue
        n = first_num(v)
        if k == "مدل دستگاه" or k == "مدل":
            model = model or v
        elif re.search(r"مکش", k):
            if n: add("حداکثر عمق مکش", fmt(n), "متر")
        elif re.search(r"دبی|آبدهی|آب‌دهی", k):
            t = num_text(v)
            if n is None:
                continue
            if "دقیقه" in t:
                add("دبی", fmt(n), "لیتر بر دقیقه")
            elif "لیتر" in t and "ساعت" in t:
                add("دبی", fmt(n / 1000), "متر مکعب بر ساعت")
            elif "مکعب" in t or "m3" in k or re.fullmatch(r"[\d.]+", t):
                add("دبی", fmt(n), "متر مکعب بر ساعت")
        elif re.search(r"هد|ارتفاع (پمپاژ|آبدهی|پرتاب)|^حداکثر ارتفاع", k):
            if n: add("هد", fmt(n), "متر")
        elif re.search(r"توان|قدرت", k):
            t = num_text(v)
            if n is None:
                continue
            if "کیلووات" in t or "kw" in t.lower():
                add("توان موتور", fmt(n), "کیلووات")
            elif "وات" in t or k.endswith("W"):
                if "مصرفی" in k:
                    add("توان مصرفی", fmt(n), "وات")
                else:
                    add("توان موتور", fmt(n / 1000), "کیلووات")
            elif "اسب" in t or "hp" in k or "اسب" in k:
                add("توان (اسب بخار)", fmt(n), "اسب بخار")
        elif re.search(r"برق مصرفی|فاز|ولتاژ|الکتروموتور", k):
            t = num_text(v)
            if "سه" in t or "3ø" in t or "380" in t:
                add("فاز برق", "سه‌فاز")
            elif "تک" in t or "1ø" in t or re.search(r"\b220\b|\b230\b", t):
                add("فاز برق", "تک‌فاز")
            m = re.search(r"\b(220|230|380|400)\b", t)
            if m: add("ولتاژ", m.group(1), "ولت")
            m = re.search(r"(\d{4})\s*دور", t)
            if m: add("دور موتور", m.group(1), "دور بر دقیقه")
        elif re.search(r"جنس (بدنه|پوسته)", k):
            add("جنس بدنه", v)
        elif "جنس پروانه" in k or k == "جنس-پروانه":
            add("جنس پروانه", v)
        elif re.search(r"جنس (شفت|محور)", k):
            add("جنس شفت", v)
        elif re.search(r"جنس موتور|سیم ?پیچ|جنس سیم", k):
            add("سیم‌پیچ موتور", v)
        elif re.search(r"حفاظت", k):
            m = re.search(r"IPX?\d+", v.upper())
            if m: add("کلاس حفاظت", m.group())
        elif re.search(r"عایق", k):
            m = re.search(r"\b[BFH]\b", v.upper())
            if m: add("کلاس عایق موتور", m.group())
        elif re.search(r"^دور|سرعت گردش", k):
            m = re.search(r"\d{3,4}", num_text(v))
            if m: add("دور موتور", m.group(), "دور بر دقیقه")
        elif re.search(r"خروجی", k) and not re.search(r"ورودی", k):
            x = inch(v)
            if x: add("سایز خروجی", fmt(x) + " اینچ")
        elif re.search(r"سایز اتصالات|ورودی|دهانه|قطر لوله", k):
            x = inch(v)
            if x: add("سایز اتصال", fmt(x), "اینچ")
        elif re.search(r"دمای محیط|استفاده در محیط", k):
            if n: add("حداکثر دمای محیط", fmt(n) + " درجه سانتی‌گراد")
        elif re.search(r"دما", k):
            if n: add("حداکثر دمای سیال", fmt(n), "درجه سانتی‌گراد")
        elif re.search(r"فشار", k) and "راه انداز" not in k:
            if n: add("حداکثر فشار کاری", fmt(n), "بار")
        elif re.search(r"گارانتی", k):
            add("گارانتی", v)
        elif k == "کشور سازنده":
            add("کشور سازنده", v)
        elif re.search(r"آب ?بند", k):
            add("آب‌بندی", v)
        elif re.search(r"PH", k, re.I) or k == "مقدار PH":
            add("محدوده PH سیال", v)
        elif k in ("نام سری", "سری الکتروژن"):
            add("سری", v)
        elif k in ("فلوتر", "خازن", "مسیربای پس", "قابلیت غوطه‌ور شدن", "تعداد پروانه", "عمق غوطه وری", "جنس پایه"):
            add(k, v)
        elif k in ("نوع پمپ", "نوع"):
            pass
    name = clean(item["name"]).translate(FA)
    m = re.search(r"(\d+(?:\.\d+)?)\s*متری", name)
    if m: add("هد", m.group(1), "متر")
    m = re.search(r"(\d+(?:\.\d+)?)\s*وات", name)
    if m and "توان مصرفی" not in have: add("توان مصرفی", m.group(1), "وات")
    m = re.search(r"((?:\d+(?:\.\d+)?)|نیم|یک و نیم|یک|دو و نیم|دو|سه|چهار|پنج)\s*اسب", name)
    if m and not have & {"توان موتور", "توان (اسب بخار)"}:
        hp = {"دو و نیم": 2.5}.get(m.group(1)) or first_num(m.group(1))
        if hp: add("توان (اسب بخار)", fmt(hp), "اسب بخار")
    m = re.search(r"(\d+(?:\s+\d/\d)?)\s*اینچ", name)
    if m and re.search(r"کف ?کش|شناور|لجن", name): add("سایز خروجی", fmt(inch(m.group(1))) + " اینچ")
    if "سه فاز" in name: add("فاز برق", "سه‌فاز")
    elif re.search(r"تک ?فاز", name): add("فاز برق", "تک‌فاز")
    return specs, model


def pump_category(name, cats):
    s = name + " " + " ".join(cats)
    if "طبقاتی" in s or "بوستر" in name:
        return "vertical-multistage"
    if re.search(r"سیرکولاتور|زیر آبگرمکن|سایلنت", s):
        return "circulators"
    if re.search(r"کف ?کش|لجن|شناور|فاضلاب", s):
        return "submersible-pumps"
    if "جتی" in name:
        return "self-priming-pumps"
    if "محیطی" in name:
        return "peripheral-pumps"
    if re.search(r"دو ?پروانه", name):
        return "twin-impeller-pumps"
    return "centrifugal-pumps"


KIND = {"vertical-multistage": "پمپ طبقاتی", "circulators": "پمپ سیرکولاتور", "submersible-pumps": "پمپ کف‌کش/شناور",
        "self-priming-pumps": "پمپ جتی", "peripheral-pumps": "پمپ محیطی", "twin-impeller-pumps": "پمپ دوپروانه",
        "centrifugal-pumps": "پمپ بشقابی"}


def latin_model(name):
    name = re.sub(r"(?i)\b(shimge|ebara|taifu|electrogen|aras)\b", "", name)
    toks = re.findall(r"[A-Za-z0-9][A-Za-z0-9.\-/]*(?:\s+[0-9][A-Za-z0-9.\-/]*)*", num_text(name))
    toks = [t for t in toks if not re.fullmatch(r"(Shimge|SHIMGE|Ebara|EBARA|TAIFU|Taifu|Electrogen|Aras|[\d.]+)", t)]
    return max(toks, key=len) if toks else None


def slugify(s):
    return re.sub(r"[^a-z0-9]+", "-", s.lower()).strip("-")


def short_for(cat, specs):
    d = {s[0]: s for s in specs}
    bits = [KIND[cat]]
    if "توان موتور" in d:
        bits.append(d["توان موتور"][1] + " کیلووات")
    elif "توان (اسب بخار)" in d:
        bits.append(d["توان (اسب بخار)"][1] + " اسب")
    elif "توان مصرفی" in d:
        w = float(d["توان مصرفی"][1])
        bits.append(fmt(w / 1000) + " کیلووات" if w >= 1000 else d["توان مصرفی"][1] + " وات")
    if "فاز برق" in d:
        bits.append(d["فاز برق"][1])
    if "دبی" in d:
        u = "لیتر در دقیقه" if d["دبی"][2] == "لیتر بر دقیقه" else "مترمکعب در ساعت"
        bits.append(f"دبی تا {d['دبی'][1]} {u}")
    if "هد" in d:
        bits.append(f"هد تا {d['هد'][1]} متر")
    return "، ".join(bits) + "."


def pump_batch(group, brand, prefix, skip_models=()):
    prods, seen = [], set()
    for it in RAW[group]:
        name = clean(it["name"]).translate(FA)
        if not re.search(r"پمپ|کفکش|کف کش|شناور|لجن", name):
            continue
        specs, model = pump_specs(it)
        lm = latin_model(name)
        model = lm or model
        if not model or any(m.lower() in model.lower().replace(" ", "") for m in skip_models):
            continue
        cat = pump_category(name, it["cats"])
        slug = f"{prefix}-{slugify(model)}"
        if "سه فاز" in name or "سه‌فاز" in name:
            slug += "-3ph"
        elif "تکفاز" in name or "تک فاز" in name:
            slug += "-1ph"
        if slug in seen:
            slug += f"-{it['id']}"
        seen.add(slug)
        prods.append(dict(slug=slug, name=name, model=model, brand=brand, category=cat,
                          image="/images/products/parts/pump.svg", short=short_for(cat, specs), specs=specs))
    return prods


# ---------- pumps ----------
shimge = pump_batch("شیمجه", "shimge", "shimge")
dump("shimge", "cb-shimge",
     [dict(slug="shimge", name="شیمجه", latinName="SHIMGE", country="چین",
           description="پمپ‌های خانگی، طبقاتی، سیرکولاتور، کف‌کش و شناور شیمجه.")], [], shimge)
ebara = pump_batch("ابارا", "ebara", "ebara", skip_models=("PM80",))
dump("ebara", "cb-ebara", [], [], ebara)
others = pump_batch("تایفو", "taifu", "taifu") + pump_batch("الکتروژن", "electrogen", "electrogen")
dump("taifu-electrogen", "cb-taifu-electrogen",
     [dict(slug="taifu", name="تایفو", latinName="TAIFU", country="چین",
           description="پمپ‌های خانگی، کف‌کش، لجن‌کش و شناور تایفو."),
      dict(slug="electrogen", name="الکتروژن", latinName="Electrogen", country="ایران",
           description="پمپ‌های بشقابی، دوپروانه، محیطی، جتی و سایلنت الکتروژن.")], [], others)

# ---------- Aras pump adapters (واسطه پمپ) ----------
adapters = []
for it in RAW["واسطه پمپ"]:
    name = clean(it["name"]).translate(FA)
    m = re.search(r"ارس\s+([\d\s/]+?)\s*اینچ\s*(?:مدل\s*)?([A-Z0-9]+)", name)
    if not m:  # 'مدل تبدیلی' lists no size
        continue
    size, series = inch(m.group(1)), m.group(2)
    specs = [["سایز اتصال", fmt(size), "اینچ"], ["سری پمپ", series], ["جنس پروانه", "باکالیت"],
             ["کشور سازنده", "ایران"], ["گارانتی", "12 ماه، صنایع پمپ ارس"]]
    adapters.append(dict(slug=f"aras-adapter-{slugify(fmt(size))}in-{series.lower()}", name=name,
                         model=f'{fmt(size)}" {series}', brand="aras", category="adapter",
                         image="/images/products/parts/adapter.svg",
                         short=f"واسطه پمپ {fmt(size)} اینچ ارس برای سیرکولاتورهای سری {series}.", specs=specs))
dump("aras-adapters", "cb-aras-adapters", [], [], adapters)

# ---------- package boiler spare parts ----------
BOILER = [("بوتان", "butane", "Butane", "ایران"), ("شوفاژکار", "chauffagekar", "Chauffagekar", "ایران"),
          ("لورچ", "lorch", "Lorch", "ایران"), ("ایساتیس", "isatis", "Isatis", "ایران"),
          ("آریستون", "ariston", "Ariston", "ایتالیا"), ("فرولی", "ferroli", "Ferroli", "ایتالیا"),
          ("ایرتورپن", "irtorpen", "Irtorpen", "ایران"), ("بوش", "bosch", "Bosch", "آلمان"),
          ("ایمرگاس", "immergas", "Immergas", "ایتالیا"), ("بیتا", "bita", "Bita", "ایران"),
          ("کالورپک", "calorpak", "Calorpak", "ایران"), ("تاچی", "tachi", "Tachi", "ایران"),
          ("ویزمن", "viessmann", "Viessmann", "آلمان"), ("ایران رادیاتور", "iran-radiator", None, None),
          ("ام آی تری", "mi3", "MI3", "ایران"), ("نوژان", "nojan", "Nojan", "ایران"),
          ("گراندفوس", "grundfos", None, None), ("ویلو", "wilo", None, None),
          ("IRG", "irg", "IRG", "ایران"), ("وایلانت", "vaillant", "Vaillant", "آلمان"), ("اخگر", "akhgar", "Akhgar", "ایران")]
PART = [("مبدل", "heat-exchanger", "مبدل"), ("پرشر سوئیچ", "pressure-switch", "پرشر سوئیچ"),
        ("مشعل", "burner", "مشعل"), ("منبع انبساط", "expansion-vessel", "منبع انبساط"),
        ("دودکش", "flue", "دودکش"), ("روتور", "pump-rotor", "روتور پمپ"), ("پمپ", "pump", "پمپ"),
        ("شیر پرکن", "fill-valve", "شیر پرکن"), ("شیر گاز", "gas-valve", "شیر گاز"), ("فن", "fan", "فن"),
        ("جرقه زن", "igniter", "جرقه‌زن"), ("سنسور", "sensor", "سنسور"), ("شیر تخلیه", "drain-valve", "شیر تخلیه"),
        ("برد", "board", "برد"), ("فلومتر", "flow-meter", "فلومتر"), ("فلوسوئیچ", "flow-switch", "فلوسوئیچ"),
        ("لوازم نصب", "install-kit", "لوازم نصب")]
IMG = {"heat-exchanger": "pipe", "pressure-switch": "pressure", "burner": "burner", "expansion-vessel": "tank",
       "flue": "pipe", "pump-rotor": "impeller", "pump": "pump", "fill-valve": "valve", "gas-valve": "gas",
       "fan": "fan", "igniter": "relay", "sensor": "thermostat", "drain-valve": "valve", "board": "smart",
       "flow-meter": "pressure", "flow-switch": "pressure", "install-kit": "valve"}


def part_kind(name, cats):
    sub = [c for c in cats if c.endswith(" پکیج") and c not in ("قطعات پکیج",)]
    s = " ".join(sub) + " " + name
    for fa, slug, label in PART:
        if fa in s:
            return slug, label
    return "misc", "قطعه"


def part_specs(it):
    specs, have = [], set()

    def add(label, value, unit=None):
        if label in have or not value:
            return
        have.add(label)
        specs.append([label, value, unit] if unit else [label, value])

    for k, v in pairs(it):
        if not v or SKIP_KEY.search(k) or JUNK_VAL.search(v) or "ارسال" in v or re.search(r"[”“<>;=]|style|none", k + v):
            continue
        n = first_num(v)
        if k.startswith("مناسب"):
            continue
        if re.search(r"توان", k) and "وات" in v and n:
            add("توان مصرفی", fmt(n), "وات")
        elif re.search(r"هد", k) and n:
            add("هد", fmt(n), "متر")
        elif re.search(r"وزن", k):
            if n: add("وزن", fmt(n), "کیلوگرم")
        elif re.search(r"ولتاژ|برق مصرفی", k):
            m = re.search(r"\b(12|24|220|230)\b", num_text(v))
            if m: add("ولتاژ", m.group(1), "ولت")
        elif re.search(r"فشار", k):
            if n: add("حداکثر فشار کاری", fmt(n), "بار")
        elif re.search(r"جنس بدنه", k):
            add("جنس بدنه", v)
        elif re.search(r"جنس پروانه", k):
            add("جنس پروانه", v)
        elif re.search(r"حجم", k):
            if n: add("حجم", fmt(n), "لیتر")
        elif re.search(r"گارانتی", k):
            add("گارانتی", v)
        elif len(k) <= 28 and len(v) <= 60 and k not in ("نوع پکیج",):
            add(k, v)
    return specs


boiler_brands, parts, seen = {}, [], set()
for it in RAW["پکیج"]:
    if "قطعات پکیج" not in it["cats"]:
        continue
    name = clean(it["name"]).translate(FA)
    hit = next((b for b in BOILER if b[0] in name), None)
    if not hit:
        attr = clean(it["attrs"].get("برند", ""))
        hit = next((b for b in BOILER if b[0] in attr), None)
    if not hit:
        continue
    fa, bslug, latin, country = hit
    if latin:
        boiler_brands[bslug] = dict(slug=bslug, name=fa, latinName=latin, country=country,
                                    description=f"قطعات یدکی پکیج {fa}.")
    kind, label = part_kind(name, it["cats"])
    specs = [["مناسب برای", f"پکیج {fa}"]] + part_specs(it)
    named = any(name.startswith(x[0]) or name.startswith("پرشر سوئیچ") and kind == "pressure-switch" for x in PART)
    head = f"{label} پکیج {fa}" if named else f"قطعه مخصوص پکیج {fa}"
    lm = latin_model(re.sub(r"(?i)\b(Lorch|Isatis|Ariston|Ferroli|Bosch|Immergas|viessmann|MI3|Tachi|Grundfos|Wilo|IRG)\b", "", name))
    slug = f"{bslug}-boiler-{kind}" + (f"-{slugify(lm)}" if lm else "")
    if slug in seen:
        slug += f"-{it['id']}"
    seen.add(slug)
    parts.append(dict(slug=slug, name=name, model=lm or "", brand=bslug, category="boiler-parts",
                      image=f"/images/products/parts/{IMG.get(kind, 'valve')}.svg",
                      short=head + (f" ({lm})" if lm else "") + "؛ قطعه یدکی برای تعمیر پکیج دیواری و زمینی.",
                      specs=specs))
dump("boiler-parts", "cb-boiler-parts", sorted(boiler_brands.values(), key=lambda b: b["slug"]),
     [dict(slug="boiler-parts", name="قطعات پکیج", parent="boiler-room",
           description="مبدل، پمپ و روتور، فن، برد، شیر گاز، پرشر سوئیچ، منبع انبساط و دیگر قطعات یدکی پکیج دیواری و زمینی.")],
     parts)
