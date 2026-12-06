"""Convert product data fetched from the hyper-tajhiz.ir WooCommerce store API (2026-12-06)
into batch JSONs: tanks (Whale, Kariz, Hamak, Emra), circulators (Aras, Pump Tehran, Azad Alborz), Leo pumps.
Usage: python3 hyper_tajhiz.py /path/to/raw.json"""
import json, os, re, sys, html
RAW=json.load(open(sys.argv[1]))
OUT=os.path.join(os.path.dirname(__file__),"..")
FA=str.maketrans("۰۱۲۳۴۵۶۷۸۹","0123456789")
def clean(s): return re.sub(r"\s+"," ",html.unescape(s or "").replace("“","").replace("”","").replace("″","\"")).strip()
def num(s): return clean(s).translate(FA)
def dump(name,code,brands,cats,products):
    seen=set()
    for p in products:
        assert p["slug"] not in seen,p["slug"]; seen.add(p["slug"])
    json.dump({"code":code,"brands":brands,"categories":cats,"products":products},open(os.path.join(OUT,name+".json"),"w"),ensure_ascii=False,indent=1)
    print(name,len(products))

# ---------- pressure tanks ----------
TANK="/images/products/parts/tank.svg"
TB={"کاریز":"kariz","وال":"whale","هاماک":"hamak"}
tanks=[]
def tank_specs(a):
    s=[]
    g=lambda k:num(a.get(k,""))
    if g("ظرفیت مخزن (L)"): s.append(["حجم",g("ظرفیت مخزن (L)"),"لیتر"])
    if g("حداکثر فشار کاری (bar)"): s.append(["حداکثر فشار کاری",g("حداکثر فشار کاری (bar)"),"بار"])
    if g("فشار باد اولیه (bar)"): s.append(["فشار پیش‌شارژ",g("فشار باد اولیه (bar)"),"بار"])
    if g("سایز اتصال ورودی (inch)"): s.append(["سایز اتصال",g("سایز اتصال ورودی (inch)"),"اینچ"])
    if a.get("وضعیت فشارسنج"): s.append(["فشارسنج (درجه)",clean(a["وضعیت فشارسنج"])])
    if a.get("وضعیت بوشن"): s.append(["بوشن",clean(a["وضعیت بوشن"])])
    if a.get("نحوه نصب"): s.append(["نوع نصب",clean(a["نحوه نصب"])])
    tube=" ".join(x for x in [clean(a.get("جنس تیوپ","")),clean(a.get("برند تیوپ",""))] if x)
    if tube: s.append(["تیوپ (دیافراگم)",tube])
    if a.get("استاندارد بهداشتی تیوپ"): s.append(["استاندارد تیوپ",clean(a["استاندارد بهداشتی تیوپ"])])
    body=" ".join(x for x in [clean(a.get("جنس بدنه",a.get("متریال بدنه",""))),("ورق "+clean(a["سازنده ورق بدنه"])) if a.get("سازنده ورق بدنه") else ""] if x)
    if body: s.append(["جنس بدنه",body])
    if a.get("نوع رنگ بدنه"): s.append(["رنگ بدنه",clean(a["نوع رنگ بدنه"])])
    if g("حداکثر دمای مجاز سیال (°C)"): s.append(["حداکثر دمای سیال",g("حداکثر دمای مجاز سیال (°C)"),"درجه سانتی‌گراد"])
    if g("قطر مخزن (mm)"): s.append(["قطر مخزن",g("قطر مخزن (mm)"),"میلی‌متر"])
    if g("ارتفاع کلی مخزن (mm)"): s.append(["ارتفاع",g("ارتفاع کلی مخزن (mm)"),"میلی‌متر"])
    if g("وزن خالص (kg)"): s.append(["وزن",g("وزن خالص (kg)"),"کیلوگرم"])
    if a.get("صافی ورودی منبع"): s.append(["صافی ورودی",clean(a["صافی ورودی منبع"])])
    if a.get("گارانتی"): s.append(["گارانتی",clean(a["گارانتی"])])
    return s
