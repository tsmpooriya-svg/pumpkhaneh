"use client";

import * as React from "react";

/**
 * ظرفی که نور مسی را دنبال نشانگر می‌برد — «Spotlight Card» از 21st.dev.
 * فقط دو متغیر CSS را می‌نویسد؛ ظاهر در `.spotlight` (globals.css) است.
 */
export function SpotlightTile({ className = "", children }: { className?: string; children: React.ReactNode }) {
  return (
    <div
      className={`spotlight ${className}`}
      onPointerMove={(e) => {
        const r = e.currentTarget.getBoundingClientRect();
        e.currentTarget.style.setProperty("--mx", `${e.clientX - r.left}px`);
        e.currentTarget.style.setProperty("--my", `${e.clientY - r.top}px`);
      }}
    >
      {children}
    </div>
  );
}
