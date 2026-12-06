import Image from "next/image";
import Link from "next/link";
import type * as React from "react";

import { cn } from "@/lib/utils";

/**
 * کارت مقاله با گوشهٔ گازگرفته — از «Notched Project Card» در 21st.dev
 * (https://21st.dev/@maudbenaddi/components/notched-project-card).
 *
 * گوشهٔ پایین‌چپ کاور (سمت «انتهای» خط در راست‌به‌چپ) با یک بریدگی گرد خالی
 * شده و دکمهٔ فلش درست توی همان گودی نشسته. بریدگی با سه لایه به رنگ پس‌زمینهٔ
 * پشت کارت کشیده می‌شود، پس `surface` باید همان رنگ بخش باشد.
 * تفاوت با نسخهٔ اصلی: آینه شده برای راست‌به‌چپ، عکس با next/image، رنگ‌ها از
 * توکن‌های سایت و دکمه روی اشاره مسی می‌شود.
 */

const DISC = 56; // دکمهٔ فلش
const BLOCK = 70; // بلوک بریدگی (شعاع = BLOCK − DISC/2)
const FILLET = 24; // انحنای جایی که بریدگی به لبهٔ کاور می‌رسد

export function NotchedCard({
  href,
  title,
  image,
  badge,
  meta,
  excerpt,
  surface = "var(--bg-elev-1)",
  className,
}: {
  href: string;
  title: string;
  image: string | null;
  badge?: string;
  meta?: React.ReactNode;
  excerpt?: string | null;
  surface?: string;
  className?: string;
}) {
  return (
    <Link
      href={href}
      className={cn("notched group flex h-full flex-col rounded-[22px] outline-none", className)}
      style={{ background: surface }}
    >
      <div className="relative">
        <div className="relative aspect-[4/3] overflow-hidden rounded-[22px] bg-[var(--bg-inset)]">
          {image && (
            <Image
              src={image}
              alt=""
              fill
              sizes="(max-width: 768px) 100vw, 33vw"
              className="object-cover grayscale-[0.55] transition-[filter,scale] duration-700 [transition-timing-function:var(--ease-out-expo)] group-hover:scale-[1.04] group-hover:grayscale-0 group-focus-visible:grayscale-0"
            />
          )}
          {/* لایهٔ مسی کم‌رنگ تا عکس‌های ناهمرنگ با تم یکی شوند */}
          <span aria-hidden className="absolute inset-0 bg-[linear-gradient(to_top,rgb(0_0_0/0.45),transparent_55%)]" />
          {badge && (
            <span className="pointer-events-none absolute inset-x-0 top-0 flex justify-center pt-3.5">
              <span className="rounded-full border border-white/30 bg-black/35 px-2.5 py-1 text-micro font-medium text-white backdrop-blur-md">
                {badge}
              </span>
            </span>
          )}
        </div>

        {/* بریدگی: بلوکی با گوشهٔ مقعر، و یک انحنای نرم در هر سرش */}
        <span
          aria-hidden
          className="absolute bottom-0 left-0"
          style={{ width: BLOCK, height: BLOCK, borderTopRightRadius: BLOCK - DISC / 2, background: surface }}
        />
        {[
          { bottom: BLOCK, left: 0 },
          { bottom: 0, left: BLOCK },
        ].map((pos, i) => (
          <span
            key={i}
            aria-hidden
            className="absolute"
            style={{
              ...pos,
              width: FILLET,
              height: FILLET,
              background: `radial-gradient(circle at top right, transparent ${FILLET - 0.5}px, ${surface} ${FILLET}px)`,
            }}
          />
        ))}

        {/* فلش، توی گودی */}
        <span
          aria-hidden
          className="absolute bottom-0 left-0 grid place-items-center rounded-full border border-[var(--border-subtle)] bg-[var(--bg-elev-3)] text-[var(--fg-secondary)] transition-[background-color,color,border-color,scale] duration-300 group-hover:scale-105 group-hover:border-[var(--brand)] group-hover:bg-[var(--brand)] group-hover:text-[var(--fg-on-brand)] group-focus-visible:bg-[var(--brand)] group-focus-visible:text-[var(--fg-on-brand)]"
          style={{ width: DISC, height: DISC }}
        >
          <svg
            viewBox="0 0 24 24"
            className="size-5 transition-transform duration-300 group-hover:-translate-x-0.5 group-hover:-translate-y-0.5"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          >
            <path d="M17 17 7 7M7 15V7h8" />
          </svg>
        </span>
      </div>

      <div className="flex flex-1 flex-col px-1 pb-2 pt-4">
        {meta && <div className="mb-2.5 flex items-center gap-2.5 text-micro text-[var(--fg-subtle)]">{meta}</div>}
        <h3 className="clamp-2 font-display text-base font-bold leading-8 transition-colors group-hover:text-[var(--brand)]">
          {title}
        </h3>
        {excerpt && <p className="mt-1.5 clamp-2 text-meta leading-7 text-[var(--fg-muted)]">{excerpt}</p>}
      </div>
    </Link>
  );
}
