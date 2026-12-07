/**
 * =============================================================================
 *  چسباندن عکس خانواده به محصولات
 * =============================================================================
 *  یک عکس در پوشهٔ photos/ با نام خانواده، به همهٔ محصولات آن خانواده وصل
 *  می‌شود. همان مسیری که آپلود پنل می‌رود طی می‌شود — تغییر اندازه، برداشتن
 *  پس‌زمینه، تشخیص نوع پس‌زمینه — پس نتیجه با عکسی که دستی آپلود شده فرقی
 *  ندارد.
 *
 *  پیش‌فرض «پیش‌نمایش» است: بدون --apply هیچ فایلی نوشته و هیچ ردیفی عوض
 *  نمی‌شود. با ۸۰۰ محصول، یک اشتباه در خانواده‌بندی یعنی صدها عکس غلط، پس
 *  دیدن پیش از نوشتن اینجا اختیاری نیست.
 *
 *  اجرا:
 *      npm run photos:plan                 نقشه را بساز
 *      npm run photos:apply                پیش‌نمایش
 *      npm run photos:apply -- --apply     اعمال
 *      npm run photos:apply:repo           همان، روی عکس‌های داخل مخزن کد
 *      ... --replace                       عکس واقعیِ موجود را هم عوض کن
 *      ... --family=<key>                  فقط یک خانواده
 *
 *  عکس تک‌محصول: بعضی خانواده‌ها محصول‌هایی با بدنهٔ متفاوت دارند (مثلاً
 *  CA200 و CA1000 شیمجه) و یک عکس برای همه‌شان غلط است. برای این‌ها فایل را
 *  با نامک (slug) محصول در زیرپوشهٔ products/ بگذارید:
 *      product-photos/products/shimge-ca200.webp
 *  عکس تک‌محصول بر عکس خانواده مقدم است و همان مسیر پردازش را طی می‌کند.
 *
 *  حالت ایستا (فقط برای پیش‌نمایش Netlify، از راه scripts/netlify-photos.mjs):
 *  با PHOTOS_STATIC_DIR=public/... عکس پردازش‌شده به‌جای MEDIA_STORAGE_ROOT در
 *  همان پوشهٔ public نوشته می‌شود و نشانی ایستای آن در پایگاه داده می‌نشیند.
 *  Netlify دیسک ماندگار ندارد؛ این پوشه در هر build از روی عکس‌های مخزن
 *  دوباره ساخته می‌شود، پس نام فایل باید از روی خود عکس ثابت بماند.
 * =============================================================================
 */
import "dotenv/config";

import { createHash, randomUUID } from "node:crypto";
import { existsSync, readFileSync, readdirSync } from "node:fs";
import { mkdir, rename, writeFile } from "node:fs/promises";
import path from "node:path";

import { Client } from "pg";
import sharp from "sharp";

import { detectBackdrop } from "../src/lib/media/backdrop";
import { removeBackdrop } from "../src/lib/media/cutout";

/* همان مقادیر خط لولهٔ پنل. اگر آنجا عوض شد، اینجا هم باید عوض شود — عکسی که
   از این راه می‌آید نباید با عکسی که دستی آپلود شده فرق کند. */
const DISPLAY_WIDTH = 1600;
const DISPLAY_QUALITY = 82;

const argv = process.argv.slice(2);
const APPLY = argv.includes("--apply");
const REPLACE = argv.includes("--replace");
const ONLY = argv.find((a) => a.startsWith("--family="))?.slice("--family=".length);
const PHOTOS_DIR = process.env.PHOTOS_DIR ?? "photos";
/* عکس‌های تأییدشده در مخزن کد، اسکریپت دیگری نیست — همین است با PHOTOS_DIR
   دیگر. راهنمای پایانی باید همان دستوری را بگوید که کاربر زده، نه دستور
   پیش‌فرض را، وگرنه اجرای واقعی سراغ پوشهٔ اشتباه می‌رود. */
const RUN = PHOTOS_DIR === "product-photos" ? "photos:apply:repo" : "photos:apply";
const STATIC_DIR = process.env.PHOTOS_STATIC_DIR?.trim();

type Plan = {
  families: {
    key: string;
    /** نام فایل دلخواه؛ خالی یعنی از key استفاده کن */
    photo?: string;
    label: string;
    productCount: number;
    withPhoto: number;
    productIds: string[];
  }[];
};

