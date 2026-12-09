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

### عکس تک‌محصول — زیرپوشهٔ `products/`

بعضی خانواده‌ها محصول‌هایی با بدنهٔ متفاوت دارند (مثلاً CA200 و CA1000 شیمجه،
یا TOP MULTI و TOP MULTI-AD پدرولو) و یک عکس برای همه‌شان غلط است. عکس این‌ها
با **نامک (slug) محصول** در `product-photos/products/` گذاشته می‌شود، مثلاً
`products/shimge-ca200.webp`. همان دستور `photos:apply:repo` این‌ها را هم
اعمال می‌کند: اول عکس‌های تک‌محصول، بعد عکس خانواده برای بقیه. نامکی که در
پایگاه داده نیست با هشدار «⚠» کنار می‌ماند و حدس زده نمی‌شود. اجرای دوباره
چیزی را تکراری نمی‌کند.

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

**کلیدهای امروز (۱۸ آذر ۱۴۰۵، با تأیید صاحب سایت «تایید عکس مخزن‌ها»):** کلیدهای
بالا با نسخهٔ قدیمی `photo-plan.ts` ساخته شده بودند و در نقشهٔ امروز نیستند، پس
از هر کدام یک کپی با کلید تازه کنارشان گذاشته شد (فایل‌های قدیمی حذف نشدند):

| فایل تازه | کپیِ | خانواده | محصول |
|---|---|---|---|
| `37a502.webp` | `0d59f1.webp` | مخزن افقی پلاستونیک | ۱۵ |
| `ece14a.webp` | `47eb8a.webp` | مخزن عمودی | ۱۳ |
| `072285.webp` | `a4a489.webp` | مخزن عمودی بلند | ۴ |
| `5b3c93.webp` | `d96e36.webp` | مخزن عمودی کوتاه | ۳ |

برای «مخزن عمودی» `47eb8a` انتخاب شد نه `89d00b`: برچسب اصلی `47eb8a` همین
خانواده بود (مخزن عمودی معمولی، رندر برند مثل دو عکس دیگر)، ولی `89d00b` برای
«مخزن عمودی درب» بود و یک مخزن کوچک با درپوش پیچی سیاه و شیر برنجی را نشان
می‌دهد که با بیشتر اندازه‌های این خانواده (تا ۸۰۰۰ لیتر) جور نیست.

همهٔ این مخزن‌ها از قبل عکس legacy داشتند، پس `photos:apply:repo` معمولی
کنارشان می‌گذارد. روی سایت اصلی این کار را `netlify-db/0023_tank_photos.sql`
خودکار در deploy بعدی انجام می‌دهد (عکس تازه اصلی، عکس قبلی دوم؛ چیزی حذف
نمی‌شود). روی سرور دیگر: برای هر کلید یک بار
`npm run photos:apply:repo -- --family=<کلید> --replace --apply` — دوباره
اجرا نکنید، چون `--replace` هر بار یک عکس تازه اضافه می‌کند.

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

### پدرولو — ۵۹ عکس، ۶۸ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

