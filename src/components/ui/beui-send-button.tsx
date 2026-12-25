"use client";

// 21st-review-disable-next-line no-framer-motion -- The supplied beUI prompt explicitly uses motion/react for the rocket-flight interaction.
import { AnimatePresence, motion, useReducedMotion, type HTMLMotionProps } from "motion/react";
import * as React from "react";

import { cn } from "@/lib/utils";

type SendButtonProps = Omit<HTMLMotionProps<"button">, "children" | "type"> & {
  loading?: boolean;
  label?: string;
};

/**
 * A compact adaptation of the beUI send interaction used by the ticket composer.
 * The rocket is always visible; the pill opens up only on hover/focus so it does
 * not compete with the message itself in a narrow composer.
 */
export function SendButton({
  loading = false,
  label = "ارسال",
  className,
  disabled,
  onMouseEnter,
  onMouseLeave,
  onFocus,
  onBlur,
  ...props
}: SendButtonProps) {
  const reduce = Boolean(useReducedMotion());
  const [expanded, setExpanded] = React.useState(false);
  const open = expanded || loading;

  return (
      <motion.button
      type="submit"
      aria-label={loading ? "در حال ارسال" : label}
      aria-busy={loading || undefined}
      title={loading ? "در حال ارسال" : label}
      disabled={disabled || loading}
      onMouseEnter={(event) => {
        setExpanded(true);
        onMouseEnter?.(event);
      }}
      onMouseLeave={(event) => {
        setExpanded(false);
        onMouseLeave?.(event);
      }}
      onFocus={(event) => {
        setExpanded(true);
        onFocus?.(event);
      }}
      onBlur={(event) => {
        setExpanded(false);
        onBlur?.(event);
      }}
      animate={{ width: open ? 116 : 48 }}
      transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 520, damping: 32, mass: 0.6 }}
      className={cn(
        "group relative inline-flex h-12 shrink-0 items-center justify-center gap-0 overflow-hidden rounded-2xl border",
        "border-[var(--brand)] bg-[var(--brand)] text-[var(--fg-on-brand)] shadow-[var(--shadow-brand)]",
        "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--brand-ring)] focus-visible:ring-offset-2",
        "focus-visible:ring-offset-[var(--bg-inset)] disabled:cursor-not-allowed disabled:border-[var(--border-subtle)] disabled:bg-[var(--bg-elev-2)] disabled:text-[var(--fg-subtle)] disabled:opacity-45",
        className,
      )}
      {...props}
    >
      <span className="relative grid size-12 shrink-0 place-items-center" aria-hidden="true">
        <AnimatePresence initial={false} mode="wait">
          {loading ? (
            <motion.span
              key="dots"
              className="absolute inset-0 flex items-center justify-center gap-0.5"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
            >
              {[0, 1, 2].map((dot) => (
                <motion.span
                  key={dot}
                  className="size-1 rounded-full bg-current"
                  animate={reduce ? undefined : { y: [0, -3, 0] }}
                  transition={{ duration: 0.6, repeat: Infinity, delay: dot * 0.12 }}
                />
              ))}
            </motion.span>
          ) : (
            <motion.svg
              key="rocket"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="1.9"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="absolute size-5"
              initial={reduce ? { opacity: 0 } : { x: -7, y: 7, opacity: 0 }}
              animate={{ x: 0, y: 0, rotate: 0, opacity: 1 }}
              transition={reduce ? { duration: 0 } : { type: "spring", stiffness: 460, damping: 28 }}
            >
              <path d="M21 3 10.5 13.5" />
              <path d="M21 3 14.5 21l-4-7.5L3 9.5 21 3Z" />
              <path d="M6.5 16.5 4 19" />
              <path d="M4.5 14.5 2 17" />
            </motion.svg>
          )}
        </AnimatePresence>
      </span>
      <AnimatePresence initial={false}>
        {open && (
          <motion.span
            className="pe-4 ps-2 text-sm font-semibold"
            initial={{ opacity: 0, x: -5 }}
            animate={{ opacity: 1, x: 0 }}
            exit={{ opacity: 0, x: -5 }}
            transition={reduce ? { duration: 0 } : { duration: 0.16 }}
          >
            {loading ? "در حال ارسال" : label}
          </motion.span>
        )}
      </AnimatePresence>
    </motion.button>
  );
}

export default SendButton;
