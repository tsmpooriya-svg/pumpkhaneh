"use client";

import * as React from "react";

import { useToast } from "@/components/ui/toast";
import { cn } from "@/lib/utils";

/**
 * فرم خبرنامه — ورودی و دکمه در یک قاب، و دکمه‌ای که پس از ثبت «پاسخ می‌دهد»
 * (الگوی «Newsletter Signup Section» در 21st.dev).
 */
export function NewsletterForm() {
  const { toast } = useToast();
  const [email, setEmail] = React.useState("");
  const [state, setState] = React.useState<"idle" | "pending" | "done">("idle");

  async function onSubmit(event: React.FormEvent) {
    event.preventDefault();
    setState("pending");
    try {
      const res = await fetch("/api/subscribe", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = (await res.json()) as { ok: boolean; message: string };
      if (data.ok) {
        setEmail("");
        setState("done");
        window.setTimeout(() => setState("idle"), 4000);
      } else {
        setState("idle");
        toast({ title: "ثبت نشد", description: data.message, tone: "error" });
      }
    } catch {
      setState("idle");
      toast({ title: "خطای شبکه", description: "ارتباط با سایت قطع شد. لطفاً دوباره امتحان کنید.", tone: "error" });
    }
  }

  return (
    <form onSubmit={onSubmit} className="w-full">
      <label htmlFor="newsletter-email" className="mb-2 text-micro text-[var(--fg-muted)] max-sm:sr-only sm:block">
        نشانی ایمیل
      </label>
      <div className="flex gap-2 rounded-lg border border-[var(--border-default)] bg-[var(--bg-inset)] p-1.5 transition-[border-color,box-shadow] duration-200 focus-within:border-[var(--brand)] focus-within:shadow-[0_0_0_3px_var(--brand-soft)]">
        <input
          id="newsletter-email"
          type="email"
          required
          dir="ltr"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          placeholder="you@company.com"
          autoComplete="email"
          className="h-11 min-w-0 flex-1 bg-transparent px-3 text-sm outline-none placeholder:text-[var(--fg-subtle)]"
        />
        <button
          type="submit"
          disabled={state === "pending"}
          className={cn(
            "press flex h-11 shrink-0 items-center gap-2 rounded-md px-5 text-sm font-medium transition-colors duration-300 disabled:opacity-60",
            state === "done"
              ? "bg-[var(--ok)] text-[var(--fg-inverse)]"
              : "bg-[var(--brand)] text-[var(--fg-on-brand)] hover:bg-[var(--brand-hover)]",
          )}
        >
          {state === "done" && (
            <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
              <path d="m3 8.5 3.2 3L13 4.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
          <span aria-live="polite">{state === "pending" ? "در حال ثبت…" : state === "done" ? "ثبت شد" : "عضویت"}</span>
        </button>
      </div>
      <p className="mt-2 text-micro text-[var(--fg-subtle)] max-sm:hidden">ماهی یه ایمیل. هر وقت خواستید لغوش کنید.</p>
    </form>
  );
}
