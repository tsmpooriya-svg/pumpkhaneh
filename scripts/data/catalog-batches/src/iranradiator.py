"""Iran Radiator gas burners — iranradiator.ir product pages (category «مشعل گاز سوز», 2026-12-06)."""
import json, os
IMG="/images/products/parts/burner.svg"
ROWS=[("F55","17000-43000","یک مرحله‌ای",None,"1/2"),("F88","25000-86000","یک مرحله‌ای",None,"1/2"),("RAN 25","37000-102000","یک مرحله‌ای",None,"1/2"),
("JGN 80/0","42000-155000","یک مرحله‌ای",None,"1"),("JGN 80/1","52000-172000","یک مرحله‌ای",None,"1"),("JGN 80/2","52000-225000","یک مرحله‌ای",None,"1"),
("PGN 0","110000-325000","یک مرحله‌ای",None,"1"),("PGN 0A","130000-390000","یک مرحله‌ای",None,"1 1/2"),("PGN 0SP","130000-390000","دو مرحله‌ای","متصل","1 1/2"),
("PGN 1A","212000-500000","یک مرحله‌ای","متصل","1 1/2"),("PGN 1B","212000-600000","دو مرحله‌ای","متصل","1 1/2"),("PGN 1C","212000-800000","دو مرحله‌ای","متصل","1 1/2"),
("PGN 1","212000-800000","دو مرحله‌ای","مجزا","2"),("PGN 1SP","297000-1070000","دو مرحله‌ای","مجزا","2"),
("GMG-85","51000-86000","یک مرحله‌ای",None,"1/2"),("GMG-110","35000-95000","یک مرحله‌ای",None,"1"),("GMG-220","69000-190000","یک مرحله‌ای",None,"1")]
SZ={"1/2":"0.5","1":"1","1 1/2":"1.5","2":"2"}
fmt=lambda n:f"{int(n):,}".replace(",","٬")
P=[]
for m,cap,op,panel,r in ROWS:
    lo,hi=cap.split("-")
    specs=[["ظرفیت حرارتی",f"{fmt(lo)} تا {fmt(hi)} کیلوکالری بر ساعت"],["نحوه عملکرد",op],["سوخت","گاز"],["سایز اتصال",SZ[r],"اینچ"]]
    if panel: specs.append(["تابلو کنترل",panel])
    P.append(dict(slug="iranradiator-burner-"+m.lower().replace(" ","-").replace("/","-"),name=f"مشعل گازسوز ایران رادیاتور {m}",model=m,brand="iran-radiator",category="burner",image=IMG,
      short=f"مشعل گازی {op}، ظرفیت {fmt(lo)} تا {fmt(hi)} کیلوکالری بر ساعت، ورودی گاز {r} اینچ.",specs=specs))
json.dump({"code":"cb-iranradiator","brands":[{"slug":"iran-radiator","name":"ایران رادیاتور","latinName":"Iran Radiator","country":"ایران","website":"https://www.iranradiator.ir/","description":"مشعل گازسوز، گازوئیل‌سوز و دوگانه‌سوز، پکیج و رادیاتور."}],"categories":[],"products":P},
  open(os.path.join(os.path.dirname(__file__),"..","iranradiator.json"),"w"),ensure_ascii=False,indent=1); print(len(P))
