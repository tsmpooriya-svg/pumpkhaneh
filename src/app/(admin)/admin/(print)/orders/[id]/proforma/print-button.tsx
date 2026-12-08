"use client";

/** دکمهٔ چاپ — در خود برگهٔ چاپی دیده نمی‌شود */
export function PrintButton() {
  return (
    <button
      type="button"
      onClick={() => window.print()}
      className="rounded-md bg-neutral-900 px-4 py-2 text-sm font-medium text-white print:hidden"
    >
      چاپ یا ذخیره به‌صورت PDF
    </button>
  );
}
