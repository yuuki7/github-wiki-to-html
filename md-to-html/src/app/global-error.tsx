"use client";

import "./globals.css";
import { useEffect } from "react";
import { getTextDirection } from "../i18n/language";
import { getUiStrings } from "../i18n/ui";
import { rawSite } from "../site-language";
import SiteLink from "../view/SiteLink";

// The last boundary: replaces the whole document when the root layout fails,
// so it renders html and body itself, with the site's language, direction and
// stylesheet. The language is the default one, read raw: validation may be what failed.
export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  const language = rawSite.language;
  const ui = getUiStrings(language);
  useEffect(() => {
    console.error(error);
  }, [error]);

  return (
    <html lang={language} dir={getTextDirection(language)}>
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
