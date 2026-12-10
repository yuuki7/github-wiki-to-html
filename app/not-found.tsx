import "./globals.css";
import { directionFor } from "../lib/i18n/language";
import { uiFor } from "../lib/i18n/ui";
import NotFoundView from "../components/NotFoundView";
import { NotFoundShell } from "../components/frame/RouteShell";
import { defaultLanguage } from "../lib/site-config";
import { licenseHref } from "../lib/pages/metadata-shared";

// The site's not-found page, at the app root: a static host serves
// this file (as 404.html) for every path the site does not serve.
// The framework wraps it in its own document (there is no root
// layout above it), so it renders the page's content, not a second
// html and body: the content's language and direction sit on the
// wrapper, and the title is a head element React lifts into the
// document's head. The frame is the default language's, with no
// sidebar menu and no language switcher: a path that serves nothing
// has no versions.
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