for fa,slug in TB.items():
    for p in RAW[fa]:
        a=p["attrs"]; name=clean(p["name"]).translate(FA); vol=num(a.get("ظرفیت مخزن (L)",""))
        kind=[]
        if "درجه" in name: kind.append("gauge")
        if "بوشن" in name: kind.append("bushing")
        if "پایه" in name: kind.append("stand")
        if "افقی" in name: kind.append("horizontal")
        if not kind: kind.append("plain")
        desc="درجه‌دار" if "gauge" in kind else "ساده"
        short=f"منبع دیافراگمی {vol} لیتری {desc}"+("، بوشن‌دار" if "bushing" in kind else "")+("، افقی" if "horizontal" in kind else "")+"؛ استارت‌های پمپ رو کم می‌کنه و فشار آب رو یکنواخت نگه می‌داره."
        tanks.append(dict(slug=f"{slug}-tank-{vol}l-{'-'.join(kind)}",name=name,model=f"{vol}L",brand=slug,category="pressure-tank",image=TANK,short=short,specs=tank_specs(a)))
# Emra: one store listing with a variant list (capacity / gauge / pressure class)
for v in [clean(x).translate(FA) for x in RAW["امرا"][0]["attrs"]["منبع تحت فشار مدل"].split(" / ")]:
    m=re.match(r"(\d+) لیتری (.*?)\s*(\d+) بار",v); vol,mid,bar=m.group(1),m.group(2).strip(),m.group(3)
    gauge="درجه دار" in mid; horiz="افقی" in mid
    kind=("gauge" if gauge else "plain")+("-horizontal" if horiz else "")
    label=("درجه‌دار" if gauge else "ساده")+(" افقی پلیت‌دار" if horiz else "")
    tanks.append(dict(slug=f"emra-tank-{vol}l-{kind}-{bar}bar",name=f"منبع تحت فشار {vol} لیتری {label} {bar} بار امرا",model=f"{vol}L {bar}bar",brand="emra",category="pressure-tank",image=TANK,
      short=f"منبع دیافراگمی {vol} لیتری {label} با فشار کاری {bar} بار.",
      specs=[["حجم",vol,"لیتر"],["حداکثر فشار کاری",bar,"بار"],["فشارسنج (درجه)","مجهز به فشارسنج" if gauge else "بدون فشارسنج"]]+([["نوع نصب","افقی"]] if horiz else [])))
dump("tanks","cb-tanks",[
  dict(slug="kariz",name="کاریز",latinName="Kariz",country="ایران",description="منبع تحت فشار دیافراگمی با تیوپ SE.FA ایتالیا و ورق فولاد مبارکه."),
  dict(slug="hamak",name="هاماک",latinName="Hamak",country="ایران",description="منبع تحت فشار دیافراگمی هاماک گستر با تیوپ EPDM ساخت SE.FA ایتالیا."),
  dict(slug="emra",name="امرا",latinName="Emra",country="ایران",description="منبع تحت فشار دیافراگمی از ۲۴ تا ۵۰۰۰ لیتر در کلاس‌های ۶، ۱۰، ۱۶ و ۲۵ بار.")],[],tanks)

# ---------- circulators (store data has typos in HP, so HP is taken per model series) ----------
CIRC="/images/products/parts/pump.svg"
HP={"S100":"1/8","HV":"1/6","LD":"1/6","S45":"1/3","A6":"1","A7":"1.5","PD37":"3/4","PD38":"1"}
rows={"aras":[("LD","2 1/2","1"),("LD","3","1"),("PD38","3","1"),("PD37","3","1"),("PD40","3","3","1.5"),("PD40","3","1","1.5"),("A7","2","3"),("A7","2","1"),("A6","2","3"),("A6","2","1"),("AA","2","1","3/4"),("AA","2","1","1/2"),("AA","1 1/2","1","1/2"),("HV","2","1"),("S100","1 1/4","1"),("S100","1","1")],
 "pump-tehran":[("S100","1 1/4","1"),("S100","1","1"),("A6","2","1"),("A6","2","3"),("A7","2","1"),("A7","2","3"),("PD38","3","3"),("PD38","3","1"),("PD37","3","1"),("S45","2 1/2","1"),("AA","2","1","3/4"),("AA","2","1","1/2"),("AA","1 1/2","1","1/2"),("HV","2","1"),("HV","1 1/2","1")],
 "azad-alborz":[("S45","2 1/2","1"),("AA","2","1","3/4"),("AA","1 1/4","1","1/2"),("PD38","3","1"),("PD37","3","1"),("PD37","3","3"),("PD40","3","3","2"),("PD40","3","1","2"),("A6","2","1"),("A6","2","3"),("A7","2","1"),("A7","2","3"),("AA","1 1/2","1","1/2"),("AA","2","1","1/2"),("HV","1 1/2","1"),("HV","2","1"),("S100","1 1/4","1"),("S100","1","1")]}
