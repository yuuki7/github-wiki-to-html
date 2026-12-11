import "./globals.css";
import { directionFor } from "../i18n/language";
import { uiFor } from "../i18n/ui";
import NotFoundView from "../components/NotFoundView";
import { NotFoundShell } from "../components/frame/RouteShell";
import { defaultLanguage } from "../site-config";
import { licenseHref } from "../page-data/metadata-shared";

// The site's not-found page, at the app root: a static host serves it as
// 404.html. The framework wraps it in its own document, so it renders content
// only -- language and direction on the wrapper, the title lifted into the head.
export default function NotFound() {
  const language = defaultLanguage;
  const ui = uiFor(language);
  return (
    <div lang={language} dir={directionFor(language)}>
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
