import { AdminPageHeader, DataTable, Panel, Td, Tr } from "@/components/admin/ui";
import { Pagination } from "@/components/ui/pagination";
import { buildQuery, formatDateTime, formatRelative, toFaDigits } from "@/lib/utils";
import { getActivityUserOptions, getSearchInsights, listActivityLogs } from "@/modules/admin/queries";
import Link from "next/link";
import { requirePageAccess } from "@/lib/auth";

type SearchParams = Promise<Record<string, string | string[] | undefined>>;
export const dynamic = "force-dynamic";
const first = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v);

const ACTION_LABEL: Record<string, string> = {
  create: "ایجاد", update: "ویرایش", delete: "حذف", status_change: "تغییر وضعیت",
  login: "ورود", login_failed: "ورود ناموفق", logout: "خروج", export: "خروجی", assign: "ارجاع",
  remind: "یادآور پیامکی",
};

const ENTITY_LABEL: Record<string, string> = {
  order: "سفارش",
  product: "محصول",
  category: "دسته",
  brand: "برند",
  customer: "مشتری",
  ticket: "تیکت",
  message: "پیام تماس",
  post: "مطلب",
  project: "پروژه",
  user: "کاربر",
  settings: "تنظیمات",
};
const ENTITIES = Object.keys(ENTITY_LABEL);
const ACTIONS = Object.keys(ACTION_LABEL);
const PERIODS = [1, 7, 30, 90] as const;
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

const selectClass =
  "h-10 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-sm outline-none focus:border-[var(--brand)]";

