import type { ReactNode } from "react";
import { getTextDirection } from "../../i18n/language";
import { getUiStrings } from "../../i18n/ui";
import { licenseHref } from "../../page-data/metadata-shared";

// One page's document: language, direction, the license link the framework's
// metadata cannot declare, and the body. The skip link comes first, so
// keyboard readers reach the article directly.
export default function LanguageDocument({
  language,
  children,
}: {
  language: string;
  children: ReactNode;
}) {
  return (
    <html lang={language} dir={getTextDirection(language)}>
      <head>
        <link rel="license" href={licenseHref} />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-100 focus:bg-white focus:p-2 focus:underline"
        >
          {getUiStrings(language).skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
