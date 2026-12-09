#!/usr/bin/env node
/**
 * ممیزی محصولات گروه A (لئو، ابارا، تایفو، ایران رادیاتور، شیمجه) روی پایگاه دادهٔ محلی.
 *   node scripts/audit-products-a.mjs   ← .autopilot/PRODUCT-AUDIT-A.md
 */
import { writeFileSync } from "node:fs";
import { loadProducts } from "./products-a/lib.mjs";

const BRANDS = [["leo", "لئو"], ["shimge", "شیمجه"], ["ebara", "ابارا"], ["taifu", "تایفو"], ["iran-radiator", "ایران رادیاتور"]];
const BAD_WORDS = /استعلام|پرونده|پلاک|اقلام|undefined|null|NaN|بهره‌بردار|تأمین/;
const CHECKS = [
  ["عکس", (p) => p.img > 0],
  ["مشخصات", (p) => p.specs.length >= 3],
  ["توضیح", (p) => (p.d ?? "").length >= 600],
  ["کوتاه", (p) => (p.sd ?? "").length >= 40],
  ["متا", (p) => p.md && p.md.length >= 50 && p.md.length <= 160],
  ["نام", (p, all) => all.filter((x) => x.name === p.name).length === 1 && !/ {2}|(\S{3,}) \1( |$)/.test(p.name)],
  ["مدل", (p) => !!p.model],
  ["تکراری", (p, all) => !p.d || all.filter((x) => x.d === p.d).length === 1],
  ["نویسه", (p) => !/[يك]/.test(`${p.name}${p.sd ?? ""}${p.d ?? ""}${p.md ?? ""}${JSON.stringify(p.specs)}`)],
  ["واژه", (p) => !BAD_WORDS.test(`${p.name}${p.sd ?? ""}${p.d ?? ""}${p.md ?? ""}`)],
];

const rows = [], lists = [];
for (const [slug, fa] of BRANDS) {
  const ps = await loadProducts(slug);
  const res = ps.map((p) => CHECKS.map(([, t]) => Boolean(t(p, ps))));
  rows.push(`| ${fa} | ${ps.length} | ${CHECKS.map((_, i) => res.filter((r) => !r[i]).length || "۰").join(" | ")} | ${res.filter((r) => r.every(Boolean)).length} |`);
  lists.push(`\n## ${fa}\n\n| محصول | ${CHECKS.map(([n]) => n).join(" | ")} |\n|---|${CHECKS.map(() => "---").join("|")}|\n` + ps.map((p, i) => `| \`${p.slug}\` | ${res[i].map((x) => (x ? "✓" : "✗")).join(" | ")} |`).join("\n"));
}
const out = `# ممیزی محصولات گروه A\n\nساختهٔ \`node scripts/audit-products-a.mjs\` روی پایگاه دادهٔ محلی. عددها تعداد محصولی است که آن مورد را **ندارد**.\n\n| برند | کل | ${CHECKS.map(([n]) => n).join(" | ")} | کامل |\n|---|---|${CHECKS.map(() => "---").join("|")}|---|\n${rows.join("\n")}\n${lists.join("\n")}\n`;
writeFileSync(new URL("../.autopilot/PRODUCT-AUDIT-A.md", import.meta.url), out);
console.log(out.split("\n## ")[0]);