export default async function AdminLogsPage({ searchParams }: { searchParams: SearchParams }) {
  await requirePageAccess("logs");

  const params = await searchParams;
  // مقدار ناشناخته در نشانی دور ریخته می‌شود، نه اینکه به ستون uuid برسد و صفحه را بیاندازد
  const rawEntity = first(params.entity);
  const rawAction = first(params.action);
  const rawUser = first(params.user);
  const rawDays = Number(first(params.days));
  const filters = {
    entity: rawEntity && ENTITIES.includes(rawEntity) ? rawEntity : undefined,
    action: rawAction && ACTIONS.includes(rawAction) ? rawAction : undefined,
    user: rawUser === "system" || UUID.test(rawUser ?? "") ? rawUser : undefined,
    days: PERIODS.find((p) => p === rawDays),
  };
  const { entity } = filters;
  const page = Math.max(1, Number(first(params.page) ?? 1) || 1);
  const [{ items, total, pageCount }, search, people] = await Promise.all([
    listActivityLogs({ ...filters, userId: filters.user, page }),
    getSearchInsights(),
    getActivityUserOptions(),
  ]);
  const query = (overrides: Record<string, string | number | undefined>) =>
    buildQuery({ ...filters, ...overrides });

  return (
    <>
      <AdminPageHeader
        title="لاگ فعالیت‌ها"
        description={`${toFaDigits(total)} رویداد ثبت شده است. این فهرست فقط خواندنی است و قابل ویرایش نیست.`}
      />

      {/*
        جست‌وجوهای بازدیدکنندگان. ستون راست فقط می‌گوید مردم دنبال چه می‌گردند؛
        ستون چپ می‌گوید دنبال چه گشته‌اند و چیزی پیدا نکرده‌اند — و آن یکی
        فهرست کارِ بعدی است: یا کالا را نداریم، یا نامش با زبان مشتری نمی‌خواند.
      */}
      <div className="mb-8 grid gap-4 lg:grid-cols-2">
        <Panel
          title="پرجست‌وجوترین عبارت‌ها"
          action={
            <span className="text-micro text-[var(--fg-subtle)]">
              {toFaDigits(search.total)} جست‌وجو در {toFaDigits(search.days)} روز گذشته
            </span>
          }
          padded={false}
        >
          <DataTable head={["عبارت", "دفعات", "میانگین نتایج", "آخرین بار"]} empty={search.top.length === 0}>
            {search.top.map((row) => (
              <Tr key={row.term}>
                <Td className="font-medium">{row.term}</Td>
                <Td className="font-mono text-xs">{toFaDigits(row.hits)}</Td>
                <Td className="font-mono text-xs text-[var(--fg-muted)]">{toFaDigits(row.avgResults ?? 0)}</Td>
                <Td className="text-micro text-[var(--fg-subtle)]">{formatRelative(row.lastAt)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>

        <Panel
          title="جست‌وجوهای بی‌نتیجه"
          action={
            <span className="text-micro text-[var(--fg-subtle)]">هیچ کالایی پیدا نشد</span>
          }
          padded={false}
        >
          <DataTable head={["عبارت", "دفعات", "آخرین بار"]} empty={search.empty.length === 0}>
            {search.empty.map((row) => (
              <Tr key={row.term}>
                <Td className="font-medium text-[var(--danger-text)]">{row.term}</Td>
                <Td className="font-mono text-xs">{toFaDigits(row.hits)}</Td>
                <Td className="text-micro text-[var(--fg-subtle)]">{formatRelative(row.lastAt)}</Td>
              </Tr>
            ))}
          </DataTable>
        </Panel>
      </div>

      <div className="mb-3 flex flex-wrap gap-1.5">
        <Chip href={`/admin/logs${query({ entity: undefined })}`} active={!entity}>
          همه
        </Chip>
        {ENTITIES.map((item) => (
          <Chip key={item} href={`/admin/logs${query({ entity: item })}`} active={entity === item}>
            {ENTITY_LABEL[item]}
          </Chip>
        ))}
      </div>

      {/* چه کسی، چه کاری، کی — مثلاً «همهٔ حذف‌های هفتهٔ گذشته» یا «کارهای فلان کارشناس» */}
      <form action="/admin/logs" className="mb-4 flex flex-wrap gap-2">
        {entity && <input type="hidden" name="entity" value={entity} />}
        <select name="action" defaultValue={filters.action ?? ""} aria-label="نوع عملیات" className={selectClass}>
          <option value="">همه عملیات‌ها</option>
          {ACTIONS.map((key) => (
            <option key={key} value={key}>
              {ACTION_LABEL[key]}
            </option>
          ))}
        </select>
        <select name="user" defaultValue={filters.user ?? ""} aria-label="کاربر" className={selectClass}>
          <option value="">همه کاربران</option>
          <option value="system">سیستم (بی‌کاربر)</option>
          {people.map((person) => (
            <option key={person.id} value={person.id}>
              {person.name}
            </option>
          ))}
        </select>
        <select name="days" defaultValue={filters.days ?? ""} aria-label="بازهٔ زمانی" className={selectClass}>
          <option value="">همه زمان‌ها</option>
          {PERIODS.map((d) => (
            <option key={d} value={d}>
              {d === 1 ? "۲۴ ساعت اخیر" : `${toFaDigits(d)} روز اخیر`}
            </option>
          ))}
        </select>
        <button
          type="submit"
          className="h-10 shrink-0 rounded-md bg-[var(--brand)] px-5 text-sm font-medium text-[var(--fg-on-brand)] transition-colors hover:bg-[var(--brand-hover)]"
        >
          اعمال
        </button>
      </form>

      <Panel padded={false}>
        <DataTable head={["عملیات", "شرح", "کاربر", "IP", "زمان"]} empty={items.length === 0}>
          {items.map((log) => (
            <Tr key={log.id}>
              <Td>
                <span className="rounded-full bg-[var(--bg-elev-3)] px-2.5 py-1 text-micro text-[var(--fg-secondary)]">
                  {ACTION_LABEL[log.action] ?? log.action}
                </span>
                <span className="mt-1 block text-label text-[var(--fg-subtle)]">{ENTITY_LABEL[log.entity] ?? log.entity}</span>
              </Td>
              <Td className="text-meta">{log.summary}</Td>
              <Td className="text-xs">{log.userName ?? "سیستم"}</Td>
              <Td className="font-mono text-micro text-[var(--fg-subtle)]" dir="ltr">{log.ip ?? "—"}</Td>
              <Td className="whitespace-nowrap">
                <span className="block text-micro text-[var(--fg-secondary)]">{formatRelative(log.createdAt)}</span>
                <span className="mt-0.5 block text-micro text-[var(--fg-subtle)]">{formatDateTime(log.createdAt)}</span>
              </Td>
            </Tr>
          ))}
        </DataTable>
      </Panel>

      <Pagination page={page} pageCount={pageCount} buildHref={(n) => `/admin/logs${query({ page: n === 1 ? undefined : n })}`} />
    </>
  );
}

function Chip({ href, active, children }: { href: string; active: boolean; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      className={
        "rounded-full border px-3 py-1.5 font-mono text-micro transition-all " +
        (active
          ? "border-[var(--brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
          : "border-[var(--border-subtle)] text-[var(--fg-muted)] hover:border-[var(--border-brand)] hover:text-[var(--brand)]")
      }
    >
      {children}
    </Link>
  );
}
