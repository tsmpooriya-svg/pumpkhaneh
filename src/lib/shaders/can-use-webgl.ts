let webglSupport: boolean | null = null;

/**
 * آیا مرورگر WebGL دارد؟ (یک‌بار برای کل صفحه)
 *
 * Paper Shaders بدون WebGL خطای مهارنشده («WebGL is not supported in this
 * browser») می‌دهد؛ پس پیش از ساختن شیدر این را بپرسید و در غیر این صورت همان
 * لایهٔ ثابت CSS را نگه دارید — تکهٔ جاوااسکریپت شیدر هم بار نمی‌شود.
 */
export function canUseWebGL() {
  if (webglSupport !== null) return webglSupport;
  try {
    const c = document.createElement("canvas");
    webglSupport = Boolean(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    webglSupport = false;
  }
  return webglSupport;
}
