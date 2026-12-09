/**
 * ابزار مشترک نویسندهٔ محصولات گروه A (لئو، ابارا، تایفو، ایران رادیاتور، شیمجه).
 * محصول‌ها را از پایگاه دادهٔ محلی می‌خواند، متن را از روی عددهای خود محصول
 * می‌سازد و یک مهاجرت SQL تکرارپذیر می‌نویسد. هیچ وقت به پایگاه دادهٔ واقعی وصل نمی‌شود.
 */
import { createHash } from "node:crypto";
import { writeFileSync } from "node:fs";
import pg from "pg";

const DB = process.env.DATABASE_URL ?? "postgresql://postgres@127.0.0.1:5544/pk";
if (!/127\.0\.0\.1|localhost/.test(DB)) throw new Error("فقط پایگاه دادهٔ محلی");

export async function withDb(fn) {
  const client = new pg.Client({ connectionString: DB });
  await client.connect();
  try {
    return await fn(client);
  } finally {
    await client.end();
  }
}

export async function loadProducts(brandSlug) {
  return withDb(async (db) => {
    const { rows } = await db.query(
      `select p.id, p.slug, p.name, p.model, p.short_description sd, p.description d, p.meta_description md,
              c.slug cat, c.name catn,
              (select count(*)::int from product_images i where i.product_id = p.id and i.url not like '%.svg') img,
              coalesce((select json_agg(json_build_object('label', s.label, 'value', s.value, 'unit', s.unit) order by s.position)
                 from product_specs s where s.product_id = p.id), '[]') specs
         from products p join brands b on b.id = p.brand_id join categories c on c.id = p.category_id
        where b.slug = $1 and p.status = 'PUBLISHED' order by p.slug`,
      [brandSlug],
    );
    return rows;
  });
}

// ---------------------------------------------------------------- متن
/** عدد فارسی برای متن (کد مدل‌ها لاتین می‌مانند) */
export const fa = (v) =>
  String(typeof v === "number" ? +v.toFixed(2) : v)
    .replace(/\d/g, (d) => "۰۱۲۳۴۵۶۷۸۹"[d])
    .replace(/(?<=[۰-۹])\.(?=[۰-۹])/g, "٫");

const hash = (s) => parseInt(createHash("md5").update(s).digest("hex").slice(0, 8), 16);
/** انتخاب ثابت یکی از چند جمله برای هر محصول، تا متن هم‌خانواده‌ها رونوشت هم نباشد */
export const pick = (seed, key, list) => list[hash(`${seed}/${key}`) % list.length];
export const para = (...parts) => parts.flat().filter(Boolean).join(" ").replace(/ {2,}/g, " ").trim();
export const doc = (...blocks) => blocks.filter(Boolean).join("\n\n");
export const r1 = (n) => Math.round(n * 10) / 10;

const HP = { 0.18: 0.25, 0.25: 0.33, 0.37: 0.5, 0.55: 0.75, 0.75: 1, 1.1: 1.5, 1.5: 2, 2.2: 3, 3: 4, 4: 5.5, 5.5: 7.5, 7.5: 10, 9.2: 12.5, 11: 15, 15: 20, 18.5: 25, 22: 30, 30: 40, 37: 50, 45: 60, 55: 75, 75: 100 };
export const hpOf = (kw) => HP[kw] ?? null;

const num = (v) => {
  const m = String(v ?? "").match(/-?\d+(\.\d+)?/);
  return m ? Number(m[0]) : null;
};

const inch = (v) => (v ? String(v).replace(/\s*اینچ.*$/, "").trim() : null);

