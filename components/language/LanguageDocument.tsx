import type { ReactNode } from "react";
import { directionFor } from "../../lib/i18n/language";
import { uiFor } from "../../lib/i18n/ui";
import { licenseHref } from "../../lib/pages/metadata-shared";

// The document of one page: its language and direction, the head
// links the framework's metadata cannot declare, and the body. The
// skip link is the body's first focusable element, so a keyboard
// reader reaches the article without walking the frame.
export default function LanguageDocument({
  language,
  children,
}: {
  language: string;
  children: ReactNode;
}) {
  return (
    <html lang={language} dir={directionFor(language)}>
      <head>
        <link rel="license" href={licenseHref} />
      </head>
      <body>
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-100 focus:bg-white focus:p-2 focus:underline"
        >
          {uiFor(language).skipToContent}
        </a>
        {children}
      </body>
    </html>
  );
}
