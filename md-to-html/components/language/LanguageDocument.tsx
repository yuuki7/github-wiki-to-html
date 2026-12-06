import type { ReactNode } from "react";
import { directionFor } from "../../lib/i18n/i18n";
import { licenseHref } from "../../lib/pages/metadata-shared";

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
        <link rel="stylesheet" href="/assets/css/page.css" />
        <link rel="license" href={licenseHref} />
      </head>
      <body>{children}</body>
    </html>
  );
}
