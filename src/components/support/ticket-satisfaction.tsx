"use client";

import * as React from "react";
import { useActionState } from "react";

import { cn } from "@/lib/utils";
import { rateTicket, type TicketFormState } from "@/modules/support/actions";

const idle: TicketFormState = { status: "idle" };

type TicketSatisfactionProps = {
  number: string;
  rating: number | null;
};

/** فرم کوتاهِ رضایت‌سنجی که فقط بعد از بسته شدن تیکت نمایش داده می‌شود. */
export function TicketSatisfaction({ number, rating }: TicketSatisfactionProps) {
  const [selected, setSelected] = React.useState(rating ?? 0);
  const [state, action, pending] = useActionState(rateTicket, idle);
  const submitted = rating !== null || state.status === "success";
  const canSubmit = selected > 0 && !pending && !submitted;

  return (
    <section
      className="mb-5 overflow-hidden rounded-2xl border border-[color-mix(in_oklab,var(--border-brand)_55%,var(--border-subtle))] bg-[color-mix(in_oklab,var(--brand-soft)_42%,transparent)] px-4 py-4 text-center sm:px-5"
      aria-labelledby="ticket-satisfaction-title"
    >
      <p id="ticket-satisfaction-title" className="font-display text-sm font-bold text-[var(--fg-primary)]">
        از پاسخ پشتیبانی راضی بودید؟
      </p>
      <p className="mt-1 text-micro text-[var(--fg-subtle)]">نظر شما به بهتر شدن پشتیبانی پمپ‌خانه کمک می‌کنه.</p>

      <form action={action} className="mt-3 flex flex-col items-center gap-3" aria-busy={pending}>
        <input type="hidden" name="number" value={number} />
        <input type="hidden" name="rating" value={selected || ""} />
        <fieldset aria-disabled={pending || submitted} className="flex items-center gap-1" dir="ltr">
          <legend className="sr-only">امتیاز رضایت از یک تا پنج ستاره</legend>
          {[1, 2, 3, 4, 5].map((star) => {
            const active = star <= selected;
            return (
              <button
                key={star}
                type="button"
                onClick={(event) => {
                  if (pending || submitted) {
                    event.preventDefault();
                    return;
                  }
                  setSelected(star);
                }}
                aria-label={`${star} ستاره`}
                aria-pressed={star === selected}
                className={cn(
                  "grid size-10 place-items-center rounded-xl border text-2xl leading-none transition-[color,background-color,border-color,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand)]",
                  active
                    ? "border-[var(--border-brand)] bg-[var(--brand-soft)] text-[var(--brand)]"
                    : "border-transparent text-[var(--fg-subtle)] hover:border-[var(--border-subtle)] hover:bg-[var(--bg-elev-2)] hover:text-[var(--brand)]",
                  (pending || submitted) && "cursor-default opacity-90 hover:translate-y-0 hover:border-transparent hover:bg-transparent",
                )}
              >
                <span aria-hidden>★</span>
              </button>
            );
          })}
        </fieldset>
        <div className="w-full max-w-[34rem] text-start">
          <label htmlFor="ticket-satisfaction-comment" className="mb-1.5 block text-micro font-medium text-[var(--fg-secondary)]">
            نظر شما <span className="font-normal text-[var(--fg-subtle)]">(اختیاری)</span>
          </label>
          <textarea
            id="ticket-satisfaction-comment"
            name="comment"
            rows={2}
            maxLength={800}
            readOnly={submitted}
            placeholder="اگر پیشنهادی دارید یا نکته‌ای می‌خواهید بگویید، اینجا بنویسید…"
            className="min-h-20 w-full resize-y rounded-xl border border-[var(--border-subtle)] bg-[color-mix(in_oklab,var(--bg-inset)_72%,transparent)] px-3.5 py-2.5 text-sm leading-7 text-[var(--fg-primary)] outline-none transition-[border-color,box-shadow,background-color] placeholder:text-[var(--fg-subtle)] focus:border-[var(--border-brand)] focus:bg-[var(--bg-inset)] focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] read-only:cursor-default read-only:opacity-80"
          />
        </div>
        <button
          type="submit"
          aria-disabled={!canSubmit}
          onClick={(event) => {
            if (!canSubmit) event.preventDefault();
          }}
          className={cn(
            "inline-flex min-h-10 items-center justify-center rounded-xl border px-5 text-sm font-semibold transition-[background-color,border-color,color,box-shadow,transform] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]",
            canSubmit
              ? "border-[var(--brand)] bg-[var(--brand)] text-[var(--fg-on-brand)] shadow-[var(--shadow-brand)] hover:-translate-y-0.5 hover:bg-[var(--brand-hover)]"
              : "cursor-default border-[var(--border-subtle)] bg-[var(--bg-elev-2)] text-[var(--fg-subtle)]",
          )}
        >
          {pending ? "در حال ثبت…" : submitted ? "امتیاز ثبت شد" : "ثبت امتیاز"}
        </button>
        <p className="min-h-5 text-micro text-[var(--fg-subtle)]" role="status" aria-live="polite">
          {submitted ? "امتیاز شما ثبت شد؛ ممنون از بازخوردتان." : state.message ?? (selected ? "حالا روی «ثبت امتیاز» بزنید." : "برای شروع، یکی از ستاره‌ها را انتخاب کنید.")}
        </p>
      </form>
    </section>
  );
}
