// The page outputs: an article's front matter, the special pages, the
// translations, and the redirect rows.

import type { MetaRow } from "../meta/index.ts";
import { normalizeLanguage } from "../language.ts";
import { slugForTitle, titleForSlug } from "../slugs.ts";
import { type LinkRoutes, render } from "../tags/index.ts";
import { WikiError } from "./errors.ts";
import { authorAndDates, frontMatterBlock, renderPage } from "./front-matter.ts";
import { basenameSlug } from "./pages.ts";
import type { OutputHost } from "./output-host.ts";
import type { OriginalPage } from "./pages.ts";
import type { TranslationRecord } from "./translations.ts";

/** An article's front matter, from its META row or its git history. */
/**
 * An article's front matter.
 * @param host The wiki.
 * @param page The page file name.
 * @param meta The META rows.
 * @param language The page's effective language.
 * @returns The YAML block, the opening `---` included.
 */
export const articleFrontMatter = (
  host: OutputHost,
  page: string,
  meta: ReadonlyMap<string, MetaRow>,
  language: string,
): string => {
  const slug = basenameSlug(page);
  const { author, creationDate, modifiedDate } = authorAndDates(host, page, slug, meta.get(slug));
  const data: Record<string, string | boolean> = {
    kind: "article",
    title: titleForSlug(slug),
    slug,
    author,
    creation_date: creationDate,
    modified_date: modifiedDate,
    language,
  };
  if (host.unlistedPages.has(slug)) {
    data.listed = false;
  }
  return frontMatterBlock(data);
};

/** A page's author and dates: its META row, or git history; with neither, the build fails. */

/** A special page (Home, _Footer) in the site's language, when it has one. */
/**
 * A special page's output, in the site's language when it has one.
 * @param host The wiki.
 * @param name The page name (`Home`, `_Footer`).
 * @param fileName Its file name.
 * @param routes The language's link routes.
 * @returns Front matter, then the rendered body.
 */
export const specialOutput = (
  host: OutputHost,
  name: string,
  fileName: string,
  routes?: LinkRoutes,
): string => {
  const data: Record<string, string | boolean> = {
    kind: "special",
    title: titleForSlug(name),
    slug: name,
  };
  if (host.siteLanguage) {
    data.language = host.siteLanguage;
  }
  return `${frontMatterBlock(data)}---\n\n${renderPage(host, fileName, routes)}`;
};

/** A translated special page (Home, _Footer). */
/**
 * A translated special page's output.
 * @param host The wiki.
 * @param record The translation.
 * @param routes The language's link routes.
 * @returns Front matter, then the rendered body.
 */

/** A translated special page (Home, _Footer). */
/**
 * A translated special page's output.
 * @param host The wiki.
 * @param record The translation.
 * @param routes The language's link routes.
 * @returns Front matter, then the rendered body.
 */
export const translatedSpecialOutput = (
  host: OutputHost,
  record: TranslationRecord,
  routes?: LinkRoutes,
): string => {
  const data: Record<string, string | boolean> = {
    kind: "special",
    title: titleForSlug(record.slug),
    slug: record.slug,
    language: record.language,
  };
  return `${frontMatterBlock(data)}---\n\n${render(record.body, { linkIndex: host.linkIndex(), routes })}`;
};

/** A translated article: the original's metadata, the translation's title, its links in its language. */
/**
 * A translated article's output.
 * @param host The wiki.
 * @param record The translation.
 * @param original The page it translates, by slug.
 * @param meta The META rows.
 * @param routes The language's link routes.
 * @returns Front matter, then the rendered body.
 */

/** A translated article: the original's metadata, the translation's title, its links in its language. */
/**
 * A translated article's output.
 * @param host The wiki.
 * @param record The translation.
 * @param original The page it translates, by slug.
 * @param meta The META rows.
 * @param routes The language's link routes.
 * @returns Front matter, then the rendered body.
 */
export const translatedOutput = (
  host: OutputHost,
  record: TranslationRecord,
  original: OriginalPage | undefined,
  meta: ReadonlyMap<string, MetaRow>,
  routes?: LinkRoutes,
): string => {
  if (!original) {
    throw new WikiError(`translations: ${record.language}/${record.slug}.md has no original page`);
  }
  const { author, creationDate, modifiedDate } = authorAndDates(
    host,
    original.page,
    record.slug,
    meta.get(record.slug),
  );
  const data: Record<string, string | boolean> = {
    kind: "article",
    title: record.title ?? titleForSlug(record.slug),
    slug: record.slug,
    author,
    creation_date: creationDate,
    modified_date: modifiedDate,
    language: record.language,
    original_language: original.language,
    translation: true,
  };
  if (host.unlistedPages.has(record.slug)) {
    data.listed = false;
  }
  const body = render(record.body, { linkIndex: host.linkIndex(), routes });
  return `${frontMatterBlock(data)}---\n\n${body}`;
};

/**
/**
 * One redirect page per redirect row.
 * @param host The wiki.
 * @param meta The META rows.
 * @returns Output path to content, in each row's normalized language directory.
 */

/**
/**
 * One redirect page per redirect row.
 * @param host The wiki.
 * @param meta The META rows.
 * @returns Output path to content, in each row's normalized language directory.
 */
export const redirectOutputs = (
  host: OutputHost,
  meta: ReadonlyMap<string, MetaRow>,
): Map<string, string> => {
  const outputs = new Map<string, string>();
  for (const row of meta.values()) {
    if (row.redirectTo === null) {
      continue;
    }
    const language = normalizeLanguage(row.language, null, host.supportedLanguages) ?? row.language;
    const data: Record<string, string | boolean> = {
      kind: "redirect",
      title: row.title,
      slug: row.slug,
      target_slug: slugForTitle(row.redirectTo),
      language,
    };
    outputs.set(`${language}/${row.slug}.md`, `${frontMatterBlock(data)}---\n\n`);
  }
  return outputs;
};
