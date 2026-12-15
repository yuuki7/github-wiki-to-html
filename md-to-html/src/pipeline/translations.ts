/**
 * The translations directory: agent-written GFM translations of the converted
 * pages, merged as entries beside their originals. A translation is never wiki
 * source: its body is GFM, and only its internal links are re-routed.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";
import { isSafeSlug, isSpecial, getTitle } from "@wikinder/github-wiki/format";
import type { ArticleEntry, PageEntry, SpecialData } from "./content.ts";
import { interpretLanguage } from "../i18n/language.ts";
import { rerouteLinks } from "./links.ts";

/** One translation file, as read. */
interface TranslationFile {
  slug: string;
  language: string;
  title: string | null;
  body: string;
  special: boolean;
  // The original's file, whose directory holds the images the
  // translation's body references by relative name.
  originalFilePath: string;

  // A special translation carries its original's META label, as an
  // article translation carries the whole front matter.
  label?: SpecialData["label"];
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

/** The originals a translation may belong to, by kind: a redirect sharing
 * an article's slug is not its original, and never shadows it. */
interface Originals {
  articles: Map<string, ArticleEntry>;
  specials: Map<string, PageEntry[]>;
}

const indexOriginals = (originals: readonly PageEntry[]): Originals => {
  const articles = new Map<string, ArticleEntry>();
  const specials = new Map<string, PageEntry[]>();
  for (const entry of originals) {
    if (entry.data.type === "article" && !entry.data.translation) {
      const seen = articles.get(entry.data.slug);
      if (seen) {
        throw new Error(
          `translations: ${entry.data.slug} has two originals, ${seen.filePath} and ${entry.filePath}`,
        );
      }
      articles.set(entry.data.slug, entry as ArticleEntry);
    } else if (entry.data.type === "special") {
      const list = specials.get(entry.data.slug) ?? [];
      list.push(entry);
      specials.set(entry.data.slug, list);
    }
  }
  return { articles, specials };
};

/**
 * Reads the translation files, refusing one that cannot belong.
 * @param dir - The directory, one subdirectory per language.
 * @param originals - The original entries, indexed by kind.
 * @param supportedLanguages - The site's declared languages.
 * @param siteLanguage - The site's language, which may not restate specials.
 * @returns The files that belong.
 */
const readTranslationFiles = (
  dir: string,
  originals: Originals,
  supportedLanguages: readonly string[],
  siteLanguage: string | null,
): TranslationFile[] => {
  const files: TranslationFile[] = [];
  const seen = new Map<string, string>();
  for (const entry of fs.readdirSync(dir).sort()) {
    const languageDir = path.join(dir, entry);
    if (!fs.statSync(languageDir).isDirectory()) {
      continue;
    }

    // The directory names a language as written; the site interprets it,
    // so a region variant (zh-TW, en-US) is its declared language.
    const interpreted = interpretLanguage(entry, supportedLanguages);
    const language =
      supportedLanguages.length === 0 || supportedLanguages.includes(interpreted)
        ? interpreted
        : null;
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

      // Two spellings of one translation (directories interpreting to one
      // language, names normalizing to one slug) are one file too many.
      const key = `${language}/${slug}`;
      const duplicate = seen.get(key);
      if (duplicate !== undefined) {
        throw new Error(
          `translations: duplicate translation ${key}.md, as ${duplicate} and ${entry}/${name}`,
        );
      }
      seen.set(key, `${entry}/${name}`);
      const special = isSpecial(slug);
      let label: SpecialData["label"];
      let originalFilePath = "";
      if (special) {
        if (language === siteLanguage) {
          throw new Error(
            `translations: ${language}/${slug}.md restates a special page in its own language`,
          );
        }
        const originalSpecials = originals.specials.get(slug) ?? [];
        if (originalSpecials.length === 0) {
          throw new Error(`translations: ${language}/${slug}.md has no original page`);
        }
        if (originalSpecials.some((original) => original.data.language === language)) {
          throw new Error(
            `translations: ${language}/${slug}.md restates a special page in its own language`,
          );
        }
        const original =
          originalSpecials.find(
            (candidate) =>
              candidate.data.language === siteLanguage || candidate.data.language === undefined,
          ) ?? originalSpecials[0];
        label = original?.data.type === "special" ? original.data.label : undefined;
        originalFilePath = original?.filePath ?? "";
      } else {
        const original = originals.articles.get(slug);
        if (!original) {
          throw new Error(`translations: ${language}/${slug}.md has no original page`);
        }
        if (original.data.language === language) {
          throw new Error(
            `translations: ${language}/${slug}.md is in the same language as the original page`,
          );
        }
        originalFilePath = original.filePath;
      }
      const { title, body } = splitTranslationSource(
        fs.readFileSync(path.join(languageDir, name), "utf8"),
      );
      files.push({ slug, language, title, body, special, label, originalFilePath });
    }
  }
  return files;
};

/**
 * Which languages each served page exists in.
 * @param originals - The original entries, indexed by kind.
 * @param files - The translation files.
 * @returns Slug to language to whether that version is a translation:
 * true for a translation, false for the original itself. An unpublished
 * page is unserved in every language, so it has no version here.
 */
const versionMatrix = (
  originals: Originals,
  files: readonly TranslationFile[],
): Map<string, Map<string, boolean>> => {
  const versions = new Map<string, Map<string, boolean>>();
  const record = (slug: string, language: string, translation: boolean): void => {
    const byLanguage = versions.get(slug) ?? new Map<string, boolean>();
    byLanguage.set(language, translation);
    versions.set(slug, byLanguage);
  };
  for (const entry of originals.articles.values()) {
    if (entry.data.label !== "unpublished") {
      record(entry.data.slug, entry.data.language, false);
    }
  }
  for (const file of files) {
    if (!file.special && originals.articles.get(file.slug)?.data.label !== "unpublished") {
      record(file.slug, file.language, true);
    }
  }
  return versions;
};

/**
 * The link routes of one language: the prefix of each page's version.
 * @param versions - The version matrix.
 * @param language - The reading language.
 * @returns Slug to URL prefix: the language only when a translation is
 * served there; an original lives at the root in every reading language.
 */
const getLinkRoutes = (
  versions: ReadonlyMap<string, ReadonlyMap<string, boolean>>,
  language: string,
): Map<string, string> => {
  const routes = new Map<string, string>();
  for (const [slug, byLanguage] of versions) {
    if (byLanguage.get(language) === true) {
      routes.set(slug, `/${language}`);
    } else if ([...byLanguage.keys()].includes(slug)) {
      // A language-named slug's original is prefixed with its own
      // language; the root URL is that language's home.
      const original = [...byLanguage].find(([, translation]) => !translation)?.[0];
      routes.set(slug, original ? `/${original}` : "");
    } else {
      routes.set(slug, "");
    }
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
  const indexed = indexOriginals(originals);
  const files = readTranslationFiles(translationsDir, indexed, supportedLanguages, siteLanguage);
  const versions = versionMatrix(indexed, files);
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
    const assetDir = path.dirname(file.originalFilePath);
    if (file.special) {
      return {
        id,
        filePath,
        assetDir,
        data: {
          type: "special",
          title: getTitle(file.slug),
          slug: file.slug,
          language: file.language,
          ...(file.label === undefined ? {} : { label: file.label }),
        },
        body,
      };
    }
    const original = indexed.articles.get(file.slug);
    if (!original) {
      throw new Error(`translations: ${file.language}/${file.slug}.md has no original page`);
    }
    return {
      id,
      filePath,
      assetDir,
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
