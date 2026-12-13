import type { PreparedWiki } from "./build.ts";
import { renderPage } from "./front-matter.ts";
import type { OutputHost } from "./output-host.ts";
import type { WikiPage } from "./pages.ts";

// The page readers: one page's identity, and its rendering on demand.

/** One page view, rendering when asked. */
const view = (
  host: OutputHost,
  slug: string,
  name: string,
  language: string,
  prepared: PreparedWiki,
): WikiPage => ({
  slug,
  name,
  language,
  toMarkdown: () => renderPage(host, name, prepared.routes.get(language)),
});

/**
 * A special page (Home, _Footer), when the wiki holds it.
 * @param host - The wiki.
 * @param slug - The page name.
 * @param prepared - The resolved wiki.
 * @returns The page view, or undefined.
 */
const specialPageView = (
  host: OutputHost,
  slug: string,
  prepared: PreparedWiki,
): WikiPage | undefined => {
  const special = (slug === "Home" || slug === "_Footer") && prepared.rootNames.has(`${slug}.md`);
  return special ? view(host, slug, `${slug}.md`, host.siteLanguage ?? "", prepared) : undefined;
};

/**
 * Every page: the originals, and the special pages in the site's language.
 * @param host - The wiki.
 * @param prepared - The resolved wiki.
 * @returns The page views.
 */
export const pageViews = (host: OutputHost, prepared: PreparedWiki): WikiPage[] => [
  ...[...prepared.originals].map(([slug, original]) =>
    view(host, slug, original.page, original.language, prepared),
  ),
  ...["Home", "_Footer"].flatMap((name) => specialPageView(host, name, prepared) ?? []),
];

/**
 * The page with this slug, if the wiki has it.
 * @param host - The wiki.
 * @param slug - The page name.
 * @param prepared - The resolved wiki.
 * @returns The page view, or undefined.
 */
export const pageView = (
  host: OutputHost,
  slug: string,
  prepared: PreparedWiki,
): WikiPage | undefined => {
  const original = prepared.originals.get(slug);
  return original
    ? view(host, slug, original.page, original.language, prepared)
    : specialPageView(host, slug, prepared);
};
