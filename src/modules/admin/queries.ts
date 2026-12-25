/**
 * =============================================================================
 *  ماژول مدیریت — لایه خواندن داده پنل
 * =============================================================================
 */
import "server-only";

import { and, asc, count, desc, eq, gte, inArray, isNotNull, isNull, lt, notInArray, or, sql, type SQL } from "drizzle-orm";

import { db } from "@/db";
import {
  activityLogs,
  brands,
  categories,
  categorySpecs,
  contactMessages,
  supportTickets,
  customers,
  orderEvents,
  orderItems,
  orders,
  posts,
  productImages,
  productSpecs,
  products,
  projects,
  pageViews,
  searchQueries,
  siteEvents,
  settings,
  specDefinitions,
  units,
  users,
  type MessageStatus,
  type OrderStatus,
  type OrderType,
} from "@/db/schema";
import {
  ORDER_ACTIONABLE_STATUSES,
  ORDER_CLOSED_STATUSES,
  ORDER_EXPORT_LIMIT,
  ORDER_STALE_HOURS,
  PAGE_SIZE,
} from "@/lib/constants";
import { adminTextSearch } from "./text-search";
import type { ProductGapFilter, ProductListFilters, ProductSort } from "./product-filters";

/** وضعیت‌هایی که یعنی مشتری خرید را نهایی کرده — «فروش» در گزارش‌ها */
export const ORDER_WON_STATUSES = ["CONFIRMED", "IN_PROGRESS", "SHIPPED", "COMPLETED"] as const satisfies readonly OrderStatus[];
const WON_STATUS_LIST = sql.join(
  ORDER_WON_STATUSES.map((status) => sql`${status}`),
  sql`, `,
);

/* -------------------------------------------------------------------------- */
/*  نشانگرهای نوار کناری                                                       */
/* -------------------------------------------------------------------------- */

