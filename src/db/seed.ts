/**
 * =============================================================================
 *  داده اولیه پایگاه داده
 * =============================================================================
 *  اجرا:  npm run db:seed
 *
 *  این اسکریپت idempotent است: اگر داده‌ای وجود داشته باشد پاک و بازسازی
 *  می‌شود، پس در محیط توسعه می‌توانید بارها اجرایش کنید.
 *
 *  ⚠️ روی پایگاه داده production اجرا نکنید.
 *
 *  ⚠️ پس از هر اجرا، حتماً `npm run db:specs` را اجرا کنید.
 *     این اسکریپت مشخصات را فقط با ستون‌های متنی قدیمی درج می‌کند؛ مقادیر
 *     نوع‌دار (value_num / value_base / definition_id) توسط backfill ساخته
 *     می‌شوند و بدون آن‌ها هیچ فیلتر فنی‌ای کار نمی‌کند.
 * =============================================================================
 */
import "dotenv/config";

import bcrypt from "bcryptjs";
import { sql } from "drizzle-orm";
import { drizzle } from "drizzle-orm/node-postgres";
import { Pool } from "pg";

import * as schema from "./schema";
import { brandSeeds, categorySeeds, groupSeeds, itemSeeds } from "./catalog-data";
import legacyCatalog from "./legacy-catalog.json";

type LegacyItem = {
  slug: string;
  name: string;
  category: string;
  brand: string | null;
  sku: string | null;
  model: string | null;
  shortDescription: string | null;
  price: string | null;
  unit: string;
  stockStatus: "IN_STOCK" | "LOW_STOCK" | "ORDER_ONLY";
  minOrderQty: number;
  warrantyMonths: number | null;
  image: { url: string; width: number | null; height: number | null; backdrop: string | null } | null;
  specs: { group: string; label: string; value: string; unit: string | null }[];
};
import { unitSeeds } from "./spec-catalog";

const {
  brands,
  categories,
  contactMessages,
  counters,
  customers,
  orderEvents,
  orderItems,
  orders,
  posts,
  productImages,
  productSpecs,
  products,
  settings,
  units,
  users,
} = schema;

// این اسکریپت تمام جدول‌ها را TRUNCATE می‌کند؛ روی production هرگز نباید اجرا
// شود و یادداشت هشدار به‌تنهایی محافظ نیست. راه دور زدن عمداً وجود ندارد.
if (process.env.NODE_ENV === "production") {
  console.error(
    "✖ اجرای db:seed روی محیط production ممنوع است: این اسکریپت تمام جدول‌ها را پاک می‌کند.\n" +
      "  برای ساخت نخستین حساب مدیر از `npm run bootstrap:admin` استفاده کنید.",
  );
  process.exit(1);
}

const pool = new Pool({ connectionString: process.env.DATABASE_URL });
const db = drizzle(pool, { schema, casing: "snake_case" });

const img = (name: string) => `/images/products/parts/${name}.svg`;

