import { defaultLanguage, site } from "../lib/site-config";
import { uiFor } from "../lib/i18n/ui";
import { homeHref } from "../lib/routing/urls";
import AiLauncher from "./ai/AiLauncher";
import SiteLink from "../lib/view/SiteLink";

// The page for a path the site does not serve, in the frame
// the shell gives it (see RouteShell): an article-shaped body
// whose title is the fact itself, and a link home. The frame
// is served in the default language — a path that serves
// nothing has no language of its own.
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
