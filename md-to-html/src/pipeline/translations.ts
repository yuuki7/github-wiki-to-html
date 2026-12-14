/**
 * The translations directory: agent-written GFM translations of the converted
 * pages, merged as entries beside their originals. A translation is never wiki
 * source: its body is GFM, and only its internal links are re-routed.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";
import { isSafeSlug, isDefaultSpecialPage, getTitle } from "@wikinder/github-wiki/format";
import type { PageEntry } from "./content.ts";
import { rerouteLinks } from "./links.ts";

/** One translation file, as read. */
interface TranslationFile {
  slug: string;
  language: string;
  title: string | null;
  body: string;
  special: boolean;
}

const basenameSlug = (file: string): string => path.basename(file, ".md");

/**
 * Reads a front matter `title:` line, removing one layer of matching quotes.
 * @param line - The line, starting with `title:`.
 * @returns The title, or null when it is empty.
 */
const translationTitle = (line: string): string | null => {
  let value = line.slice("title:".length).trim();
  if (value === "") {
    return null;
  }
  const quoted =
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")));
  if (quoted) {
    value = value.slice(1, -1);
  }
  return value === "" ? null : value;
};

/**
 * Splits a translation file into its optional front matter title and its
 * body. The front matter is the block between `---` lines at the very start;
 * only its title line is read.
 * @param source - The file's text.
 * @returns The title, when there is one, and the body.
 */
const splitTranslationSource = (source: string): { title: string | null; body: string } => {
  const content = source.replaceAll(/\r\n?/gu, "\n");
  if (!content.startsWith("---\n")) {
    return { title: null, body: content };
  }
  const lines = content
    .split("\n")
    .map((line, index, all) => (index === all.length - 1 ? line : `${line}\n`));
  let closing: number | null = null;
  for (let i = 1; i < lines.length; i += 1) {
    if (lines[i] === "---\n") {
      closing = i;
      break;
    }
  }
  if (closing === null) {
    return { title: null, body: content };
  }
  const frontLines = lines.slice(1, closing);
  const body = lines
    .slice(closing + 1)
    .join("")
    .replace(/^\n/u, "");
  const titleLine = frontLines.find((line) => line.startsWith("title:"));
  return { title: titleLine ? translationTitle(titleLine) : null, body };
};

/**
 * Reads the translation files, refusing one that cannot belong.
 * @param dir - The directory, one subdirectory per language.
 * @param originals - The original entries, by slug.
 * @param supportedLanguages - The site's declared languages.
 * @param siteLanguage - The site's language, which may not restate specials.
 * @returns The files that belong.
 */
const readTranslationFiles = (
  dir: string,
  originals: ReadonlyMap<string, PageEntry>,
  supportedLanguages: readonly string[],
  siteLanguage: string | null,
): TranslationFile[] => {
  const files: TranslationFile[] = [];
  for (const entry of fs.readdirSync(dir).sort()) {
    const languageDir = path.join(dir, entry);
    if (!fs.statSync(languageDir).isDirectory()) {
      continue;
    }
    // The language is the directory's name, as the site declares it:
    // interpreting a code is the site's own business (src/i18n/).
    const language =
      supportedLanguages.length === 0 || supportedLanguages.includes(entry) ? entry : null;
    if (language === null) {
      throw new Error(`translations: ${entry}/ names a language the site does not support`);
    }
    for (const name of fs.readdirSync(languageDir).sort()) {
      if (!name.endsWith(".md")) {
        continue;
      }
      // A file name read from disk may come back decomposed (NFD) on macOS,
      // where the wiki's names are composed (NFC); normalize before comparing.
      const slug = basenameSlug(name).normalize("NFC");
      if (!isSafeSlug(slug)) {
        throw new Error(`translations: ${language}/${slug}.md is not a safe page name`);
      }
      const special = isDefaultSpecialPage(slug);
      const original = originals.get(slug);
      if (special) {
        if (language === siteLanguage) {
          throw new Error(
            `translations: ${language}/${slug}.md restates a special page in its own language`,
          );
        }
      } else if (!original) {
        throw new Error(`translations: ${language}/${slug}.md has no original page`);
      } else if (original.data.language === language) {
        throw new Error(
          `translations: ${language}/${slug}.md is in the same language as the original page`,
        );
      }
      const { title, body } = splitTranslationSource(
        fs.readFileSync(path.join(languageDir, name), "utf8"),
      );
      files.push({ slug, language, title, body, special });
    }
  }
  return files;
};

