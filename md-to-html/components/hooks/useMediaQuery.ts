"use client";

import { useCallback, useSyncExternalStore } from "react";

// The narrow screen is Tailwind's own boundary: below the
// md breakpoint (48rem) the layout stacks into one column,
// in the stylesheet's variants and in this query alike.
export const NARROW_SCREEN_QUERY = "(width < 48rem)";
const serverSnapshot = (): boolean => false;

// Subscribes to a CSS media query and keeps the current match
// state in sync across viewport changes.
export const useMediaQuery = (queryString: string): boolean => {
  const subscribe = useCallback(
    (onStoreChange: () => void) => {
      const query = window.matchMedia(queryString);
      query.addEventListener("change", onStoreChange);
      return () => query.removeEventListener("change", onStoreChange);
    },
    [queryString],
  );
  const getSnapshot = useCallback(() => window.matchMedia(queryString).matches, [queryString]);

  return useSyncExternalStore(subscribe, getSnapshot, serverSnapshot);
};
