"use client";

import "./globals.css";
import { useEffect } from "react";
import { directionFor } from "../lib/i18n/language";
import { uiFor } from "../lib/i18n/ui";
import { rawSite } from "../lib/site-language";
import SiteLink from "../lib/view/SiteLink";

// The last boundary: it replaces the whole document when the root
// layout itself fails, so it renders the html and body the layout
// would have rendered, with the site's language and direction, and
// the site's own stylesheet. The language is the default one, read
// raw: the validated configuration is what may have failed.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const language = rawSite.language;
  const ui = uiFor(language);
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={language} dir={directionFor(language)}>
      <body className="p-6">
        <h1 className="text-2xl font-bold">{ui.errorTitle}</h1>
        <p className="mt-4 flex gap-6">
          <button type="button" className="cursor-pointer underline" onClick={reset}>
            {ui.errorRetry}
          </button>
          <SiteLink className="underline" href="/">
            {rawSite.name}
          </SiteLink>
        </p>
      </body>
    </html>
  );
}
