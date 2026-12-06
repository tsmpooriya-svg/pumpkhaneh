"""Pedrollo (pedrollo.com product pages) and Speroni (speroni.it WooCommerce store API) pump series, fetched 2026-12-06.
One product per series; specs are the series-level figures the maker publishes (max flow, max head, materials...).
Usage: python3 foreign_series.py pedrollo.json speroni.json"""
import json, os, re, sys, html
OUT=os.path.join(os.path.dirname(__file__),"..")
PUMP="/images/products/parts/pump.svg"; SMART="/images/products/parts/smart.svg"
MAT=[("Stainless steel","استیل"),("Cast iron","چدن"),("Brass","برنج"),("Aluminium","آلومینیوم"),("Technopolymer","تکنوپلیمر"),("Ceramic","سرامیک"),("Bronzo","برنز"),("Bronze","برنز"),("for ","برای "),("fino a","تا")]
def fa_mat(s):
    s=re.sub(r"\)(?=\S)",") ",s)
    s=re.sub(r"(?<=[a-z0-9])(?=Stainless|Cast|Brass)"," / ",s)
    for a,b in MAT: s=s.replace(a,b)
    return s.strip()
def g(s):
    m=re.search(r"([\d.]+)\s*m³/h",s);
    if m: return m.group(1)
    m=re.search(r"([\d.]+)\s*l/min",s)
    return f"{float(m.group(1))*0.06:g}" if m else None
def first_num(s):
    m=re.search(r"-?[\d.]+",s.replace(",",".")); return m.group(0) if m else None
def temp_range(s):
    s=re.sub(r"\(.*?\)","",s)
    return re.findall(r"([-+]?\d+)\s*°C",s)
def common(rows):
    specs=[]; r={k.lower():v for k,v in rows}
    fl=r.get("flow rate")
    if fl and g(fl): specs.append(["دبی",g(fl),"متر مکعب بر ساعت"])
    hd=r.get("head up") or r.get("head")
    if hd and first_num(hd): specs.append(["هد",first_num(hd),"متر"])
    if r.get("manometric suction head"): specs.append(["حداکثر عمق مکش",first_num(r["manometric suction head"]),"متر"])
    if r.get("liquid temperature"):
        t=temp_range(r["liquid temperature"]); 
        if t: specs.append(["حداکثر دمای سیال",t[-1].lstrip("+"),"درجه سانتی‌گراد"])
    mp=r.get("maximum working pressure") or r.get("max. pressure in the pump body") or r.get("maximum pressure")
    if mp:
        nums=re.findall(r"(\d+)\s*bar",mp)
        if len(set(nums))==1: specs.append(["حداکثر فشار کاری",nums[0],"بار"])
        elif nums: specs.append(["فشار کاری مجاز",f"{min(map(int,nums))} تا {max(map(int,nums))} بار بسته به مدل"])
    if r.get("restart pressure"): specs.append(["فشار راه‌اندازی مجدد",r["restart pressure"].replace("adjustable from","قابل تنظیم از").replace(" to "," تا ").replace("(standard)","(پیش‌فرض)")])
    if r.get("maximum operating depth below water level"): specs.append(["حداکثر عمق غوطه‌وری",first_num(r["maximum operating depth below water level"])+" متر"])
    if r.get("capable of processing suspended solids"): specs.append(["عبور ذرات جامد",r["capable of processing suspended solids"].replace("up to","تا").replace("for","برای").replace("– ","").strip()])
    if r.get("maximus sand content"): specs.append(["حداکثر شن مجاز",r["maximus sand content"].replace("g/m3","g/m³").replace("for","برای").replace("– ","").strip()])
    ip=r.get("ingress protection rating") or r.get("protection rating")
    if ip: specs.append(["کلاس حفاظت",ip.replace(" ","")])
    for k,l in [("pump housing","جنس بدنه"),("inlet part","جنس بدنه"),("impeller","جنس پروانه"),("impellers","جنس پروانه"),("shaft","جنس شفت"),("diffusers","جنس دیفیوزر"),("pump sleeve","جنس پوسته"),("motor sleeve","پوسته موتور")]:
        if r.get(k) and not any(s[0]==l for s in specs): specs.append([l,fa_mat(r[k])])
    return specs
TYPE={"surface/peripheral":("peripheral-pumps","پمپ محیطی (پیرامونی)"),"surface/single-and-double-impeller-centrifugal":("centrifugal-pumps","پمپ بشقابی"),
 "surface/multistage-centrifugal":("vertical-multistage","پمپ طبقاتی"),"surface/self-priming":("self-priming-pumps","پمپ جتی خودمکش"),"surface/circulation-pumps":("circulators","پمپ سیرکولاتور"),
 "submersible/borehole-pumps":("submersible-pumps","پمپ شناور چاه عمیق"),"submersible-2/multi-stage-submersible-pumps-for-increasing-pressure":("submersible-pumps","پمپ شناور طبقاتی"),
 "submersible-2/submersible-pumps-for-sewage-water-and-drainage":("submersible-pumps","پمپ کف‌کش و لجن‌کش"),"pressure-groups/fixed-speed":("vertical-multistage","بوستر پمپ"),
 "panels-and-control-devices/control-systems":("smart-controller","کنترلر و ست کنترل پمپ")}
