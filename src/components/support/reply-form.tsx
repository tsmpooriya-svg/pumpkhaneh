"use client";

import * as React from "react";
import { useActionState } from "react";

import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/field";
import { toFaDigits } from "@/lib/utils";
import { replyAsCustomer, replyAsStaff, type TicketFormState } from "@/modules/support/actions";
import { TICKET_BODY_MAX } from "@/modules/support/copy";

type Drafted = TicketFormState & { draft: string; version: number };
const idle: Drafted = { status: "idle", draft: "", version: 0 };

/** جعبهٔ جواب زیر گفت‌وگو؛ برای مشتری با شمارهٔ تیکت، برای کارشناس با شناسه */
export function ReplyForm(
  props: { side: "customer"; number: string; closed: boolean } | { side: "staff"; ticketId: string; readOnly?: boolean },
) {
  const [length, setLength] = React.useState(0);
  /*
   * React بعد از هر ارسال، فرم را خالی می‌کند؛ اگر خطا بود متن را برمی‌گردانیم
   * و با key تازه در جعبه می‌نشانیم تا نوشتهٔ کاربر از دست نرود.
   */
  const [state, action, pending] = useActionState(
    async (prev: Drafted, formData: FormData): Promise<Drafted> => {
      const send = props.side === "customer" ? replyAsCustomer : replyAsStaff;
      const result = await send(prev, formData);
      const draft = result.status === "success" ? "" : String(formData.get("body") ?? "");
      setLength(draft.length);
      return { ...result, draft, version: prev.version + 1 };
    },
    idle,
  );

  const error = state.errors?.body ?? (state.status === "error" ? state.message : undefined);

  return (
    <form action={action} className="space-y-3" noValidate>
      {props.side === "customer" ? (
        <input type="hidden" name="number" value={props.number} />
      ) : (
        <input type="hidden" name="ticketId" value={props.ticketId} />
      )}
      <label htmlFor="reply-body" className="sr-only">متن جواب</label>
      <Textarea
        key={state.version}
        defaultValue={state.draft}
        id="reply-body"
        name="body"
        rows={4}
        maxLength={TICKET_BODY_MAX}
        placeholder={
          props.side === "staff"
            ? "جواب به مشتری…"
            : props.closed
              ? "اگه هنوز مشکل دارید بنویسید؛ تیکت دوباره باز می‌شه."
              : "پیامتون رو بنویسید…"
        }
        onChange={(ev) => setLength(ev.currentTarget.value.length)}
        onKeyDown={(ev) => {
          if (ev.key === "Enter" && (ev.ctrlKey || ev.metaKey)) ev.currentTarget.form?.requestSubmit();
        }}
        invalid={Boolean(state.errors?.body)}
        disabled={props.side === "staff" && props.readOnly}
      />
      {error && <p className="text-meta text-[var(--danger-text)]" role="alert">{error}</p>}
      {state.status === "success" && state.message && (
        <p className="text-meta text-[var(--ok-text)]" role="status">{state.message}</p>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <span className="num text-micro text-[var(--fg-subtle)]">
          {toFaDigits(length)} / {toFaDigits(TICKET_BODY_MAX)} · ارسال سریع: <bdi dir="ltr">Ctrl+Enter</bdi>
        </span>
        <div className="flex flex-wrap gap-2">
          {props.side === "staff" && (
            <Button type="submit" name="close" value="1" variant="outline" disabled={pending || props.readOnly}>
              ارسال و بستن
            </Button>
          )}
          <Button type="submit" loading={pending} disabled={props.side === "staff" && props.readOnly}>
            ارسال جواب
          </Button>
        </div>
      </div>
    </form>
  );
}
