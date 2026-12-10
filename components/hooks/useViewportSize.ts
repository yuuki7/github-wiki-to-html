"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ScreenSize } from "../../lib/frame/window-arrangement";

// The browser viewport as an external store: the size is the
// browser's own state, read as a string so an unchanged size is the
// same snapshot. The server's snapshot is null — nothing is drawn
// from the viewport there.
const subscribe = (onStoreChange: () => void): (() => void) => {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
};

const snapshot = (): string => `${window.innerWidth}x${window.innerHeight}`;

export const useViewportSize = (): ScreenSize | null => {
  const size = useSyncExternalStore(subscribe, snapshot, () => null);
  // The object is memoized on the size string: a fresh object every
  // render would make every effect that depends on it run again,
  // and the one that reports the viewport to the state machine
  // would report it forever.
  return useMemo(() => {
    if (size === null) {
      return null;
    }
    const [width, height] = size.split("x");
    return { width: Number(width), height: Number(height) };
  }, [size]);
};
