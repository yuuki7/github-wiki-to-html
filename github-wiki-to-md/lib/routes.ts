/**
 * The language matrix of the build and the link routes it gives each
 * language, with the checks that refuse an incomplete or ambiguous one.
 * @packageDocumentation
 */

import type { WikiMetaRow } from "./meta/row.ts";
import { toLanguageDirectory } from "./language.ts";
import type { WikiLinkRoutes } from "./markdown/index.ts";
import { WikiError } from "./errors.ts";
import { getBasenameSlug, type WikiOriginalPage } from "./page-reading.ts";

/** Which languages each page exists in: slug to language, true for a translation. */
export type WikiVersionMap = Map<string, Map<string, boolean>>;

/**
 * Which languages each page exists in.
 * @param originals - The original pages.
 * @param translations - The translations.
 * @returns Slug to language to "is a translation".
 */
export function getVersionMap(originals: ReadonlyMap<string, WikiOriginalPage>): WikiVersionMap {
  const versions = new Map<string, Map<string, boolean>>();
  for (const original of originals.values()) {
    const slug = getBasenameSlug(original.page);
    const byLanguage = versions.get(slug) ?? new Map<string, boolean>();
    if (original.language) {
      byLanguage.set(original.language, false);
    }
    versions.set(slug, byLanguage);
  }
  return versions;
}

/**
 * Every language with output.
 * @param versions - The version map.
 * @param translations - The translations.
 * @param siteLanguage - The site's language, when it has one.
 * @returns The languages, sorted.
 */
export function getActiveLanguages(
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  siteLanguage: string | null,
): string[] {
  const languages = new Set<string>();
  for (const byLanguage of versions.values()) {
    for (const language of byLanguage.keys()) {
      languages.add(language);
    }
  }
  const site = toLanguageDirectory(siteLanguage);
  if (site) {
    languages.add(site);
  }
  return [...languages].sort();
}

/**
 * The link routes of every emitted language.
 * @param languages - The languages emitted.
 * @param versions - The version map.
 * @param meta - The META rows.
 * @param translationLanguages - The declared languages.
 * @returns Language to slug to the URL prefix its links use.
 */
export function getRoutesByLanguage(
  languages: readonly string[],
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  meta: ReadonlyMap<string, WikiMetaRow>,
): Map<string, WikiLinkRoutes> {
  const result = new Map<string, WikiLinkRoutes>();
  for (const language of languages) {
    const routes = new Map<string, string>();
    for (const [slug, byLanguage] of versions) {
      routes.set(slug, getRoutePrefix(slug, byLanguage, language, languages));
    }
    for (const row of meta.values()) {
      if (row.redirectTo === null) {
        continue;
      }
      const ownLanguage = toLanguageDirectory(row.language) ?? "";
      // A language-named alias has no root form (that URL is a home);
      // its prefixed form serves in every language.
      routes.set(
        row.slug,
        languages.includes(row.slug) || (ownLanguage !== "" && ownLanguage !== language)
          ? `/${language}`
          : "",
      );
    }
    result.set(language, routes);
  }
  return result;
}

/**
 * The URL prefix of a page linked from this language: the language prefix for
 * a translation, empty for the original. A language-named slug's original
 * is prefixed with its own language, since the root URL is a home. An
 * undeclared language links the original.
 */
function getRoutePrefix(
  slug: string,
  byLanguage: ReadonlyMap<string, boolean>,
  language: string,
  languages: readonly string[],
): string {
  if (byLanguage.get(language)) {
    return `/${language}`;
  }
  if (languages.includes(slug)) {
    const original = [...byLanguage].find(([, translation]) => !translation)?.[0];
    return original ? `/${original}` : "";
  }
  return "";
}

/**
 * The link routes of one language: for each old name, the directory its links
 * use from a page in this language (its own language's, at the root, or the
 * reader's). Other pages sit at the root.
 * @param meta - The META.md rows.
 * @param language - The reading language.
 * @param translationLanguages - The site's declared languages.
 * @returns Slug to URL prefix.
 */
export function getLanguageRoutes(
  meta: ReadonlyMap<string, WikiMetaRow>,
  language: string,
): WikiLinkRoutes {
  const routes = new Map<string, string>();
  for (const row of meta.values()) {
    if (row.redirectTo !== null) {
      const own = toLanguageDirectory(row.language) ?? "";
      routes.set(row.slug, own === "" || own === language ? "" : `/${language}`);
    }
  }
  return routes;
}
