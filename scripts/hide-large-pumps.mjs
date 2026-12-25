/**
 * پمپ‌های آب با دهانهٔ خروجی ۳ اینچ به بالا را پیش‌نویس می‌کند تا از سایت بروند.
 *
 *   node scripts/hide-large-pumps.mjs            فقط گزارش
 *   node scripts/hide-large-pumps.mjs --apply    پیش‌نویس کردن
 *   node scripts/hide-large-pumps.mjs --restore  برگرداندن همان‌ها به سایت
 *
 * هیچ محصولی حذف نمی‌شود؛ فقط status عوض می‌شود. شناسهٔ محصول‌های تغییرکرده در
 * hidden-large-pumps.json می‌ماند تا --restore فقط همان‌ها را منتشر کند و به
 * پیش‌نویس‌های دیگر دست نزند.
 *
 * اندازه اول از اسم خوانده می‌شود («۳ اینچ»، «سه اینچ»)، بعد از «قطر نامی»
 * (DN80 و بالاتر، سمت خروجی) و «سایز خروجی / سایز اتصال». عدد «پمپ شناور ۴/۶
 * اینچ» قطر خود پمپ چاهی است، نه خروجی آب؛ آن‌ها به تصمیم صاحب سایت می‌مانند.
 */
import "dotenv/config";
import fs from "node:fs";
import { Client } from "pg";
import { assertSafeTarget } from "./guard-destructive.mjs";

const MIN_INCH = 3;
// بزرگ‌تر از این خطای ورود داده است (مثلاً ۵۰ میلی‌متر که «اینچ» ثبت شده)
const MAX_INCH = 12;
const STATE = "hidden-large-pumps.json";
const REPORT = "hidden-large-pumps.txt";
const APPLY = process.argv.includes("--apply");
const RESTORE = process.argv.includes("--restore");

const WORDS = { یک: 1, دو: 2, سه: 3, چهار: 4, پنج: 5, شش: 6, هشت: 8 };
const latin = (s) =>
  s
    .replace(/[۰-۹]/g, (d) => String("۰۱۲۳۴۵۶۷۸۹".indexOf(d)))
    .replace(/[٠-٩]/g, (d) => String("٠١٢٣٤٥٦٧٨٩".indexOf(d)))
    .replace(/٫/g, ".");

/** «۲ ۱/۲ اینچ» → ۲٫۵ ؛ «1,1/4 اینچ» → ۱٫۲۵ ؛ «سه اینچ» → ۳ */
function inchOf(text) {
  const t = latin(text);
  const m = /(?:(\d+)[ ,-])?(\d+)\/(\d+) ?اینچ/.exec(t);
  if (m) return Number(m[1] ?? 0) + Number(m[2]) / Number(m[3]);
  const n = /(\d+(?:\.\d+)?) ?اینچ/.exec(t);
  if (n) return Number(n[1]);
  const w = /(یک|دو|سه|چهار|پنج|شش|هشت)[ \u200c]?اینچ/.exec(t);
  return w ? WORDS[w[1]] : null;
}

function outletInch(product) {
  if (/^پمپ شناور [۴۶46] ?اینچ/.test(product.name)) return null;
  const named = inchOf(product.name);
  if (named !== null) return named;

  for (const { label, value } of product.specs) {
    if (!label.startsWith("قطر نامی")) continue;
    const dn = [...latin(value).matchAll(/DN ?(\d+)/gi)].map((x) => Number(x[1]));
    if (dn.length) return dn.at(-1) >= 80 ? Math.round(dn.at(-1) / 25) : 0;
  }
  for (const wanted of ["سایز خروجی", "ورودی/خروجی", "سایز ورودی/خروجی", "سایز اتصال"]) {
    const spec = product.specs.find((s) => s.label === wanted);
    if (!spec) continue;
    // «۱٫۲۵ اینچ / ۱ اینچ» یعنی ورودی / خروجی؛ خروجی دومی است
    const value = /اینچ\s*\//.test(spec.value) ? spec.value.split("/").at(-1) : spec.value;
    const size = inchOf(`${value} ${spec.unit ?? ""}`);
    // اندازهٔ لوله مضرب ربع اینچ است؛ «3.4» در واقع ۳/۴ است که اشتباه وارد شده
    if (size !== null && Number.isInteger(size * 4)) return size;
  }
  return null;
}

async function setStatus(client, ids, from, to) {
  const res = await client.query(
    "update products set status = $1::product_status, updated_at = now() where id = any($2::uuid[]) and status = $3::product_status returning id",
    [to, ids, from],
  );
  return res.rows.map((r) => r.id);
}

if (APPLY || RESTORE) assertSafeTarget("hide-large-pumps");
const client = new Client({ connectionString: process.env.DATABASE_URL });
await client.connect();

try {
  const saved = fs.existsSync(STATE) ? JSON.parse(fs.readFileSync(STATE, "utf8")) : [];

  if (RESTORE) {
    const done = await setStatus(client, saved.map((p) => p.id), "DRAFT", "PUBLISHED");
    console.log(`RESTORED: ${done.length} products are back on the site.`);
  } else {
    const { rows } = await client.query(`
      with recursive tree as (
        select id from categories where slug = 'pumps'
        union all select c.id from categories c join tree t on c.parent_id = t.id
      )
      select p.id, p.name, c.name as category,
             coalesce(json_agg(json_build_object('label', s.label, 'value', s.value, 'unit', s.unit) order by s.position)
                      filter (where s.id is not null), '[]') as specs
        from products p
        join categories c on c.id = p.category_id
        left join product_specs s on s.product_id = p.id
       where p.status = 'PUBLISHED' and p.category_id in (select id from tree)
       group by p.id, c.name
       order by c.name, p.name`);

    const hits = rows
      .map((p) => ({ id: p.id, name: p.name, category: p.category, inch: outletInch(p) }))
      .filter((p) => p.inch !== null && p.inch >= MIN_INCH && p.inch <= MAX_INCH);

    fs.writeFileSync(
      REPORT,
      `\uFEFF${hits.length} پمپ با خروجی ${MIN_INCH} اینچ به بالا\n\n${hits.map((p, i) => `${i + 1}. ${p.name}  —  ${p.inch} اینچ  (${p.category})`).join("\n")}\n`,
    );
    console.log(`FOUND: ${hits.length} of ${rows.length} pumps. List saved in ${REPORT}`);

    if (APPLY && hits.length) {
      // فهرست پیش از تغییر ذخیره می‌شود تا اگر وسط کار قطع شد راه برگشت بماند
      const merged = [...new Map([...saved, ...hits].map((p) => [p.id, p])).values()];
      fs.writeFileSync(STATE, JSON.stringify(merged, null, 2));
      const done = await setStatus(client, hits.map((p) => p.id), "PUBLISHED", "DRAFT");
      console.log(`DONE: ${done.length} products are now draft (hidden from the site).`);
    }
  }
} finally {
  await client.end();
}
