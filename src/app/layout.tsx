import type { Metadata, Viewport } from "next";

import { loaderGateScript } from "@/components/site/loading-screen";
import { ThemeProvider, themeScript } from "@/components/theme-provider";
import { LiquidGlassFilters, liquidGlassScript, perfTierScript } from "@/components/ui/liquid-glass";
import { ToastProvider } from "@/components/ui/toast";
import { PALETTE, pal } from "@/lib/palette";
import { buildBaseMetadata } from "@/lib/seo";
import { getSiteSettings } from "@/modules/settings/queries";

import "./globals.css";
import "./palette-blue.css";

/**
 * متادیتا از تنظیمات پایگاه داده ساخته می‌شود تا مدیر بتواند نام سایت و
 * عنوان/توضیحات پیش‌فرض SEO را بدون تغییر کد عوض کند.
 * `saveSettings` با revalidatePath("/", "layout") صفحه‌ها را تازه می‌کند.
 */
export async function generateMetadata(): Promise<Metadata> {
  return buildBaseMetadata(await getSiteSettings());
}

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  // کاربر باید بتواند زوم کند — محدود کردن آن نقض دسترس‌پذیری است
  maximumScale: 5,
  themeColor: [
    { media: "(prefers-color-scheme: dark)", color: "#0b0b0c" },
    { media: "(prefers-color-scheme: light)", color: "#f4f1ec" },
  ],
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="fa" dir="rtl" data-theme="dark" data-palette={PALETTE} suppressHydrationWarning>
      <head>
        {/* Netlify رایگان یک توضیح HTML داخل head می‌گذارد؛ hydration با آن ناهماهنگ می‌شد و صفحه (و لودینگ) از نو ساخته می‌شد */}
        <script dangerouslySetInnerHTML={{ __html: "[].slice.call(document.head.childNodes).forEach(function(n){n.nodeType!==1&&n.remove()})" }} />
        {/* پیش از اولین رنگ‌آمیزی اجرا می‌شود تا تم بدون پرش اعمال شود */}
        <script dangerouslySetInnerHTML={{ __html: themeScript }} />
        {/* شیشهٔ مایع: در Chromium فیلتر شکست نور روشن می‌شود */}
        <script dangerouslySetInnerHTML={{ __html: perfTierScript }} />
        <script dangerouslySetInnerHTML={{ __html: liquidGlassScript }} />
        <link rel="preload" as="image" href={`/images/backgrounds/ambient-${pal("copper", "blue")}-dark.png`} />
        <link rel="preload" as="image" href={`/images/backgrounds/ambient-${pal("copper", "blue")}-light.png`} />
        {/*
          دروازهٔ لایهٔ بارگذاری و انیمیشن ورود هیرو. باید این‌جا باشند نه داخل
          کامپوننت‌ها: ریشه فقط روی سرور رندر می‌شود، ولی اسکریپتی که داخل
          کامپوننت باشد با ناوبری سمت کلاینت رندر می‌شود، اجرا نمی‌شود و React
          هشدار می‌دهد. هر دو فقط یک ویژگی روی <html> می‌گذارند.
        */}
        <script dangerouslySetInnerHTML={{ __html: loaderGateScript }} />
        {/* بدون جاوااسکریپت، Reveal هرگز کلاس نمایش نمی‌گیرد؛ این‌جا محتوا را آشکار می‌کنیم */}
        <noscript>
          <style
            dangerouslySetInnerHTML={{
              __html:
                "[data-reveal]{opacity:1!important;transform:none!important;filter:none!important}",
            }}
          />
        </noscript>
      </head>
      <body>
        <LiquidGlassFilters />
        <ThemeProvider>
          <ToastProvider>{children}</ToastProvider>
        </ThemeProvider>
      </body>
    </html>
  );
}