/** مشخصات خام ← عددهای آمادهٔ متن */
export function facts(p) {
  const s = Object.fromEntries(p.specs.map((x) => [x.label, x]));
  const v = (l) => s[l]?.value ?? null;
  let q = num(v("دبی"));
  if (q && /دقیقه/.test(s["دبی"].unit ?? "")) q = r1(q * 0.06);
  const rated = (v("نقطه کار نامی") ?? "").match(/([\d.]+) مترمکعب در ساعت در هد ([\d.]+)/);
  let kw = num(v("توان موتور"));
  if (kw && /اسب/.test(s["توان موتور"].unit ?? "")) kw = null;
  return {
    s, v, p, q, h: num(v("هد")), kw, hp: num(v("توان (اسب بخار)")) ?? hpOf(kw),
    rq: rated ? +rated[1] : null, rh: rated ? +rated[2] : null,
    phase: v("فاز برق"), single: v("فاز برق") === "تک‌فاز", volt: v("ولتاژ"), rpm: num(v("دور موتور")),
    stages: num(v("تعداد طبقات")), inlet: inch(v("سایز اتصال")), outlet: inch(v("سایز خروجی")), dn: v("قطر نامی ورودی/خروجی"),
    ip: v("کلاس حفاظت"), pmax: num(v("حداکثر فشار کاری")), tmax: num(v("حداکثر دمای سیال")),
    weight: num(v("وزن")), bearings: v("بلبرینگ موتور"), suction: num(v("حداکثر عمق مکش")), ie: v("رده بازده موتور"),
  };
}

const lpm = (q) => {
  const n = (q * 1000) / 60;
  return n >= 100 ? Math.round(n / 5) * 5 : Math.round(n);
};
export const fracHp = (hp) =>
  ({ 0.25: "یک‌چهارم", 0.33: "یک‌سوم", 0.5: "نیم", 0.75: "سه‌چهارم", 1.5: "یک و نیم", 2.5: "دو و نیم", 5.5: "پنج و نیم", 7.5: "هفت و نیم", 12.5: "دوازده و نیم" })[hp] ?? fa(hp);

/** «۲ اسب (۱٫۵ کیلووات)» */
export const powerText = (f) => (f.kw ? (f.hp ? `${fracHp(f.hp)} اسب (${fa(f.kw)} کیلووات)` : `${fa(f.kw)} کیلووات`) : null);

