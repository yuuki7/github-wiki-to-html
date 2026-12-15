"use client";

import { useEffect } from "react";

const SRC = "/assets/js/expressive-code.js";

// Loads Expressive Code's copy-button modules once for the shell, so
// framed pages share the one load.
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
