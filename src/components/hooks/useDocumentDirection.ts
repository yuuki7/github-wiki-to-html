"use client";

import { useSyncExternalStore } from "react";

// The document's writing direction, watched where it is written: the layout
// sets it from the page's language, and a change is an attribute change this
// store observes. Server snapshot "ltr": nothing reading it is drawn there.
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