/** بخش «این عددها یعنی چی» */
export function numbers(f, { head = "هد", extra = "" } = {}) {
  const id = f.p.slug;
  const out = [];
  if (f.q && f.h)
    out.push(
      pick(id, "qh", [
        `این پمپ در بیشترین حالت ${fa(f.q)} مترمکعب در ساعت آب می‌ده، یعنی حدود ${fa(lpm(f.q))} لیتر در دقیقه. ${head} ${fa(f.h)} متر هم بیشترین ارتفاعیه که آب رو بالا می‌بره؛ به زبون فشار می‌شه حدود ${fa(r1(f.h / 10.2))} بار.`,
        `${head} ${fa(f.h)} متر یعنی پمپ حداکثر حدود ${fa(r1(f.h / 10.2))} بار فشار می‌سازه و آب رو تا همین ارتفاع بالا می‌بره. آبدهیش هم تا ${fa(f.q)} مترمکعب در ساعت می‌رسه که می‌شه تقریباً ${fa(lpm(f.q))} لیتر در هر دقیقه.`,
        `دو تا عدد اصلیش این‌هاست: آبدهی تا ${fa(f.q)} مترمکعب در ساعت (نزدیک ${fa(lpm(f.q))} لیتر در دقیقه) و ${head} تا ${fa(f.h)} متر، یعنی فشاری در حدود ${fa(r1(f.h / 10.2))} بار.`,
      ]),
      pick(id, "curve", [
        "این دو تا هم‌زمان به دست نمیان؛ هرچی آب رو بالاتر بفرستید، آبدهی کمتر می‌شه.",
        "حواستون باشه این دو عدد دو سر نمودار پمپن، نه با هم: ارتفاع که زیاد بشه، آبدهی پایین میاد.",
        "البته بیشترین آبدهی و بیشترین ارتفاع با هم نیستن؛ یکی که بالا بره اون یکی کم می‌شه.",
      ]),
    );
  if (f.rq && f.rh)
    out.push(
      pick(id, "rated", [
        `نقطهٔ کار خوبش ${fa(f.rq)} مترمکعب در ساعت در ارتفاع ${fa(f.rh)} متره؛ نیازتون رو نزدیک همین عدد انتخاب کنید که پمپ راحت کار کنه.`,
        `سازنده اون رو برای ${fa(f.rq)} مترمکعب در ساعت در ارتفاع ${fa(f.rh)} متر طراحی کرده، پس بهتره کار شما هم دور و بر همین نقطه باشه.`,
        `جایی که پمپ بهترین کارش رو می‌کنه، ${fa(f.rq)} مترمکعب در ساعت با ارتفاع ${fa(f.rh)} متره.`,
      ]),
    );
  if (f.stages > 1 && f.h)
    out.push(
      pick(id, "stage", [
        `${fa(f.stages)} تا پروانه پشت سر هم داره و هر کدوم حدود ${fa(r1(f.h / f.stages))} متر به ارتفاع اضافه می‌کنه.`,
        `داخلش ${fa(f.stages)} طبقه پروانه هست؛ آب از هر طبقه که رد می‌شه تقریباً ${fa(r1(f.h / f.stages))} متر فشار بیشتر می‌گیره.`,
      ]),
    );
  const pw = powerText(f);
  const volt = f.volt ? ` ${fa(f.volt.replace("-", " تا "))} ولت` : "";
  if (pw)
    out.push(
      f.single
        ? pick(id, "ph1", [
            `موتورش ${pw} و تک‌فازه${volt ? ` (${volt.trim()})` : ""}، پس با برق معمولی خونه و مغازه کار می‌کنه.`,
            `موتور ${pw} تک‌فاز داره${volt ? ` و با برق${volt} روشن می‌شه` : ""}؛ برق سه‌فاز لازم نیست.`,
          ])
        : f.phase
          ? pick(id, "ph3", [
              `موتورش ${pw} و سه‌فازه${volt ? ` (${volt.trim()})` : ""}، پس جایی که نصبش می‌کنید باید برق سه‌فاز داشته باشه.`,
              `موتور ${pw} سه‌فاز داره${volt ? ` و برق${volt} می‌خواد` : ""}؛ قبل از خرید مطمئن بشید محل کارتون برق سه‌فاز داره.`,
            ])
          : `موتورش ${pw} قدرت داره.`,
    );
  if (f.tmax && f.pmax)
    out.push(
      pick(id, "lim", [
        `آبی که ازش رد می‌شه نباید از ${fa(f.tmax)} درجه گرم‌تر باشه و فشار کل داخل پمپ هم نباید از ${fa(f.pmax)} بار بالاتر بره.`,
        `تا دمای ${fa(f.tmax)} درجه و فشار کاری ${fa(f.pmax)} بار رو تحمل می‌کنه؛ بالاتر از این به آب‌بندی و بدنه آسیب می‌زنه.`,
      ]),
    );
  else if (f.tmax) out.push(`آبی که ازش رد می‌شه نباید از ${fa(f.tmax)} درجه گرم‌تر باشه.`);
  else if (f.pmax) out.push(`بیشترین فشار کاری مجازش ${fa(f.pmax)} باره.`);
  const ip = {
    IP55: "درجهٔ حفاظت IP55 هم یعنی موتور در برابر گرد و خاک و پاشیدن آب مقاومه.",
    IPX4: "درجهٔ حفاظت IPX4 یعنی پاشیدن آب به موتور مشکلی نیست، ولی نباید زیر بارون یا توی آب بمونه.",
    IP44: "درجهٔ حفاظت IP44 یعنی پاشیدن آب به موتور مشکلی نیست، ولی باید جای سرپوشیده نصب بشه.",
    IP54: "درجهٔ حفاظت IP54 یعنی موتور در برابر گرد و خاک و پاشیدن آب مقاومه.",
    IP68: "درجهٔ حفاظت IP68 یعنی موتور برای کار زیر آب ساخته شده.",
  }[f.ip];
  if (ip) out.push(ip);
  return para(out, extra);
}