/**
 * Which languages each page exists in.
 * @param originals - The original entries.
 * @param files - The translation files.
 * @returns Slug to language to true (a translation).
 */
const versionMatrix = (
  originals: readonly PageEntry[],
  files: readonly TranslationFile[],
): Map<string, Map<string, boolean>> => {
  const versions = new Map<string, Map<string, boolean>>();
  for (const entry of originals) {
    if (entry.data.type !== "article") {
      continue;
    }
    const byLanguage = versions.get(entry.data.slug) ?? new Map<string, boolean>();
    byLanguage.set(entry.data.language, false);
    versions.set(entry.data.slug, byLanguage);
  }
  for (const file of files) {
    if (!file.special) {
      const byLanguage = versions.get(file.slug) ?? new Map<string, boolean>();
      byLanguage.set(file.language, true);
      versions.set(file.slug, byLanguage);
    }
  }
  return versions;
};

/**
 * The link routes of one language: the prefix of each page's version.
 * @param versions - The version matrix.
 * @param language - The reading language.
 * @returns Slug to URL prefix (the language when it has a version).
 */
const getLinkRoutes = (
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  language: string,
): Map<string, string> => {
  const routes = new Map<string, string>();
  for (const [slug, byLanguage] of versions) {
    routes.set(slug, byLanguage.has(language) ? `/${language}` : "");
  }
  return routes;
};

/**
 * The translated entries, beside the originals.
 * @param translationsDir - The directory, or null for none.
 * @param originals - The original entries.
 * @param supportedLanguages - The site's declared languages.
 * @param siteLanguage - The site's language.
 * @returns One entry per translation file.
 */
export const readTranslations = (
  translationsDir: string | null,
  originals: readonly PageEntry[],
  supportedLanguages: readonly string[],
  siteLanguage: string | null,
): PageEntry[] => {
  if (translationsDir === null) {
    return [];
  }
  if (!fs.statSync(translationsDir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new Error(`translations directory not found: ${translationsDir}`);
  }
  const bySlug = new Map<string, PageEntry>();
  for (const entry of originals) {
    bySlug.set(entry.data.slug, entry);
  }
  const files = readTranslationFiles(translationsDir, bySlug, supportedLanguages, siteLanguage);
  const versions = versionMatrix(originals, files);
  const routesByLanguage = new Map<string, Map<string, string>>();
  const routesOf = (language: string): Map<string, string> => {
    let routes = routesByLanguage.get(language);
    if (!routes) {
      routes = getLinkRoutes(versions, language);
      routesByLanguage.set(language, routes);
    }
    return routes;
  };

  return files.map((file): PageEntry => {
    const body = rerouteLinks(file.body, routesOf(file.language), supportedLanguages);
    const id = `${file.language}/${file.slug}`;
    const filePath = path.join("md-translations", file.language, `${file.slug}.md`);
    if (file.special) {
      return {
        id,
        filePath,
        data: {
          type: "special",
          title: getTitle(file.slug),
          slug: file.slug,
          language: file.language,
        },
        body,
      };
    }
    const original = bySlug.get(file.slug);
    if (!original || original.data.type !== "article") {
      throw new Error(`translations: ${file.language}/${file.slug}.md has no original page`);
    }
    return {
      id,
      filePath,
      data: {
        ...original.data,
        title: file.title ?? getTitle(file.slug),
        language: file.language,
        original_language: original.data.language,
        translation: true,
      },
      body,
    };
  });
};
