# عکس‌های خانواده که در مخزن کد نگه داشته می‌شوند

پوشهٔ `photos/` عمداً در `.gitignore` است: آنجا فضای کار اپراتور است و هر چیزی
ممکن است داخلش باشد. این پوشه فرق دارد — عکس‌هایی که **انتخاب و تأیید شده‌اند**
و باید با کد سفر کنند، تا روی هر سرور با یک `git pull` در دسترس باشند و معلوم
باشد کدام نسخه کِی اعمال شده است.

نام هر فایل، کلید خانواده در `photo-plan.json` است.

## اعمال

    npm run photos:plan            # نقشه را تازه کن (اگر کاتالوگ عوض شده)
    npm run photos:apply:repo              # پیش‌نمایش — چیزی نوشته نمی‌شود
    npm run photos:apply:repo -- --apply   # اعمال

`photos:apply:repo` فقط `PHOTOS_DIR` را به همین پوشه می‌دهد؛ بقیه‌اش دقیقاً
همان `photos:apply` است.

## چه چیزی اینجاست

### مخزن‌های پلی‌اتیلن آب — ۵ عکس، ۴۰ محصول

| فایل | خانواده | محصول |
|---|---|---|
| `47eb8a.webp` | مخزن عمودی        | ۱۶ |
| `0d59f1.webp` | مخزن افقی         | ۱۵ |
| `a4a489.webp` | مخزن عمودی بلند   | ۵  |
| `d96e36.webp` | مخزن عمودی کوتاه  | ۳  |
| `89d00b.webp` | مخزن عمودی درب    | ۱  |

سه تای اول از رندرهای برند خودمان‌اند (پس‌زمینهٔ نقشه‌کشی) و دوتای آخر عکس
استودیویی با پس‌زمینهٔ سفید. خط لوله خودش تشخیص می‌دهد کدام چطور روی قاب
بنشیند؛ چیزی دستی تنظیم نمی‌شود.

بقیهٔ خانواده‌های این دسته مخزن پلی‌اتیلن نیستند و عکس جدا می‌خواهند: تیوپ
منبع تحت فشار، منبع دیافراگمی، منبع درجه‌دار، مخزن کتابی، مکعبی، زیرپله و
کروی.

### پمپ‌های لئو و شیمجه — ۱۸ عکس، ۳۲۵ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

همه از سایت رسمی سازنده: رندرهای محصول `leopump.com` (صفحهٔ هر سری) و عکس
سری BL(T) از `shimge.com`. پیش از اضافه شدن، هر عکس با چشم با نوع و سری محصول
تطبیق داده شد. خانواده‌هایی که فقط در تک‌فاز (`m`) یا جنس پوسته (`S`) فرق
دارند همان عکس سری را گرفته‌اند — سازنده هم برای کل سری یک تصویر دارد و کد
شناسایی‌اش (مثلاً `ECH m 2 20 S`) همین را می‌گوید. نشانی دقیق هر فایل در
`PROGRESS.md` است.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `lvr-435fcd.webp` | پمپ طبقاتی و بوستر · LVR | ۷۶ | www.leopump.com |
| `lvs-340feb.webp` | پمپ طبقاتی و بوستر · LVS | ۵۷ | www.leopump.com |
| `bl-90acf5.webp` | پمپ طبقاتی و بوستر · BL | ۴۹ | www.shimge.com |
| `emh-a011b3.webp` | پمپ طبقاتی و بوستر · EMH | ۳۰ | www.leopump.com |
| `amsm-3a0eee.webp` | پمپ بشقابی (گریز از مرکز) · AMSm | ۱۸ | www.leopump.com |
| `xzs-75df04.webp` | پمپ بشقابی (گریز از مرکز) · XZS | ۱۵ | www.leopump.com |
| `emhm-18d24c.webp` | پمپ طبقاتی و بوستر · EMHm | ۱۳ | www.leopump.com |
| `abk-30dd8b.webp` | پمپ بشقابی (گریز از مرکز) · ABK | ۱۱ | www.leopump.com |
| `evp-ec2806.webp` | پمپ طبقاتی و بوستر · EVP | ۱۰ | www.leopump.com |
| `evp-h-c1aec1.webp` | پمپ طبقاتی و بوستر · EVP H | ۹ | www.leopump.com |
| `ams-a2285d.webp` | پمپ بشقابی (گریز از مرکز) · AMS | ۸ | www.leopump.com |
| `echm-e40f5c.webp` | پمپ طبقاتی و بوستر · ECHm | ۸ | www.leopump.com |
| `ech-607dbb.webp` | پمپ طبقاتی و بوستر · ECH | ۷ | www.leopump.com |
| `abk-d-793b2e.webp` | پمپ بشقابی (گریز از مرکز) · ABK D | ۴ | www.leopump.com |
| `evpm-fa4647.webp` | پمپ طبقاتی و بوستر · EVPm | ۳ | www.leopump.com |
| `ech-s-cd877c.webp` | پمپ طبقاتی و بوستر · ECH S | ۳ | www.leopump.com |
| `echm-s-24ee49.webp` | پمپ طبقاتی و بوستر · ECHm S | ۳ | www.leopump.com |
| `evpm-h-5f5bc2.webp` | پمپ طبقاتی و بوستر · EVPm H | ۱ | www.leopump.com |

