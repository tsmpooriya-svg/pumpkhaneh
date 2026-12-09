/**
 * فقط MeshGradient از Paper Shaders.
 *
 * `import("@paper-design/shaders-react").then((m) => m.MeshGradient)` کل
 * بستهٔ شیدرها (بیش از ۲۵ شیدر، ~۱۸۰KB) را در یک تکهٔ جاوااسکریپت می‌آورد و
 * مرورگر همه را تجزیه و اجرا می‌کند، چون باندلر نمی‌داند از آن ماژول پویا فقط
 * یک نام لازم است. این ماژول کوچک واسطه همان یک نام را به‌صورت ایستا دوباره
 * صادر می‌کند تا بقیهٔ شیدرها از باندل حذف شوند (بسته sideEffects: false دارد).
 */
export { MeshGradient } from "@paper-design/shaders-react";
