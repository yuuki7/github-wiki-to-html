"use client";

import { useEffect } from "react";

// Loads Expressive Code's own JavaScript modules once, for
// the whole shell: they give the code blocks' copy buttons
// their behaviour. The build writes the modules into a
// single asset (see scripts/write-expressive-code-modules.ts)
// rather than into each page, because a page reached by
// in-place navigation cannot run the scripts its document
// carries. Loaded once here, the modules watch the document
// and cover the blocks of every page the reader moves to.

const SRC = "/assets/js/expressive-code.js";

export default function ExpressiveCodeScripts() {
  useEffect(() => {
    if (document.querySelector(`script[src="${SRC}"]`)) {
      return;
    }
    const script = document.createElement("script");
    script.src = SRC;
    document.head.appendChild(script);
  }, []);

  return null;
}
