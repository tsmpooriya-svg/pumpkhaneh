"use server";

import { eq } from "drizzle-orm";
import { revalidatePath } from "next/cache";
import { z } from "zod";

import { db } from "@/db";
import { supportReplyTemplates, ticketCategoryEnum } from "@/db/schema";
import { logActivity } from "@/lib/activity";
import { AuthError, requireWritePermission } from "@/lib/auth";
import { toFieldErrors, type FieldErrors } from "@/lib/validation";

export type TemplateActionState = {
  status: "idle" | "success" | "error";
  message?: string;
  errors?: FieldErrors;
};

const templateSchema = z.object({
  title: z.string().trim().min(2, "عنوان قالب رو بنویسید.").max(140, "عنوان قالب خیلی طولانیه."),
  body: z.string().trim().min(5, "متن قالب خیلی کوتاهه.").max(4000, "متن قالب خیلی طولانیه."),
  category: z.enum(ticketCategoryEnum.enumValues).optional(),
  position: z.coerce.number().int().min(0).max(9999).default(0),
  isActive: z.boolean().default(true),
});

async function guard(fn: () => Promise<TemplateActionState>): Promise<TemplateActionState> {
  try {
    return await fn();
  } catch (error) {
    if (error instanceof AuthError) return { status: "error", message: error.message };
    console.error("[support templates]", error);
    return { status: "error", message: "ذخیره‌سازی قالب ناموفق بود." };
  }
}

export async function saveReplyTemplate(_prev: TemplateActionState, formData: FormData): Promise<TemplateActionState> {
  return guard(async () => {
    const user = await requireWritePermission("messages");
    const id = String(formData.get("id") ?? "").trim();
    const category = String(formData.get("category") ?? "").trim();
    const parsed = templateSchema.safeParse({
      title: formData.get("title") ?? "",
      body: formData.get("body") ?? "",
      category: category || undefined,
      position: formData.get("position") || 0,
      isActive: formData.get("isActive") === "on" || formData.get("isActive") === "1",
    });
    if (!parsed.success) return { status: "error", errors: toFieldErrors(parsed.error) };

    const values = {
      title: parsed.data.title,
      body: parsed.data.body,
      category: parsed.data.category ?? null,
      position: parsed.data.position,
      isActive: parsed.data.isActive,
      updatedAt: new Date(),
    };
    if (id) {
      const [updated] = await db.update(supportReplyTemplates).set(values).where(eq(supportReplyTemplates.id, id)).returning({ id: supportReplyTemplates.id });
      if (!updated) return { status: "error", message: "این قالب پیدا نشد." };
      await logActivity({ userId: user.id, action: "update", entity: "support_reply_template", entityId: id, summary: `ویرایش قالب پاسخ «${parsed.data.title}»` });
    } else {
      const [created] = await db.insert(supportReplyTemplates).values({ ...values, createdBy: user.id }).returning({ id: supportReplyTemplates.id });
      await logActivity({ userId: user.id, action: "create", entity: "support_reply_template", entityId: created!.id, summary: `ساخت قالب پاسخ «${parsed.data.title}»` });
    }
    revalidatePath("/admin/tickets");
    revalidatePath("/admin/tickets/templates");
    return { status: "success", message: "قالب ذخیره شد." };
  });
}

export async function deleteReplyTemplate(formData: FormData): Promise<TemplateActionState> {
  return guard(async () => {
    const user = await requireWritePermission("messages");
    const id = String(formData.get("id") ?? "").trim();
    if (!id) return { status: "error", message: "قالب نامعتبر است." };
    const [deleted] = await db.delete(supportReplyTemplates).where(eq(supportReplyTemplates.id, id)).returning({ id: supportReplyTemplates.id, title: supportReplyTemplates.title });
    if (!deleted) return { status: "error", message: "این قالب پیدا نشد." };
    await logActivity({ userId: user.id, action: "delete", entity: "support_reply_template", entityId: id, summary: `حذف قالب پاسخ «${deleted.title}»` });
    revalidatePath("/admin/tickets");
    revalidatePath("/admin/tickets/templates");
    return { status: "success", message: "قالب حذف شد." };
  });
}
