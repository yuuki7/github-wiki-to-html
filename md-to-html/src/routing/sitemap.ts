import type { MetadataRoute } from "next";
import type { Route } from "./routes.ts";
import { siteConfig as defaultSiteConfig } from "../site-config.ts";
import type { ArticleEntry } from "../pipeline/content.ts";
import type { SiteConfig } from "../site-config.ts";
import { absoluteUrl, escapeUrlPath, homeHref } from "./urls.ts";

// Sitemap from the route table: the default home and one entry per article
// slug, other languages as alternates; stubs and old names excluded.
export const buildSitemap = (
  table: ReadonlyMap<string, Route>,
  config: SiteConfig = defaultSiteConfig,
): MetadataRoute.Sitemap => {
  const { defaultLanguage, supportedLanguages } = config;
  const urls: MetadataRoute.Sitemap = [];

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

  const versionsBySlug = new Map<string, { lang: string; entry: ArticleEntry; path: string }[]>();
  for (const [path, route] of table) {
    if (route.type === "article" && route.entry.data.type === "article") {
      const entry = route.entry as ArticleEntry;
      const versions = versionsBySlug.get(entry.data.slug) ?? [];
      versions.push({ lang: route.lang, entry, path });
      versionsBySlug.set(entry.data.slug, versions);
    }
  }

  const groups = [...versionsBySlug.entries()].map(([slug, versions]) => {
    // The route table is the truth about where a version lives; a
    // language-named slug's original is prefixed there, not at the root.
    const hrefOf = (version: { path: string }): string =>
      absoluteUrl(`/${version.path.split("/").map(escapeUrlPath).join("/")}`);

    const original = versions.find((v) => !v.entry.data.translation);
    const base = original ?? versions[0];
    if (!base) {
      throw new Error(`article ${slug} has no language versions`);
    }

    const ordered = [...versions].sort(
      (a, b) => supportedLanguages.indexOf(a.lang) - supportedLanguages.indexOf(b.lang),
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

  // Newest first, slug breaking ties.
  groups.sort((a, b) => {
    const byDate = Temporal.Instant.compare(b.date, a.date);
    return byDate === 0 ? a.slug.localeCompare(b.slug) : byDate;
  });

  for (const group of groups) {
    urls.push(group.entry);
  }
  return urls;
};