همه عکس اصلی صفحهٔ همان سری در سایت رسمی `pedrollo.com`. خانواده‌هایی که چند
سری با ظاهر متفاوت را با هم دارند فعلاً عکس نگرفتند: TOP MULTI (نسخهٔ AD سیاه
است)، FUTURE JET (نسخهٔ ST استیل است)، STEADYPRES (نسخهٔ 4.0 بدنهٔ دیگری دارد) و
PLURIJET (80-100 استیل، بقیه چدنی). DHL هم عکس رسمی‌اش دو پمپ است. جایی که سری‌ها
هم‌شکل‌اند (3SR/4SR/6SR، FCR، JSW، 2CP، 4HR/6HR، PQ، ZXm 1/2) عکس سری اول آمده.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `sr-e52de2.webp` | پمپ کف‌کش و شناور · SR | ۳ | www.pedrollo.com |
| `fcr-00751c.webp` | پمپ طبقاتی و بوستر · FCR | ۳ | www.pedrollo.com |
| `jsw-28cc28.webp` | پمپ جتی (خودمکش) · JSW | ۲ | www.pedrollo.com |
| `cp-06dc14.webp` | پمپ دو پروانه · CP | ۲ | www.pedrollo.com |
| `hr-801112.webp` | پمپ کف‌کش و شناور · HR | ۲ | www.pedrollo.com |
| `pq-c9e92a.webp` | پمپ محیطی · PQ | ۲ | www.pedrollo.com |
| `zxm-4442aa.webp` | پمپ کف‌کش و شناور · ZXm | ۲ | www.pedrollo.com |
| `cb-919a89.webp` | پمپ طبقاتی و بوستر · CB | ۱ | www.pedrollo.com |
| `cp-515e3c.webp` | پمپ بشقابی (گریز از مرکز) · CP | ۱ | www.pedrollo.com |
| `cp-up-208411.webp` | پمپ بشقابی (گریز از مرکز) · CP up | ۱ | www.pedrollo.com |
| `cp-st-e447ea.webp` | پمپ بشقابی (گریز از مرکز) · CP ST | ۱ | www.pedrollo.com |
| `hf-high-9e6512.webp` | پمپ بشقابی (گریز از مرکز) · HF High | ۱ | www.pedrollo.com |
| `hf-medium-f2f838.webp` | پمپ بشقابی (گریز از مرکز) · HF Medium | ۱ | www.pedrollo.com |
| `nga-1e838b.webp` | پمپ بشقابی (گریز از مرکز) · NGA | ۱ | www.pedrollo.com |
| `nga-pro-96872a.webp` | پمپ بشقابی (گریز از مرکز) · NGA PRO | ۱ | www.pedrollo.com |
| `turbo-909dd6.webp` | پمپ بشقابی (گریز از مرکز) · TURBO | ۱ | www.pedrollo.com |
| `ck-7e3d10.webp` | پمپ جتی (خودمکش) · CK | ۱ | www.pedrollo.com |
| `ckr-e0af7b.webp` | پمپ جتی (خودمکش) · CKR | ۱ | www.pedrollo.com |
| `jcr-7db501.webp` | پمپ جتی (خودمکش) · JCR | ۱ | www.pedrollo.com |
| `pks-9f0f43.webp` | پمپ جتی (خودمکش) · PKS | ۱ | www.pedrollo.com |
| `sprinkler-34afe0.webp` | پمپ جتی (خودمکش) · SPRINKLER | ۱ | www.pedrollo.com |
| `wr-0b0197.webp` | سیرکولاتور و پشت آبگرمکنی · WR | ۱ | www.pedrollo.com |
| `block-a75bfe.webp` | پمپ کف‌کش و شناور · BLOCK | ۱ | www.pedrollo.com |
| `st-4a2539.webp` | پمپ کف‌کش و شناور · ST | ۱ | www.pedrollo.com |
| `davis-bdb69b.webp` | پمپ کف‌کش و شناور · DAVIS | ۱ | www.pedrollo.com |
| `fluid-solar-64862b.webp` | پمپ کف‌کش و شناور · FLUID SOLAR | ۱ | www.pedrollo.com |
| `nk-e06c52.webp` | پمپ کف‌کش و شناور · NK | ۱ | www.pedrollo.com |
| `up-355cc8.webp` | پمپ کف‌کش و شناور · UP | ۱ | www.pedrollo.com |
| `cp-i-becf60.webp` | پمپ طبقاتی و بوستر · CP I | ۱ | www.pedrollo.com |
| `cr-72502a.webp` | پمپ طبقاتی و بوستر · CR | ۱ | www.pedrollo.com |
| `ht-391a9b.webp` | پمپ طبقاتی و بوستر · HT | ۱ | www.pedrollo.com |
| `ht-pro-6d641d.webp` | پمپ طبقاتی و بوستر · HT PRO | ۱ | www.pedrollo.com |
| `mk-a580ca.webp` | پمپ طبقاتی و بوستر · MK | ۱ | www.pedrollo.com |
| `vsp-34f7bb.webp` | پمپ طبقاتی و بوستر · VSP | ۱ | www.pedrollo.com |
| `pk-edd609.webp` | پمپ محیطی · PK | ۱ | www.pedrollo.com |
| `pkm-6d8421.webp` | پمپ محیطی · PKm | ۱ | www.pedrollo.com |
| `pq-pps-b24508.webp` | پمپ محیطی · PQ PPS | ۱ | www.pedrollo.com |
| `pq-bs-c5356a.webp` | پمپ محیطی · PQ Bs | ۱ | www.pedrollo.com |
| `pq-ind-aa93ee.webp` | پمپ محیطی · PQ IND | ۱ | www.pedrollo.com |
| `pqa-dc4944.webp` | پمپ محیطی · PQA | ۱ | www.pedrollo.com |
| `pv-3a289b.webp` | پمپ محیطی · PV | ۱ | www.pedrollo.com |
| `bc-58834d.webp` | پمپ کف‌کش و شناور · BC | ۱ | www.pedrollo.com |
| `family-7b3419.webp` | پمپ کف‌کش و شناور · FAMILY | ۱ | www.pedrollo.com |
| `rx-2e0610.webp` | پمپ کف‌کش و شناور · RX | ۱ | www.pedrollo.com |
| `rx-vortex-180a1a.webp` | پمپ کف‌کش و شناور · RX VORTEX | ۱ | www.pedrollo.com |
| `tex-accc90.webp` | پمپ کف‌کش و شناور · TEX | ۱ | www.pedrollo.com |
| `top-cf88da.webp` | پمپ کف‌کش و شناور · TOP | ۱ | www.pedrollo.com |
| `top-floor-3c3e80.webp` | پمپ کف‌کش و شناور · TOP FLOOR | ۱ | www.pedrollo.com |
| `top-vortex-2d4aa9.webp` | پمپ کف‌کش و شناور · TOP VORTEX | ۱ | www.pedrollo.com |
| `vx-692bfe.webp` | پمپ کف‌کش و شناور · VX | ۱ | www.pedrollo.com |
| `zxm-gm-f00a6a.webp` | پمپ کف‌کش و شناور · ZXm GM | ۱ | www.pedrollo.com |
| `dg-fit-40e1e3.webp` | ست کنترل و هوشمند پمپ · DG FIT | ۱ | www.pedrollo.com |
| `easypress-10635c.webp` | ست کنترل و هوشمند پمپ · EASYPRESS | ۱ | www.pedrollo.com |
| `easysmall-03e59a.webp` | ست کنترل و هوشمند پمپ · EASYSMALL | ۱ | www.pedrollo.com |
| `preset-e02ef8.webp` | ست کنترل و هوشمند پمپ · PRESET | ۱ | www.pedrollo.com |
| `presflo-multi-cbbd4f.webp` | ست کنترل و هوشمند پمپ · PRESFLO MULTI | ۱ | www.pedrollo.com |
| `presflo-vario-0bcb52.webp` | ست کنترل و هوشمند پمپ · PRESFLO VARIO | ۱ | www.pedrollo.com |
| `pro-dg-33ef40.webp` | ست کنترل و هوشمند پمپ · PRO DG | ۱ | www.pedrollo.com |
| `pq-mf-2c16b3.webp` | پمپ محیطی · PQ MF | ۱ | www.pedrollo.com |

