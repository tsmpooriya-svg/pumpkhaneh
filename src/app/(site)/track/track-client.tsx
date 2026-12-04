"use client";

import Link from "next/link";
import * as React from "react";
import { useActionState } from "react";
import { useFormStatus } from "react-dom";

import { DrawOnView } from "@/components/motion/draw-on-view";
import { ProductPhoto } from "@/components/site/product-photo";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Field, Input } from "@/components/ui/field";
import { PartArt } from "@/components/ui/part-art";
import { cn, formatDate, formatDateShort, formatPrice, toFaDigits } from "@/lib/utils";
import { startPayment, trackOrder, type TrackState } from "@/modules/orders/tracking-actions";
import type { TrackStage, TrackedOrder } from "@/modules/orders/tracking-types";

const initialState: TrackState = { status: "idle" };

/**
 * پیگیری سفارش — الهام از «Order Tracking» در 21st.dev: کارت پرونده با
 * خط زمانی مرحله‌ای که مرحلهٔ جاری در آن می‌تپد. با توکن‌های مسی و
 * کامپوننت‌های خود سایت ساخته شده، بدون کتابخانهٔ انیمیشن.
 */
export function TrackClient({
  initialNumber,
  phone,
  phoneRaw,
}: {
  initialNumber: string;
  phone: string;
  phoneRaw: string;
}) {
  const [state, formAction, pending] = useActionState(trackOrder, initialState);
  const resultRef = React.useRef<HTMLDivElement>(null);

  // روی موبایل نتیجه زیر فرم است؛ پس از یافتن، به آن برسیم
  React.useEffect(() => {
    if (state.status !== "found") return;
    if (window.matchMedia("(max-width: 1023px)").matches) {
      resultRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
    resultRef.current?.focus({ preventScroll: true });
  }, [state]);

  const numberValue = state.values?.number ?? initialNumber;
  const phoneValue = state.values?.phone ?? "";

  return (
    <div className="grid gap-8 lg:grid-cols-[minmax(0,22rem)_minmax(0,1fr)] lg:items-start">
      {/* ------------------------------- فرم ------------------------------- */}
      <div className="lg:sticky lg:top-28">
        <form
          action={formAction}
          className="cross-tl relative overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elev-1)] p-6 shadow-[var(--shadow-md)]"
          noValidate
        >
          <p className="eyebrow mb-2">پرونده</p>
          <h2 className="font-display text-xl font-bold">پروندهٔ من کجاست؟</h2>
          <p className="mt-2 text-meta leading-7 text-[var(--fg-muted)]">
            شمارهٔ پرونده یه چیزی شبیه <span className="num font-mono" dir="ltr">ARQ-1404-0042</span> هست.
          </p>

          <div className="mt-6 space-y-4">
            <Field label="شمارهٔ پرونده" htmlFor="track-number" required>
              <Input
                id="track-number"
                name="number"
                dir="ltr"
                autoComplete="off"
                autoCapitalize="characters"
                spellCheck={false}
                placeholder="ARQ-1404-0042"
                defaultValue={numberValue}
                key={`n-${numberValue}`}
                className="font-mono tracking-wider"
                required
              />
            </Field>
            <Field label="شمارهٔ تماس" htmlFor="track-phone" hint="همون شماره‌ای که موقع ثبت درخواست زدید." required>
              <Input
                id="track-phone"
                name="phone"
                type="tel"
                inputMode="tel"
                dir="ltr"
                autoComplete="tel"
                placeholder="09xxxxxxxxx"
                defaultValue={phoneValue}
                key={`p-${phoneValue}`}
                required
              />
            </Field>
          </div>

          {state.status === "error" && state.message && (
            <p
              role="alert"
              className="mt-5 rounded-lg border border-[color-mix(in_oklab,var(--danger)_35%,transparent)] bg-[var(--danger-chip)] p-3.5 text-meta leading-7 text-[var(--danger-text)]"
            >
              {state.message}
            </p>
          )}

          <Button type="submit" size="lg" className="mt-6 w-full" loading={pending} disabled={pending}>
            {pending ? "در حال جست‌وجو…" : "نمایش وضعیت"}
          </Button>
        </form>

        <p className="mt-4 px-1 text-meta leading-7 text-[var(--fg-subtle)]">
          شمارهٔ پرونده رو گم کردید؟ با{" "}
          <a href={`tel:${phoneRaw}`} className="num font-medium text-[var(--brand-text)] hover:underline">
            {phone}
          </a>{" "}
          تماس بگیرید.
        </p>
        <Link
          href="/account/login?next=/account"
          className="mt-3 flex items-center justify-between gap-3 rounded-lg border border-[var(--border-subtle)] px-4 py-3 text-meta transition-colors hover:border-[var(--border-brand)]"
        >
          <span>
            <span className="font-semibold">ورود به حساب کاربری</span>
            <span className="mt-0.5 block text-micro text-[var(--fg-subtle)]">همهٔ سفارش‌ها با یه کد پیامکی، بدون شمارهٔ پرونده</span>
          </span>
          <span aria-hidden className="text-[var(--brand-text)]">←</span>
        </Link>
      </div>

      {/* ------------------------------ نتیجه ------------------------------ */}
      <div ref={resultRef} tabIndex={-1} className="scroll-mt-28 rounded-xl outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)]" aria-live="polite">
        {state.status === "found" && state.order ? (
          <OrderResult
            key={state.order.number + state.order.statusLabel}
            order={state.order}
            number={state.values?.number ?? ""}
            phone={state.values?.phone ?? ""}
          />
        ) : (
          <EmptyState pending={pending} />
        )}
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

function EmptyState({ pending }: { pending: boolean }) {
  return (
    <div className="blueprint relative grid min-h-[22rem] place-items-center overflow-hidden rounded-xl border border-dashed border-[var(--border-default)] bg-[var(--bg-elev-1)] p-8 text-center">
      <div className="relative">
        <DrawOnView className={cn("mx-auto size-28 text-[var(--brand)] opacity-70", pending && "anim-spin")}>
          <PartArt art="impeller" className="size-full" strokeWidth={1.2} />
        </DrawOnView>
        <p className="mt-6 font-display text-lg font-bold">
          {pending ? "داریم پرونده رو پیدا می‌کنیم…" : "وضعیت پرونده اینجا نشون داده می‌شه"}
        </p>
        <p className="mx-auto mt-2 max-w-sm text-meta leading-7 text-[var(--fg-muted)]">
          از ثبت درخواست تا تحویل: هر مرحله با تاریخش، اقلام پرونده و پیش‌فاکتور.
        </p>
      </div>
    </div>
  );
}

/* -------------------------------------------------------------------------- */

export function OrderResult({ order, number, phone }: { order: TrackedOrder; number: string; phone: string }) {
  return (
    <article className="anim-pop overflow-hidden rounded-xl border border-[var(--border-default)] bg-[var(--bg-elev-1)] shadow-[var(--shadow-md)]">
      {/* سربرگ پرونده */}
      <header className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border-hairline)] p-6">
        <div>
          <p className="text-meta text-[var(--fg-subtle)]">{order.typeLabel}</p>
          <h2 className="mt-1 font-mono text-xl font-bold tracking-wider" dir="ltr">
            {order.number}
          </h2>
          <p className="mt-1.5 text-meta text-[var(--fg-muted)]">ثبت در {formatDate(order.createdAt)}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Badge tone={order.statusTone} dot>
            {order.statusLabel}
          </Badge>
          {(order.paid || order.canPay) && (
            <Badge tone={order.paymentTone} size="sm">
              {order.paymentLabel}
            </Badge>
          )}
        </div>
      </header>

      {order.closed ? (
        <div className="border-b border-[var(--border-hairline)] bg-[var(--bg-elev-2)] p-6">
          <p className="font-semibold">این پرونده بسته شده: {order.statusLabel}</p>
          <p className="mt-1.5 text-meta leading-7 text-[var(--fg-muted)]">
            اگه فکر می‌کنید اشتباهی پیش اومده یا هنوز به این کالا نیاز دارید، با ما تماس بگیرید تا پرونده دوباره باز بشه.
          </p>
        </div>
      ) : (
        <Timeline stages={order.stages} />
      )}

      {/* اقلام */}
      <section aria-labelledby="track-items" className="p-6">
        <h3 id="track-items" className="text-sm font-semibold text-[var(--fg-secondary)]">
          اقلام پرونده ({toFaDigits(order.items.length)})
        </h3>
        <ul className="mt-4 divide-y divide-[var(--border-hairline)]">
          {order.items.map((item, index) => (
            <li key={`${item.sku ?? item.name}-${index}`} className="flex items-center gap-4 py-3.5">
              <span className="relative size-14 shrink-0 overflow-hidden rounded-lg border border-[var(--border-subtle)] bg-[var(--bg-elev-2)]">
                {item.imageUrl ? (
                  <ProductPhoto src={item.imageUrl} alt="" sizes="56px" pad="10%" />
                ) : (
                  <PartArt art="impeller" className="absolute inset-2 text-[var(--fg-subtle)]" strokeWidth={1.5} />
                )}
              </span>
              <span className="min-w-0 flex-1">
                {item.slug ? (
                  <Link href={`/products/${item.slug}`} className="line-clamp-2 text-sm font-medium hover:text-[var(--brand-text)]">
                    {item.name}
                  </Link>
                ) : (
                  <span className="line-clamp-2 text-sm font-medium">{item.name}</span>
                )}
                {item.sku && (
                  // کد فنی: تک‌فاصله و جدا شده با جهت چپ‌به‌راست، مثل بقیهٔ کاتالوگ
                  <bdi dir="ltr" className="mt-0.5 block text-right font-mono text-micro text-[var(--fg-subtle)]">
                    {item.sku}
                  </bdi>
                )}
                <span className="mt-1 block text-micro text-[var(--fg-subtle)]">
                  <span className="num">{toFaDigits(item.quantity)}</span> {item.unit}
                  {item.unitPrice != null && <> · هر {item.unit} {formatPrice(item.unitPrice)}</>}
                </span>
              </span>
              <span className="num shrink-0 text-sm font-semibold">
                {item.lineTotal != null ? formatPrice(item.lineTotal) : <span className="text-[var(--fg-subtle)]">استعلامی</span>}
              </span>
            </li>
          ))}
        </ul>
      </section>

      <PaymentPanel order={order} number={number} phone={phone} />
    </article>
  );
}

/* -------------------------------------------------------------------------- */

/**
 * خط زمانی مراحل.
 *
 * روی دسکتاپ افقی، روی موبایل عمودی. نوار پیشرفت پس از نخستین رنگ‌آمیزی از
 * صفر تا مرحلهٔ جاری پر می‌شود؛ با `prefers-reduced-motion` بی‌درنگ.
 */
function Timeline({ stages }: { stages: TrackStage[] }) {
  const [drawn, setDrawn] = React.useState(false);
  React.useEffect(() => {
    const id = requestAnimationFrame(() => setDrawn(true));
    return () => cancelAnimationFrame(id);
  }, []);

  const reached = stages.reduce((last, stage, index) => (stage.state !== "upcoming" ? index : last), 0);
  const progress = stages.length > 1 ? reached / (stages.length - 1) : 1;

  return (
    <section aria-label="مراحل پرونده" className="border-b border-[var(--border-hairline)] p-6">
      <ol className="relative grid gap-0 sm:grid-cols-6 sm:gap-2">
        {/* ریل — افقی (sm+) */}
        <span
          aria-hidden
          className="absolute inset-x-[calc(100%/12)] top-[1.125rem] hidden h-0.5 rounded-full bg-[var(--border-subtle)] sm:block"
        >
          <span
            className="absolute inset-y-0 start-0 w-full origin-[right] rounded-full bg-[var(--brand)] transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)]"
            style={{ transform: `scaleX(${drawn ? progress : 0})` }}
          />
        </span>

        {stages.map((stage, index) => (
          <li
            key={stage.key}
            aria-current={stage.state === "current" ? "step" : undefined}
            className="relative flex gap-4 pb-6 last:pb-0 sm:flex-col sm:items-center sm:gap-3 sm:pb-0 sm:text-center"
          >
            {/* ریل — عمودی (موبایل) */}
            {index < stages.length - 1 && (
              <span aria-hidden className="absolute start-[1.0625rem] top-9 bottom-0 w-0.5 bg-[var(--border-subtle)] sm:hidden">
                <span
                  className="absolute inset-x-0 top-0 h-full origin-top bg-[var(--brand)] transition-transform duration-500 [transition-timing-function:var(--ease-out-expo)]"
                  style={{
                    transform: `scaleY(${drawn && stages[index + 1]!.state !== "upcoming" ? 1 : 0})`,
                    transitionDelay: `${index * 120}ms`,
                  }}
                />
              </span>
            )}

            <StageDot state={stage.state} delay={index * 120} drawn={drawn} />

            <div className="min-w-0 pt-1.5 sm:pt-0">
              <p
                className={cn(
                  "text-sm font-semibold",
                  stage.state === "upcoming" ? "text-[var(--fg-subtle)]" : "text-[var(--fg-primary)]",
                  stage.state === "current" && "text-[var(--brand-text)]",
                )}
              >
                {stage.label}
                {/* نقطه‌ها aria-hidden اند؛ وضعیت هر مرحله باید برای صفحه‌خوان هم گفته شود */}
                <span className="sr-only">
                  {stage.state === "done" ? " — انجام شده" : stage.state === "current" ? " — مرحلهٔ فعلی" : " — هنوز نرسیده"}
                </span>
              </p>
              {stage.at && stage.state !== "upcoming" && (
                <p className="num mt-0.5 text-micro text-[var(--fg-subtle)]">{formatDateShort(stage.at)}</p>
              )}
              {stage.state === "current" && (
                <p className="mt-1 text-micro leading-6 text-[var(--fg-muted)] sm:hidden">{stage.description}</p>
              )}
            </div>
          </li>
        ))}
      </ol>

      {/* توضیح مرحلهٔ جاری — دسکتاپ، زیر ریل */}
      {stages.some((s) => s.state === "current") && (
        <p className="mt-6 hidden rounded-lg bg-[var(--brand-soft)] px-4 py-3 text-meta text-[var(--fg-secondary)] sm:block">
          <span className="font-semibold text-[var(--brand-text)]">الان: </span>
          {stages.find((s) => s.state === "current")!.description}
        </p>
      )}
    </section>
  );
}

function StageDot({ state, delay, drawn }: { state: TrackStage["state"]; delay: number; drawn: boolean }) {
  return (
    <span
      aria-hidden
      className={cn(
        "relative z-[1] grid size-9 shrink-0 place-items-center rounded-full border-2 transition-[background-color,border-color,transform] duration-500",
        state === "upcoming" && "border-[var(--border-default)] bg-[var(--bg-elev-1)]",
        state === "done" && "border-[var(--brand)] bg-[var(--brand)] text-[var(--fg-on-brand)]",
        state === "current" &&
          // سه تپش و بس — قاعدهٔ طراحی پروژه: حرکت تزئینیِ بی‌پایان ممنوع
          "border-[var(--brand)] bg-[var(--bg-elev-1)] text-[var(--brand)] [animation:aria-pulse-ring_2s_var(--ease-out-expo)_3]",
        drawn ? "scale-100" : "scale-75",
      )}
      style={{ transitionDelay: `${delay}ms` }}
    >
      {state === "done" && (
        <svg viewBox="0 0 16 16" className="size-4" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
          <path d="M3.5 8.5 6.5 11.5 12.5 4.5" />
        </svg>
      )}
      {state === "current" && <span className="size-2.5 rounded-full bg-[var(--brand)]" />}
    </span>
  );
}

/* -------------------------------------------------------------------------- */

function PaymentPanel({ order, number, phone }: { order: TrackedOrder; number: string; phone: string }) {
  const totals = order.totals;

  return (
    <section aria-label="پیش‌فاکتور و پرداخت" className="border-t border-[var(--border-hairline)] bg-[var(--bg-elev-2)] p-6">
      {totals ? (
        <dl className="space-y-2 text-sm">
          <Row label="جمع اقلام" value={formatPrice(totals.subtotal)} />
          {totals.discount > 0 && <Row label="تخفیف" value={`− ${formatPrice(totals.discount)}`} tone="ok" />}
          {totals.tax > 0 && <Row label="مالیات و عوارض" value={formatPrice(totals.tax)} />}
          {totals.shipping > 0 && <Row label="هزینهٔ ارسال" value={formatPrice(totals.shipping)} />}
          <div className="flex items-baseline justify-between border-t border-[var(--border-subtle)] pt-3">
            <dt className="font-semibold">مبلغ کل</dt>
            <dd className="num font-display text-xl font-extrabold text-[var(--brand-text)]">{formatPrice(totals.total)}</dd>
          </div>
        </dl>
      ) : (
        <p className="text-meta leading-7 text-[var(--fg-muted)]">
          قیمت نهایی بعد از بررسی کارشناس توی همین صفحه و با تماس تلفنی اعلام می‌شه.
        </p>
      )}

      {order.quoteValidUntil && !order.paid && !order.closed && (
        <p className={cn("mt-3 text-micro", order.quoteExpired ? "text-[var(--danger-text)]" : "text-[var(--fg-subtle)]")}>
          {order.quoteExpired
            ? `اعتبار این پیش‌فاکتور ${formatDate(order.quoteValidUntil)} تموم شده. برای قیمت تازه با ما تماس بگیرید.`
            : `پیش‌فاکتور تا ${formatDate(order.quoteValidUntil)} معتبره.`}
        </p>
      )}

      {order.paid && (
        <p className="mt-4 flex items-center gap-2 rounded-lg bg-[var(--ok-chip)] px-4 py-3 text-meta font-medium text-[var(--ok-text)]">
          <svg viewBox="0 0 16 16" className="size-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2" aria-hidden>
            <path d="M3.5 8.5 6.5 11.5 12.5 4.5" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
          پرداخت این پرونده انجام شده. ممنون از اعتمادتون!
        </p>
      )}

      {order.canPay && totals && (
        <form action={startPayment} className="mt-5">
          <input type="hidden" name="number" value={number} />
          <input type="hidden" name="phone" value={phone} />
          <PayButton amount={totals.total} />
          <p className="mt-2.5 text-center text-micro text-[var(--fg-subtle)]">
            پرداخت امن از طریق درگاه زرین‌پال · بعد از پرداخت، سفارش خودکار تأیید می‌شه
          </p>
        </form>
      )}
    </section>
  );
}

function PayButton({ amount }: { amount: number }) {
  const { pending } = useFormStatus();
  return (
    <Button type="submit" size="lg" className="w-full" loading={pending} disabled={pending}>
      {pending ? "در حال انتقال به درگاه…" : `پرداخت آنلاین ${formatPrice(amount)}`}
    </Button>
  );
}

function Row({ label, value, tone }: { label: string; value: string; tone?: "ok" }) {
  return (
    <div className="flex items-baseline justify-between">
      <dt className="text-[var(--fg-muted)]">{label}</dt>
      <dd className={cn("num", tone === "ok" && "text-[var(--ok-text)]")}>{value}</dd>
    </div>
  );
}