def slugify(s): return re.sub(r"[^a-z0-9]+","-",s.lower()).strip("-")
# Pedrollo
ped=[]; seen=set()
for p in json.load(open(sys.argv[1])):
    series=p["h1"].replace("®","").strip()
    if p["cat"] not in TYPE or "60 Hz" in series: continue
    cat,label=TYPE[p["cat"]]
    if series.startswith("2CP") or series.startswith("2-5CP"): cat,label=("twin-impeller-pumps","پمپ دو پروانه") if series.startswith("2CP") else (cat,label)
    rows=[r for t in p["tables"] for r in t if len(r)==2]
    specs=common(rows)
    s="pedrollo-"+slugify(series)
    if s in seen: continue
    seen.add(s)
    fl=next((x[1] for x in specs if x[0]=="دبی"),None); hd=next((x[1] for x in specs if x[0]=="هد"),None)
    short=f"{label} سری {series}"+(f"؛ دبی تا {fl} مترمکعب در ساعت" if fl else "")+(f" و هد تا {hd} متر" if hd else "")+". مدل دقیق رو با توجه به دبی و ارتفاع کارتون می‌گیم."
    ped.append(dict(slug=s,name=f"{label} پدرولو سری {series}",model=series,brand="pedrollo",category=cat,image=SMART if cat=="smart-controller" else PUMP,short=short,specs=specs+[["ساخت","ایتالیا"]]))
# Speroni
SCAT=[("Vertical multi-stage","vertical-multistage","پمپ طبقاتی عمودی"),("Horizontal multi-impeller","vertical-multistage","پمپ طبقاتی افقی"),("Twin impeller","twin-impeller-pumps","پمپ دو پروانه"),
 ("Pressure group","vertical-multistage","بوستر پمپ"),("Pressure system","vertical-multistage","بوستر پمپ"),("Pressurisation","vertical-multistage","بوستر پمپ اینورتری"),
 ("Multistage 4","submersible-pumps","پمپ شناور ۴ اینچ"),("Multistage 6","submersible-pumps","پمپ شناور ۶ اینچ"),("4” wells","submersible-pumps","پمپ شناور ۴ اینچ"),("6'' wells","submersible-pumps","پمپ شناور ۶ اینچ"),
 ("sewage","submersible-pumps","پمپ لجن‌کش"),("drainage","submersible-pumps","پمپ کف‌کش"),("dirty water","submersible-pumps","پمپ کف‌کش آب کثیف"),("Cutting","submersible-pumps","پمپ لجن‌کش خردکن"),("Professional submersible","submersible-pumps","پمپ کف‌کش"),
 ("Swimming","self-priming-pumps","پمپ استخر"),("elfpriming","self-priming-pumps","پمپ خودمکش"),("Water Pump","self-priming-pumps","پمپ خودمکش"),
 ("Centrifugal","centrifugal-pumps","پمپ بشقابی"),("centrifugal","centrifugal-pumps","پمپ بشقابی")]
spe=[]
for p in json.load(open(sys.argv[2])):
    cats=[html.unescape(c) for c in p["cats"]]
    if any(c in ("Accessories","Impianti di accumulo e sollevamento","Volumetric pumps","Transfer pumps","Vertical axle Pumps") for c in cats): continue
    hit=None
    for key,cat,label in SCAT:
        if any(key in c for c in cats): hit=(cat,label); break
    if not hit: continue
    name=html.unescape(p["name"]).strip(); a=p["attrs"]
    specs=[]
    q=a.get("Portata Massima (L/min)"); h=a.get("Prevalenza Massima (m)")
    if q: specs.append(["دبی",f"{float(q)*0.06:g}","متر مکعب بر ساعت"])
    if h: specs.append(["هد",h,"متر"])
    fluid=a.get("Type of fluid","").replace("Clean water","آب تمیز").replace("Dirty water","آب کثیف").replace("Sewage","فاضلاب")
    if fluid: specs.append(["نوع سیال",fluid])
    if a.get("Pump body material"): specs.append(["جنس بدنه",fa_mat(a["Pump body material"])])
    if a.get("Impeller material"): specs.append(["جنس پروانه",fa_mat(a["Impeller material"])])
    specs.append(["ساخت","ایتالیا"])
    s="speroni-"+slugify(name)
    if s in {x["slug"] for x in spe}: continue
    short=f"{hit[1]} اسپرونی {name}"+(f"؛ دبی تا {float(q)*0.06:g} مترمکعب در ساعت" if q else "")+(f" و هد تا {h} متر" if h else "")+"."
    spe.append(dict(slug=s,name=f"{hit[1]} اسپرونی {name}",model=name,brand="speroni",category=hit[0],image=PUMP,short=short,specs=specs))
json.dump({"code":"cb-italian","brands":[
  dict(slug="pedrollo",name="پدرولو",latinName="Pedrollo",country="ایتالیا",website="https://www.pedrollo.com/",description="پمپ محیطی، بشقابی، جتی، طبقاتی، شناور و کف‌کش ایتالیایی."),
  dict(slug="speroni",name="اسپرونی",latinName="Speroni",country="ایتالیا",website="https://www.speroni.it/",description="پمپ بشقابی، طبقاتی، خودمکش، شناور و کف‌کش ایتالیایی.")],"categories":[],"products":ped+spe},
  open(os.path.join(OUT,"italian-pumps.json"),"w"),ensure_ascii=False,indent=1)
print(len(ped),len(spe))
