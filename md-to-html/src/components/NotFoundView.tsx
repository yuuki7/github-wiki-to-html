import { defaultLanguage, site } from "../site-config";
import { getUiStrings } from "../i18n/ui";
import { homeHref } from "../routing/urls";
import AiLauncher from "./ai/AiLauncher";
import SiteLink from "../view/SiteLink";

// The not-found body: a title and a link home, in the default language --
// the path has none of its own.
export default function NotFoundView() {
  const ui = getUiStrings(defaultLanguage);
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