WAR={"aras":"1 سال گارانتی و 10 سال خدمات پس از فروش","pump-tehran":"2 سال گارانتی و 10 سال خدمات پس از فروش","azad-alborz":"1 سال گارانتی"}
NAME={"aras":"ارس","pump-tehran":"پمپ تهران (بلندکاست)","azad-alborz":"آزاد البرز"}
circ=[]
for b,lst in rows.items():
    for r in lst:
        ser,size,ph=r[:3]; hp=r[3] if len(r)>3 else HP.get(ser)
        phase="سه‌فاز" if ph=="3" else "تک‌فاز"
        sz=size.replace(" ","-")
        slug=f"{b}-circ-{ser.lower()}-{sz.replace('/','_')}"+(f"-{hp.replace('/','_')}hp" if ser in("AA","PD40") else "")+("-3ph" if ph=="3" else "")
        specs=[["سایز اتصال",{"1 1/4":"1.25","1 1/2":"1.5","2 1/2":"2.5"}.get(size,size),"اینچ"],["فاز برق",phase]]
        if hp: specs.insert(0,["توان (اسب بخار)",hp,"اسب بخار"])
        specs.append(["نوع اتصال","فلنجی"]); specs.append(["گارانتی",WAR[b]])
        circ.append(dict(slug=slug,name=f"پمپ سیرکولاتور خطی {NAME[b]} {ser} {size} اینچ {phase}"+(f" {hp} اسب" if ser in("AA","PD40") else ""),
            model=f"{ser} {size}\"",brand=b,category="circulators",image=CIRC,
            short=f"سیرکولاتور خطی فلنجی {size} اینچ برای گردش آب گرم موتورخونه؛ {phase}"+(f"، {hp} اسب" if hp else "")+".",specs=specs))
dump("circulators-iran","cb-circ",[
  dict(slug="aras",name="ارس",latinName="Aras",country="ایران",description="پمپ سیرکولاتور خطی فلنجی برای موتورخانه."),
  dict(slug="azad-alborz",name="آزاد البرز",latinName="Azad Alborz",country="ایران",description="پمپ سیرکولاتور خطی فلنجی برای موتورخانه.")],[],circ)