### ابارا — ۳۱ عکس، ۵۸ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

همه عکس اصلی صفحهٔ سری در سایت رسمی `ebaraeurope.com`. ابارا برای سری‌های هم‌ساخت
یک صفحه و یک عکس دارد (مثلاً «CMA - B - C - D» برای CMA، CMB، CMC و CMD)؛ همان
عکس به همهٔ زیرمدل‌های تک‌فاز/سه‌فاز آن سری رسید. «Best» با عکس سری BEST ONE.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `cda-tl-2d0862.webp` | پمپ بشقابی (گریز از مرکز) · CDA TL | ۷ | www.ebaraeurope.com |
| `cda-t-f867a2.webp` | پمپ بشقابی (گریز از مرکز) · CDA T | ۴ | www.ebaraeurope.com |
| `cda-m-45b5ed.webp` | پمپ بشقابی (گریز از مرکز) · CDA M | ۳ | www.ebaraeurope.com |
| `cda-ml-f91cab.webp` | پمپ بشقابی (گریز از مرکز) · CDA ML | ۳ | www.ebaraeurope.com |
| `cda-493d4f.webp` | پمپ دو پروانه · CDA | ۱ | www.ebaraeurope.com |
| `cmb-t-bc2d07.webp` | پمپ بشقابی (گریز از مرکز) · CMB T | ۴ | www.ebaraeurope.com |
| `cmb-tl-477a40.webp` | پمپ بشقابی (گریز از مرکز) · CMB TL | ۴ | www.ebaraeurope.com |
| `cmb-m-68e18e.webp` | پمپ بشقابی (گریز از مرکز) · CMB M | ۲ | www.ebaraeurope.com |
| `cmb-ml-7cd437.webp` | پمپ بشقابی (گریز از مرکز) · CMB ML | ۲ | www.ebaraeurope.com |
| `cmc-ml-6b9b83.webp` | پمپ بشقابی (گریز از مرکز) · CMC ML | ۳ | www.ebaraeurope.com |
| `cmc-m-a3be32.webp` | پمپ بشقابی (گریز از مرکز) · CMC M | ۱ | www.ebaraeurope.com |
| `cmc-tl-c2d6ab.webp` | پمپ بشقابی (گریز از مرکز) · CMC TL | ۱ | www.ebaraeurope.com |
| `cmd-t-ad574a.webp` | پمپ بشقابی (گریز از مرکز) · CMD T | ۲ | www.ebaraeurope.com |
| `cmd-tl-1391bb.webp` | پمپ بشقابی (گریز از مرکز) · CMD TL | ۲ | www.ebaraeurope.com |
| `cmd-m-544ba7.webp` | پمپ بشقابی (گریز از مرکز) · CMD M | ۱ | www.ebaraeurope.com |
| `cmd-ml-c75751.webp` | پمپ بشقابی (گریز از مرکز) · CMD ML | ۱ | www.ebaraeurope.com |
| `cma-ml-56858d.webp` | پمپ بشقابی (گریز از مرکز) · CMA ML | ۲ | www.ebaraeurope.com |
| `cma-m-0f5c8c.webp` | پمپ بشقابی (گریز از مرکز) · CMA M | ۱ | www.ebaraeurope.com |
| `cma-b-2a1ca1.webp` | پمپ بشقابی (گریز از مرکز) · CMA B | ۱ | www.ebaraeurope.com |
| `aga-ml-d6a36d.webp` | پمپ جتی (خودمکش) · AGA ML | ۲ | www.ebaraeurope.com |
| `aga-m-0f5f7a.webp` | پمپ جتی (خودمکش) · AGA M | ۱ | www.ebaraeurope.com |
| `pra-ml-893f10.webp` | پمپ بشقابی (گریز از مرکز) · PRA ML | ۱ | www.ebaraeurope.com |
| `pra-m-242f45.webp` | پمپ محیطی · PRA M | ۱ | www.ebaraeurope.com |
| `cmr-m-68e326.webp` | پمپ بشقابی (گریز از مرکز) · CMR M | ۱ | www.ebaraeurope.com |
| `cmr-ml-2bd123.webp` | پمپ بشقابی (گریز از مرکز) · CMR ML | ۱ | www.ebaraeurope.com |
| `compact-adf292.webp` | پمپ طبقاتی و بوستر · COMPACT | ۱ | www.ebaraeurope.com |
| `matrix-2ce7ea.webp` | پمپ طبقاتی و بوستر · MATRIX | ۱ | www.ebaraeurope.com |
| `multigo-793438.webp` | پمپ طبقاتی و بوستر · MULTIGO | ۱ | www.ebaraeurope.com |
| `best-672458.webp` | پمپ کف‌کش و شناور · Best | ۱ | www.ebaraeurope.com |
| `ds-79b29b.webp` | پمپ کف‌کش و شناور · DS | ۱ | www.ebaraeurope.com |
| `evmsg-22f0ab.webp` | پمپ طبقاتی و بوستر · EVMSG | ۱ | www.ebaraeurope.com |

