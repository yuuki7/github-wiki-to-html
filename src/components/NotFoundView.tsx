import { defaultLanguage, site } from "../site-config";
import { uiFor } from "../i18n/ui";
import { homeHref } from "../routing/urls";
import AiLauncher from "./ai/AiLauncher";
import SiteLink from "../view/SiteLink";

// The page for a path the site does not serve, framed by the shell (see
// RouteShell): an article-shaped body titled with the fact, and a link home.
// Served in the default language -- the path has none of its own.
export default function NotFoundView() {
  const ui = uiFor(defaultLanguage);
  return (
    <article>
      <header className="relative">
        <h1 className="pe-11 text-4xl font-extrabold">{ui.notFound}</h1>
        <AiLauncher className="top-0" />
      </header>

      <div className="prose mx-auto mt-8 w-full">
        <p>
          <SiteLink href={homeHref(defaultLanguage)}>{site.name}</SiteLink>
        </p>
      </div>
    </article>
  );
}
