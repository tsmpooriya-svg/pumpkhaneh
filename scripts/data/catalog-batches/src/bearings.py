"""Bearings batch: deep-groove ball bearings used in pump and electromotor shafts.
Sizes are ISO 15 standard designations (d x D x B identical across makers); only brand-neutral data is given."""
import json, os
IMG="/images/products/parts/bearing.svg"
SIZES={"6201":(12,32,10),"6202":(15,35,11),"6203":(17,40,12),"6204":(20,47,14),"6205":(25,52,15),"6206":(30,62,16),"6207":(35,72,17),"6208":(40,80,18),
       "6301":(12,37,12),"6302":(15,42,13),"6303":(17,47,14),"6304":(20,52,15),"6305":(25,62,17),"6306":(30,72,19),"6307":(35,80,21),"6308":(40,90,23)}
BRANDS=[("nsk","NSK","ان‌اس‌کی","ژاپن","https://www.nsk.com/","بلبرینگ ژاپنی؛ از سازنده‌های اصلی بلبرینگ دنیا."),
        ("pfi","PFI","پی‌اف‌آی",None,"https://www.pfibearings.com/","بلبرینگ شیار عمیق برای موتور و پمپ."),
        ("adtop","ADTOP","ادتاپ",None,None,"بلبرینگ شیار عمیق اقتصادی برای الکتروموتور و پمپ."),
        ("pmx","PMX","پی‌ام‌ایکس",None,None,"بلبرینگ شیار عمیق برای الکتروموتور و پمپ.")]
P=[]
for slug,latin,fa,_,_,_ in BRANDS:
    for m,(d,D,B) in SIZES.items():
        series="سبک (سری 62)" if m.startswith("62") else "متوسط (سری 63)"
        P.append(dict(slug=f"{slug}-{m}",name=f"بلبرینگ {latin} {m}",model=m,brand=slug,category="bearing",image=IMG,
          short=f"بلبرینگ شیار عمیق {d}×{D}×{B} برای شفت پمپ و الکتروموتور؛ درزگیر لاستیکی (2RS) یا فلزی (ZZ).",
          specs=[["قطر داخلی",f"{d} میلی‌متر"],["قطر خارجی",f"{D} میلی‌متر"],["پهنا",f"{B} میلی‌متر"],["نوع","شیار عمیق تک‌ردیفه"],["سری",series],["درزگیر","2RS (لاستیکی) یا ZZ (فلزی)"]]))
out={"code":"cb-bearings","brands":[{k:v for k,v in dict(slug=s,name=fa,latinName=l,country=c,website=w,description=desc).items() if v} for s,l,fa,c,w,desc in BRANDS],
 "categories":[],"products":P}
json.dump(out,open(os.path.join(os.path.dirname(__file__),"..","bearings.json"),"w"),ensure_ascii=False,indent=1); print(len(P))
