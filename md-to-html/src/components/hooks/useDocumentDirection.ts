"use client";

import { useSyncExternalStore } from "react";

// The document direction, watched on <html> where LanguageDocument writes
// it. Server snapshot "ltr": nothing drawn there reads it.
const subscribe = (onStoreChange: () => void): (() => void) => {
  const observer = new MutationObserver(onStoreChange);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["dir"],
  });
  return () => observer.disconnect();
};

export const useDocumentDirection = (): "rtl" | "ltr" =>
  useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dir === "rtl" ? "rtl" : "ltr"),
    () => "ltr",
  );
