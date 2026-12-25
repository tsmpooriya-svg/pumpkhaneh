import Link from "next/link";

import { ReplyTemplateManager } from "@/components/admin/reply-template-manager";
import { AdminPageHeader } from "@/components/admin/ui";
import { requirePageAccess } from "@/lib/auth";
import { listReplyTemplates } from "@/modules/support/templates";

export const dynamic = "force-dynamic";

export default async function AdminTicketTemplatesPage() {
  await requirePageAccess("messages");
  const templates = await listReplyTemplates({ activeOnly: false });

  return (
    <>
      <AdminPageHeader
        title="قالب‌های پاسخ پشتیبانی"
        description="پاسخ‌های پرتکرار را یک‌بار بسازید و در گفت‌وگوها با درج خودکار نام مشتری استفاده کنید."
        breadcrumb={[{ label: "تیکت‌ها", href: "/admin/tickets" }]}
        actions={
          <Link href="/admin/tickets" className="inline-flex h-10 items-center rounded-md border border-[var(--border-subtle)] px-3.5 text-meta font-medium text-[var(--fg-secondary)] hover:border-[var(--border-brand)] hover:text-[var(--brand)]">
            بازگشت به تیکت‌ها
          </Link>
        }
      />
      <ReplyTemplateManager templates={templates} />
    </>
  );
}