### شیمجه، دستهٔ دوم — ۳۶ عکس، ۷۹ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

بیشترشان از کاتالوگ‌های رسمی صادراتی شیمجه (General Catalogue سری پمپ‌های
سطحی و کاتالوگ سیرکولاتورها، نسخه‌ای که نمایندگی روسی DN.ru منتشر کرده) بریده
شدند: صفحهٔ معرفی هر سری رندر شد و فقط عکس محصول برداشته شد. سه پمپ لجن‌کش از عکس صفحهٔ محصول `shimge.com` و
بقیه از سایت صادراتی خود شیمجه، `shimgepump.com` (Shimge Pump Industry (Zhejiang)) آمده‌اند. هر کد با جدول مدل‌های همان
صفحه تطبیق داده شد (مثلاً PZ125/250/370، CPm170/190/200، XPS در برابر XPS-F).
جاهایی که کاتالوگ برای زیرمدل‌ها عکس جدا دارد (SHF بزرگ در برابر SHFm5AM، QB60L1/K1،
JET-L1) عکس همان زیرمدل گذاشته شد. شماره صفحه‌ها در `PROGRESS.md` است.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `pum-fb4dad.webp` | پمپ بشقابی (گریز از مرکز) · PUM | ۲ | کاتالوگ رسمی Shimge |
| `pw-0ab3ae.webp` | پمپ بشقابی (گریز از مرکز) · PW | ۲ | کاتالوگ رسمی Shimge |
| `sgt-6e973c.webp` | پمپ بشقابی (گریز از مرکز) · SGT | ۹ | کاتالوگ رسمی Shimge |
| `sgt-1f74bd.webp` | پمپ کف‌کش و شناور · SGT | ۱ | کاتالوگ رسمی Shimge |
| `pz-49dbc4.webp` | پمپ طبقاتی و بوستر · PZ | ۵ | کاتالوگ رسمی Shimge |
| `cpm-2f5d47.webp` | پمپ بشقابی (گریز از مرکز) · CPm | ۳ | کاتالوگ رسمی Shimge |
| `cpm-367d20.webp` | پمپ بشقابی (گریز از مرکز) · cpm | ۱ | کاتالوگ رسمی Shimge |
| `cpm-e63af2.webp` | پمپ بشقابی (گریز از مرکز) · CPM | ۳ | کاتالوگ رسمی Shimge |
| `sgpm-771faf.webp` | پمپ بشقابی (گریز از مرکز) · SGPm | ۲ | کاتالوگ رسمی Shimge |
| `sgpm-b-0d0029.webp` | پمپ بشقابی (گریز از مرکز) · SGPm B | ۱ | کاتالوگ رسمی Shimge |
| `sgpm-a-7e7745.webp` | پمپ دو پروانه · SGPm A | ۱ | کاتالوگ رسمی Shimge |
| `shf-b-9c72f4.webp` | پمپ بشقابی (گریز از مرکز) · SHF B | ۲ | کاتالوگ رسمی Shimge |
| `shf-am-30bd60.webp` | پمپ بشقابی (گریز از مرکز) · SHF AM | ۱ | کاتالوگ رسمی Shimge |
| `shfm-am-09b492.webp` | پمپ بشقابی (گریز از مرکز) · SHFm AM | ۱ | کاتالوگ رسمی Shimge |
| `qb-l-7979a7.webp` | پمپ بشقابی (گریز از مرکز) · QB L | ۱ | کاتالوگ رسمی Shimge |
| `qb-k-27619a.webp` | پمپ بشقابی (گریز از مرکز) · QB K | ۱ | کاتالوگ رسمی Shimge |
| `jet-li-d4ef2c.webp` | پمپ جتی (خودمکش) · JET LI | ۱ | کاتالوگ رسمی Shimge |
| `sgjw-s-b88a21.webp` | پمپ جتی (خودمکش) · SGJW S | ۱ | کاتالوگ رسمی Shimge |
| `xps-97af74.webp` | سیرکولاتور و پشت آبگرمکنی · XPS | ۸ | کاتالوگ رسمی Shimge |
| `xps-f-bc91f7.webp` | سیرکولاتور و پشت آبگرمکنی · XPS f | ۱ | کاتالوگ رسمی Shimge |
| `xp-f-5cc79f.webp` | سیرکولاتور و پشت آبگرمکنی · XP f | ۱ | کاتالوگ رسمی Shimge |
| `wq-l-855d87.webp` | پمپ کف‌کش و شناور · WQ L | ۶ | www.shimge.com |
| `wqd-l-34581b.webp` | پمپ کف‌کش و شناور · WQD L | ۱ | www.shimge.com |
| `wqd-qg-e89f3a.webp` | پمپ کف‌کش و شناور · WQD QG | ۴ | www.shimge.com |
| `qd-af71f0.webp` | پمپ کف‌کش و شناور · QD | ۱ | www.shimgepump.com |
| `spm-cc61a9.webp` | پمپ کف‌کش و شناور · SPM | ۴ | www.shimgepump.com |
| `se-t-96c1b1.webp` | پمپ کف‌کش و شناور · SE T | ۳ | www.shimgepump.com |
| `qd-j-c7fd18.webp` | پمپ کف‌کش و شناور · QD J | ۱ | www.shimgepump.com |
| `qy-l-9b7ecf.webp` | پمپ کف‌کش و شناور · QY L | ۱ | www.shimgepump.com |
| `wqk-9c27b7.webp` | پمپ کف‌کش و شناور · WQK | ۲ | www.shimgepump.com |
| `wvsd-f-80034d.webp` | پمپ کف‌کش و شناور · WVSD F | ۲ | www.shimgepump.com |
| `cphb-f-8f2cc4.webp` | سیرکولاتور و پشت آبگرمکنی · CPHB F | ۱ | www.shimgepump.com |
| `sgjw-e64f0d.webp` | پمپ بشقابی (گریز از مرکز) · SGJW | ۱ | www.shimgepump.com |
| `jet-g-e30fa5.webp` | پمپ بشقابی (گریز از مرکز) · JET G | ۲ | www.shimgepump.com |
| `jet-7ea496.webp` | پمپ جتی (خودمکش) · JET | ۱ | www.shimgepump.com |
| `qb-177bb5.webp` | پمپ بشقابی (گریز از مرکز) · QB | ۱ | www.shimgepump.com |