/** «یه پله کوچک‌تر / بزرگ‌تر» از بین همان خانواده در همین کاتالوگ */
export function neighbours(f, all, famKey) {
  const key = famKey(f);
  if (!key) return "";
  const sibs = all.filter((x) => famKey(x) === key && x.h).sort((a, b) => (a.kw ?? 0) - (b.kw ?? 0) || a.h - b.h || a.q - b.q);
  const i = sibs.findIndex((x) => x.p.slug === f.p.slug);
  if (i < 0 || sibs.length < 2) return "";
  const t = (x) => `${x.p.model} (هد ${fa(x.h)} متر${x.kw && x.kw !== f.kw ? `، ${fa(x.kw)} کیلووات` : ""})`;
  const lo = sibs[i - 1], hi = sibs[i + 1];
  if (lo && hi)
    return pick(f.p.slug, "nb", [
      `توی همین خانواده یه پله ضعیف‌ترش ${t(lo)} و یه پله قوی‌ترش ${t(hi)} هست.`,
      `اگه این مدل براتون زیاده ${t(lo)} رو ببینید و اگه فشار بیشتری می‌خواید ${t(hi)} رو.`,
    ]);
  if (lo) return `این قوی‌ترین مدل این خانواده توی فروشگاه ماست؛ اگه براتون زیاده، ${t(lo)} رو ببینید.`;
  return `این کوچیک‌ترین مدل این خانواده توی فروشگاه ماست؛ اگه قدرت بیشتری می‌خواید، ${t(hi)} رو ببینید.`;
}

export const closing = (f, what = "پمپ") =>
  "> " +
  pick(f.p.slug, "end", [
    `مطمئن نیستید این مدل به کارتون می‌خوره؟ عکس خود دستگاه قبلی و نوشته‌های بدنهٔ موتورش رو با ارتفاع ساختمون، فاصلهٔ منبع آب و نوع برق (تک‌فاز یا سه‌فاز) برامون بفرستید تا مدل درست رو بهتون بگیم.`,
    `اگه بین دو تا مدل شک دارید، بگید آب رو از کجا تا کجا می‌برید، چند تا شیر هم‌زمان باز می‌شه و برق محل چیه. اگه ${what} قبلی دارید، عکس خود دستگاه و نوشته‌های روی موتورش هم خیلی کمک می‌کنه.`,
    `برای انتخاب مطمئن، این‌ها رو برامون بنویسید: ارتفاع و طول لوله، مقدار آب لازم و برق تک‌فاز یا سه‌فاز. برای جایگزینی ${what} قدیمی هم عکس خود دستگاه کافیه تا نزدیک‌ترین مدل رو پیدا کنیم.`,
  ]);

export function clip(text, max = 160) {
  if (text.length <= max) return text;
  const cut = text.slice(0, max);
  return cut.slice(0, Math.max(cut.lastIndexOf("،"), cut.lastIndexOf("؛"), cut.lastIndexOf("."))).trim() + ".";
}

// ---------------------------------------------------------------- SQL
const lit = (v) => (v === null || v === undefined ? "NULL" : `'${String(v).replace(/'/g, "''")}'`);
export const md5 = (s) => (s === null || s === undefined ? null : createHash("md5").update(s).digest("hex"));

/**
 * items: [{ p, name?, model?, short?, desc?, meta?, fix: [{label, from, to}], add: [{label, value, unit?}] }]
 * - متن فقط جایی می‌نشیند که خالی است یا هنوز همان متن اولیه (md5) را دارد.
 * - مشخصه فقط وقتی عوض می‌شود که مقدارش هنوز مقدار اولیه باشد، و فقط وقتی اضافه می‌شود که برچسبش نباشد.
 */
