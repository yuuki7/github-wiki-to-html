/**
 * The language matrix of the build and the link routes it gives each
 * language, with the checks that refuse an incomplete or ambiguous one.
 * @packageDocumentation
 */

import { normalizeLanguage } from "../language.ts";
import type { WikiMetaRow } from "../meta/index.ts";
import type { WikiLinkRoutes } from "../markdown/index.ts";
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
export const getVersionMap = (originals: ReadonlyMap<string, WikiOriginalPage>): WikiVersionMap => {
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
};

/**
 * Every language with output.
 * @param versions - The version map.
 * @param translations - The translations.
 * @param siteLanguage - The site's language, when it has one.
 * @returns The languages, sorted.
 */
export const getActiveLanguages = (
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  siteLanguage: string | null,
): string[] => {
  const languages = new Set<string>();
  for (const byLanguage of versions.values()) {
    for (const language of byLanguage.keys()) {
      languages.add(language);
    }
  }
  if (siteLanguage) {
    languages.add(siteLanguage);
  }
  return [...languages].sort();
};

/**
 * Refuses a page or alias slug that names an emitted language.
 * @param originals - The original pages.
 * @param meta - The META rows.
 * @param languages - The languages emitted.
 */
export const verifyNoLanguageCollisions = (
  originals: ReadonlyMap<string, WikiOriginalPage>,
  meta: ReadonlyMap<string, WikiMetaRow>,
  languages: readonly string[],
): void => {
  const codes = languages.map((code) => code.toLowerCase());
  for (const slug of originals.keys()) {
    if (codes.includes(slug.toLowerCase())) {
      throw new WikiError(`page slug ${JSON.stringify(slug)} collides with a language code`);
    }
  }
  for (const row of meta.values()) {
    if (row.redirectTo !== null && codes.includes(row.slug.toLowerCase())) {
      throw new WikiError(`alias slug ${JSON.stringify(row.slug)} collides with a language code`);
    }
  }
};

/**
 * The link routes of every emitted language.
 * @param languages - The languages emitted.
 * @param versions - The version map.
 * @param meta - The META rows.
 * @param supportedLanguages - The declared languages.
 * @returns Language to slug to the URL prefix its links use.
 */
export const getRoutesByLanguage = (
  languages: readonly string[],
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  meta: ReadonlyMap<string, WikiMetaRow>,
  supportedLanguages: readonly string[],
): Map<string, WikiLinkRoutes> => {
  const result = new Map<string, WikiLinkRoutes>();
  for (const language of languages) {
    const routes = new Map<string, string>();
    for (const [slug, byLanguage] of versions) {
      routes.set(slug, getRoutePrefix(byLanguage, language));
    }
    for (const row of meta.values()) {
      if (row.redirectTo === null) {
        continue;
      }
      const ownLanguage = normalizeLanguage(row.language, null, supportedLanguages);
      routes.set(row.slug, ownLanguage === language ? "" : `/${language}`);
    }
    result.set(language, routes);
  }
  return result;
};

/**
 * The URL prefix of a page linked from this language: the language prefix for
 * a translation, empty for the original. A declared language with no version
 * throws (completeness is checked first); an undeclared one links the original.
 */
const getRoutePrefix = (byLanguage: ReadonlyMap<string, boolean>, language: string): string =>
  byLanguage.get(language) ? `/${language}` : "";

/**
 * The link routes of one language: for each old name, the directory its links
 * use from a page in this language (its own language's, at the root, or the
 * reader's). Other pages sit at the root.
 * @param meta - The META.md rows.
 * @param language - The reading language.
 * @param supportedLanguages - The site's declared languages.
 * @returns Slug to URL prefix.
 */
export const getLanguageRoutes = (
  meta: ReadonlyMap<string, WikiMetaRow>,
  language: string,
  supportedLanguages: readonly string[],
): WikiLinkRoutes => {
  const routes = new Map<string, string>();
  for (const row of meta.values()) {
    if (row.redirectTo !== null) {
      const own = normalizeLanguage(row.language, null, supportedLanguages);
      routes.set(row.slug, own === language ? "" : `/${language}`);
    }
  }
  return routes;
};
