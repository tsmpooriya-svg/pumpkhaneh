/**
 * =============================================================================
 *  برداشتن پس‌زمینهٔ سفید عکس‌های محصولات سایت قبلی
 * =============================================================================
 *  عکس‌های نیروکسن روی پس‌زمینهٔ سفید استودیویی‌اند. روی قاب روشن (ترفند
 *  multiply) خوب دیده می‌شدند، ولی در تم تیرهٔ پمپ خانه یک مستطیل روشن وسط
 *  صفحه می‌ساختند. اینجا با همان removeBackdrop پنل آپلود (پرکردن سیلابی از
 *  لبه) پس‌زمینه برداشته می‌شود، حاشیهٔ خالی بریده می‌شود تا محصول‌ها در قاب
 *  هم‌اندازه بنشینند، و در legacy-catalog.json علامت «cut» می‌خورند تا قاب
 *  در تم تیره واقعاً تیره شود.
 *
 *  عکسی که برداشتن پس‌زمینه‌اش مطمئن نیست (مثلاً مخزن سفید روی زمینهٔ سفید)
 *  دست‌نخورده می‌ماند و همان راه قبلی را می‌رود.
 *
 *  اجرا:  npx tsx scripts/cut-legacy-photos.mts      (چند بار اجرا بی‌خطر است)
 * =============================================================================
 */
import { createHash } from "node:crypto";
import { readFile, writeFile, mkdir } from "node:fs/promises";
import path from "node:path";

import sharp from "sharp";

import { removeBackdrop } from "../src/lib/media/cutout.js";

type Image = { url: string; width: number | null; height: number | null; backdrop: string | null };
type Item = { name: string; category: string; image: Image | null };

/**
 * مخزن آب همیشه روی قاب روشن می‌ماند. محصول سفید روی زمینهٔ سفید است و هیچ
 * قاعدهٔ رنگی‌ای بدنه را از زمینه جدا نمی‌کند؛ بریده‌های سایت قبلی هم روی همین
 * دسته سوراخ و لبهٔ جویده داشتند. روی قاب روشن همهٔ مخزن‌ها یکدست دیده می‌شوند.
 */
const NEVER_CUT = new Set(["water-tanks"]);

const ROOT = path.resolve(import.meta.dirname, "..");
const JSON_PATH = path.join(ROOT, "src/db/legacy-catalog.json");
const PUBLIC = path.join(ROOT, "public");

const catalog = JSON.parse(await readFile(JSON_PATH, "utf8")) as { items: Item[] };

/**
 * هالهٔ سفید دور محصول را پاک می‌کند.
 *
 * بعضی عکس‌های کاتالوگ با یک سایه یا درخشش سفید نرم بریده شده‌اند؛ روی قاب
 * روشن دیده نمی‌شد، ولی روی قاب تیره یک لکهٔ مه‌آلود خاکستری زیر پمپ می‌سازد.
 * فقط پیکسل‌های *نیمه‌شفاف*، روشن و کم‌رنگ برداشته می‌شوند؛ پیکسل مات —
 * یعنی خود بدنه، برچسب سفید یا کابل — دست نمی‌خورد.
 */
