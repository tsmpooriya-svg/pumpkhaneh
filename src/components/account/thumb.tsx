"use client";

import * as React from "react";

/** عکس کوچک قلم سفارش؛ اگر عکس دیگر وجود نداشت، آیکون جعبه */
export function Thumb({ src }: { src: string | null }) {
  const [broken, setBroken] = React.useState(false);
  const ref = React.useRef<HTMLImageElement>(null);
  // خطای بارگذاری ممکن است پیش از هیدریشن رخ داده باشد و onError را از دست بدهیم
  React.useEffect(() => {
    const img = ref.current;
    if (img?.complete && img.naturalWidth === 0) setBroken(true);
  }, []);
  if (!src || broken) {
    return (
      <svg viewBox="0 0 24 24" className="size-6 text-[var(--fg-subtle)]" fill="none" stroke="currentColor" strokeWidth="1.5" aria-hidden>
        <path d="M4 7.5 12 3l8 4.5v9L12 21l-8-4.5zM4 7.5l8 4.5 8-4.5M12 12v9" strokeLinejoin="round" />
      </svg>
    );
  }
  return (
    // eslint-disable-next-line @next/next/no-img-element -- عکس کوچک از مسیر خود سایت
    <img ref={ref} src={src} alt="" className="size-full object-contain p-1" loading="lazy" onError={() => setBroken(true)} />
  );
}