async function main() {
  console.log("→ پاکسازی جداول…");
  await db.execute(sql`
    TRUNCATE TABLE
      order_events, order_items, payments, orders, customer_notes, customers,
      product_relations, product_documents, product_specs, product_images, products,
      brands, categories, posts, projects, contact_messages, subscribers,
      activity_logs, media, sessions, users, settings, counters
    RESTART IDENTITY CASCADE
  `);

  /* ------------------------------ واحدها -------------------------------- */
  // واحدها نباید فقط به backfill وابسته باشند: import-batch1 برای نگاشت
  // مشخصات فنی به جدول units نیاز دارد. seed توسعه باید پایگاه داده را برای
  // همان importها قابل بازتولید کند، بدون اینکه دادهٔ production را لمس کند.
  console.log("→ واحدها…");
  for (const [position, unit] of unitSeeds.entries()) {
    await db
      .insert(units)
      .values({
        code: unit.code,
        label: unit.label,
        symbol: unit.symbol ?? null,
        dimension: unit.dimension,
        toBaseFactor: unit.toBaseFactor,
        isBase: unit.isBase ?? false,
        position,
      })
      .onConflictDoUpdate({
        target: units.code,
        set: {
          label: unit.label,
          symbol: unit.symbol ?? null,
          dimension: unit.dimension,
          toBaseFactor: unit.toBaseFactor,
          isBase: unit.isBase ?? false,
          position,
        },
      });
  }

  /* ------------------------------ کاربران ------------------------------- */
  console.log("→ کاربران…");
  const passwordHash = await bcrypt.hash("Admin@12345", 12);

  const [, sales, editor] = await db
    .insert(users)
    .values([
      {
        name: "مدیر سیستم",
        email: "admin@example.com",
        phone: "09121234567",
        passwordHash,
        role: "OWNER",
      },
      {
        name: "سمیرا رضایی",
        email: "sales@example.com",
        phone: "09121112233",
        passwordHash,
        role: "SALES",
      },
      {
        name: "کاوه مرادی",
        email: "editor@example.com",
        phone: "09124445566",
        passwordHash,
        role: "EDITOR",
      },
    ])
    .returning();

  /* ---------------------------- دسته‌بندی‌ها ---------------------------- */
  console.log("→ دسته‌بندی‌ها…");
  const parents = await db
    .insert(categories)
    .values(
      groupSeeds.map((g, i) => ({
        name: g.name,
        slug: g.slug,
        icon: g.icon,
        position: i + 1,
        isFeatured: g.featured ?? false,
        description: g.description,
        metaTitle: `خرید ${g.name}`,
        metaDescription: g.description,
      })),
    )
    .returning();

  const byslug = Object.fromEntries(parents.map((c) => [c.slug, c]));

  const children = await db
    .insert(categories)
    .values(
      categorySeeds.map((c, i) => ({
        name: c.name,
        slug: c.slug,
        parentId: byslug[c.group]!.id,
        position: i + 1,
        icon: `part:${c.art}`,
        imageUrl: img(c.art),
        description: `${c.description}. ${c.body}`,
        metaTitle: `خرید ${c.name} | استعلام قیمت`,
        metaDescription: c.description,
      })),
    )
    .returning();

  const cat = Object.fromEntries([...parents, ...children].map((c) => [c.slug, c.id]));
  const catInfo = Object.fromEntries(categorySeeds.map((c) => [c.slug, c]));

  /* -------------------------------- برندها ------------------------------ */
  console.log("→ برندها…");
  const brandRows = await db
    .insert(brands)
    .values(
      brandSeeds.map((b, i) => ({
        name: b.name,
        latinName: b.latinName,
        slug: b.slug,
        country: b.country,
        isFeatured: b.featured ?? false,
        position: i + 1,
        description: b.description,
      })),
    )
    .returning();

  const brand = Object.fromEntries(brandRows.map((b) => [b.slug, b.id]));
  const brandName = Object.fromEntries(brandSeeds.map((b) => [b.slug, b.name]));

  /* ------------------------------- محصولات ------------------------------ */
  console.log("→ محصولات…");

  const slugify = (sku: string) => `pk-${sku.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "")}`;
  // جلوهٔ ویترین صفحه اصلی: از هر دسته اولین قلم
  const featuredSkus = new Set(
    categorySeeds.map((c) => itemSeeds.find((i) => i.category === c.slug)?.sku).filter(Boolean),
  );

  const now = new Date();
  for (const [index, item] of itemSeeds.entries()) {
    const info = catInfo[item.category]!;
    const specLine = item.specs
      .slice(0, 2)
      .map(([k, v]) => `${k} ${v}`)
      .join("، ");
    const [row] = await db
      .insert(products)
      .values({
        name: item.name,
        slug: slugify(item.sku),
        sku: item.sku,
        model: item.sku,
        shortDescription: `${info.description}؛ ${specLine}.`,
        description: info.body,
        categoryId: cat[item.category]!,
        brandId: item.brand ? brand[item.brand]! : null,
        status: "PUBLISHED",
        priceMode: "ON_REQUEST",
        unit: "عدد",
        stockStatus: item.inStock ? "IN_STOCK" : "ORDER_ONLY",
        leadTimeDays: item.inStock ? null : 5,
        isFeatured: featuredSkus.has(item.sku),
        position: index,
        tags: [info.name, ...(item.brand ? [brandName[item.brand]!] : [])],
        metaTitle: `${item.name} | استعلام قیمت`,
        metaDescription: `${info.description}؛ ${specLine}.`,
        publishedAt: new Date(now.getTime() - index * 36e5 * 6),
      })
      .returning();

    await db.insert(productImages).values([
      { productId: row!.id, url: img(info.art), alt: item.name, isPrimary: true, position: 0 },
    ]);

    await db.insert(productSpecs).values([
      { productId: row!.id, groupName: "شناسه", label: "کد فنی", value: item.sku, position: 0, isKey: false },
      ...item.specs.map(([label, value], i) => ({
        productId: row!.id,
        groupName: "مشخصات فنی",
        label,
        value,
        unit: null,
        position: i + 1,
        isKey: i < 3,
      })),
    ]);
  }

  /* ------------------------ محصولات سایت قبلی (نیروکسن) ------------------------ */
  /*
   * پمپ‌ها، ست کنترل، منبع، مخزن و شیرآلات از بکاپ سایت قبلی. فایل را
   * scripts/import-legacy-catalog.py می‌سازد و عکس‌ها در
   * public/images/products/legacy هستند. قیمت قدیمی نگه داشته شده ولی نمایش
   * داده نمی‌شود (استعلامی)، چون قیمت روز ملاک است.
   */
  console.log("→ محصولات سایت قبلی…");
  const legacyBrandRows = legacyCatalog.brands.filter((b) => !brand[b.slug]);
  if (legacyBrandRows.length) {
    const inserted = await db
      .insert(brands)
      .values(
        legacyBrandRows.map((b, i) => ({
          name: b.name,
          latinName: b.latinName,
          slug: b.slug,
          country: b.country,
          position: brandSeeds.length + i + 1,
          description: b.description,
        })),
      )
      .returning();
    for (const b of inserted) {
      brand[b.slug] = b.id;
      brandName[b.slug] = b.name;
    }
  }

  const legacyItems = legacyCatalog.items as LegacyItem[];
  for (let start = 0; start < legacyItems.length; start += 20) {
    const chunk = legacyItems.slice(start, start + 20);
    const rows = await db
      .insert(products)
      .values(
        chunk.map((item, j) => {
          const info = catInfo[item.category]!;
          const specLine = item.specs
            .slice(0, 2)
            .map((s) => `${s.label} ${s.value}${s.unit ? ` ${s.unit}` : ""}`)
            .join("، ");
          const short = item.shortDescription ?? (specLine ? `${info.description}؛ ${specLine}.` : `${info.description}.`);
          const index = itemSeeds.length + start + j;
          return {
            name: item.name,
            slug: item.slug,
            sku: item.sku,
            model: item.model,
            shortDescription: short,
            description: info.body,
            categoryId: cat[item.category]!,
            brandId: item.brand ? brand[item.brand]! : null,
            status: "PUBLISHED" as const,
            priceMode: "ON_REQUEST" as const,
            price: item.price ? Number(item.price) : null,
            unit: item.unit,
            stockStatus: item.stockStatus,
            minOrderQty: item.minOrderQty,
            warrantyMonths: item.warrantyMonths,
            position: index,
            tags: [info.name, ...(item.brand ? [brandName[item.brand]!] : [])],
            metaTitle: `${item.name} | استعلام قیمت`,
            metaDescription: short,
            publishedAt: new Date(now.getTime() - index * 36e5 * 2),
          };
        }),
      )
      .returning({ id: products.id, slug: products.slug });

    const idBySlug = new Map(rows.map((r) => [r.slug, r.id]));
    await db.insert(productImages).values(
      chunk.map((item) => ({
        productId: idBySlug.get(item.slug)!,
        url: item.image?.url ?? img(catInfo[item.category]!.art),
        width: item.image?.width ?? null,
        height: item.image?.height ?? null,
        backdrop: item.image?.backdrop ?? null,
        alt: item.name,
        isPrimary: true,
        position: 0,
      })),
    );
    const specRows = chunk.flatMap((item) =>
      item.specs.map((s, i) => ({
        productId: idBySlug.get(item.slug)!,
        groupName: s.group,
        label: s.label,
        value: s.value,
        unit: s.unit,
        position: i + 1,
        isKey: i < 3,
      })),
    );
    if (specRows.length) await db.insert(productSpecs).values(specRows);
  }

  /* -------------------------------- مشتریان ----------------------------- */
  console.log("→ مشتریان و سفارش‌ها…");
  const customerRows = await db
    .insert(customers)
    .values([
      { fullName: "رضا کاظمی", phone: "09121234501", email: "r.kazemi@example.com", type: "INDIVIDUAL", province: "تهران", city: "تهران", tags: ["تأسیسات‌کار", "مشتری ویژه"] },
      { fullName: "حسین نوروزی", phone: "09131234502", type: "INDIVIDUAL", province: "اصفهان", city: "کاشان", tags: ["تعمیرکار پمپ"] },
      { fullName: "مدیریت ساختمان برج نیلوفر", phone: "02536661234", type: "COMPANY", companyName: "برج نیلوفر", province: "قم", city: "قم", tags: ["ساختمان"] },
      { fullName: "مریم شریفی", phone: "09351234504", type: "INDIVIDUAL", province: "خراسان رضوی", city: "مشهد" },
      { fullName: "استخر و سونا آبی", phone: "01333221100", type: "COMPANY", companyName: "مجموعه ورزشی آبی", province: "گیلان", city: "رشت", tags: ["استخر"] },
    ])
    .returning();

  const allProducts = await db.select().from(products);
  const pick = (slug: string) => allProducts.find((p) => p.slug === slug)!;

  const orderSeeds: Array<{
    type: "QUOTE" | "ORDER";
    status: schema.OrderStatus;
    priority: schema.OrderPriority;
    customerIndex: number;
    items: Array<{ slug: string; qty: number }>;
    note?: string;
    daysAgo: number;
    assigned?: boolean;
  }> = [
    { type: "QUOTE", status: "NEW", priority: "HIGH", customerIndex: 0, items: [{ slug: "pk-mg1-12", qty: 4 }, { slug: "pk-6203-2rs", qty: 6 }], note: "برای تعمیر چهار الکتروپمپ خانگی. معادل SKF هم اگر دارید قیمت بدهید.", daysAgo: 0 },
    { type: "ORDER", status: "CONFIRMED", priority: "NORMAL", customerIndex: 1, items: [{ slug: "pk-imp-b05", qty: 2 }, { slug: "pk-cpl-s28", qty: 5 }], note: "تحویل در کاشان، هزینه ارسال را هم اعلام کنید.", daysAgo: 2, assigned: true },
    { type: "QUOTE", status: "QUOTED", priority: "URGENT", customerIndex: 2, items: [{ slug: "منبع-۱۰۰-لیتری", qty: 1 }, { slug: "کلید-پی-ام-۱۲-ایتالیا-تکی", qty: 1 }], note: "پمپ موتورخانه مدام روشن و خاموش می‌شود. منبع ۱۰۰ لیتری و پرشر سوئیچ لازم داریم.", daysAgo: 4, assigned: true },
    { type: "QUOTE", status: "REVIEWING", priority: "NORMAL", customerIndex: 3, items: [{ slug: "pk-th-w3", qty: 3 }], daysAgo: 5, assigned: true },
    { type: "ORDER", status: "COMPLETED", priority: "NORMAL", customerIndex: 4, items: [{ slug: "pk-cl-t90", qty: 4 }, { slug: "wilo-top-s-40-7-circulator", qty: 1 }], note: "برای موتورخانه استخر.", daysAgo: 18, assigned: true },
    { type: "QUOTE", status: "AWAITING_CUSTOMER", priority: "LOW", customerIndex: 0, items: [{ slug: "pk-az-c1", qty: 8 }], daysAgo: 9, assigned: true },
    { type: "ORDER", status: "IN_PROGRESS", priority: "HIGH", customerIndex: 2, items: [{ slug: "pk-rl-g01", qty: 1 }], daysAgo: 6, assigned: true },
    { type: "QUOTE", status: "REJECTED", priority: "LOW", customerIndex: 3, items: [{ slug: "pk-brn-g60", qty: 1 }], daysAgo: 22 },
  ];

  let counter = 0;
  for (const seed of orderSeeds) {
    counter += 1;
    const createdAt = new Date(now.getTime() - seed.daysAgo * 864e5);
    const customer = customerRows[seed.customerIndex]!;
    const lineItems = seed.items.map((line) => {
      const product = pick(line.slug);
      const unitPrice = product.priceMode === "PUBLIC" ? product.price : null;
      return {
        product,
        quantity: line.qty,
        unitPrice,
        lineTotal: unitPrice ? unitPrice * line.qty : null,
      };
    });
    const subtotal = lineItems.reduce((sum, l) => sum + (l.lineTotal ?? 0), 0);

    const [order] = await db
      .insert(orders)
      .values({
        number: `AR${seed.type === "QUOTE" ? "Q" : "O"}-1404-${String(counter).padStart(4, "0")}`,
        type: seed.type,
        status: seed.status,
        priority: seed.priority,
        source: seed.items.length > 1 ? "CART" : "PRODUCT_PAGE",
        customerId: customer.id,
        contactName: customer.fullName,
        contactPhone: customer.phone,
        contactEmail: customer.email,
        contactCompany: customer.companyName,
        contactCity: customer.city,
        note: seed.note ?? null,
        subtotal,
        total: subtotal,
        assignedToId: seed.assigned ? sales!.id : null,
        quotedAt: seed.status === "QUOTED" ? new Date(createdAt.getTime() + 864e5) : null,
        completedAt: seed.status === "COMPLETED" ? new Date(createdAt.getTime() + 5 * 864e5) : null,
        createdAt,
        updatedAt: createdAt,
      })
      .returning();

    await db.insert(orderItems).values(
      lineItems.map((line) => ({
        orderId: order!.id,
        productId: line.product.id,
        productName: line.product.name,
        productSku: line.product.sku,
        productSlug: line.product.slug,
        imageUrl: img("generic"),
        quantity: line.quantity,
        unit: line.product.unit,
        unitPrice: line.unitPrice,
        lineTotal: line.lineTotal,
      })),
    );

    await db.insert(orderEvents).values([
      {
        orderId: order!.id,
        type: "CREATED",
        message: `${seed.type === "QUOTE" ? "درخواست استعلام" : "سفارش"} از طریق سایت ثبت شد.`,
        createdAt,
      },
      ...(seed.assigned
        ? [
            {
              orderId: order!.id,
              userId: sales!.id,
              type: "ASSIGNED" as const,
              message: `پرونده به ${sales!.name} ارجاع شد.`,
              createdAt: new Date(createdAt.getTime() + 36e5),
            },
          ]
        : []),
      ...(seed.status !== "NEW"
        ? [
            {
              orderId: order!.id,
              userId: sales!.id,
              type: "STATUS_CHANGED" as const,
              message: `وضعیت به «${seed.status}» تغییر کرد.`,
              createdAt: new Date(createdAt.getTime() + 72e5),
            },
          ]
        : []),
    ]);
  }

  await db.insert(counters).values([
    { key: "order:QUOTE", value: orderSeeds.filter((o) => o.type === "QUOTE").length },
    { key: "order:ORDER", value: orderSeeds.filter((o) => o.type === "ORDER").length },
  ]);

  /* --------------------------------- اخبار ------------------------------ */
  console.log("→ اخبار و پروژه‌ها…");
  await db.insert(posts).values([
    {
      title: "پمپ صدا می‌ده: بلبرینگه یا مکانیکال سیل؟",
      slug: "bearing-or-mechanical-seal",
      excerpt: "صدای زوزه و لرزش معمولاً از بلبرینگه و چکهٔ آب از پشت پروانه از سیل. با چندتا نشونهٔ ساده می‌شه قبل از باز کردن پمپ فهمید کدوم قطعه رو باید آماده کرد.",
      content:
        "قبل از باز کردن الکتروپمپ، چندتا نشونه کمکتون می‌کنه بدونید کدوم قطعه رو باید آماده داشته باشید.\n\n### نشانه‌های بلبرینگ فرسوده\n- صدای زوزه یا غرش که با گرم شدن موتور بیشتر می‌شه\n- لرزش محسوس بدنه موتور\n- لقی شفت وقتی با دست بالا و پایینش می‌کنید\n\n### نشانه‌های مکانیکال سیل خراب\n- چکه آب از محل اتصال بدنه پمپ و واسطه\n- رسوب یا زنگ‌زدگی زیر پمپ\n- افت فشار بدون تغییر صدای موتور\n\n### کدوم رو بخرید؟\nکد بلبرینگ روی رینگ بیرونی حک شده (مثلاً ۶۲۰۳-2RS). برای سیل، قطر شفت رو با کولیس اندازه بگیرید. اگه مطمئن نیستید، عکس پلاک پمپ رو بفرستید.",
      category: "راهنمای تعمیر",
      tags: ["بلبرینگ", "مکانیکال سیل", "عیب‌یابی"],
      status: "PUBLISHED",
      isFeatured: true,
      readingMinutes: 4,
      viewCount: 1840,
      authorId: editor!.id,
      publishedAt: new Date(now.getTime() - 3 * 864e5),
      coverUrl: img("seal"),
    },
    {
      title: "پمپ مدام روشن و خاموش می‌شه؛ سه مقصر اصلی",
      slug: "pump-short-cycling",
      excerpt: "خاموش و روشن شدن پشت سر هم پمپ، موتور رو زودتر از موعد می‌سوزونه. دیافراگم منبع، فشار پیش‌شارژ و تنظیم پرشر سوئیچ رو به همین ترتیب چک کنید.",
      content:
        "وقتی پمپ با باز کردن یه شیر کوچیک چند بار پشت سر هم روشن و خاموش می‌شه، معمولاً یکی از این سه‌تا مقصره:\n\n### ۱. دیافراگم پاره\nاگه از شیر باد منبع آب بیرون بزنه، دیافراگم پاره شده و باید عوضش کنید.\n\n### ۲. فشار پیش‌شارژ کم\nفشار باد منبع رو با پمپ خاموش و منبع خالی اندازه بگیرید. باید حدود ۰٫۲ بار کمتر از فشار روشن شدن پرشر سوئیچ باشه.\n\n### ۳. تنظیم اشتباه پرشر سوئیچ\nاگه فاصلهٔ فشار قطع و وصل خیلی کم باشه، پمپ پشت سر هم استارت می‌خوره.",
      category: "راهنمای تعمیر",
      tags: ["منبع تحت فشار", "پرشر سوئیچ", "دیافراگم"],
      status: "PUBLISHED",
      readingMinutes: 5,
      viewCount: 960,
      authorId: editor!.id,
      publishedAt: new Date(now.getTime() - 12 * 864e5),
      coverUrl: img("tank"),
    },
    {
      title: "ترموستات جداری یا مستغرق؟ کدوم به کار موتورخونهٔ شما میاد",
      slug: "wall-vs-immersion-thermostat",
      excerpt: "ترموستات جداری دمای هوای اتاق رو می‌خونه و ترموستات مستغرق دمای آب دیگ یا منبع رو. کاربردشون فرق داره و جای همدیگه استفاده نمی‌شن.",
      content:
        "### ترموستات جداری\nروی دیوار اتاق نصب می‌شه و بر اساس دمای هوا، فن‌کوئل یا پکیج رو کنترل می‌کنه. برای فن‌کوئل، مدل سه‌دور لازمه.\n\n### ترموستات مستغرق\nداخل غلاف روی دیگ یا منبع کویل‌دار می‌شینه و دمای آب رو کنترل می‌کنه. طول غلاف و رنج دما دو مشخصهٔ اصلیشه.\n\n### کدوم رو لازم دارید؟\nاگه می‌خواید دمای اتاق رو کنترل کنید، جداری. اگه می‌خواید مشعل یا پمپ سیرکولاتور بر اساس دمای آب کنترل بشه، مستغرق.",
      category: "راهنمای خرید",
      tags: ["ترموستات", "موتورخانه", "مشعل"],
      status: "PUBLISHED",
      readingMinutes: 3,
      viewCount: 730,
      authorId: editor!.id,
      publishedAt: new Date(now.getTime() - 40 * 864e5),
      coverUrl: img("thermostat"),
    },
  ]);

  /*
   * پروژه‌ها — عمداً خالی.
   *
   * چهار پروژه نمونه قبلی (مجتمع ۳۲۰ واحدی تهران، ایستگاه پمپاژ اردبیل،
   * کارخانه لبنیات رشت، بیمارستان قم) داده واقعی نبودند و نام کارفرمایان
   * ساختگی بود. نمایش آن‌ها به‌عنوان «پروژه‌های اجراشده» ادعای نادرست درباره
   * سابقه شرکت است، بنابراین حذف شدند.
   *
   * صفحه /projects و بخش صفحه اصلی هر دو حالت خالی را به‌درستی مدیریت می‌کنند.
   * برای افزودن پروژه واقعی، از پنل مدیریت (/admin/projects) استفاده کنید
   * یا ساختار زیر را
   * با داده واقعی پر کنید:
   *
   *   await db.insert(projects).values([
   *     { title: "...", slug: "...", client: "...", location: "...",
   *       year: "...", capacity: "...", summary: "...",
   *       coverUrl: img("booster-set"), isFeatured: true, position: 1,
   *       tags: ["ساختمانی"] },
   *   ]);
   */

  await db.insert(contactMessages).values([
    { name: "علی محمدی", phone: "09121110000", subject: "درخواست نمایندگی", message: "سلام، برای اخذ نمایندگی در استان یزد نیاز به راهنمایی دارم. شرایط و حداقل سفارش را اعلام بفرمایید.", status: "NEW" },
    { name: "فاطمه احمدی", phone: "09122220000", email: "f.ahmadi@example.com", subject: "پشتیبانی فنی", message: "پمپ صدای غیرعادی می‌دهد. از روی صدا می‌شود فهمید بلبرینگ است یا سیل؟", status: "READ" },
  ]);

  /* -------------------------------- تنظیمات ----------------------------- */
  console.log("→ تنظیمات…");
  await db.insert(settings).values([
    { key: "site.name", value: "پمپ خانه", group: "general", label: "نام سایت" },
    { key: "site.tagline", value: "قطعات پمپ، کنترل‌های تأسیساتی و لوازم موتورخانه", group: "general", label: "شعار سایت" },
    /*
     * ⚠️ همه مقادیر تماس، جانشین‌اند و باید پیش از انتشار از پنل مدیریت با
     * داده واقعی جایگزین شوند. عمداً به‌شکل آشکار «نمونه» نوشته شده‌اند تا
     * اگر کسی فراموش کرد، روی سایت زنده به چشم بیاید — نه اینکه یک شماره
     * یا ایمیل بی‌ربطِ باورپذیر منتشر شود.
     */
    { key: "contact.phone", value: "۰۲۱-۰۰۰۰۰۰۰۰ (نمونه)", group: "contact", label: "تلفن اصلی" },
    { key: "contact.phoneAlt", value: "", group: "contact", label: "تلفن دوم (اختیاری)" },
    { key: "contact.mobile", value: "۰۹۱۲-۰۰۰۰۰۰۰ (نمونه)", group: "contact", label: "موبایل پشتیبانی" },
    { key: "contact.email", value: "", group: "contact", label: "ایمیل عمومی" },
    { key: "contact.salesEmail", value: "", group: "contact", label: "ایمیل فروش و استعلام" },
    { key: "contact.address", value: "نشانی دفتر هنوز ثبت نشده", group: "contact", label: "نشانی دفتر" },
    { key: "contact.postalCode", value: "", group: "contact", label: "کد پستی" },
    { key: "contact.workingHours", value: "شنبه تا چهارشنبه ۸:۰۰ تا ۱۷:۰۰ — پنجشنبه ۸:۰۰ تا ۱۳:۰۰", group: "contact", label: "ساعات کاری" },
    { key: "contact.mapUrl", value: "", group: "contact", label: "لینک نقشه (Google Maps)" },
    { key: "contact.geoLat", value: "", group: "contact", label: "عرض جغرافیایی دفتر" },
    { key: "contact.geoLng", value: "", group: "contact", label: "طول جغرافیایی دفتر" },
    { key: "orders.notifyEmail", value: "sales@example.com", group: "orders", label: "ایمیل دریافت سفارش‌ها" },
    { key: "orders.autoAssign", value: false, group: "orders", label: "ارجاع خودکار سفارش‌ها" },
    { key: "features.cart", value: true, group: "features", label: "فعال‌سازی سبد استعلام" },
    { key: "features.onlinePayment", value: false, group: "features", label: "پرداخت آنلاین (فاز بعدی)" },
    { key: "seo.metaTitle", value: "پمپ خانه | قطعات پمپ و لوازم موتورخانه", group: "seo", label: "عنوان پیش‌فرض" },
    { key: "seo.metaDescription", value: "بلبرینگ، مکانیکال سیل، پروانه پمپ، ترموستات، رله مشعل، منبع تحت فشار، لوله مسی، فن دمنده و شیرآلات آذر؛ هر قلم با کد فنی و جدول مشخصات، تا همون قطعه‌ای رو بخرید که لازم دارید.", group: "seo", label: "توضیحات پیش‌فرض" },
  ]);

  console.log("\n✔ داده اولیه با موفقیت ساخته شد.");
  console.log("  ورود به پنل:  /admin/login");
  console.log("  ایمیل:        admin@example.com");
  console.log("  رمز عبور:     Admin@12345\n");
}

main()
  .catch((error) => {
    console.error("✖ خطا در ساخت داده اولیه:", error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await pool.end();
  });