### بلبرینگ و پمپ — ۶ عکس، ۳۹ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `nsk-18d900.webp` | بلبرینگ · بلبرینگ NSK | ۱۶ | www.nsk.com (صفحهٔ 6201 Series) |
| `pfi-e3c8fe.webp` | بلبرینگ · بلبرینگ PFI | ۱۶ | brasil.fersa.com (PFI 6201 C3) |
| `edh-138b08.webp` | پمپ طبقاتی و بوستر · EDH | ۳ | برگهٔ رسمی LEO «EDH15-10» |
| `lc-786a7a.webp` | پمپ جتی (خودمکش) · LC | ۱ | www.speroni.it |
| `rs-20b98a.webp` | بلبرینگ · RS (اس‌کا‌اف، دو طرف لاستیک) | ۲ | www.skf.com (6203-2RSH) |
| `zz-28043e.webp` | بلبرینگ · ZZ (اس‌کا‌اف، دو طرف فلزی) | ۱ | www.skf.com (6204-2Z) |
| `nkm-s-ba9862.webp` | پمپ کف‌کش و شناور · NKM S (شیمجه، تمام استیل) | ۳ | shimge.xpump.net (سری NK(m)) |
| `sg-b214e9.webp` | پمپ کف‌کش و شناور · SG (شیمجه ۴ اینچ) | ۳ | shimge.xpump.net (سری 4SG(m)) |
| `sgm-62fe1a.webp` | پمپ کف‌کش و شناور · SGM (شیمجه ۴ اینچ تک‌فاز) | ۳ | shimge.xpump.net (سری 4SG(m)) |
| `sem-7e2cbd.webp` | پمپ کف‌کش و شناور · SEM (شیمجه ۳ اینچ) | ۳ | shimge.xpump.net (سری 3SE(m)-T) |

### لئو، دستهٔ دوم — ۲ عکس، ۱۳ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `wts-730972.webp` | پمپ طبقاتی و بوستر · WTS | ۴ | model.leopump.com (سامانهٔ انتخاب پمپ لئو، سری WTS) |
| `lvs-b-d6483c.webp` | پمپ طبقاتی و بوستر · LVS B (ست LVS+LVSD) | ۹ | model.leopump.com (سری LVS+LVSD — عکس رسمی ست دو پمپ) |

### تایفو — ۱۴ عکس، ۲۵ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

منبع: سایت رسمی Zhejiang Taifu Pump، `chinataifu.com` (فهرست محصول در `libs/all-product.xml` و `libs/AC-DC-product.xml`). کد مدل هر محصول در جدول فنی همان صفحه پیدا و تطبیق داده شد.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `sp-b9f03c.webp` | پمپ کف‌کش و شناور · SP (6SP استیل) | ۴ | chinataifu.com (`Deep-Well-Pump/6SP/6SP-1.jpg`) |
| `tnf-e3365e.webp` | پمپ بشقابی · TNF | ۳ | chinataifu.com (`Domestic-Pump/TNF/TNF-1.jpg`) |
| `wq-548cec.webp` | پمپ کف‌کش و شناور · WQ (لجن‌کش سه‌فاز) | ۳ | chinataifu.com (`Submersible-Pump/WQD/WQD-1.jpg`) |
| `se-b2410a.webp` | پمپ کف‌کش و شناور · SE (6SE) | ۲ | chinataifu.com (`Deep-Well-Pump/6SE/6SE-1.jpg`) |
| `st-9a0b2e.webp` | پمپ کف‌کش و شناور · ST (4ST) | ۲ | chinataifu.com (`Deep-Well-Pump/4STM/4STM-1.jpg`) |
| `tcp-4d5d08.webp` | پمپ بشقابی · TCP | ۲ | chinataifu.com (`Domestic-Pump/TCP/TCP-1.jpg`) |
| `qd-ae3637.webp` | پمپ کف‌کش و شناور · QD | ۲ | chinataifu.com (`Submersible-Pump/QD/QD-1.jpg`) |
| `tcp-a-e2249f.webp` | پمپ دو پروانه · 2TCP25/160A | ۱ | chinataifu.com (`Domestic-Pump/2TCP25(160A)/2TCP25(160A)-1.jpg`) |
| `tw-eeb718.webp` | پمپ بشقابی · TW370 | ۱ | chinataifu.com (`Domestic-Pump/TW(TWE)/TW(TWE)-1.jpg`) |
| `sgj-2d9f4c.webp` | پمپ جتی · SGJ800 | ۱ | chinataifu.com (`Domestic-Pump/SGJ600(SGJ800)/SGJ600(SGJ800)-1.jpg`) |
| `thf-b-b7aa52.webp` | پمپ دو پروانه · THF6B-4 | ۱ | chinataifu.com (`Domestic-Pump/THF6B-4/THF6B-4-1.jpg`) |
| `qb-a5cd0c.webp` | پمپ محیطی · QB60 | ۱ | chinataifu.com (`Domestic-Pump/QB60/QB60-1.jpg`) |
| `jet-ad5155.webp` | پمپ جتی · JET100 | ۱ | chinataifu.com (`Domestic-Pump/JET/JET-1.jpg`) |
| `tcp-m-9305dc.webp` | پمپ دو پروانه · 2TCP25/140M | ۱ | chinataifu.com (`Domestic-Pump/2TCP25(140M)/2TCP25(140M)-1.jpg`) |