# ---------- Leo ----------
leo=[]
CAT={"پمپ طبقاتی عمودی":"vertical-multistage","پمپ طبقاتی افقی":"vertical-multistage","پمپ سانتریفیوژ":"centrifugal-pumps","پمپ سیرکولاتور لئو":"circulators"}
def leo_specs(a):
    g=lambda k:num(a.get(k,""))
    s=[]
    if g("توان الکتروموتور (W)"):
        w=float(g("توان الکتروموتور (W)")); s.append(["توان موتور",f"{w/1000:g}","کیلووات"])
    if g("توان الکتروموتور (HP)"): s.append(["توان (اسب بخار)",g("توان الکتروموتور (HP)"),"اسب بخار"])
    if g("حداکثر دبی پمپ (m³/h)"): s.append(["دبی",g("حداکثر دبی پمپ (m³/h)"),"متر مکعب بر ساعت"])
    if g("حداکثر هد پمپ (m)"): s.append(["هد",g("حداکثر هد پمپ (m)"),"متر"])
    if g("دبی نامی پمپ (m³/h)"): s.append(["نقطه کار نامی",f"{g('دبی نامی پمپ (m³/h)')} مترمکعب در ساعت در هد {g('هد پمپ در دبی نامی (m)')} متر"])
    if a.get("نوع برق ورودی"): s.append(["فاز برق",clean(a["نوع برق ورودی"])])
    if g("ولتاژ ورودی برق (V)"): s.append(["ولتاژ",g("ولتاژ ورودی برق (V)"),"ولت"])
    if g("دور الکتروموتور (RPM)"): s.append(["دور موتور",g("دور الکتروموتور (RPM)"),"دور بر دقیقه"])
    if g("تعداد طبقات پمپ"): s.append(["تعداد طبقات",g("تعداد طبقات پمپ"),"عدد"])
    if g("سایز اتصال ورودی (inch)"): s.append(["سایز اتصال",g("سایز اتصال ورودی (inch)"),"اینچ"])
    if g("سایز اتصال خروجی (inch)"): s.append(["سایز خروجی",g("سایز اتصال خروجی (inch)")+" اینچ"])
    if g("قطر نامی ورودی (DN)"): s.append(["قطر نامی ورودی/خروجی",f"DN{g('قطر نامی ورودی (DN)')} / DN{g('قطر نامی خروجی (DN)')}"])
    for k,l in [("جنس بدنه","جنس بدنه"),("جنس پروانه پمپ","جنس پروانه"),("جنس شفت","جنس شفت"),("جنس پوسته استوانه‌ای پمپ","جنس پوسته"),("نوع آب‌بندی","آب‌بندی"),("نوع اتصال","نوع اتصال"),("درجه حفاظت الکتروموتور","کلاس حفاظت"),("کلاس حرارتی الکتروموتور","کلاس عایق موتور"),("رده بازده الکتروموتور","رده بازده موتور")]:
        if a.get(k): s.append([l,clean(a[k])])
    if g("حداکثر فشار کاری (bar)"): s.append(["حداکثر فشار کاری",g("حداکثر فشار کاری (bar)"),"بار"])
    if g("حداکثر دمای مجاز سیال (°C)"): s.append(["حداکثر دمای سیال",g("حداکثر دمای مجاز سیال (°C)"),"درجه سانتی‌گراد"])
    if g("وزن خالص (kg)"): s.append(["وزن",g("وزن خالص (kg)"),"کیلوگرم"])
    if a.get("کد بلبرینگ سمت شفت الکتروموتور"): s.append(["بلبرینگ موتور",f"{clean(a['کد بلبرینگ سمت شفت الکتروموتور'])} / {clean(a['کد بلبرینگ سمت غیرمحرک الکتروموتور'])}"])
    return s
used=set()
for p in RAW["لئو"]:
    a=p["attrs"]
    if not a.get("برند","").startswith("لئو"): continue
    cat=next((CAT[c] for c in p["cats"] if c in CAT),None)
    if not cat: continue
    model=clean(a.get("مدل","")) or clean(p["sku"])
    base="leo-"+re.sub(r"[^a-z0-9]+","-",model.lower()).strip("-")
    ph=clean(a.get("نوع برق ورودی",""))
    slug=base+("-3ph" if "سه" in ph and not base.endswith("3ph") else "")
    i=2
    while slug in used: slug=f"{base}-{i}"; i+=1
    used.add(slug)
    g=lambda k:num(a.get(k,""))
    bits=[clean(a.get("نوع فنی پمپ","")) or clean(a.get("نوع پمپ آب",""))]
    if g("توان الکتروموتور (W)"): bits.append(f"{float(g('توان الکتروموتور (W)'))/1000:g} کیلووات")
    if ph: bits.append(ph)
    if g("حداکثر دبی پمپ (m³/h)"): bits.append(f"دبی تا {g('حداکثر دبی پمپ (m³/h)')} مترمکعب در ساعت")
    if g("حداکثر هد پمپ (m)"): bits.append(f"هد تا {g('حداکثر هد پمپ (m)')} متر")
    leo.append(dict(slug=slug,name=clean(p["name"]),model=model,brand="leo",category=cat,image=CIRC,short="، ".join(b for b in bits if b)+".",specs=leo_specs(a)))
dump("leo","cb-leo",[dict(slug="leo",name="لئو",latinName="LEO",country="چین",description="پمپ سانتریفیوژ، طبقاتی عمودی و افقی و بوستر گروه LEO.")],[],leo)
