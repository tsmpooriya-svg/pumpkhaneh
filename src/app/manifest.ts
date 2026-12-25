import type { MetadataRoute } from "next";

import { siteConfig } from "@/config/site";
import { pal } from "@/lib/palette";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: `${siteConfig.name} — ${siteConfig.tagline}`,
    short_name: siteConfig.name,
    description: siteConfig.description,
    start_url: "/",
    display: "standalone",
    background_color: pal("#0e0906", "#090c11"),
    theme_color: pal("#0e0906", "#090c11"),
    lang: "fa-IR",
    dir: "rtl",
    icons: [
      { src: pal("/brand/icon-192.png", "/brand/icon-192-blue.png"), sizes: "192x192", type: "image/png" },
      { src: pal("/brand/icon-512.png", "/brand/icon-512-blue.png"), sizes: "512x512", type: "image/png" },
    ],
  };
}
