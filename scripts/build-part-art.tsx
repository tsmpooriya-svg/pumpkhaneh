/**
 * تصویر پیش‌فرض محصولات پمپ خانه را از نقشه‌های خطی می‌سازد.
 *
 *   npx tsx scripts/build-part-art.tsx
 *
 * خروجی: public/images/products/parts/<key>.svg — صفحه گرافیتی با شبکه
 * نقشه‌کشی، نور مسی ملایم و نقشه قطعه با خط مسی. تا وقتی عکس واقعی برای
 * محصولی آپلود نشده، همین تصویر نمایش داده می‌شود.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join } from "node:path";

import { renderToStaticMarkup } from "react-dom/server";

import { partDrawings, type ArtKey } from "../src/components/ui/part-art";

const OUT = join(process.cwd(), "public", "images", "products", "parts");
mkdirSync(OUT, { recursive: true });

const W = 480;
const H = 360;

for (const key of Object.keys(partDrawings) as ArtKey[]) {
  const body = renderToStaticMarkup(<g>{partDrawings[key]}</g>);
  const id = key.replace(/[^a-z]/g, "");
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${W} ${H}" width="${W}" height="${H}" role="img" aria-label="${key}">
  <defs>
    <linearGradient id="bg-${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#1a1b1f"/>
      <stop offset="1" stop-color="#111214"/>
    </linearGradient>
    <radialGradient id="lit-${id}" cx="50%" cy="46%" r="55%">
      <stop offset="0" stop-color="#d08a5b" stop-opacity=".16"/>
      <stop offset="1" stop-color="#d08a5b" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="cu-${id}" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f3c09a"/>
      <stop offset=".55" stop-color="#d08a5b"/>
      <stop offset="1" stop-color="#9c5a33"/>
    </linearGradient>
    <pattern id="grid-${id}" width="24" height="24" patternUnits="userSpaceOnUse">
      <path d="M24 0H0v24" fill="none" stroke="#ffffff" stroke-opacity=".045" stroke-width="1"/>
    </pattern>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg-${id})"/>
  <rect width="${W}" height="${H}" fill="url(#grid-${id})"/>
  <rect width="${W}" height="${H}" fill="url(#lit-${id})"/>
  <g fill="none" stroke="#ffffff" stroke-opacity=".12" stroke-width="1">
    <path d="M24 40V24h16M456 40V24h-16M24 320v16h16M456 320v16h-16"/>
  </g>
  <g transform="translate(${W / 2 - 115} ${H / 2 - 115}) scale(2.3)" fill="none" stroke="url(#cu-${id})" stroke-width="1.35" stroke-linecap="round" stroke-linejoin="round">
    ${body.replace(/^<g>|<\/g>$/g, "").replace(/fill="none"/g, "")}
  </g>
</svg>
`;
  // ball-bearing balls and similar solid marks keep a copper fill
  writeFileSync(join(OUT, `${key}.svg`), svg.replace(/<circle ([^>]*)r="4.2"/g, '<circle $1r="4.2" fill="#d08a5b" fill-opacity=".25"'));
}

console.log(`✔ ${Object.keys(partDrawings).length} part drawings → ${OUT}`);