async function defringe(input: Buffer): Promise<Buffer> {
  const { data, info } = await sharp(input).ensureAlpha().raw().toBuffer({ resolveWithObject: true });
  for (let i = 0; i < data.length; i += 4) {
    const a = data[i + 3]!;
    if (a === 0 || a >= 235) continue;
    const r = data[i]!, g = data[i + 1]!, b = data[i + 2]!;
    const lo = Math.min(r, g, b);
    const hi = Math.max(r, g, b);
    if (lo >= 150 && hi - lo <= 40) data[i + 3] = 0;
  }

  /*
    انعکاس سفید کفِ عکس گاهی مات است. از ناحیهٔ شفاف به سمت پیکسل‌های تقریباً
    سفیدِ چسبیده به آن پیش می‌رویم و آن‌ها را هم برمی‌داریم. برچسب سفید روی
    بدنه به ناحیهٔ شفاف راه ندارد، پس سالم می‌ماند.
  */
  const { width: w, height: h } = info;
  const whiteish = (p: number) => {
    const i = p * 4;
    const lo = Math.min(data[i]!, data[i + 1]!, data[i + 2]!);
    const hi = Math.max(data[i]!, data[i + 1]!, data[i + 2]!);
    return data[i + 3]! > 0 && lo >= 225 && hi - lo <= 25;
  };
  /*
    محصول سفید (مخزن آب، شیر پلاستیکی) خودش «تقریباً سفید» است و این مرحله
    بدنه‌اش را می‌خورد. اگر بخش قابل‌توجهی از پیکسل‌های مات سفید باشند، این
    مرحله کنار گذاشته می‌شود.
  */
  let opaque = 0;
  let white = 0;
  for (let p = 0; p < w * h; p += 1) {
    if (data[p * 4 + 3]! < 235) continue;
    opaque += 1;
    if (whiteish(p)) white += 1;
  }
  const whiteProduct = opaque > 0 && white / opaque > 0.12;

  const queue = new Int32Array(w * h);
  let head = 0;
  let tail = 0;
  if (!whiteProduct) for (let p = 0; p < w * h; p += 1) if (data[p * 4 + 3] === 0) queue[tail++] = p;
  while (head < tail) {
    const p = queue[head++]!;
    const x = p % w;
    const y = (p / w) | 0;
    for (const q of [x > 0 ? p - 1 : -1, x < w - 1 ? p + 1 : -1, y > 0 ? p - w : -1, y < h - 1 ? p + w : -1]) {
      if (q >= 0 && whiteish(q)) {
        data[q * 4 + 3] = 0;
        queue[tail++] = q;
      }
    }
  }
  keepProduct(data, w, h);
  return sharp(data, { raw: { width: w, height: h, channels: 4 } }).png().toBuffer();
}

/**
 * فقط خود محصول می‌ماند.
 *
 * بعد از برداشتن پس‌زمینه، تکه‌های جدا از محصول می‌مانند: واترمارک، لوگوی
 * فروشگاه، خط اندازه‌گذاری، یا ذره‌ای از زمینهٔ قبلی. trim این‌ها را جزو کادر
 * حساب می‌کرد، پس محصول از وسط کارت کنار می‌رفت و کوچک می‌شد.
 *
 * شکل‌های به‌هم‌پیوسته (۸ همسایه) شمرده می‌شوند. بزرگ‌ترین شکل محصول است؛ هر
 * شکل دیگری که یا خودش بزرگ است (مثل فلوتر یا کابل جدا افتاده) یا کنار محصول
 * نشسته می‌ماند، و بقیه پاک می‌شوند. پیکسل‌های کم‌رنگ بیرون از کادر شکل‌های
 * ماندنی هم پاک می‌شوند تا trim دوباره بزرگشان نکند.
 */
