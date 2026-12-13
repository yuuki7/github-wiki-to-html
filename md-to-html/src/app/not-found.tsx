import "./globals.css";
import { getTextDirection } from "../i18n/language";
import { getUiStrings } from "../i18n/ui";
import NotFoundView from "../components/NotFoundView";
import { NotFoundShell } from "../components/frame/RouteShell";
import { defaultLanguage } from "../site-config";
import { licenseHref } from "../page-data/metadata-shared";

// The site's 404.html for a static host. The framework supplies the
// document, so this renders the wrapper's language/direction, title, license
// link, skip link, and the framed not-found body.
export default function NotFound() {
  const language = defaultLanguage;
  const ui = getUiStrings(language);
  return (
    <div lang={language} dir={getTextDirection(language)}>
      <title>{ui.notFound}</title>
      <link rel="license" href={licenseHref} />
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:absolute focus:start-4 focus:top-4 focus:z-100 focus:bg-white focus:p-2 focus:underline"
      >
        {ui.skipToContent}
      </a>
      <NotFoundShell>
        <NotFoundView />
      </NotFoundShell>
    </div>
  );
}
