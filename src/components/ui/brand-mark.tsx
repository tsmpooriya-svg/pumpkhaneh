import Image from "next/image";

import { cn } from "@/lib/utils";

/**
 * نشان پمپ خانه — حرف P لوله‌ای با قطرهٔ مسی (لوگوی تازهٔ صاحب سایت، ۱۴۰۵).
 * PNG شفاف است؛ اندازه را با className (size-*) بدهید.
 */
export function BrandMark({ className, priority }: { className?: string; priority?: boolean }) {
  return (
    <Image
      src="/brand/p-icon.png"
      alt=""
      aria-hidden
      width={256}
      height={256}
      priority={priority}
      className={cn("shrink-0 select-none object-contain drop-shadow-[0_2px_8px_rgb(0_0_0/0.35)]", className)}
      draggable={false}
    />
  );
}
