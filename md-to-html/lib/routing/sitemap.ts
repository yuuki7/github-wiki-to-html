import type { MetadataRoute } from "next";
import type { Route } from "./routes.ts";
import { siteConfig as defaultSiteConfig } from "../site-config.ts";
import type { ArticleEntry, SiteConfig } from "../types.ts";
import { absoluteUrl, homeHref, pageHref } from "./urls.ts";

// Builds the site's sitemap directly from the route table, so the
// sitemap's URLs and alternates cannot drift from servedPaths.
// Redirect stubs and redirect-backed old paths are excluded.
export function buildSitemap(
  table: ReadonlyMap<string, Route>,
  config: SiteConfig = defaultSiteConfig,
): MetadataRoute.Sitemap {
  const { defaultLanguage, supportedLanguages } = config;
  const urls: MetadataRoute.Sitemap = [];

  // The default language's home page is pinned first, with every
  // declared language's home as its alternates.
  const homeLanguages: Record<string, string> = {};
  for (const language of supportedLanguages) {
    if (table.has(language === defaultLanguage ? "" : language)) {
      homeLanguages[language] = absoluteUrl(homeHref(language));
    }
  }
  homeLanguages["x-default"] = absoluteUrl(homeHref(defaultLanguage));
  urls.push({
    url: absoluteUrl(homeHref(defaultLanguage)),
    alternates: { languages: homeLanguages },
  });

  // Group article routes by slug. Each route in the table whose entry
  // is a real article (not a redirect) contributes one language version.
  const versionsBySlug = new Map<
    string,
    { lang: string; entry: ArticleEntry; path: string }[]
  >();
  for (const [path, route] of table) {
    if (route.type !== "article" || route.entry.data.kind !== "article") {
      continue;
    }
    const entry = route.entry as ArticleEntry;
    const versions = versionsBySlug.get(entry.data.slug) ?? [];
    versions.push({ lang: route.lang, entry, path });
    versionsBySlug.set(entry.data.slug, versions);
  }

  const groups = [...versionsBySlug.entries()].map(([slug, versions]) => {
    const hrefOf = (version: { entry: ArticleEntry }): string =>
      absoluteUrl(
        pageHref(
          version.entry.data.language,
          slug,
          version.entry.data.translation ?? false,
        ),
      );

    const original = versions.find((v) => !v.entry.data.translation);
    const base = original ?? versions[0];
    if (!base) throw new Error(`article ${slug} has no language versions`);

    const ordered = [...versions].sort(
      (a, b) =>
        supportedLanguages.indexOf(a.lang) - supportedLanguages.indexOf(b.lang),
    );
    const languages: Record<string, string> = {};
    for (const version of ordered) {
      languages[version.lang] = hrefOf(version);
    }
    languages["x-default"] = hrefOf(base);

    return {
      slug,
      date: base.entry.data.modified_date,
      entry: {
        url: hrefOf(base),
        lastModified: base.entry.data.modified_date,
        alternates: { languages },
      } satisfies MetadataRoute.Sitemap[number],
    };
  });

  groups.sort((a, b) => {
    const byDate = Temporal.Instant.compare(b.date, a.date);
    return byDate !== 0 ? byDate : a.slug.localeCompare(b.slug);
  });

  for (const group of groups) {
    urls.push(group.entry);
  }
  return urls;
}
