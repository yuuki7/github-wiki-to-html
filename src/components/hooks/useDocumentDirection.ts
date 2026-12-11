"use client";

import { useSyncExternalStore } from "react";

// The document's writing direction, watched where it is written:
// the layout sets it from the page's language, and a language change
// is a change of the attribute, which this store observes directly.
// The server's snapshot is "ltr"; nothing that reads the direction is
// drawn there.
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