/**
 * عکس خانواده روی دیسک.
 *
 * اگر در نقشه فیلد `photo` پر شده باشد همان به کار می‌رود — این همان راهی است
 * که چند خانواده می‌توانند یک عکس مشترک داشته باشند بدون کپی کردن فایل. پسوند
 * اختیاری است؛ اگر نوشته نشده باشد، پسوندهای پذیرفتنی امتحان می‌شوند.
 */
function findPhoto(key: string, override?: string): string | null {
  const name = override?.trim() || key;
  const direct = path.join(PHOTOS_DIR, name);
  if (/\.(jpe?g|png|webp)$/i.test(name) && existsSync(direct)) return direct;
  for (const ext of ["jpg", "jpeg", "png", "webp"]) {
    const file = path.join(PHOTOS_DIR, `${name}.${ext}`);
    if (existsSync(file)) return file;
  }
  return null;
}

/**
 * عکس‌های تک‌محصول: نام فایل (بدون پسوند) نامک محصول است.
 * پوشه نبود یعنی عکس تک‌محصولی در کار نیست، نه خطا.
 */
function findProductPhotos(): Map<string, string> {
  const dir = path.join(PHOTOS_DIR, "products");
  const bySlug = new Map<string, string>();
  if (!existsSync(dir)) return bySlug;
  for (const file of readdirSync(dir)) {
    const match = /^(.+)\.(jpe?g|png|webp)$/i.exec(file);
    if (match) bySlug.set(match[1], path.join(dir, file));
  }
  return bySlug;
}

/*
  کلید ذخیره‌سازی عمداً اینجا دوباره ساخته می‌شود و از lib/storage وارد
  نمی‌شود: آن ماژول "server-only" است و در اسکریپت اجرا نمی‌شود. شکلش باید
  دقیقاً همان بماند، وگرنه مسیر تحویل تصویر فایل را پیدا نمی‌کند.
*/
const assetPrefix = (productId: string, assetId: string) => `products/${productId}/${assetId}`;

