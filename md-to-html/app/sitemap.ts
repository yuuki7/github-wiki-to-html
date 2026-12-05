import type { MetadataRoute } from "next";
import { getEntries } from "../lib/content";
import { absoluteUrl, homeHref, pageHref } from "../lib/urls";
import { defaultLanguage, supportedLanguages } from "../lib/site-config";
import type { ArticleEntry } from "../lib/types";

// The site's sitemap: one entry for the home page, then one
// entry per article, newest updated first. An entry's URL is
// the page's original version, and the entry names every
// language version of the page once, as its alternates, with
// the original as the default. The versions are not entries of
// their own: giving each version an entry with the same list
// of alternates would repeat the list once per version and
// grow this file by the square of the language count, while
// the pages' heads already declare the versions reciprocally.
// Redirect stubs are not pages and are not listed. The
// framework serializes this into sitemap.xml.

export const dynamic = "force-static";

export default function sitemap(): MetadataRoute.Sitemap {
  const entries = getEntries();
  const urls: MetadataRoute.Sitemap = [];

  // The home page: the top page — the default language's home —
  // as the single entry, pinned first. The other languages'
  // homes are its alternates. Special pages carry no dates, so
  // the entry has no lastModified.
  const homeLanguages: Record<string, string> = {};
  for (const language of supportedLanguages) {
    homeLanguages[language] = absoluteUrl(homeHref(language));
  }
  homeLanguages["x-default"] = absoluteUrl(homeHref(defaultLanguage));
  urls.push({
    url: absoluteUrl(homeHref(defaultLanguage)),
    alternates: { languages: homeLanguages },
  });

  // Articles, grouped by slug: one entry per article, however
  // many languages it has versions in. A translation inherits
  // the original's dates, so a group has one date: the
  // article's last update.
  const articleEntries = entries.filter(
    (entry): entry is ArticleEntry => entry.data.kind === "article",
  );
  const versionsBySlug = new Map<string, ArticleEntry[]>();
  for (const entry of articleEntries) {
    const versions = versionsBySlug.get(entry.data.slug) ?? [];
    versions.push(entry);
    versionsBySlug.set(entry.data.slug, versions);
  }
  const groups = [...versionsBySlug.entries()].map(([slug, versions]) => {
    const hrefOf = (version: ArticleEntry): string =>
      absoluteUrl(
        pageHref(
          version.data.language,
          slug,
          version.data.translation ?? false,
        ),
      );
    const original = versions.find((version) => !version.data.translation);
    const base = original ?? versions[0];
    if (!base) throw new Error(`article ${slug} has no language versions`);
    // The versions in the site's language order, the same order
    // the pages' heads list them in.
    const ordered = [...versions].sort(
      (a, b) =>
        supportedLanguages.indexOf(a.data.language) -
        supportedLanguages.indexOf(b.data.language),
    );
    const languages: Record<string, string> = {};
    for (const version of ordered) {
      languages[version.data.language] = hrefOf(version);
    }
    languages["x-default"] = hrefOf(base);
    return {
      slug,
      date: base.data.modified_date,
      url: {
        url: hrefOf(base),
        lastModified: base.data.modified_date,
        alternates: { languages },
      } satisfies MetadataRoute.Sitemap[number],
    };
  });
  // Newest updated first. Dates compare as the instants they
  // are, never as strings; equal dates fall back to the slug,
  // to keep the output deterministic.
  groups.sort((a, b) => {
    const byDate = Temporal.Instant.compare(b.date, a.date);
    return byDate !== 0 ? byDate : a.slug.localeCompare(b.slug);
  });
  for (const group of groups) {
    urls.push(group.url);
  }
  return urls;
}
