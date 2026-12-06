import { defaultLanguage, site } from "../lib/site-config";
import { uiFor } from "../lib/i18n/i18n";
import { homeHref } from "../lib/routing/urls";
import AiLauncher from "./ai/AiLauncher";
import SiteLink from "./SiteLink";

// The page for a path the site does not serve, in the frame
// the shell gives it (see RouteShell): an article-shaped body
// whose title is the fact itself, and a link home. The frame
// is served in the default language — a path that serves
// nothing has no language of its own.
export default function NotFoundView() {
  const ui = uiFor(defaultLanguage);
  return (
    <article className="article">
      <header className="article__header">
        <h1 className="article__title">{ui.notFound}</h1>
        <AiLauncher />
      </header>

      <div className="article__main">
        <p>
          <SiteLink href={homeHref(defaultLanguage)}>{site.name}</SiteLink>
        </p>
      </div>
    </article>
  );
}