### عکس تک‌محصول — ۲۱ محصول (اتوپایلوت، ۱۶ آذر ۱۴۰۵)

خانواده‌هایی که یک عکس برایشان غلط بود و تا حالا عمداً بی‌عکس مانده بودند:
پدرولو TOP MULTI (پنج نسخه، AD بدنهٔ سیاه دارد)، FUTURE JET (چدنی/استیل)،
PLURIJET (سه بدنه)، STEADYPRES 4.0؛ شیمجه CA200/CA600/CA1000 (سه بدنهٔ متفاوت)؛
تایفو THF6B-4 (دو پروانه) در برابر THF6B-3 (تک پروانه) و 3STM در برابر 4STM.
هر عکس از صفحهٔ همان مدل در سایت/کاتالوگ رسمی سازنده است و با چشم تطبیق داده شد.
STEADYPRES (بی‌شماره) هنوز عکس تمیز رسمی ندارد (فقط عکس تبلیغاتی با
پس‌زمینهٔ شلوغ).

| فایل در `products/` | مدل | منبع |
|---|---|---|
| `pedrollo-top-multi.webp` | TOP MULTI | https://www.pedrollo.com/wp-content/uploads/products/TOP-MULTI.webp |
| `pedrollo-top-multi-evo.webp` | TOP MULTI-EVO | https://www.pedrollo.com/wp-content/uploads/products/TOP-MULTI-EVO.webp |
| `pedrollo-top-multi-tech.webp` | TOP MULTI-TECH | https://www.pedrollo.com/wp-content/uploads/products/TOP-MULTI-TECH.webp |
| `pedrollo-top-multi-evotech.webp` | TOP MULTI-EVOTECH | https://www.pedrollo.com/wp-content/uploads/products/TOP-MULTI-EVOTECH.webp |
| `pedrollo-top-multi-ad.webp` | TOP MULTI-AD | https://www.pedrollo.com/wp-content/uploads/products/TOP-MULTI-AD.webp |
| `pedrollo-future-jet.webp` | FUTURE JET | https://www.pedrollo.com/wp-content/uploads/products/FUTURE-JET.webp |
| `pedrollo-future-jet-st.webp` | FUTURE JET-ST | https://www.pedrollo.com/wp-content/uploads/products/FUTURE-JET-ST.webp |
| `pedrollo-plurijet-80-100.webp` | PLURIJET 80-100 | https://www.pedrollo.com/wp-content/uploads/products/PLURIJET-80-100.webp |
| `pedrollo-plurijet-90-120.webp` | PLURIJET 90-120 | https://www.pedrollo.com/wp-content/uploads/products/PLURIJET-90-100.webp (عکس اصلی صفحهٔ /en/plurijet-90-120/) |
| `pedrollo-plurijet-90-130-200.webp` | PLURIJET 90-130-200 | https://www.pedrollo.com/wp-content/uploads/products/PLURIJET-90-130-200.webp |
| `pedrollo-steadypres-4-0.webp` | STEADYPRES 4.0 | https://www.pedrollo.com/wp-content/uploads/products/STEADYPRES-4.webp |
| `shimge-ca200.webp` | CA200 | کاتالوگ Shimge Surface pumps 50Hz (dn.ru)، صفحهٔ ۶۶ |
| `shimge-ca600.webp` | CA600 | همان، صفحهٔ ۶۶ |
| `shimge-ca1000.webp` | CA1000 | همان، صفحهٔ ۶۶ |
| `shimge-shf20a.webp` | SHF20A | همان کاتالوگ شیمجه، صفحهٔ ۲۸ (عکس «SHF20A/SHF30A»؛ عکس منبع کم‌وضوح است) |
| `taifu-thf6b-4.webp` | THF6B-4 | https://www.chinataifu.com/fodder/product/Domestic-Pump/THF6B-4/THF6B-4-1.jpg |
| `taifu-thf6b-4-51566.webp` | THF6B-4 (دو پروانه) | https://www.chinataifu.com/fodder/product/Domestic-Pump/THF6B-4/THF6B-4-1.jpg |
| `taifu-thf6b-3-3ph.webp` | THF6B-3 سه‌فاز | https://www.chinataifu.com/fodder/product/Domestic-Pump/THF6B-3/THF6B-3-1.jpg |
| `taifu-3stm4-15-1ph.webp` | 3STM4-15 | https://www.chinataifu.com/fodder/product/Deep-Well-Pump/2STM(2.5STM-3STM)/2STM(2.5STM-3STM).jpg |
| `taifu-3stm4-20-1ph.webp` | 3STM4-20 | https://www.chinataifu.com/fodder/product/Deep-Well-Pump/2STM(2.5STM-3STM)/2STM(2.5STM-3STM).jpg |
| `taifu-4stm4-24-1ph.webp` | 4STM4-24 | https://www.chinataifu.com/fodder/product/Deep-Well-Pump/4STM/4STM-1.jpg |


