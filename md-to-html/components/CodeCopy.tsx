"use client";

import { useEffect } from "react";

// The copy buttons on code blocks. The build gives every code
// block a button carrying its code (see lib/markdown.ts), with
// the code's line breaks encoded as DEL (U+007F) characters, the
// shape Expressive Code gives the attribute; they are put
// back as the code is copied. This listener, mounted once by
// the page shell, is the button's behaviour: copy the code,
// and show the word for it in the pill beside the button —
// the button's live region — for a moment.

export default function CodeCopy() {
  useEffect(() => {
    const timers = new WeakMap<Element, number>();
    const onClick = (event: MouseEvent) => {
      const target = event.target;
      if (!(target instanceof Element)) return;
      const button = target.closest(".expressive-code .copy button");
      if (!(button instanceof HTMLButtonElement)) return;
      const live = button.parentElement?.querySelector("[aria-live]");
      const code = (button.dataset.code ?? "").replace(/\u007f/g, "\n");
      if (!navigator.clipboard?.writeText) return;
      void navigator.clipboard
        .writeText(code)
        .then(() => {
          if (!live) return;
          const previousTimer = timers.get(live);
          if (previousTimer !== undefined) {
            window.clearTimeout(previousTimer);
          }
          live.textContent = button.dataset.copied ?? "";
          live.classList.add("show");
          const timer = window.setTimeout(() => {
            live.textContent = "";
            live.classList.remove("show");
            timers.delete(live);
          }, 2000);
          timers.set(live, timer);
        })
        .catch(() => {
          // Clipboard rejected: the button simply does nothing.
        });
    };
    document.addEventListener("click", onClick);
    return () => document.removeEventListener("click", onClick);
  }, []);

  return null;
}
