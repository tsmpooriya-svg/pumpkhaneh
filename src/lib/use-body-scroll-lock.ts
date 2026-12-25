"use client";

import * as React from "react";

let activeLocks = 0;
let previousOverflow = "";
let previousOverscrollBehavior = "";

function acquireBodyLock() {
  if (activeLocks === 0) {
    previousOverflow = document.body.style.overflow;
    previousOverscrollBehavior = document.body.style.overscrollBehavior;
    document.body.style.overflow = "hidden";
    document.body.style.overscrollBehavior = "none";
    document.body.dataset.scrollLocked = "true";
  }
  activeLocks += 1;
}

function releaseBodyLock() {
  activeLocks = Math.max(0, activeLocks - 1);
  if (activeLocks > 0) return;

  document.body.style.overflow = previousOverflow;
  document.body.style.overscrollBehavior = previousOverscrollBehavior;
  delete document.body.dataset.scrollLocked;
}

/**
 * Locks the page while an overlay is open. The reference counter keeps one
 * overlay from unlocking the page while another overlay is still mounted.
 */
export function useBodyScrollLock(active: boolean) {
  React.useEffect(() => {
    if (!active) return;
    acquireBodyLock();
    return releaseBodyLock;
  }, [active]);
}
