"use client";

import * as React from "react";

const EMOJIS = [
  // ردیف‌های اول برای ابراز محبت و تشکر چیده شده‌اند.
  "❤️", "💖", "💝", "🌹", "🌷", "🌸",
  "💐", "🌺", "🌻", "🙏🏻", "🤲🏻", "🤝🏻",
  "💗", "💓", "💕", "💞", "💟", "🤍",
  "🧡", "💛", "💚", "💙", "💜", "🖤",
  "🫶🏻", "👍🏻", "👋🏻", "👌🏻", "🙌🏻", "👏🏻",
  "😊", "🙂", "🥰", "🤗", "😉", "😅",
  "💬", "✅", "⚠️", "🎉", "✨", "📎",
];

export function EmojiPicker({ onSelect, disabled = false, size = "md" }: { onSelect: (emoji: string) => void; disabled?: boolean; size?: "md" | "lg" }) {
  const [open, setOpen] = React.useState(false);
  const rootRef = React.useRef<HTMLDivElement>(null);

  React.useEffect(() => {
    if (!open) return;
    const close = (event: MouseEvent) => {
      if (!rootRef.current?.contains(event.target as Node)) setOpen(false);
    };
    const escape = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    document.addEventListener("mousedown", close);
    document.addEventListener("keydown", escape);
    return () => {
      document.removeEventListener("mousedown", close);
      document.removeEventListener("keydown", escape);
    };
  }, [open]);

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        className={`font-emoji grid place-items-center rounded-xl border border-[var(--border-subtle)] transition-[background-color,border-color,transform,box-shadow] hover:border-[var(--border-brand)] hover:bg-[var(--brand-soft)] hover:shadow-[var(--shadow-sm)] active:scale-95 ${size === "lg" ? "size-11 text-xl" : "size-9 text-lg"}`}
        aria-label="افزودن اموجی"
        aria-expanded={open}
        disabled={disabled}
        onClick={() => setOpen((value) => !value)}
      >
        😊
      </button>
      {open && (
        <div className={`absolute start-0 z-30 rounded-2xl border border-[var(--border-default)] bg-[color-mix(in_oklab,var(--bg-elev-3)_92%,transparent)] shadow-[var(--shadow-lg)] backdrop-blur-xl ${size === "lg" ? "bottom-[4.75rem] w-72 p-3" : "bottom-11 w-64 p-2"}`} role="dialog" aria-label="انتخاب اموجی">
          <div className="font-emoji grid grid-cols-6 gap-1.5">
            {EMOJIS.map((emoji) => (
              <button
                key={emoji}
                type="button"
                className="grid aspect-square place-items-center rounded-xl text-2xl transition-[background-color,transform] hover:bg-[var(--brand-soft)] active:scale-90"
                aria-label={emoji}
                disabled={disabled}
                onClick={() => {
                  onSelect(emoji);
                  setOpen(false);
                }}
              >
                {emoji}
              </button>
            ))}
          </div>
          <p className="mt-2 border-t border-[var(--border-hairline)] pt-2 text-center text-micro text-[var(--fg-subtle)]">اموجی‌ها با ظاهر Apple نمایش داده می‌شوند</p>
        </div>
      )}
    </div>
  );
}