سه خانواده که عکس رسمی‌شان دو پمپ کنار هم بود (با بریدن یک پمپ از همان عکس رسمی) و ابارا EVMG از دیتاشیت رسمی:

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `sam-56ccac.webp` | اسپرونی · SAM 316 | ۱ | https://www.speroni.it/wp-content/uploads/2023/10/sam-316.jpg (پمپ چپ، نسخهٔ فلوتر دار) |
| `scmx-l-ca034f.webp` | اسپرونی · SCMX-L | ۱ | https://www.speroni.it/wp-content/uploads/2023/10/scmx-l.jpg (پمپ راست، با فلوتر) |
| `evmg-d43721.webp` | ابارا · EVMG | ۱ | دیتاشیت رسمی Ebara «Vertical Multistage Pumps Model EVMG 3~18» (نسخهٔ نمایندگی Motralec: https://www.motralec.com/public/fichiers/docs/Ebara-EVMG-.pdf)، صفحهٔ ۱ — عکس منبع سیاه‌وسفید است، مثل خود پمپ (موتور مشکی، بدنهٔ استیل) |
| `dhl-798ddd.webp` | پدرولو · DHL | ۱ | https://www.pedrollo.com/wp-content/uploads/2024/04/066_DHL-Circolatore-v21_1.webp (عکس اصلی صفحهٔ /en/dhl/، تک سیرکولاتور) |

## چرا webp و نه فایل اصلی

سه عکس اول PNG بودند و مجموعاً ۴ مگابایت؛ به webp با کیفیت ۹۵ که تبدیل شدند
۳۳۰ کیلوبایت شدند. اختلاف خروجی نهایی با مسیر PNG اندازه‌گیری شد: به‌طور
میانگین ۱ واحد از ۲۵۵ — یعنی دیده نمی‌شود. فایل اصلی PNG دست صاحب سایت است و
اگر روزی لازم شد، همین‌جا جایگزین می‌شود.

اجرای هشتم — چهار خانوادهٔ تک‌محصولی از دیتاشیت/کاتالوگ رسمی سازنده (عکس جاسازی‌شده داخل PDF بیرون کشیده شد، نه رندر صفحه؛ پس واترمارک نمایندگی روی صفحه به عکس نمی‌رسد):

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `cam-860433.webp` | پنتاکس · CAM (CAM100/01) | ۱ | کاتالوگ رسمی پنتاکس، صفحهٔ «CAM — Self-priming»، عکس «CAM 50R÷140» (نسخهٔ نمایندگی: https://cdn.autosolar.pe/pdf/ficha-tecnica-bomba-de-agua-autocebante-cam-pentax.pdf) |
| `drainmaster-32093a.webp` | اسپرونی · DRAINMASTER | ۱ | دیتاشیت رسمی اسپرونی DRAINMASTER (نسخهٔ نمایندگی Motralec: https://www.motralec.com/public/fichiers/docs/Speroni-DRAINMASTER.pdf)، صفحهٔ ۱ — عکس در PDF به ۶ تکه بریده شده بود و از روی جای هر تکه دوباره سرهم شد |
| `perla-883738.webp` | ابارا · PERLA | ۱ | دیتاشیت رسمی ابارا PERLA (نسخهٔ Motralec: https://www.motralec.com/public/fichiers/docs/Ebara_PERLA.pdf)، صفحهٔ ۱ — عکس منبع تک‌رنگ است |
| `steadypres-8b31b0.webp` | پدرولو · STEADYPRES (بی‌شماره) | ۱ | دیتاشیت رسمی پدرولو https://www.pedrollo.com/public/allegati/STEADYPRES_EN_50Hz.pdf، صفحهٔ ۱ (STEADYPRES 4.0 عکس تک‌محصول خودش را دارد و دست نمی‌خورد) |

### لئو از فروشگاه رسمی ایران — ۳ عکس، ۸۱ محصول (اتوپایلوت، ۱۸ آذر ۱۴۰۵)

`leopump.ir` (فروشگاه رسمی لئو پمپ در ایران) برخلاف بقیهٔ سایت‌های ایرانی از
محیط ابری باز می‌شود. LVB و ECH-F در سایت جهانی لئو نیستند ولی آنجا با عکس
رسمی سازنده (بی‌واترمارک) هستند؛ سایت برای همهٔ مدل‌های هر سری همان یک عکس را
گذاشته است. روی سایت اصلی `netlify-db/0024_leo_photos.sql` این‌ها را در deploy
بعدی اعمال می‌کند (فقط محصول بی‌عکس).

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `lvb-bc06a9.webp` | پمپ طبقاتی و بوستر · LVB | ۳۹ | www.leopump.ir |
| `ech-f-713b67.webp` | پمپ طبقاتی و بوستر · ECH F | ۲۳ | www.leopump.ir |
| `echm-f-32d513.webp` | پمپ طبقاتی و بوستر · ECHm F | ۱۹ | www.leopump.ir |

### شیمجه QDX K از کاتالوگ رسمی ۲۰۲۶ — ۱ عکس، ۴ محصول (اتوپایلوت، ۱۸ آذر ۱۴۰۵)

کاتالوگ رسمی «SHIMGE-SUBMERSIBLE SEWAGE PUMP 50HZ-20260124» پیوست سری
Q(D)X-L/K در سامانهٔ انتخاب پمپ شیمجه است
(`https://shimge.xpump.net/file/Data/ProductDocument/55eac57f36f445bc94251c9ccbe11afc.pdf`).
صفحهٔ ۶ آن (QDX-K3) با ۳۰۰ dpi رندر و فقط بدنهٔ پمپ بریده شد. چرا K همان K3
است: در فهرست کاتالوگ ۲۰۲۳ شیمجه (نسخهٔ نمایندگی dn.ru) این سری «Q(D)X-K» نام
دارد و فقط مدل‌های K3 دارد، و هر چهار مدل ما (QDX1.5-17-0.37، 1.5-25-0.55،
1.5-32-0.75 و QDX10-16-0.75) با همان توان و ارتفاع در جدول K3 هستند؛ «3» کد
نسل است و «F» نسخهٔ فلوتردار همان بدنه. روی سایت اصلی
`netlify-db/0025_qdxk_photos.sql` این‌ها را در deploy بعدی اعمال می‌کند (فقط محصول بی‌عکس).

نشانی دانلود پیوست‌های PDF سامانه‌های انتخاب پمپ (برای اجراهای بعد): لئو
`https://spump.oss-cn-shanghai.aliyuncs.com/LEOA/Series<ID>/<DsFileName>`، شیمجه
(SourceType 3) `https://shimge.xpump.net/file/Data/ProductDocument/<DsFileName>`.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `qdx-k-bb7d69.webp` | پمپ کف‌کش و شناور · QDX K | ۴ | کاتالوگ رسمی شیمجه (بالا)، صفحهٔ ۶ |

### اجرای دوازدهم — ۲ عکس، ۳ محصول (اتوپایلوت، ۱۸ آذر ۱۴۰۵)

- **تایفو TW T**: سری «TW-T PERIPHERAL PUMP» در سایت رسمی تایفو (chinataifu.com،
  `libs/AC-DC-product.xml` شمارهٔ ۵۳). چرا TW370T/TW750T همین سری است: جدول رسمی
  سری مدل‌های TW-35T (۰٫۳۷ کیلووات، ارتفاع ۳۶ متر، ۲۵ میلی‌متر، ۲۲۰ ولت، خودمکش)
  و TW-50T (۰٫۷۵ کیلووات) دارد؛ مشخصات ثبت‌شدهٔ TW370T در پایگاه داده (هد ۳۶ متر،
  اتصال ۱ اینچ، ۲۲۰ ولت تک‌فاز) دقیقاً همان TW-35T است و TW750T یک اسب (۰٫۷۵ کیلووات).
- **ابارا WINNER**: محصول ما «سری WINNER» است و عکس، عکس رسمی سری WINNER 4N (سه پمپ
  ۴ اینچ استیل با نوار مشکی) است — همان عکسِ صفحهٔ ۱۳ کاتالوگ رسمی «Pompe Sommerse FR»
  ابارا (ebaraeurope.com) که آنجا فقط ۲۱۷×۴۲۲ بود؛ نسخهٔ ۵۲۰×۵۲۰ بی‌واترمارک همان عکس
  از صفحهٔ نمایندگی ابارا در امارات گرفته شد و پیش از استفاده با عکس کاتالوگ مقایسه شد.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `tw-t-860f3f.webp` | تایفو · پمپ بشقابی · TW T | ۲ | https://www.chinataifu.com/fodder/product/Domestic-Pump/TW-T/TW-T-1.jpg |
| `winner-4056b2.webp` | ابارا · پمپ کف‌کش و شناور · WINNER | ۱ | https://adexuae.com/wp-content/uploads/2025/07/WINNER-4N.png (همان عکس کاتالوگ رسمی ابارا، صفحهٔ ۱۳ «Pompe Sommerse FR»؛ عکس سه‌تایی است، پمپ وسط بریده شد) |
| `master-18b4a3.webp` | تایفو · سیرکولاتور و پشت آبگرمکنی · MASTER | ۲ | https://shop.goldpeaktools.com.ph/cdn/shop/files/taifu.gif (فروشندهٔ تایفو در فیلیپین، صفحهٔ «Taifu Master Auto Peripheral Booster Pump» با همان دو مدل MASTER400/MASTER600؛ در سایت رسمی chinataifu.com نیست؛ بی‌واترمارک، ۶۰۰ پیکسل) |

### ایران رادیاتور — مشعل‌های گازسوز از سایت رسمی — ۵ عکس خانواده + ۹ عکس تک‌محصول، ۱۷ محصول (اتوپایلوت، اجرای هفدهم، ۱۸ آذر ۱۴۰۵)

سایت رسمی ایران رادیاتور (`www.iranradiator.ir`) برخلاف بیشتر سایت‌های ایرانی از
محیط اتوپایلوت باز می‌شود. وردپرس است و فهرست محصولات با عکس اصلی هرکدام از
`wp-json/wp/v2/product?per_page=100` و `wp-json/wp/v2/media/<featured_media>`
می‌آید. هر عکس، عکس اصلی صفحهٔ همان مدل در سایت سازنده است (PNG شفاف ۵۰۰×۵۰۰،
لوگوی خود ایران رادیاتور روی بدنه، بی‌واترمارک). مدل‌هایی که سازنده برایشان عکس
جدا دارد (GMG-85/110/220، PGN 0/0A/0SP/1/1A/1SP) عکس تک‌محصول در `products/`
گرفتند؛ خانواده‌هایی که سازنده یک عکس برای همه می‌گذارد (JGN 80/0..2 با فایل
`JGN-80.0-80.1-80.2.png`، F55/F88 با `F55-F88-2.png`) عکس خانواده. PGN 1 و PGN 1B
در سایت سازنده دقیقاً یک فایل دارند (`PGN-1.png` و `PGN-1-B.png` هم‌هش‌اند).
روی سایت اصلی `netlify-db/0030_iranradiator_burner_photos.sql` این‌ها را در
deploy بعدی اعمال می‌کند (فقط محصول بی‌عکس).

| فایل | خانواده / محصول | محصول | منبع (`https://www.iranradiator.ir/wp-content/uploads/2025/09/…`) |
|---|---|---|---|
| `f-ef6ba3.webp` | مشعل · F (F55، F88) | ۲ | `F55-F88-2.png` |
| `jgn-687016.webp` | مشعل · JGN (80/0، 80/1، 80/2) | ۳ | `JGN-80.0-80.1-80.2.png` |
| `pgn-b-3e72f2.webp` | مشعل · PGN B (PGN 1B) | ۱ | `PGN-1-B.png` |
| `pgn-c-b1aec5.webp` | مشعل · PGN C (PGN 1C) | ۱ | `PGN1c.png` |
| `ran-c3f855.webp` | مشعل · RAN (RAN 25) | ۱ | `RAN25.png` |
| `products/iranradiator-burner-gmg-85.webp` | GMG-85 | ۱ | `gmg85-1.png` |
| `products/iranradiator-burner-gmg-110.webp` | GMG-110 | ۱ | `gmg110.png` |
| `products/iranradiator-burner-gmg-220.webp` | GMG-220 | ۱ | `gmg220-1.png` |
| `products/iranradiator-burner-pgn-0.webp` | PGN 0 | ۱ | `PGN-0.png` |
| `products/iranradiator-burner-pgn-0a.webp` | PGN 0A | ۱ | `PGN-0A.png` |
| `products/iranradiator-burner-pgn-0sp.webp` | PGN 0SP | ۱ | `pgn-0sp.png` |
| `products/iranradiator-burner-pgn-1.webp` | PGN 1 | ۱ | `PGN-1.png` |
| `products/iranradiator-burner-pgn-1a.webp` | PGN 1A | ۱ | `PGN1A-PGN1B-.png` (عکس اصلی صفحهٔ PGN 1A) |
| `products/iranradiator-burner-pgn-1sp.webp` | PGN 1SP | ۱ | `PGN1-sp.png` |

### اجرای بیستم — شیمجه WSD و WQDS A از فروشندهٔ مالدیو — ۲ عکس، ۲ محصول (اتوپایلوت، ۱۸ آذر ۱۴۰۵)

هیچ‌کدام از این دو سری در سامانهٔ انتخاب پمپ شیمجه (`shimge.xpump.net`) یا کاتالوگ‌های
لجن‌کش ۲۰۲۳/۲۰۲۶ نیستند. فروشندهٔ شیمجه در مالدیو (`veligaa.com`، برگهٔ برند `Brand/?id=12`)
برای هر مدل عکس جدا گذاشته و نام مدل‌هایش با نام‌های ما یکی است؛ پس به‌عنوان منبع پشتیبان
(نه رسمی) استفاده شد. هر دو بی‌واترمارک‌اند؛ در عکس WSD فقط شمارهٔ کالای فروشگاه («4946»)
گوشهٔ پایین بود که پیش از یکدست‌سازی بریده شد.

- **WSD75/50**: صفحهٔ «WSD 75/35T» همان سری را نشان می‌دهد و عکس دوم صفحه برگهٔ فنی شیمجهٔ
  سری WSD است (همین بدنهٔ تمام‌استیل، منحنی‌های 55/50، 55/50T، 75/50، 75/50T). منحنی 75/50
  (هد ۱۰ متر، دبی حدود ۲۰ مترمکعب) با مشخصات ثبت‌شده می‌خواند.
- **WQDS10-7-0.75A**: صفحهٔ «WQDS10-7-0.75» (همان مدل؛ A = فلوتردار و عکس هم فلوتر دارد).
  عکس کوچک است (۵۰۰ پیکسل)؛ اگر نسخهٔ رسمی بزرگ‌تر پیدا شد جایگزین شود.

| فایل | خانواده | محصول | منبع |
|---|---|---|---|
| `wsd-a43bf7.webp` | پمپ کف‌کش و شناور · WSD (شیمجه WSD75/50) | ۱ | https://veligaa.com/Home/Image/4463 (صفحهٔ https://veligaa.com/Item/View/1198) |
| `wqds-a-d2fe5c.webp` | پمپ کف‌کش و شناور · WQDS A (شیمجه WQDS10-7-0.75A) | ۱ | https://veligaa.com/Home/Image/13503 (صفحهٔ https://veligaa.com/Item/View/1199) |
| `qdx-f-845a03.webp` | پمپ کف‌کش و شناور · QDX F (شیمجه QDX1.5-12-0.25-F) | ۱ | https://veligaa.com/Home/Image/15497 (صفحهٔ https://veligaa.com/Item/View/1202) |
