"use client";

import { useEffect, useRef, type ReactNode } from "react";

// MathJax's typesetting for one article body: the library is
// loaded by the shell with typesetting off, and this effect
// runs it over the article once the page stands, and again
// whenever navigation brings a new article. Failures are
// swallowed, as they always have been: an article whose math
// fails to typeset still reads as the text its author wrote.

type MathJaxGlobal = {
  startup: { promise: Promise<unknown> };
  typesetPromise: (elements: HTMLElement[]) => Promise<unknown>;
};

export default function Typeset({ children }: { children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => {
    const element = ref.current;
    if (!element) return;
    const mathJax = (window as unknown as { MathJax?: MathJaxGlobal }).MathJax;
    if (!mathJax) return;
    void (async () => {
      try {
        await mathJax.startup.promise;
        await mathJax.typesetPromise([element]);
      } catch {
        // The article stands as written; see above.
      }
    })();
  }, [children]);
  return <div ref={ref}>{children}</div>;
}