async function main() {
  if (!existsSync("photo-plan.json")) {
    console.error("\n✖ photo-plan.json نیست. اول npm run photos:plan را بزنید.\n");
    process.exit(1);
  }
  const plan = JSON.parse(readFileSync("photo-plan.json", "utf8")) as Plan;

  const root = process.env.MEDIA_STORAGE_ROOT?.trim() ?? "";
  let staticUrl = "";
  if (STATIC_DIR) {
    const relative = path.relative("public", STATIC_DIR);
    if (relative.startsWith("..") || path.isAbsolute(relative) || relative === "") {
      console.error("\n✖ PHOTOS_STATIC_DIR باید زیرپوشه‌ای از public/ باشد.\n");
      process.exit(1);
    }
    staticUrl = "/" + relative.split(path.sep).join("/");
  } else if (!root) {
    console.error("\n✖ MEDIA_STORAGE_ROOT تعریف نشده است.\n");
    process.exit(1);
  }

  const available = existsSync(PHOTOS_DIR)
    ? readdirSync(PHOTOS_DIR).filter((f) => /\.(jpe?g|png|webp)$/i.test(f)).length
    : 0;

  const client = new Client({ connectionString: process.env.DATABASE_URL });
  await client.connect();

  console.log(`\n${APPLY ? "── چسباندن عکس ──" : "── پیش‌نمایش (چیزی نوشته نشد) ──"}\n`);
  console.log(`  ${available} عکس در ${PHOTOS_DIR}/ · ${plan.families.length} خانواده در نقشه\n`);

  /*
    چند خانواده می‌توانند به یک فایل اشاره کنند. کلید این حافظه مسیر فایل است
    نه کلید خانواده، وگرنه همان عکس برای هر خانواده یک بار دوباره پردازش
    می‌شد — و برداشتن پس‌زمینه گران‌ترین قدم این اسکریپت است.
  */
  type Ready = { source: Buffer; display: Buffer; backdrop: string; width: number; height: number };
  const processed = new Map<string, Ready>();

  async function prepare(photo: string): Promise<Ready> {
    const cached = processed.get(photo);
    if (cached) return cached;
    const source = readFileSync(photo);
    const rendered = await sharp(source)
      .rotate()
      .resize({ width: DISPLAY_WIDTH, withoutEnlargement: true })
      .webp({ quality: DISPLAY_QUALITY })
      .toBuffer({ resolveWithObject: true });

    const cut = await removeBackdrop(rendered.data, DISPLAY_QUALITY);
    const display = cut.removed ? cut.data : rendered.data;
    const ready = {
      source,
      display,
      backdrop: cut.removed ? "cut" : await detectBackdrop(display),
      width: rendered.info.width,
      height: rendered.info.height,
    };
    processed.set(photo, ready);
    return ready;
  }

  /*
    حالت ایستا: هر عکس یک فایل مشترک برای همهٔ محصولاتش. نام از روی محتوای
    فایل منبع ساخته می‌شود تا build بعدی دقیقاً همان نشانی را دوباره بسازد —
    ردیف‌های پایگاه داده از build قبلی می‌مانند، ولی پوشهٔ public از نو ساخته
    می‌شود. برای همین هر عکس موجود نوشته می‌شود، نه فقط عکس محصولات تازه.
  */
  const written = new Map<string, string>();
  async function ensureStatic(photo: string, ready: Ready): Promise<string> {
    const done = written.get(photo);
    if (done) return done;
    const name = `${createHash("sha1").update(ready.source).digest("hex").slice(0, 16)}.webp`;
    if (APPLY && STATIC_DIR) {
      await mkdir(STATIC_DIR, { recursive: true });
      await writeFile(path.join(STATIC_DIR, name), ready.display);
    }
    const url = `${staticUrl}/${name}`;
    written.set(photo, url);
    return url;
  }

  /* کدام از این محصولات هنوز عکس واقعی ندارند */
  async function pendingAmong(productIds: string[]): Promise<string[]> {
    const { rows } = await client.query<{ id: string }>(
      `select p.id from products p
        where p.id = any($1::uuid[])
          ${REPLACE ? "" : `and not exists (
              select 1 from product_images i
               where i.product_id = p.id and i.url not like '%.svg')`}`,
      [productIds],
    );
    return rows.map((r) => r.id);
  }

  async function attach(productId: string, photo: string, ready: Ready, storageRoot: string) {
    if (STATIC_DIR) {
      await insertRow(productId, await ensureStatic(photo, ready), null, ready);
      return;
    }
    const assetId = randomUUID();
    const prefix = assetPrefix(productId, assetId);
    const dir = path.join(storageRoot, prefix);
    await mkdir(dir, { recursive: true });

    /*
      نوشتن اتمیک: اول فایل موقت، بعد جابه‌جایی. اگر اسکریپت وسط نوشتن قطع
      شود، فایل نیم‌کاره‌ای نمی‌ماند که بعداً سالم به نظر برسد.
    */
    for (const [name, data] of [
      ["detail.webp", ready.display],
      ["original" + path.extname(photo), ready.source],
    ] as const) {
      const target = path.join(dir, name);
      const temp = `${target}.tmp`;
      await writeFile(temp, data);
      await rename(temp, target);
    }

    await insertRow(productId, `/media/${prefix}/detail.webp`, prefix, ready);
  }

  async function insertRow(productId: string, url: string, storageKey: string | null, ready: Ready) {
    await client.query("BEGIN");
    try {
      // طرح پیش‌فرض کنار می‌رود؛ عکس واقعی جایش را می‌گیرد
      await client.query(
        "delete from product_images where product_id = $1 and url like '%.svg'",
        [productId],
      );
      const inserted = await client.query<{ id: string }>(
        `insert into product_images
           (product_id, url, storage_key, width, height, alt, position, is_primary, backdrop)
         values ($1, $2, $3, $4, $5, null, 0, true, $6)
         returning id`,
        [productId, url, storageKey, ready.width, ready.height, ready.backdrop],
      );
      // تصویر تازه اصلی است؛ بقیه باید جایگاهشان را پس بدهند
      await client.query(
        `update product_images set is_primary = false, position = position + 1
          where product_id = $1 and id <> $2`,
        [productId, inserted.rows[0].id],
      );
      await client.query("COMMIT");
    } catch (error) {
      await client.query("ROLLBACK");
      throw error;
    }
  }

  /*
    حالت ایستا: ردیف‌های ایستای build قبلی پاک و از نو ساخته می‌شوند. اگر عکسی
    در مخزن عوض شده باشد نام فایلش (از روی محتوا) عوض می‌شود و ردیف قدیمی به
    فایلی اشاره می‌کرد که دیگر ساخته نمی‌شود.
  */
  if (STATIC_DIR && APPLY) {
    const removed = await client.query("delete from product_images where url like $1", [`${staticUrl}/%`]);
    if (removed.rowCount) console.log(`  ${removed.rowCount} ردیف ایستای build قبلی از نو ساخته می‌شود\n`);
  }

  const backdropLabel = (b: string) => (b === "cut" ? "بریده" : b === "light" ? "روشن " : "تیره ");

  let attached = 0;
  let skipped = 0;
  let missing = 0;
  const touched: string[] = [];

  /*
    اول عکس‌های تک‌محصول. محصولی که عکس خودش را دارد از عکس خانواده کنار
    گذاشته می‌شود — هم در اجرای واقعی و هم در پیش‌نمایش، تا شمارش‌ها یکی باشند.
  */
  const productPhotos = findProductPhotos();
  const ownPhoto = new Set<string>();
  if (productPhotos.size > 0 && !ONLY) {
    const { rows } = await client.query<{ id: string; slug: string }>(
      "select id, slug from products where slug = any($1::text[])",
      [[...productPhotos.keys()]],
    );
    const found = new Set(rows.map((r) => r.slug));
    for (const slug of productPhotos.keys()) {
      if (!found.has(slug)) console.log(`  ⚠ محصولی با نامک «${slug}» نیست — عکسش کنار ماند`);
    }
    for (const { id, slug } of rows) {
      const photo = productPhotos.get(slug);
      if (!photo) continue;
      ownPhoto.add(id);
      if (STATIC_DIR) await ensureStatic(photo, await prepare(photo));
      const [pending] = await pendingAmong([id]);
      if (!pending) {
        skipped += 1;
        continue;
      }
      const ready = await prepare(photo);
      touched.push(`${String(1).padStart(4)}  ${backdropLabel(ready.backdrop)}  تک‌محصول · ${slug}`);
      attached += 1;
      if (APPLY) await attach(id, photo, ready, root);
    }
  }

  for (const family of plan.families) {
    if (ONLY && family.key !== ONLY) continue;

    const photo = findPhoto(family.key, family.photo);
    const productIds = family.productIds.filter((id) => !ownPhoto.has(id));
    if (!photo) {
      missing += productIds.length;
      continue;
    }

    /*
      عکس یک بار پردازش می‌شود و بافر نتیجه برای همهٔ محصولات خانواده به کار
      می‌رود. برداشتن پس‌زمینه گران‌ترین قدم است و انجامش به ازای هر محصول،
      همان کار را بیست بار تکرار می‌کرد.
    */
    const ready = await prepare(photo);
    if (STATIC_DIR) await ensureStatic(photo, ready);
    const pending = await pendingAmong(productIds);

    skipped += productIds.length - pending.length;
    if (pending.length === 0) continue;

    touched.push(`${String(pending.length).padStart(4)}  ${backdropLabel(ready.backdrop)}  ${family.label}`);
    attached += pending.length;

    if (!APPLY) continue;

    for (const productId of pending) await attach(productId, photo, ready, root);
  }

  if (touched.length > 0) {
    console.log("  محصول  پس‌زمینه  خانواده");
    for (const line of touched.slice(0, 40)) console.log(`  ${line}`);
    if (touched.length > 40) console.log(`  … و ${touched.length - 40} خانوادهٔ دیگر`);
    console.log("");
  }

  const line = (k: string, v: number) => console.log(`  ${k.padEnd(30, "·")} ${v}`);
  line("محصولی که عکس می‌گیرد", attached);
  line("از قبل عکس داشت", skipped);
  line("عکس خانواده‌اش موجود نیست", missing);

  if (!APPLY) {
    console.log(`\n  برای اجرای واقعی:  npm run ${RUN} -- --apply\n`);
  } else if (STATIC_DIR) {
    console.log(`\n  ✓ انجام شد. ${written.size} فایل در ${STATIC_DIR}/\n`);
  } else {
    console.log(`\n  ✓ انجام شد. برای دیده شدن: npm run build && sudo systemctl restart nirooxen\n`);
  }

  await client.end();
}

main().catch((error) => {
  console.error("\n✖ خطا:", error instanceof Error ? error.message : error);
  process.exitCode = 1;
});
