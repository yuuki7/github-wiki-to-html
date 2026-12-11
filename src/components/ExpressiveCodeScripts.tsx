"use client";

import { useEffect } from "react";

// Loads Expressive Code's modules once for the whole shell (the copy buttons):
// the build writes one asset rather than per-page scripts, which in-place
// navigation cannot run. Loaded once, they cover every page the reader moves to.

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
