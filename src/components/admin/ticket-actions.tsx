"use client";

import { useTransition } from "react";

import { useToast } from "@/components/ui/toast";
import type { TicketStatus } from "@/db/schema";
import { setTicketStatus } from "@/modules/support/actions";
import { STAFF_TICKET_STATUS } from "@/modules/support/copy";

export function TicketStatusPicker({ ticketId, status, disabled }: { ticketId: string; status: TicketStatus; disabled?: boolean }) {
  const { toast } = useToast();
  const [pending, startTransition] = useTransition();

  return (
    <select
      key={status}
      defaultValue={status}
      disabled={pending || disabled}
      aria-label="وضعیت تیکت"
      onChange={(event) => {
        const next = event.target.value as TicketStatus;
        startTransition(async () => {
          const result = await setTicketStatus(ticketId, next);
          toast({
            title: result.status === "success" ? "به‌روزرسانی شد" : "خطا",
            description: result.message,
            tone: result.status === "success" ? "success" : "error",
          });
        });
      }}
      className="h-9 shrink-0 cursor-pointer rounded-md border border-[var(--border-subtle)] bg-[var(--bg-inset)] px-3 text-xs outline-none focus:border-[var(--brand)] disabled:opacity-50"
    >
      {(Object.keys(STAFF_TICKET_STATUS) as TicketStatus[]).map((key) => (
        <option key={key} value={key}>
          {STAFF_TICKET_STATUS[key].label}
        </option>
      ))}
    </select>
  );
}
