"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { ScreenSize } from "../../frame/window-arrangement";

// The browser viewport as an external store: the size read as a string, so an
// unchanged size is the same snapshot. The server snapshot is null -- nothing
// is drawn from it there.
const subscribe = (onStoreChange: () => void): (() => void) => {
  window.addEventListener("resize", onStoreChange);
  return () => window.removeEventListener("resize", onStoreChange);
};

const snapshot = (): string => `${window.innerWidth}x${window.innerHeight}`;

export const useViewportSize = (): ScreenSize | null => {
  const size = useSyncExternalStore(subscribe, snapshot, () => null);
  // Memoized on the size string: a fresh object every render would re-run
  // every effect that depends on it, and the viewport reporter would loop.
  return useMemo(() => {
    if (size === null) {
      return null;
    }
    const [width, height] = size.split("x");
    return { width: Number(width), height: Number(height) };
  }, [size]);
};
