"use client";

import { useEffect } from "react";
import { uiFor } from "../../lib/i18n/ui";
import { defaultLanguage } from "../../lib/site-language";

// The page's error boundary: a failure while rendering a page
// leaves the frame standing (the layout is outside this boundary)
// and puts this in the article's place instead. The language is the
// default one: the failing page's own language is not known here.
export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const ui = uiFor(defaultLanguage);
  useEffect(() => {
    // The error's own console report, for the reader's devtools;
    // the page itself only says that it happened.
    console.error(error);
  }, [error]);

  return (
    <article>
      <header className="relative">
        <h1 className="text-4xl font-extrabold">{ui.errorTitle}</h1>
      </header>
      <div className="prose mx-auto mt-8 w-full">
        <p>
          <button
            type="button"
            className="cursor-pointer underline underline-offset-2"
            onClick={reset}
          >
            {ui.errorRetry}
          </button>
        </p>
      </div>
    </article>
  );
}
