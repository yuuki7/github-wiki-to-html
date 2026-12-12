/**
 * The translations directory: one record per file, refused when it cannot
 * belong (unknown language, no original, the original's own language). A
 * translation is GFM, translated from the converted page, never wiki dialect.
 * @packageDocumentation
 */

import fs from "node:fs";
import path from "node:path";
import { normalizeLanguage } from "../language.ts";
import { isSafeSlug } from "../slugs.ts";
import { WikiError } from "./errors.ts";
import { basenameSlug, type OriginalPage } from "./pages.ts";

/** One translation file: the original's slug, its language, its optional title, its body, and whether it restates a special page. */
export interface TranslationRecord {
  /** The original page's slug. */
  slug: string;
  /** The translation's language. */
  language: string;
  /** The translated title, when the file has one. */
  title: string | null;
  /** The translated GFM. */
  body: string;
  /** Whether it restates a special page. */
  special: boolean;
}

/**
 * Reads the translation files supplied as data.
 * @param translationsDir - The directory, one subdirectory per language.
 * @param supportedLanguages - The site's declared languages.
 * @param siteLanguage - The site's language, which may not restate specials.
 * @param originals - The original pages, by slug.
 * @returns The records, or none when no directory was given.
 */
export const loadTranslations = (
  translationsDir: string | null,
  supportedLanguages: readonly string[],
  siteLanguage: string | null,
  originals: ReadonlyMap<string, OriginalPage>,
): TranslationRecord[] => {
  if (translationsDir === null) {
    return [];
  }
  if (!fs.statSync(translationsDir, { throwIfNoEntry: false })?.isDirectory()) {
    throw new WikiError(`translations directory not found: ${translationsDir}`);
  }
  const records: TranslationRecord[] = [];
  for (const entry of fs.readdirSync(translationsDir).sort()) {
    const dir = path.join(translationsDir, entry);
    if (!fs.statSync(dir).isDirectory()) {
      continue;
    }
    const language = normalizeLanguage(entry, null, supportedLanguages);
    if (language === null) {
      continue;
    }
    if (supportedLanguages.length > 0 && !supportedLanguages.includes(language)) {
      throw new WikiError(`translations: ${entry}/ names a language the site does not support`);
    }
    for (const name of fs.readdirSync(dir).sort()) {
      if (name.endsWith(".md")) {
        records.push(translationRecord(path.join(dir, name), language, originals, siteLanguage));
      }
    }
  }
  return records;
};

const translationRecord = (
  file: string,
  language: string,
  originals: ReadonlyMap<string, OriginalPage>,
  siteLanguage: string | null,
): TranslationRecord => {
  // A file name read from disk may come back decomposed (NFD) on macOS,
  // where the wiki's names are composed (NFC); normalize before comparing.
  const slug = basenameSlug(file).normalize("NFC");
  if (!isSafeSlug(slug)) {
    throw new WikiError(`translations: ${language}/${slug}.md is not a safe page name`);
  }
  const special = slug === "Home" || slug === "_Footer";
  if (special) {
    if (language === siteLanguage) {
      throw new WikiError(
        `translations: ${language}/${slug}.md restates a special page in its own language`,
      );
    }
  } else if (!originals.has(slug)) {
    throw new WikiError(`translations: ${language}/${slug}.md has no original page`);
  } else if (originals.get(slug)?.language === language) {
    throw new WikiError(
      `translations: ${language}/${slug}.md is in the same language as the original page`,
    );
  }
  const { title, body } = splitTranslationSource(fs.readFileSync(file, "utf8"));
  return { slug, language, title, body, special };
};

/**
 * Splits a translation file into its optional front matter title and its
 * body. The front matter is the block between `---` lines at the very start;
 * only its title line is read. Without a closing line, the whole file is body.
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

/** Reads a front matter `title:` line, removing one layer of matching quotes. */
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