### اسپرونی — ۷۹ عکس، ۱۴۲ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

همه از صفحهٔ محصول همان مدل در سایت رسمی سازنده، `speroni.it` (عکس اصلی هر
صفحه). نام صفحه با مدل نمونهٔ خانواده جور شد (مثلاً CS 32 برای CS 32/40/50).
SAM 316 و SCMX-L عمداً گذاشته نشدند: عکس رسمی‌شان دو پمپ کنار هم است و
برای یک قلم گمراه‌کننده است.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `cs-1c03af.webp` | پمپ بشقابی (گریز از مرکز) · CS | ۵ | www.speroni.it |
| `cx-f447dd.webp` | پمپ بشقابی (گریز از مرکز) · CX | ۵ | www.speroni.it |
| `cbm-038b44.webp` | پمپ بشقابی (گریز از مرکز) · CBM | ۴ | www.speroni.it |
| `cam-7314a3.webp` | پمپ جتی (خودمکش) · CAM | ۴ | www.speroni.it |
| `cm-dfade6.webp` | پمپ دو پروانه · CM | ۴ | www.speroni.it |
| `sxt-1d8ee3.webp` | پمپ کف‌کش و شناور · SXT | ۴ | www.speroni.it |
| `sk-732bbc.webp` | پمپ کف‌کش و شناور · SK | ۴ | www.speroni.it |
| `hw-20f203.webp` | پمپ طبقاتی و بوستر · HW | ۳ | www.speroni.it |
| `rx-rsx-b6377b.webp` | پمپ طبقاتی و بوستر · RX RSX | ۳ | www.speroni.it |
| `vs-inv-32094e.webp` | پمپ طبقاتی و بوستر · VS INV | ۳ | www.speroni.it |
| `cm-db96a0.webp` | پمپ بشقابی (گریز از مرکز) · CM | ۳ | www.speroni.it |
| `cmx-6de9e0.webp` | پمپ بشقابی (گریز از مرکز) · CMX | ۳ | www.speroni.it |
| `sx-236b13.webp` | پمپ کف‌کش و شناور · SX | ۳ | www.speroni.it |
| `domotech-dda7bb.webp` | پمپ طبقاتی و بوستر · DOMOTECH | ۲ | www.speroni.it |
| `hw-inox-801290.webp` | پمپ طبقاتی و بوستر · HW INOX | ۲ | www.speroni.it |
| `vs-pompe-72177a.webp` | پمپ طبقاتی و بوستر · VS POMPE | ۲ | www.speroni.it |
| `apm-d5b4dc.webp` | پمپ جتی (خودمکش) · APM | ۲ | www.speroni.it |
| `cam-inox-9c8276.webp` | پمپ جتی (خودمکش) · CAM INOX | ۲ | www.speroni.it |
| `cma-33882b.webp` | پمپ جتی (خودمکش) · CMA | ۲ | www.speroni.it |
| `sp-f8fc1e.webp` | پمپ کف‌کش و شناور · SP | ۲ | www.speroni.it |
| `sq-a60d72.webp` | پمپ کف‌کش و شناور · SQ | ۲ | www.speroni.it |
| `sxg-b62275.webp` | پمپ کف‌کش و شناور · SXG | ۲ | www.speroni.it |
| `cm-pumps-193215.webp` | پمپ طبقاتی و بوستر · CM PUMPS | ۱ | www.speroni.it |
| `hw-ps-290e37.webp` | پمپ طبقاتی و بوستر · HW PS | ۱ | www.speroni.it |
| `rsxm-pumps-f16b09.webp` | پمپ طبقاتی و بوستر · RSXM PUMPS | ۱ | www.speroni.it |
| `rv-inv-90c3d2.webp` | پمپ طبقاتی و بوستر · RV INV | ۱ | www.speroni.it |
| `rvm-pumps-dedc3e.webp` | پمپ طبقاتی و بوستر · RVM PUMPS | ۱ | www.speroni.it |
| `rxm-pumps-c7b924.webp` | پمپ طبقاتی و بوستر · RXM PUMPS | ۱ | www.speroni.it |
| `swimm-48a222.webp` | پمپ جتی (خودمکش) · SWIMM | ۱ | www.speroni.it |
| `swimm-n-9421c4.webp` | پمپ جتی (خودمکش) · SWIMM N | ۱ | www.speroni.it |
| `cfm-103e04.webp` | پمپ بشقابی (گریز از مرکز) · CFM | ۱ | www.speroni.it |
| `cfm-br-37d118.webp` | پمپ بشقابی (گریز از مرکز) · CFM BR | ۱ | www.speroni.it |
| `gam-ee3f70.webp` | پمپ بشقابی (گریز از مرکز) · GAM | ۱ | www.speroni.it |
| `mem-c3cb28.webp` | پمپ بشقابی (گریز از مرکز) · MEM | ۱ | www.speroni.it |
| `hg-cd8098.webp` | پمپ جتی (خودمکش) · HG | ۱ | www.speroni.it |
| `hgm-cde05c.webp` | پمپ جتی (خودمکش) · HGM | ۱ | www.speroni.it |
| `nbm-b5a726.webp` | پمپ دو پروانه · NBM | ۱ | www.speroni.it |
| `nbm-br-5e103a.webp` | پمپ دو پروانه · NBM BR | ۱ | www.speroni.it |
| `rgm-81e3ee.webp` | پمپ طبقاتی و بوستر · RGM | ۱ | www.speroni.it |
| `ecm-v-e7dee2.webp` | پمپ کف‌کش و شناور · ECM V | ۱ | www.speroni.it |
| `prf-m-b95b5e.webp` | پمپ کف‌کش و شناور · PRF M | ۱ | www.speroni.it |
| `prf-v-4651c5.webp` | پمپ کف‌کش و شناور · PRF V | ۱ | www.speroni.it |
| `prm-m-8b20aa.webp` | پمپ کف‌کش و شناور · PRM M | ۱ | www.speroni.it |
| `prm-v-1d55f3.webp` | پمپ کف‌کش و شناور · PRM V | ۱ | www.speroni.it |
| `sem-m-bf9caf.webp` | پمپ کف‌کش و شناور · SEM M | ۱ | www.speroni.it |
| `sem-v-db1a6d.webp` | پمپ کف‌کش و شناور · SEM V | ۱ | www.speroni.it |
| `sq-v-3865db.webp` | پمپ کف‌کش و شناور · SQ V | ۱ | www.speroni.it |
| `cutty-8f7a82.webp` | پمپ کف‌کش و شناور · CUTTY | ۱ | www.speroni.it |
| `ecotri-96436a.webp` | پمپ کف‌کش و شناور · ECOTRI | ۱ | www.speroni.it |
| `sng-v-bd4773.webp` | پمپ کف‌کش و شناور · SNG V | ۱ | www.speroni.it |
| `snx-v-e94106.webp` | پمپ کف‌کش و شناور · SNX V | ۱ | www.speroni.it |
| `sxs-va-f08709.webp` | پمپ کف‌کش و شناور · SXS VA | ۱ | www.speroni.it |
| `tf-67494c.webp` | پمپ کف‌کش و شناور · TF | ۱ | www.speroni.it |
| `as-d82da3.webp` | پمپ کف‌کش و شناور · AS | ۱ | www.speroni.it |
| `asm-5b4f68.webp` | پمپ کف‌کش و شناور · ASM | ۱ | www.speroni.it |
| `ecm-d-19e048.webp` | پمپ کف‌کش و شناور · ECM D | ۱ | www.speroni.it |
| `sbm-484b89.webp` | پمپ کف‌کش و شناور · SBM | ۱ | www.speroni.it |
| `sdh-07d383.webp` | پمپ کف‌کش و شناور · SDH | ۱ | www.speroni.it |
| `sfc-898616.webp` | پمپ کف‌کش و شناور · SFC | ۱ | www.speroni.it |
| `smx-7bdbe0.webp` | پمپ کف‌کش و شناور · SMX | ۱ | www.speroni.it |
| `sng-d-ec3b67.webp` | پمپ کف‌کش و شناور · SNG D | ۱ | www.speroni.it |
| `subtron-fdfb0a.webp` | پمپ کف‌کش و شناور · SUBTRON | ۱ | www.speroni.it |
| `sxs-da-8e3e8d.webp` | پمپ کف‌کش و شناور · SXS DA | ۱ | www.speroni.it |
| `ts-858c19.webp` | پمپ کف‌کش و شناور · TS | ۱ | www.speroni.it |
| `ram-6f8446.webp` | پمپ طبقاتی و بوستر · RAM | ۱ | www.speroni.it |
| `rem-a633d0.webp` | پمپ طبقاتی و بوستر · REM | ۱ | www.speroni.it |
| `rgxm-86637c.webp` | پمپ طبقاتی و بوستر · RGXM | ۳ | www.speroni.it |
| `rsm-f45e7b.webp` | پمپ طبقاتی و بوستر · RSM | ۲ | www.speroni.it |
| `rsxm-3b9241.webp` | پمپ طبقاتی و بوستر · RSXM | ۳ | www.speroni.it |
| `rvm-5dbb96.webp` | پمپ طبقاتی و بوستر · RVM | ۲ | www.speroni.it |
| `rvxm-598ba7.webp` | پمپ طبقاتی و بوستر · RVXM | ۳ | www.speroni.it |
| `rxm-dc6804.webp` | پمپ طبقاتی و بوستر · RXM | ۳ | www.speroni.it |
| `scm-xf-d3d14a.webp` | پمپ کف‌کش و شناور · SCM XF | ۱ | www.speroni.it |
| `scmx-609c77.webp` | پمپ کف‌کش و شناور · SCMX | ۱ | www.speroni.it |
| `sm-0493d8.webp` | پمپ جتی (خودمکش) · SM | ۱ | www.speroni.it |
| `vr-14eb4f.webp` | پمپ طبقاتی و بوستر · VR | ۲ | www.speroni.it |
| `vs-b92a8e.webp` | پمپ طبقاتی و بوستر · VS | ۹ | www.speroni.it |
| `wxm-a-5cd69c.webp` | پمپ بشقابی (گریز از مرکز) · WXM A | ۱ | www.speroni.it |
| `wxm-c-b22f81.webp` | پمپ بشقابی (گریز از مرکز) · WXM C | ۱ | www.speroni.it |

## چرا webp و نه فایل اصلی

سه عکس اول PNG بودند و مجموعاً ۴ مگابایت؛ به webp با کیفیت ۹۵ که تبدیل شدند
۳۳۰ کیلوبایت شدند. اختلاف خروجی نهایی با مسیر PNG اندازه‌گیری شد: به‌طور
میانگین ۱ واحد از ۲۵۵ — یعنی دیده نمی‌شود. فایل اصلی PNG دست صاحب سایت است و
اگر روزی لازم شد، همین‌جا جایگزین می‌شود.
