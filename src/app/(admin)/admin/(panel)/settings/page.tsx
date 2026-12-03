import { SettingsForm } from "@/components/admin/settings-form";
import { AdminPageHeader } from "@/components/admin/ui";
import { getSettings } from "@/modules/admin/queries";
import { withDefinedSettings } from "@/modules/settings/definitions";
import { requirePageAccess } from "@/lib/auth";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  await requirePageAccess("settings");

  const rows = await getSettings();
  const settings = withDefinedSettings(
    rows
      /*
        نمک روزانهٔ آمار (`analytics:salt:*`) هم در همین جدول است ولی تنظیم نیست:
        مقدار مخفی‌ای است که درهم‌سازی بازدیدکننده به آن تکیه دارد. نمایشش در
        فرم آن را آشکار و قابل ویرایش می‌کرد.
      */
      .filter((s) => s.group !== "analytics")
      .map((s) => ({ key: s.key, group: s.group, label: s.label, value: s.value as string | boolean })),
    (d) => ({ key: d.key, group: d.group, label: d.label, value: d.value }),
  );

  return (
    <>
      <AdminPageHeader
        title="تنظیمات سایت"
        description="این مقادیر روی کل سایت اثر می‌گذارند. تغییرات بلافاصله اعمال می‌شوند."
      />
      <SettingsForm settings={settings} />
    </>
  );
}