export async function writeMigration(file, title, sources, items) {
  const defs = await withDb(async (db) => ({
    d: Object.fromEntries((await db.query("select key,label,data_type from spec_definitions")).rows.map((r) => [r.label, r])),
    u: Object.fromEntries((await db.query("select code,label,symbol,to_base_factor f from units")).rows.map((r) => [r.label, r])),
  }));
  const typed = (label, value, unit) => {
    const d = defs.d[label];
    if (!d) return [null, null, null, null, null, null];
    if (d.data_type === "TEXT") return [d.key, null, value, null, null, null];
    if (d.data_type === "BOOLEAN") return [d.key, null, null, null, null, /دارد|بله/.test(value)];
    const m = value.match(/^(\d+(?:\.\d+)?)(?:\s*[-–]\s*(\d+(?:\.\d+)?))?$/);
    if (!m) throw new Error(`${label}: «${value}» عدد نیست`);
    const u = defs.u[unit];
    if (unit && !u) throw new Error(`واحد ناشناس ${unit}`);
    return [d.key, u?.code ?? null, null, +m[1], m[2] ? +m[2] : null, null];
  };
  const out = [
    `-- ${title}`,
    ...sources.map((s) => `-- منبع: ${s}`),
    "-- متن فقط روی فیلد خالی یا متن اولیهٔ دست‌نخورده می‌نشیند؛ ویرایش صاحب سایت در پنل هیچ وقت بازنویسی نمی‌شود. اجرای دوباره بی‌اثر است.",
    "-- ساخته‌شده با scripts/products-a؛ دستی ویرایش نشود.",
    "CREATE TEMP TABLE _a_text (slug text PRIMARY KEY, old_name text, new_name text, new_model text, old_short text, new_short text, old_desc text, new_desc text, old_meta text, new_meta text) ON COMMIT DROP;",
  ];
  const text = items
    .filter((i) => i.name || i.model || i.short || i.desc || i.meta)
    .map(({ p, ...i }) => `(${[p.slug, i.name ? p.name : null, i.name, i.model, md5(p.sd), i.short, md5(p.d), i.desc, md5(p.md), i.meta].map(lit).join(", ")})`);
  if (text.length) out.push(`INSERT INTO _a_text VALUES\n${text.join(",\n")};`);
  const set = (col, neu, old) =>
    `UPDATE public.products p SET ${col} = t.${neu}, updated_at = now() FROM _a_text t WHERE p.slug = t.slug AND t.${neu} IS NOT NULL AND p.${col} IS DISTINCT FROM t.${neu} AND (coalesce(p.${col}, '') = ''${old});`;
  out.push(
    "UPDATE public.products p SET name = t.new_name, updated_at = now() FROM _a_text t WHERE p.slug = t.slug AND t.new_name IS NOT NULL AND p.name = t.old_name;",
    set("model", "new_model", ""),
    set("short_description", "new_short", " OR md5(p.short_description) = t.old_short"),
    set("description", "new_desc", " OR md5(p.description) = t.old_desc"),
    set("meta_description", "new_meta", " OR md5(p.meta_description) = t.old_meta"),
  );
  const fixes = items.flatMap(({ p, fix = [] }) =>
    fix.map((x) => {
      const isText = defs.d[x.label]?.data_type === "TEXT";
      const tv = isText || !defs.d[x.label] ? [] : typed(x.label, x.to, x.unit);
      return `(${[p.slug, x.label, x.from, x.to].map(lit).join(", ")}, ${isText}, ${lit(tv[3] ?? null)}, ${lit(tv[4] ?? null)})`;
    }),
  );
  if (fixes.length)
    out.push(
      "CREATE TEMP TABLE _a_fix (slug text, label text, old_value text, new_value text, is_text boolean, num numeric, num_max numeric) ON COMMIT DROP;",
      `INSERT INTO _a_fix VALUES\n${fixes.join(",\n")};`,
      `UPDATE public.product_specs s SET value = f.new_value,
  value_text = CASE WHEN f.is_text THEN f.new_value ELSE s.value_text END,
  value_num = coalesce(f.num, s.value_num), value_num_max = CASE WHEN f.num IS NULL THEN s.value_num_max ELSE f.num_max END,
  value_base = CASE WHEN f.num IS NULL THEN s.value_base ELSE f.num * coalesce(u.to_base_factor, 1) END,
  value_base_max = CASE WHEN f.num IS NULL THEN s.value_base_max ELSE f.num_max * coalesce(u.to_base_factor, 1) END
  FROM _a_fix f JOIN public.products p ON p.slug = f.slug
  LEFT JOIN public.product_specs s2 ON s2.product_id = p.id AND s2.label = f.label
  LEFT JOIN public.units u ON u.id = s2.unit_id
 WHERE s.id = s2.id AND s.value = f.old_value AND s.value <> f.new_value;`,
    );
  const adds = items.flatMap(({ p, add = [] }) =>
    add.map((x, n) => {
      const [key, unit, tv, a, b, bool] = typed(x.label, x.value, x.unit);
      return `(${[p.slug, key, unit, x.label, x.value, x.unit ?? null, tv, a, b, bool, 30 + n].map(lit).join(", ")})`;
    }),
  );
  if (adds.length)
    out.push(
      "CREATE TEMP TABLE _a_add (slug text, def_key text, unit_code text, label text, value text, unit text, value_text text, num numeric, num_max numeric, bool boolean, pos int) ON COMMIT DROP;",
      `INSERT INTO _a_add VALUES\n${adds.join(",\n")};`,
      `INSERT INTO public.product_specs (product_id, definition_id, group_name, label, value, unit, value_text, value_num, value_num_max, value_bool, unit_id, value_base, value_base_max, is_unparsed, position, is_key)
SELECT p.id, d.id, coalesce(d.group_name, 'مشخصات فنی'), a.label, a.value, a.unit, a.value_text, a.num, a.num_max, a.bool, u.id,
       a.num * coalesce(u.to_base_factor, 1), a.num_max * coalesce(u.to_base_factor, 1), false, a.pos, false
  FROM _a_add a JOIN public.products p ON p.slug = a.slug
  LEFT JOIN public.spec_definitions d ON d.key = a.def_key
  LEFT JOIN public.units u ON u.code = a.unit_code
 WHERE NOT EXISTS (SELECT 1 FROM public.product_specs s WHERE s.product_id = p.id AND (s.label = a.label OR (d.id IS NOT NULL AND s.definition_id = d.id)));`,
    );
  writeFileSync(new URL(`../../netlify-db/${file}`, import.meta.url), out.join("\n") + "\n");
  console.log(`${file}: ${items.length} محصول، متن ${text.length}، اصلاح مشخصه ${fixes.length}، مشخصهٔ تازه ${adds.length}`);
}

