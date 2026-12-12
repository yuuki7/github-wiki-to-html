import { normalizeLanguage } from "../language.ts";
import type { MetaRow } from "../meta/index.ts";
import type { LinkRoutes } from "../tags/index.ts";
import { WikiError } from "./errors.ts";
import { basenameSlug, type OriginalPage } from "./pages.ts";
import type { TranslationRecord } from "./translations.ts";

/** Which languages each page exists in: slug -> language -> true for a translation, false for the original. */
export type VersionMap = Map<string, Map<string, boolean>>;

/** The language matrix of the build, from the originals and the translations. */
/**
 * Which languages each page exists in.
 * @param originals The original pages.
 * @param translations The translations.
 * @returns Slug to language to "is a translation".
 */
export const versionMap = (
  originals: ReadonlyMap<string, OriginalPage>,
  translations: readonly TranslationRecord[],
): VersionMap => {
  const versions = new Map<string, Map<string, boolean>>();
  for (const original of originals.values()) {
    const slug = basenameSlug(original.page);
    const byLanguage = versions.get(slug) ?? new Map<string, boolean>();
    byLanguage.set(original.language, false);
    versions.set(slug, byLanguage);
  }
  for (const record of translations) {
    if (record.special) {
      continue;
    }
    const byLanguage = versions.get(record.slug) ?? new Map<string, boolean>();
    byLanguage.set(record.language, true);
    versions.set(record.slug, byLanguage);
  }
  return versions;
};

/** Every language with article, special or asset output: the pages' languages and the site language. */
/**
 * Every language with output.
 * @param versions The version map.
 * @param translations The translations.
 * @param siteLanguage The site's language, when it has one.
 * @returns The languages, sorted.
 */
export const activeLanguages = (
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  translations: readonly TranslationRecord[],
  siteLanguage: string | null,
): string[] => {
  const languages = new Set<string>();
  for (const byLanguage of versions.values()) {
    for (const language of byLanguage.keys()) {
      languages.add(language);
    }
  }
  for (const record of translations) {
    languages.add(record.language);
  }
  if (siteLanguage) {
    languages.add(siteLanguage);
  }
  return [...languages].sort();
};

/** Refuses a page or alias slug that names a language this build emits: the first path segment would be ambiguous. */
/**
 * Refuses a page or alias slug that names an emitted language.
 * @param originals The original pages.
 * @param meta The META rows.
 * @param languages The languages emitted.
 */
export const verifyNoLanguageCollisions = (
  originals: ReadonlyMap<string, OriginalPage>,
  meta: ReadonlyMap<string, MetaRow>,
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
/**
 * Refuses a missing version in a declared language.
 * @param versions The version map.
 * @param translations The translations.
 * @param supportedLanguages The declared set; none declared, nothing required.
 * @param siteLanguage The site's language, counting as the specials' version.
 * @param rootNames The root file names, for whether Home or _Footer exist.
 */
export const verifyTranslationCompleteness = (
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  translations: readonly TranslationRecord[],
  supportedLanguages: readonly string[],
  siteLanguage: string | null,
  rootNames: ReadonlySet<string>,
): void => {
  if (supportedLanguages.length === 0) {
    return;
  }
  const missing: string[] = [];
  for (const [slug, byLanguage] of versions) {
    for (const language of supportedLanguages) {
      if (!byLanguage.has(language)) {
        missing.push(`${slug} (${language})`);
      }
    }
  }
  for (const name of ["Home", "_Footer"]) {
    if (!rootNames.has(`${name}.md`)) {
      continue;
    }
    const present = translations
      .filter((record) => record.special && record.slug === name)
      .map((record) => record.language);
    if (siteLanguage) {
      present.push(siteLanguage);
    }
    for (const language of supportedLanguages) {
      if (!present.includes(language)) {
        missing.push(`${name} (${language})`);
      }
    }
  }
  if (missing.length > 0) {
    throw new WikiError(`missing translations: ${missing.sort().join(", ")}`);
  }
};

/**
/**
 * The link routes of every emitted language.
 * @param languages The languages emitted.
 * @param versions The version map.
 * @param meta The META rows.
 * @param supportedLanguages The declared languages.
 * @returns Language to slug to the URL prefix its links use.
 */
export const routesByLanguage = (
  languages: readonly string[],
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  meta: ReadonlyMap<string, MetaRow>,
  supportedLanguages: readonly string[],
): Map<string, LinkRoutes> => {
  const result = new Map<string, LinkRoutes>();
  for (const language of languages) {
    const routes = new Map<string, string>();
    for (const [slug, byLanguage] of versions) {
      routes.set(slug, routePrefix(slug, byLanguage, language, supportedLanguages));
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
const routePrefix = (
  slug: string,
  byLanguage: ReadonlyMap<string, boolean>,
  language: string,
  supportedLanguages: readonly string[],
): string => {
  const isTranslation = byLanguage.get(language);
  if (isTranslation === undefined) {
    if (!supportedLanguages.includes(language)) {
      return "";
    }
    throw new WikiError(`no ${language} version of page ${slug} to route to`);
  }
  return isTranslation ? `/${language}` : "";
};