function keepProduct(data: Buffer, w: number, h: number) {
  const SOLID = 40;
  const label = new Int32Array(w * h).fill(-1);
  type Blob = { area: number; x0: number; y0: number; x1: number; y1: number };
  const blobs: Blob[] = [];
  const stack = new Int32Array(w * h);

  for (let start = 0; start < w * h; start += 1) {
    if (label[start] !== -1 || data[start * 4 + 3]! <= SOLID) continue;
    const id = blobs.length;
    const b: Blob = { area: 0, x0: w, y0: h, x1: 0, y1: 0 };
    let top = 0;
    stack[top++] = start;
    label[start] = id;
    while (top > 0) {
      const p = stack[--top]!;
      const x = p % w;
      const y = (p / w) | 0;
      b.area += 1;
      if (x < b.x0) b.x0 = x;
      if (x > b.x1) b.x1 = x;
      if (y < b.y0) b.y0 = y;
      if (y > b.y1) b.y1 = y;
      for (let dy = -1; dy <= 1; dy += 1) {
        const ny = y + dy;
        if (ny < 0 || ny >= h) continue;
        for (let dx = -1; dx <= 1; dx += 1) {
          const nx = x + dx;
          if (nx < 0 || nx >= w || (dx === 0 && dy === 0)) continue;
          const q = ny * w + nx;
          if (label[q] === -1 && data[q * 4 + 3]! > SOLID) {
            label[q] = id;
            stack[top++] = q;
          }
        }
      }
    }
    blobs.push(b);
  }
  if (blobs.length <= 1) return;

  const main = blobs.reduce((a, b) => (b.area > a.area ? b : a));
  const mw = main.x1 - main.x0;
  const mh = main.y1 - main.y0;
  const near = {
    x0: main.x0 - mw * 0.12,
    x1: main.x1 + mw * 0.12,
    y0: main.y0 - mh * 0.12,
    y1: main.y1 + mh * 0.12,
  };
  const keep = blobs.map((b) => {
    if (b === main) return true;
    const bw = b.x1 - b.x0 + 1;
    const bh = b.y1 - b.y0 + 1;
    // تصویر کوچکِ جعبه یا کاتالوگ کنار محصول: یک مستطیلِ تقریباً پُر
    if (b.area / (bw * bh) > 0.88 && b.area > main.area * 0.02) return false;
    // خط اندازه‌گذاری یا خط کف: خیلی باریک و کشیده
    if (Math.min(bw, bh) <= 4 && Math.max(bw, bh) / Math.min(bw, bh) > 15) return false;
    return (
      b.area >= main.area * 0.08 ||
      (b.area >= main.area * 0.004 && b.x1 >= near.x0 && b.x0 <= near.x1 && b.y1 >= near.y0 && b.y0 <= near.y1)
    );
  });

  let x0 = w, y0 = h, x1 = 0, y1 = 0;
  blobs.forEach((b, i) => {
    if (!keep[i]) return;
    x0 = Math.min(x0, b.x0);
    y0 = Math.min(y0, b.y0);
    x1 = Math.max(x1, b.x1);
    y1 = Math.max(y1, b.y1);
  });

  for (let p = 0; p < w * h; p += 1) {
    const id = label[p]!;
    const x = p % w;
    const y = (p / w) | 0;
    const inside = x >= x0 - 2 && x <= x1 + 2 && y >= y0 - 2 && y <= y1 + 2;
    if ((id >= 0 && !keep[id]) || (id === -1 && !inside)) data[p * 4 + 3] = 0;
  }
}

const done = new Map<string, Image | null>();
let cut = 0;
let kept = 0;

for (const item of catalog.items) {
  const img = item.image;
  if (!img || img.backdrop === "cut" || img.url.endsWith(".svg")) continue;
  if (NEVER_CUT.has(item.category)) {
    kept += 1;
    continue;
  }

  if (!done.has(img.url)) {
    const src = path.join(PUBLIC, img.url);
    const original = await readFile(src);
    const { data, removed } = await removeBackdrop(original, 86);
    if (!removed) {
      done.set(img.url, null);
    } else {
      // حاشیهٔ شفاف دور محصول بریده می‌شود؛ قاب خودش فاصله را می‌گذارد
      const trimmed = await sharp(await defringe(data))
        .trim({ threshold: 1 })
        .webp({ quality: 86, alphaQuality: 100, effort: 5 })
        .toBuffer({ resolveWithObject: true });
      // هش محتوا در نام فایل: هر تغییری در برش، نشانی تازه می‌سازد و کش مرورگر و next/image عکس قدیمی را نشان نمی‌دهند
      const hash = createHash("sha1").update(trimmed.data).digest("hex").slice(0, 8);
      const rel = img.url.replace(/^\/images\/products\/legacy\//, "").replace(/\.\w+$/, `.${hash}.webp`);
      const outUrl = `/images/products/legacy/cut/${rel}`;
      await mkdir(path.dirname(path.join(PUBLIC, outUrl)), { recursive: true });
      await writeFile(path.join(PUBLIC, outUrl), trimmed.data);
      done.set(img.url, {
        url: outUrl,
        width: trimmed.info.width,
        height: trimmed.info.height,
        backdrop: "cut",
      });
    }
  }

  const next = done.get(img.url);
  if (next) {
    item.image = next;
    cut += 1;
  } else {
    kept += 1;
  }
}

await writeFile(JSON_PATH, JSON.stringify(catalog, null, 0).replace(/},{/g, "},\n{"));
console.log(`cut ${cut} · kept as is ${kept} · unique files ${done.size}`);