/** یکدست کردن واژه‌های مشخصات در برندهای گروه A */
const CANON = {
  "جنس بدنه": { HT200: "چدن", "چدن ضد زنگ ( HT200 )": "چدن ضد زنگ", "AISI 316": "استنلس استیل 316", "استیل 304": "استنلس استیل 304", ZG304: "استنلس استیل 304 ریخته‌گری", "استیل ضدزنگ": "استنلس استیل", "استیل ضد زنگ": "استنلس استیل", "فولاد ضد زنگ": "استنلس استیل", "آلمینیوم": "آلومینیوم" },
  "جنس شفت": { "AISI 304": "استنلس استیل 304", "AISI 316": "استنلس استیل 316", "استیل ضدزنگ جوشی؛ گرید دقیق مشخص نشده": "استنلس استیل", "استنلس استیل AISI 304": "استنلس استیل 304", "استیل ضد زنگ": "استنلس استیل", "استیل ضدزنگ AISI 420": "استنلس استیل 420" },
  "جنس پروانه": { "AISI 304": "استنلس استیل 304", "AISI 316": "استنلس استیل 316", "استیل ضد زنگ": "استنلس استیل", "PPO-GF30": "پلیمر مهندسی (PPO-GF30)", "پلیمرمهندسی شده": "پلیمر مهندسی", "برنجی": "برنج" },
  "جنس پوسته": { "AISI 304": "استنلس استیل 304", "AISI 316": "استنلس استیل 316" },
  "نوع اتصال": { "دنده": "دنده‌ای", "فلنچ": "فلنجی" },
};
export const canonFixes = (p) =>
  p.specs.flatMap((s) => (CANON[s.label]?.[s.value] ? [{ label: s.label, from: s.value, to: CANON[s.label][s.value] }] : []));