export async function getBadgeCounts() {
  const [openOrders, newMessages, openTickets] = await Promise.all([
    db.select({ total: count() }).from(orders).where(inArray(orders.status, ORDER_ACTIONABLE_STATUSES)),
    db.select({ total: count() }).from(contactMessages).where(eq(contactMessages.status, "NEW")),
    db.select({ total: count() }).from(supportTickets).where(eq(supportTickets.status, "OPEN")),
  ]);

  return {
    orders: openOrders[0]?.total ?? 0,
    messages: newMessages[0]?.total ?? 0,
    tickets: openTickets[0]?.total ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/*  داشبورد                                                                     */
/* -------------------------------------------------------------------------- */

export async function getDashboardData() {
  const now = new Date();
  const last30 = new Date(now.getTime() - 30 * 864e5);
  const last7 = new Date(now.getTime() - 7 * 864e5);

  const [
    totalOrders,
    openOrders,
    staleOrders,
    quotesLast30,
    completedLast30,
    totalCustomers,
    newCustomers7,
    publishedProducts,
    draftProducts,
    unreadMessages,
    recentOrders,
    statusBreakdown,
    dailyTrend,
    topProducts,
    recentActivity,
  ] = await Promise.all([
    db.select({ total: count() }).from(orders),
    db.select({ total: count() }).from(orders).where(inArray(orders.status, ORDER_ACTIONABLE_STATUSES)),
    db
      .select({ total: count() })
      .from(orders)
      .where(and(eq(orders.status, "NEW"), lt(orders.createdAt, staleOrderCutoff(now)))),
    db.select({ total: count() }).from(orders).where(gte(orders.createdAt, last30)),
    db
      .select({ total: count() })
      .from(orders)
      .where(and(eq(orders.status, "COMPLETED"), gte(orders.createdAt, last30))),
    db.select({ total: count() }).from(customers),
    db.select({ total: count() }).from(customers).where(gte(customers.createdAt, last7)),
    db.select({ total: count() }).from(products).where(eq(products.status, "PUBLISHED")),
    db.select({ total: count() }).from(products).where(eq(products.status, "DRAFT")),
    db.select({ total: count() }).from(contactMessages).where(eq(contactMessages.status, "NEW")),

    // آخرین درخواست‌ها
    db
      .select({
        id: orders.id,
        number: orders.number,
        type: orders.type,
        status: orders.status,
        priority: orders.priority,
        contactName: orders.contactName,
        contactPhone: orders.contactPhone,
        contactCompany: orders.contactCompany,
        total: orders.total,
        createdAt: orders.createdAt,
        assigneeName: users.name,
        itemCount: sql<number>`(select count(*)::int from order_items oi where oi.order_id = orders.id)`,
      })
      .from(orders)
      .leftJoin(users, eq(orders.assignedToId, users.id))
      .orderBy(desc(orders.createdAt))
      .limit(8),

    // توزیع وضعیت
    db.select({ status: orders.status, total: count() }).from(orders).groupBy(orders.status),

    // روند ۱۴ روز اخیر
    db
      .select({
        day: sql<string>`to_char(date_trunc('day', ${orders.createdAt}), 'YYYY-MM-DD')`,
        total: count(),
      })
      .from(orders)
      .where(gte(orders.createdAt, new Date(now.getTime() - 14 * 864e5)))
      .groupBy(sql`date_trunc('day', ${orders.createdAt})`)
      .orderBy(sql`date_trunc('day', ${orders.createdAt})`),

    // پرتقاضاترین محصولات
    db
      .select({
        id: products.id,
        name: products.name,
        slug: products.slug,
        orderCount: products.orderCount,
        viewCount: products.viewCount,
      })
      .from(products)
      .where(eq(products.status, "PUBLISHED"))
      .orderBy(desc(products.orderCount), desc(products.viewCount))
      .limit(5),

    // آخرین فعالیت‌ها
    db
      .select({
        id: activityLogs.id,
        action: activityLogs.action,
        entity: activityLogs.entity,
        summary: activityLogs.summary,
        createdAt: activityLogs.createdAt,
        userName: users.name,
      })
      .from(activityLogs)
      .leftJoin(users, eq(activityLogs.userId, users.id))
      .orderBy(desc(activityLogs.createdAt))
      .limit(8),
  ]);

  return {
    stats: {
      totalOrders: totalOrders[0]?.total ?? 0,
      openOrders: openOrders[0]?.total ?? 0,
      staleOrders: staleOrders[0]?.total ?? 0,
      quotesLast30: quotesLast30[0]?.total ?? 0,
      completedLast30: completedLast30[0]?.total ?? 0,
      totalCustomers: totalCustomers[0]?.total ?? 0,
      newCustomers7: newCustomers7[0]?.total ?? 0,
      publishedProducts: publishedProducts[0]?.total ?? 0,
      draftProducts: draftProducts[0]?.total ?? 0,
      unreadMessages: unreadMessages[0]?.total ?? 0,
    },
    recentOrders,
    statusBreakdown,
    dailyTrend,
    topProducts,
    recentActivity,
  };
}

/* -------------------------------------------------------------------------- */
/*  سفارش‌ها                                                                    */
/* -------------------------------------------------------------------------- */

export type OrderListFilters = {
  q?: string;
  status?: OrderStatus;
  type?: OrderType;
  assignee?: string;
  open?: boolean;
  /** پرونده‌ای که بیش از ORDER_STALE_HOURS در وضعیت «جدید» مانده */
  stale?: boolean;
  /** فقط پرونده‌های چند روز اخیر */
  days?: number;
  /** خرید نهایی شده (تأیید و بعد از آن) ولی پولش هنوز «پرداخت شده» ثبت نشده */
  unpaid?: boolean;
  page?: number;
};

/** مرز «بی‌پاسخ»: پرونده‌ای که پیش از این لحظه ثبت شده و هنوز «جدید» است */
export function staleOrderCutoff(now = new Date()): Date {
  return new Date(now.getTime() - ORDER_STALE_HOURS * 60 * 60 * 1000);
}

function orderConditions(filters: OrderListFilters) {
  const { q, status, type, assignee, open, stale, days, unpaid } = filters;
  const conditions = [];

  const text = adminTextSearch(q, {
    columns: [orders.number, orders.contactName, orders.contactPhone, orders.contactCompany, orders.contactEmail],
  });
  if (text) conditions.push(text);
  if (status) conditions.push(eq(orders.status, status));
  if (type) conditions.push(eq(orders.type, type));
  if (assignee === "none") conditions.push(isNull(orders.assignedToId));
  else if (assignee) conditions.push(eq(orders.assignedToId, assignee));
  if (open) conditions.push(inArray(orders.status, ORDER_ACTIONABLE_STATUSES));
  if (stale) {
    conditions.push(eq(orders.status, "NEW"));
    conditions.push(lt(orders.createdAt, staleOrderCutoff()));
  }
  if (days) conditions.push(gte(orders.createdAt, new Date(Date.now() - days * 24 * 60 * 60 * 1000)));
  if (unpaid) {
    conditions.push(inArray(orders.status, [...ORDER_WON_STATUSES]));
    conditions.push(notInArray(orders.paymentStatus, ["PAID", "REFUNDED"]));
  }

  return conditions.length ? and(...conditions) : undefined;
}

export async function listOrders(filters: OrderListFilters = {}) {
  const { page = 1 } = filters;
  const pageSize = PAGE_SIZE.admin;
  const where = orderConditions(filters);

  const [totalRow] = await db.select({ total: count() }).from(orders).where(where);

  const items = await db
    .select({
      id: orders.id,
      number: orders.number,
      type: orders.type,
      status: orders.status,
      priority: orders.priority,
      source: orders.source,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      contactCompany: orders.contactCompany,
      contactCity: orders.contactCity,
      total: orders.total,
      createdAt: orders.createdAt,
      assigneeName: users.name,
      itemCount: sql<number>`(select count(*)::int from order_items oi where oi.order_id = orders.id)`,
    })
    .from(orders)
    .leftJoin(users, eq(orders.assignedToId, users.id))
    .where(where)
    .orderBy(desc(orders.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const total = totalRow?.total ?? 0;
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/**
 * همهٔ ستون‌های لازم برای خروجی اکسل، با همان فیلترهای فهرست. سقف دارد تا یک
 * کلیک اشتباه کل جدول را در حافظه بار نکند؛ برای بیشتر، بازهٔ زمانی را تنگ کنید.
 */
export async function listOrdersForExport(filters: OrderListFilters = {}) {
  return db
    .select({
      number: orders.number,
      type: orders.type,
      status: orders.status,
      priority: orders.priority,
      source: orders.source,
      contactName: orders.contactName,
      contactPhone: orders.contactPhone,
      contactCompany: orders.contactCompany,
      contactCity: orders.contactCity,
      total: orders.total,
      paymentStatus: orders.paymentStatus,
      createdAt: orders.createdAt,
      assigneeName: users.name,
      itemCount: sql<number>`(select count(*)::int from order_items oi where oi.order_id = orders.id)`,
      itemNames: sql<string | null>`(select string_agg(oi.product_name || ' × ' || oi.quantity, ' | ') from order_items oi where oi.order_id = orders.id)`,
    })
    .from(orders)
    .leftJoin(users, eq(orders.assignedToId, users.id))
    .where(orderConditions(filters))
    .orderBy(desc(orders.createdAt))
    .limit(ORDER_EXPORT_LIMIT);
}

export async function getOrderById(id: string) {
  const [row] = await db
    .select({
      order: orders,
      assigneeName: users.name,
      customerId: customers.id,
      customerTags: customers.tags,
    })
    .from(orders)
    .leftJoin(users, eq(orders.assignedToId, users.id))
    .leftJoin(customers, eq(orders.customerId, customers.id))
    .where(eq(orders.id, id))
    .limit(1);

  if (!row) return null;

  const [items, events, customerHistory] = await Promise.all([
    db.select().from(orderItems).where(eq(orderItems.orderId, id)),
    db
      .select({
        id: orderEvents.id,
        type: orderEvents.type,
        message: orderEvents.message,
        createdAt: orderEvents.createdAt,
        userName: users.name,
      })
      .from(orderEvents)
      .leftJoin(users, eq(orderEvents.userId, users.id))
      .where(eq(orderEvents.orderId, id))
      .orderBy(desc(orderEvents.createdAt)),
    row.order.customerId
      ? db
          .select({
            id: orders.id,
            number: orders.number,
            status: orders.status,
            type: orders.type,
            total: orders.total,
            createdAt: orders.createdAt,
          })
          .from(orders)
          .where(and(eq(orders.customerId, row.order.customerId), sql`${orders.id} <> ${id}`))
          .orderBy(desc(orders.createdAt))
          .limit(5)
      : Promise.resolve([]),
  ]);

  return { ...row, items, events, customerHistory };
}

export async function getStaffList() {
  return db
    .select({ id: users.id, name: users.name, role: users.role })
    .from(users)
    .where(and(eq(users.isActive, true), inArray(users.role, ["OWNER", "ADMIN", "SALES"])))
    .orderBy(asc(users.name));
}

/* -------------------------------------------------------------------------- */
/*  محصولات                                                                     */
/* -------------------------------------------------------------------------- */

/**
 * شرط‌های فیلتر فهرست محصولات — مشترک بین صفحهٔ فهرست و خروجی اکسل.
 * فیلتر دسته زیردسته‌ها را هم می‌گیرد: انتخاب «پمپ‌ها» یعنی همهٔ پمپ‌ها، نه فقط
 * محصول‌هایی که مستقیم زیر خود دستهٔ مادر ثبت شده‌اند.
 */
function adminProductConditions(filters: ProductListFilters) {
  const { q, status, categoryId, brandId, stock, priceMode, photo, gap } = filters;
  const conditions = [];

  const text = adminTextSearch(q, { columns: [products.name], modelColumns: [products.sku, products.model] });
  if (text) conditions.push(text);
  if (status) conditions.push(eq(products.status, status));
  if (categoryId) {
    conditions.push(
      or(
        eq(products.categoryId, categoryId),
        inArray(
          products.categoryId,
          db.select({ id: categories.id }).from(categories).where(eq(categories.parentId, categoryId)),
        ),
      )!,
    );
  }
  if (brandId) conditions.push(eq(products.brandId, brandId));
  if (stock) conditions.push(eq(products.stockStatus, stock));
  if (priceMode) conditions.push(eq(products.priceMode, priceMode));
  if (photo) conditions.push(photo === "has" ? PRODUCT_HAS_PHOTO : sql`not ${PRODUCT_HAS_PHOTO}`);
  if (gap) conditions.push(PRODUCT_GAP_CONDITION[gap]);

  return conditions.length ? and(...conditions) : undefined;
}

/** طرح SVG جایگزین عکس واقعی نیست؛ «بی‌عکس» یعنی هیچ عکس غیر SVG ندارد */
const PRODUCT_HAS_PHOTO = sql`exists (
  select 1 from product_images pi
  where pi.product_id = ${products.id} and pi.url not ilike '%.svg'
)`;

/**
 * شرط هر کمبود؛ صفحهٔ سلامت کاتالوگ هم با همین شرط‌ها می‌شمارد تا عدد آنجا با
 * تعداد فهرست فیلترشده یکی باشد.
 */
const PRODUCT_GAP_CONDITION: Record<ProductGapFilter, SQL> = {
  specs: sql`not exists (select 1 from product_specs ps where ps.product_id = ${products.id})`,
  description: sql`coalesce(btrim(${products.description}), '') = ''`,
  brand: sql`${products.brandId} is null`,
};

const ADMIN_PRODUCT_ORDER: Record<ProductSort, SQL[]> = {
  updated: [desc(products.updatedAt)],
  newest: [desc(products.createdAt)],
  views: [desc(products.viewCount), desc(products.updatedAt)],
  orders: [desc(products.orderCount), desc(products.viewCount)],
  name: [asc(products.name)],
};

export async function listAdminProducts(filters: ProductListFilters & { page?: number } = {}) {
  const { page = 1, sort = "updated" } = filters;
  const pageSize = PAGE_SIZE.admin;
  const where = adminProductConditions(filters);
  const [totalRow] = await db.select({ total: count() }).from(products).where(where);

  const items = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      sku: products.sku,
      status: products.status,
      priceMode: products.priceMode,
      price: products.price,
      stockStatus: products.stockStatus,
      isFeatured: products.isFeatured,
      viewCount: products.viewCount,
      orderCount: products.orderCount,
      updatedAt: products.updatedAt,
      categoryName: categories.name,
      brandName: brands.name,
      imageUrl: sql<string | null>`(
        select pi.url from product_images pi
        where pi.product_id = products.id
        order by pi.is_primary desc, pi.position asc limit 1
      )`,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(where)
    .orderBy(...ADMIN_PRODUCT_ORDER[sort], asc(products.id))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const total = totalRow?.total ?? 0;
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** همهٔ محصولات فیلترشده برای خروجی اکسل (بی‌صفحه‌بندی) */
export async function listAdminProductsForExport(filters: ProductListFilters = {}) {
  return db
    .select({
      sku: products.sku,
      name: products.name,
      model: products.model,
      slug: products.slug,
      status: products.status,
      priceMode: products.priceMode,
      price: products.price,
      stockStatus: products.stockStatus,
      isFeatured: products.isFeatured,
      viewCount: products.viewCount,
      orderCount: products.orderCount,
      updatedAt: products.updatedAt,
      categoryName: categories.name,
      brandName: brands.name,
      photoCount: sql<number>`(
        select count(*)::int from product_images pi
        where pi.product_id = products.id and pi.url not ilike '%.svg'
      )`,
    })
    .from(products)
    .innerJoin(categories, eq(products.categoryId, categories.id))
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(adminProductConditions(filters))
    .orderBy(...ADMIN_PRODUCT_ORDER[filters.sort ?? "updated"], asc(products.id));
}

export async function getAdminProduct(id: string) {
  const [product] = await db.select().from(products).where(eq(products.id, id)).limit(1);
  if (!product) return null;

  const [images, specs] = await Promise.all([
    db.select().from(productImages).where(eq(productImages.productId, id)).orderBy(asc(productImages.position)),
    db.select().from(productSpecs).where(eq(productSpecs.productId, id)).orderBy(asc(productSpecs.position)),
  ]);

  return { product, images, specs };
}

/* -------------------------------------------------------------------------- */
/*  سلامت کاتالوگ                                                              */
/* -------------------------------------------------------------------------- */

const countWhere = (condition: SQL) => sql<number>`(count(*) filter (where ${condition}))::int`;
const PRODUCT_NO_PHOTO = sql`not ${PRODUCT_HAS_PHOTO}`;
const PRODUCT_REPEATED_DESCRIPTION = sql`(
  coalesce(btrim(${products.description}), '') <> ''
  and ${products.description} in (
    select repeated_description.description
    from products repeated_description
    where repeated_description.status = 'PUBLISHED'
      and coalesce(btrim(repeated_description.description), '') <> ''
    group by repeated_description.description
    having count(*) >= 5
  )
)`;

/**
 * کمبود اطلاعات محصولات منتشرشده به تفکیک برند.
 *
 * فقط محصولات منتشرشده شمرده می‌شوند، چون همان‌ها را مشتری می‌بیند؛ عددها با
 * همان شرط‌های فیلتر فهرست محصولات حساب می‌شوند تا لینک هر خانه دقیقاً همان
 * تعداد را نشان دهد. ترتیب: برندی که بیشترین محصول ناقص دارد اول.
 */
export async function getCatalogHealth() {
  const published = eq(products.status, "PUBLISHED");
  const incomplete = or(PRODUCT_NO_PHOTO, PRODUCT_GAP_CONDITION.specs, PRODUCT_GAP_CONDITION.description)!;

  const [[totals], repeatedDescriptions] = await Promise.all([
    db
    .select({
      published: count(),
      noPhoto: countWhere(PRODUCT_NO_PHOTO),
      noSpecs: countWhere(PRODUCT_GAP_CONDITION.specs),
      noDescription: countWhere(PRODUCT_GAP_CONDITION.description),
      noBrand: countWhere(PRODUCT_GAP_CONDITION.brand),
      repeatedDescription: countWhere(PRODUCT_REPEATED_DESCRIPTION),
      complete: countWhere(sql`not (${incomplete})`),
    })
    .from(products)
    .where(published),
    db
      .select({
        description: products.description,
        productCount: sql<number>`count(*)::int`,
        productNames: sql<string[]>`array_agg(${products.name} order by ${products.viewCount} desc, ${products.name} asc)`,
      })
      .from(products)
      .where(and(published, sql`coalesce(btrim(${products.description}), '') <> ''`))
      .groupBy(products.description)
      .having(sql`count(*) >= 5`)
      .orderBy(desc(count()))
      .limit(5),
  ]);

  const byBrand = await db
    .select({
      brandId: products.brandId,
      brandName: brands.name,
      brandActive: brands.isActive,
      total: count(),
      noPhoto: countWhere(PRODUCT_NO_PHOTO),
      noSpecs: countWhere(PRODUCT_GAP_CONDITION.specs),
      noDescription: countWhere(PRODUCT_GAP_CONDITION.description),
      incomplete: countWhere(incomplete),
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(published)
    .groupBy(products.brandId, brands.name, brands.isActive)
    .orderBy(desc(countWhere(incomplete)), desc(count()), asc(brands.name));

  /*
   * محصول پربازدیدی که عکس یا توضیح ندارد مستقیم فروش از دست می‌دهد؛ تکمیل
   * این‌ها بیشترین اثر را دارد، پس جدا و به ترتیب بازدید نشان داده می‌شوند.
   */
  const topIncomplete = await db
    .select({
      id: products.id,
      name: products.name,
      slug: products.slug,
      brandName: brands.name,
      viewCount: products.viewCount,
      orderCount: products.orderCount,
      noPhoto: sql<boolean>`${PRODUCT_NO_PHOTO}`,
      noSpecs: sql<boolean>`${PRODUCT_GAP_CONDITION.specs}`,
      noDescription: sql<boolean>`${PRODUCT_GAP_CONDITION.description}`,
    })
    .from(products)
    .leftJoin(brands, eq(products.brandId, brands.id))
    .where(and(published, incomplete))
    .orderBy(desc(products.viewCount), desc(products.orderCount), asc(products.name))
    .limit(15);

  const [drafts] = await db.select({ total: count() }).from(products).where(eq(products.status, "DRAFT"));

  return {
    totals: totals ?? {
      published: 0,
      noPhoto: 0,
      noSpecs: 0,
      noDescription: 0,
      noBrand: 0,
      repeatedDescription: 0,
      complete: 0,
    },
    byBrand,
    topIncomplete,
    repeatedDescriptions,
    drafts: drafts?.total ?? 0,
  };
}

/* -------------------------------------------------------------------------- */
/*  مشخصات فنی (فاز ۳) — رابط مدیریت                                           */
/* -------------------------------------------------------------------------- */

/** واحدها با تعداد استفاده — برای جلوگیری از حذف واحد در حال استفاده */
export async function getAdminUnits() {
  return db
    .select({
      unit: units,
      usageCount: sql<number>`(
        select count(*)::int from product_specs ps where ps.unit_id = units.id
      )`,
      definitionCount: sql<number>`(
        select count(*)::int from spec_definitions sd where sd.default_unit_id = units.id
      )`,
    })
    .from(units)
    .orderBy(asc(units.dimension), asc(units.position), asc(units.code));
}

/** تعریف مشخصات با تعداد مقدار ثبت‌شده و تعداد دسته‌بندی متصل */
export async function getAdminSpecDefinitions() {
  return db
    .select({
      definition: specDefinitions,
      unitLabel: units.label,
      unitSymbol: units.symbol,
      valueCount: sql<number>`(
        select count(*)::int from product_specs ps where ps.definition_id = spec_definitions.id
      )`,
      categoryCount: sql<number>`(
        select count(*)::int from category_specs cs where cs.definition_id = spec_definitions.id
      )`,
    })
    .from(specDefinitions)
    .leftJoin(units, eq(specDefinitions.defaultUnitId, units.id))
    .orderBy(asc(specDefinitions.position), asc(specDefinitions.label));
}

/** اتصال‌های دسته↔مشخصه، گروه‌بندی‌شده بر اساس دسته */
export async function getAdminCategorySpecs() {
  return db
    .select({
      link: categorySpecs,
      categoryName: categories.name,
      categorySlug: categories.slug,
      definitionKey: specDefinitions.key,
      definitionLabel: specDefinitions.label,
      definitionFilterable: specDefinitions.isFilterable,
      filterUi: specDefinitions.filterUi,
    })
    .from(categorySpecs)
    .innerJoin(categories, eq(categorySpecs.categoryId, categories.id))
    .innerJoin(specDefinitions, eq(categorySpecs.definitionId, specDefinitions.id))
    .orderBy(asc(categories.position), asc(categories.name), asc(categorySpecs.position));
}

/* -------------------------------------------------------------------------- */
/*  پروژه‌ها                                                                    */
/* -------------------------------------------------------------------------- */

/** همه پروژه‌ها برای جدول پنل — شامل غیرفعال‌ها، برخلاف کوئری عمومی */
export async function getAdminProjects() {
  return db
    .select()
    .from(projects)
    .orderBy(desc(projects.isFeatured), asc(projects.position), desc(projects.createdAt));
}

export async function getAdminProject(id: string) {
  const [row] = await db.select().from(projects).where(eq(projects.id, id)).limit(1);
  return row ?? null;
}

export async function getCategoryOptions() {
  const rows = await db
    .select({
      id: categories.id,
      name: categories.name,
      parentId: categories.parentId,
      slug: categories.slug,
      position: categories.position,
      isActive: categories.isActive,
      productCount: sql<number>`(
        select count(*)::int from products p where p.category_id = categories.id
      )`,
    })
    .from(categories)
    .orderBy(asc(categories.position), asc(categories.name));

  // فهرست تخت با تورفتگی — برای نمایش درختی داخل <select>
  const result: ((typeof rows)[number] & { depth: number })[] = [];
  for (const root of rows.filter((r) => !r.parentId)) {
    result.push({ ...root, depth: 0 });
    for (const child of rows.filter((r) => r.parentId === root.id)) {
      result.push({ ...child, depth: 1 });
    }
  }
  return result;
}

export async function getBrandOptions() {
  return db
    .select({
      id: brands.id,
      name: brands.name,
      slug: brands.slug,
      country: brands.country,
      isActive: brands.isActive,
      isFeatured: brands.isFeatured,
      position: brands.position,
      productCount: sql<number>`(
        select count(*)::int from products p where p.brand_id = brands.id
      )`,
    })
    .from(brands)
    .orderBy(asc(brands.position), asc(brands.name));
}

/* -------------------------------------------------------------------------- */
/*  مشتریان                                                                     */
/* -------------------------------------------------------------------------- */

export async function listCustomers(filters: { q?: string; page?: number } = {}) {
  const { q, page = 1 } = filters;
  const pageSize = PAGE_SIZE.admin;

  const where = adminTextSearch(q, {
    columns: [customers.fullName, customers.phone, customers.companyName, customers.email, customers.city],
  });

  const [totalRow] = await db.select({ total: count() }).from(customers).where(where);

  const items = await db
    .select({
      id: customers.id,
      fullName: customers.fullName,
      phone: customers.phone,
      email: customers.email,
      type: customers.type,
      companyName: customers.companyName,
      city: customers.city,
      tags: customers.tags,
      createdAt: customers.createdAt,
      orderCount: sql<number>`(select count(*)::int from orders o where o.customer_id = customers.id)`,
      wonValue: sql<number>`(
        select coalesce(sum(o.total), 0)::bigint from orders o
        where o.customer_id = customers.id and o.status in (${WON_STATUS_LIST})
      )`,
      lastOrderAt: sql<Date | null>`(select max(o.created_at) from orders o where o.customer_id = customers.id)`,
    })
    .from(customers)
    .where(where)
    .orderBy(desc(customers.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const total = totalRow?.total ?? 0;
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getCustomerById(id: string) {
  const [customer] = await db.select().from(customers).where(eq(customers.id, id)).limit(1);
  if (!customer) return null;

  const customerOrders = await db
    .select({
      id: orders.id,
      number: orders.number,
      type: orders.type,
      status: orders.status,
      total: orders.total,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .where(eq(orders.customerId, id))
    .orderBy(desc(orders.createdAt));

  const tickets = await db
    .select({
      id: supportTickets.id,
      number: supportTickets.number,
      subject: supportTickets.subject,
      status: supportTickets.status,
      lastMessageAt: supportTickets.lastMessageAt,
    })
    .from(supportTickets)
    .where(eq(supportTickets.customerId, id))
    .orderBy(desc(supportTickets.lastMessageAt));

  return { customer, orders: customerOrders, tickets };
}

/* -------------------------------------------------------------------------- */
/*  محتوا و پیام‌ها                                                             */
/* -------------------------------------------------------------------------- */

export async function listAdminPosts(filters: { q?: string; page?: number } = {}) {
  const { q, page = 1 } = filters;
  const pageSize = PAGE_SIZE.admin;
  const where = adminTextSearch(q, { columns: [posts.title, posts.slug] });

  const [totalRow] = await db.select({ total: count() }).from(posts).where(where);

  const items = await db
    .select({
      id: posts.id,
      title: posts.title,
      slug: posts.slug,
      category: posts.category,
      status: posts.status,
      viewCount: posts.viewCount,
      isFeatured: posts.isFeatured,
      publishedAt: posts.publishedAt,
      updatedAt: posts.updatedAt,
      authorName: users.name,
    })
    .from(posts)
    .leftJoin(users, eq(posts.authorId, users.id))
    .where(where)
    .orderBy(desc(posts.updatedAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const total = totalRow?.total ?? 0;
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

export async function getAdminPost(id: string) {
  const [row] = await db.select().from(posts).where(eq(posts.id, id)).limit(1);
  return row ?? null;
}

export async function listMessages(filters: { status?: MessageStatus; page?: number } = {}) {
  const { status, page = 1 } = filters;
  const pageSize = PAGE_SIZE.admin;
  const where = status ? eq(contactMessages.status, status) : undefined;

  const [totalRow] = await db.select({ total: count() }).from(contactMessages).where(where);

  const items = await db
    .select()
    .from(contactMessages)
    .where(where)
    .orderBy(desc(contactMessages.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const total = totalRow?.total ?? 0;
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/* -------------------------------------------------------------------------- */
/*  کاربران، تنظیمات و لاگ                                                      */
/* -------------------------------------------------------------------------- */

export async function listUsers() {
  return db
    .select({
      id: users.id,
      name: users.name,
      email: users.email,
      phone: users.phone,
      role: users.role,
      isActive: users.isActive,
      lastLoginAt: users.lastLoginAt,
      createdAt: users.createdAt,
    })
    .from(users)
    .orderBy(asc(users.name));
}

export async function getSettings() {
  return db.select().from(settings).orderBy(asc(settings.group), asc(settings.key));
}

/**
 * آنچه بازدیدکنندگان جست‌وجو کرده‌اند.
 *
 * دو فهرست برمی‌گردد و فهرست دوم مهم‌تر است: عبارت‌هایی که هیچ نتیجه‌ای
 * نداشته‌اند. هر کدامشان یا کالایی است که نداریم، یا کالایی که داریم و نامش
 * با زبان مشتری نمی‌خواند — و هیچ‌کدام را از جای دیگری نمی‌شود فهمید.
 */
export async function getSearchInsights(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const base = gte(searchQueries.createdAt, since);

  const columns = {
    term: searchQueries.term,
    hits: count(),
    lastAt: sql<Date>`max(${searchQueries.createdAt})`,
  };

  const [top, empty, totalRow] = await Promise.all([
    db
      .select({ ...columns, avgResults: sql<number>`round(avg(${searchQueries.resultCount}))::int` })
      .from(searchQueries)
      .where(base)
      .groupBy(searchQueries.term)
      .orderBy(desc(count()))
      .limit(15),
    db
      .select(columns)
      .from(searchQueries)
      .where(and(base, eq(searchQueries.resultCount, 0)))
      .groupBy(searchQueries.term)
      .orderBy(desc(count()))
      .limit(15),
    db.select({ total: count() }).from(searchQueries).where(base),
  ]);

  return { top, empty, total: totalRow[0]?.total ?? 0, days };
}

/**
 * ترافیک سایت.
 *
 * چهار پرسش را جواب می‌دهد و بیشتر از آن را عمداً نه: چند نفر آمدند، روند
 * چطور بوده، چه چیزی را دیدند، و از کجا آمدند. گزارشی که به همه‌چیز جواب بدهد
 * در عمل به هیچ‌چیز جواب نمی‌دهد، چون کسی نگاهش نمی‌کند.
 *
 * «بازدیدکننده» یعنی درهمِ یکتای همان روز. چون نمک هر روز عوض می‌شود، جمعِ
 * بازدیدکنندگان روزها با تعداد یکتای کل بازه برابر نیست و نباید باشد: کسی که
 * دو روز آمده، دو بار شمرده می‌شود. این بهای همان تصمیم است که نشود کسی را در
 * طول زمان دنبال کرد.
 *
 * نام محصول از روی نامک به مسیر وصل می‌شود تا فهرست پربازدیدها خوانا باشد؛
 * «/products/pump-centrifugal-2in» به تنهایی چیزی به مدیر فروش نمی‌گوید.
 */
export async function getTrafficInsights(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const base = gte(pageViews.createdAt, since);
  // روزها به وقت تهران بریده می‌شوند، وگرنه مرزِ روز با آنچه مدیر می‌بیند نمی‌خواند
  const localDay = sql<string>`(${pageViews.createdAt} at time zone 'Asia/Tehran')::date`;

  const [daily, totals, pages, referrers, kinds] = await Promise.all([
    db
      .select({
        day: localDay,
        views: count(),
        visitors: sql<number>`count(distinct ${pageViews.visitor})::int`,
      })
      .from(pageViews)
      .where(base)
      .groupBy(localDay)
      .orderBy(asc(localDay)),

    db
      .select({
        views: count(),
        visitors: sql<number>`count(distinct ${pageViews.visitor})::int`,
      })
      .from(pageViews)
      .where(base),

    db
      .select({
        path: pageViews.path,
        kind: pageViews.kind,
        views: count(),
        visitors: sql<number>`count(distinct ${pageViews.visitor})::int`,
        title: sql<string | null>`max(${products.name})`,
      })
      .from(pageViews)
      .leftJoin(products, sql`'/products/' || ${products.slug} = ${pageViews.path}`)
      .where(base)
      .groupBy(pageViews.path, pageViews.kind)
      .orderBy(desc(count()))
      .limit(20),

    db
      .select({ host: pageViews.referrerHost, views: count() })
      .from(pageViews)
      .where(and(base, isNotNull(pageViews.referrerHost)))
      .groupBy(pageViews.referrerHost)
      .orderBy(desc(count()))
      .limit(10),

    db
      .select({ kind: pageViews.kind, views: count() })
      .from(pageViews)
      .where(base)
      .groupBy(pageViews.kind)
      .orderBy(desc(count())),
  ]);

  return {
    days,
    daily,
    pages,
    referrers,
    kinds,
    views: totals[0]?.views ?? 0,
    visitors: totals[0]?.visitors ?? 0,
    /** ورود مستقیم = بازدیدی که ارجاع‌دهندهٔ بیرونی نداشته */
    direct: (totals[0]?.views ?? 0) - referrers.reduce((sum, r) => sum + r.views, 0),
  };
}


/**
 * گزارش فروش یک بازه و بازهٔ هم‌اندازهٔ پیش از آن: چند پرونده آمد، به چندتا قیمت
 * دادیم، چندتا خرید شد و جمع مبلغشان، و سرعت پاسخ. پرونده‌های «رد شده» (اسپم و
 * نامعتبر) هیچ‌جا شمرده نمی‌شوند. مبنای زمان، زمان ثبت پرونده است؛ پس پرونده‌ای که
 * این هفته ثبت شده و هفتهٔ بعد خرید شود، در گزارش همین هفته «خرید شده» می‌شود.
 */
export async function getSalesReport(days = 30) {
  const dayMs = 24 * 60 * 60 * 1000;
  const since = new Date(Date.now() - days * dayMs);
  const previousSince = new Date(Date.now() - 2 * days * dayMs);
  const won = sql`${orders.status} in (${WON_STATUS_LIST})`;
  const counted = and(gte(orders.createdAt, since), sql`${orders.status} <> 'REJECTED'`);

  const summary = (from: Date, to?: Date) =>
    db
      .select({
        cases: count(),
        quoted: sql<number>`count(*) filter (where ${orders.quotedAt} is not null)::int`,
        won: sql<number>`count(*) filter (where ${won})::int`,
        wonAmount: sql<number>`coalesce(sum(${orders.total}) filter (where ${won}), 0)::bigint`,
        cancelled: sql<number>`count(*) filter (where ${orders.status} = 'CANCELLED')::int`,
        /* میانهٔ ساعت‌های ثبت تا اعلام قیمت؛ میانگین با یک پروندهٔ فراموش‌شده بی‌معنا می‌شد */
        medianQuoteHours: sql<number | null>`percentile_cont(0.5) within group (
          order by extract(epoch from (${orders.quotedAt} - ${orders.createdAt})) / 3600
        ) filter (where ${orders.quotedAt} is not null)`,
      })
      .from(orders)
      .where(
        and(
          gte(orders.createdAt, from),
          to ? lt(orders.createdAt, to) : undefined,
          sql`${orders.status} <> 'REJECTED'`,
        ),
      );

  const lineCases = sql<number>`count(distinct ${orders.id})::int`;
  const lineWon = sql<number>`count(distinct ${orders.id}) filter (where ${won})::int`;
  const lineQuantity = sql<number>`coalesce(sum(${orderItems.quantity}), 0)::int`;

  const [[current], [previous], byBrand, byProduct] = await Promise.all([
    summary(since),
    summary(previousSince, since),
    db
      .select({ brand: brands.name, cases: lineCases, won: lineWon, quantity: lineQuantity })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .leftJoin(products, eq(orderItems.productId, products.id))
      .leftJoin(brands, eq(products.brandId, brands.id))
      .where(counted)
      .groupBy(brands.name)
      .orderBy(desc(lineCases), desc(lineQuantity))
      .limit(10),
    db
      .select({
        name: orderItems.productName,
        slug: orderItems.productSlug,
        cases: lineCases,
        won: lineWon,
        quantity: lineQuantity,
      })
      .from(orderItems)
      .innerJoin(orders, eq(orderItems.orderId, orders.id))
      .where(counted)
      .groupBy(orderItems.productName, orderItems.productSlug)
      .orderBy(desc(lineCases), desc(lineQuantity))
      .limit(10),
  ]);

  const normalize = (row: typeof current) => ({
    cases: Number(row?.cases ?? 0),
    quoted: Number(row?.quoted ?? 0),
    won: Number(row?.won ?? 0),
    wonAmount: Number(row?.wonAmount ?? 0),
    cancelled: Number(row?.cancelled ?? 0),
    medianQuoteHours: row?.medianQuoteHours == null ? null : Number(row.medianQuoteHours),
  });

  return { current: normalize(current), previous: normalize(previous), byBrand, byProduct };
}

/**
 * قیف فروش: از دیدن تا تماس.
 *
 * هر پله «بازدیدکنندهٔ روزانه» است (همان درهم روزانهٔ page_views)، جز ثبت
 * استعلام و پیام تماس که شمار ردیف‌های خودشان است. پس نسبت پله‌ها تقریبی است،
 * نه دقیق؛ برای دیدن «کجا رها می‌کنند» کافی است و کسی را دنبال نمی‌کند.
 */
export async function getFunnelInsights(days = 30) {
  const since = new Date(Date.now() - days * 24 * 60 * 60 * 1000);
  const viewsSince = gte(pageViews.createdAt, since);
  const eventsSince = gte(siteEvents.createdAt, since);
  const distinctVisitors = sql<number>`count(distinct ${pageViews.visitor})::int`;
  const distinctEventVisitors = sql<number>`count(distinct ${siteEvents.visitor})::int`;

  const [viewSteps, eventSteps, quotes, messages, cartProducts, channels] = await Promise.all([
    db
      .select({
        visitors: distinctVisitors,
        productViewers: sql<number>`count(distinct ${pageViews.visitor}) filter (where ${pageViews.kind} = 'product')::int`,
        quoteViewers: sql<number>`count(distinct ${pageViews.visitor}) filter (where ${pageViews.kind} = 'quote')::int`,
      })
      .from(pageViews)
      .where(viewsSince),

    db
      .select({ name: siteEvents.name, visitors: distinctEventVisitors, total: count() })
      .from(siteEvents)
      .where(eventsSince)
      .groupBy(siteEvents.name),

    db.select({ total: count() }).from(orders).where(gte(orders.createdAt, since)),
    db.select({ total: count() }).from(contactMessages).where(gte(contactMessages.createdAt, since)),

    db
      .select({
        slug: siteEvents.detail,
        adds: count(),
        visitors: distinctEventVisitors,
        name: sql<string | null>`max(${products.name})`,
      })
      .from(siteEvents)
      .leftJoin(products, eq(products.slug, siteEvents.detail))
      .where(and(eventsSince, eq(siteEvents.name, "cart_add")))
      .groupBy(siteEvents.detail)
      .orderBy(desc(count()))
      .limit(15),

    db
      .select({ channel: siteEvents.detail, clicks: count(), visitors: distinctEventVisitors })
      .from(siteEvents)
      .where(and(eventsSince, eq(siteEvents.name, "contact_click")))
      .groupBy(siteEvents.detail)
      .orderBy(desc(count())),
  ]);

  const event = (name: string) => eventSteps.find((row) => row.name === name);

  return {
    days,
    steps: {
      visitors: viewSteps[0]?.visitors ?? 0,
      productViewers: viewSteps[0]?.productViewers ?? 0,
      cartAdders: event("cart_add")?.visitors ?? 0,
      quoteViewers: viewSteps[0]?.quoteViewers ?? 0,
      quotes: quotes[0]?.total ?? 0,
      contactClickers: event("contact_click")?.visitors ?? 0,
      messages: messages[0]?.total ?? 0,
    },
    cartProducts,
    channels,
  };
}

export type ActivityLogFilters = {
  entity?: string;
  action?: string;
  userId?: string;
  days?: number;
  page?: number;
};

export async function listActivityLogs(filters: ActivityLogFilters = {}) {
  const { entity, action, userId, days, page = 1 } = filters;
  const pageSize = 40;
  const conditions = [];
  if (entity) conditions.push(eq(activityLogs.entity, entity));
  if (action) conditions.push(eq(activityLogs.action, action));
  // «system» یعنی رویدادهای بی‌کاربر، مثل ورود ناموفق با ایمیل ناشناخته
  if (userId === "system") conditions.push(isNull(activityLogs.userId));
  else if (userId) conditions.push(eq(activityLogs.userId, userId));
  if (days) conditions.push(gte(activityLogs.createdAt, new Date(Date.now() - days * 24 * 60 * 60 * 1000)));
  const where = conditions.length ? and(...conditions) : undefined;

  const [totalRow] = await db.select({ total: count() }).from(activityLogs).where(where);

  const items = await db
    .select({
      id: activityLogs.id,
      action: activityLogs.action,
      entity: activityLogs.entity,
      entityId: activityLogs.entityId,
      summary: activityLogs.summary,
      ip: activityLogs.ip,
      createdAt: activityLogs.createdAt,
      userName: users.name,
    })
    .from(activityLogs)
    .leftJoin(users, eq(activityLogs.userId, users.id))
    .where(where)
    .orderBy(desc(activityLogs.createdAt))
    .limit(pageSize)
    .offset((page - 1) * pageSize);

  const total = totalRow?.total ?? 0;
  return { items, total, page, pageCount: Math.max(1, Math.ceil(total / pageSize)) };
}

/** کاربرهای پنل برای فیلتر «چه کسی» در لاگ فعالیت */
export async function getActivityUserOptions() {
  return db.select({ id: users.id, name: users.name }).from(users).orderBy(asc(users.name));
}

export { ORDER_CLOSED_STATUSES };
