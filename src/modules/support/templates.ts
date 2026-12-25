import "server-only";

import { and, asc, desc, eq, isNull, or } from "drizzle-orm";

import { db } from "@/db";
import { supportReplyTemplates, type TicketCategory } from "@/db/schema";

export type ReplyTemplate = {
  id: string;
  title: string;
  body: string;
  category: TicketCategory | null;
  position: number;
  isActive: boolean;
};

export async function listReplyTemplates({ activeOnly = true, category }: { activeOnly?: boolean; category?: TicketCategory } = {}): Promise<ReplyTemplate[]> {
  const rows = await db
    .select({
      id: supportReplyTemplates.id,
      title: supportReplyTemplates.title,
      body: supportReplyTemplates.body,
      category: supportReplyTemplates.category,
      position: supportReplyTemplates.position,
      isActive: supportReplyTemplates.isActive,
    })
    .from(supportReplyTemplates)
    .where(
      and(
        activeOnly ? eq(supportReplyTemplates.isActive, true) : undefined,
        category ? or(isNull(supportReplyTemplates.category), eq(supportReplyTemplates.category, category)) : undefined,
      ),
    )
    .orderBy(asc(supportReplyTemplates.position), desc(supportReplyTemplates.updatedAt), asc(supportReplyTemplates.title));

  return rows;
}
