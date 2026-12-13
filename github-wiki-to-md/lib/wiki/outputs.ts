/**
 * The page outputs: an article's front matter, the special pages, the
 * translations, and the redirect rows.
 * @packageDocumentation
 */

import type { MetaRow } from "../meta/index.ts";
import { normalizeLanguage } from "../language.ts";
import { slugForTitle, titleForSlug } from "../slugs.ts";
import type { LinkRoutes } from "../markdown/index.ts";
import { authorAndDates, renderFrontMatter, renderPage } from "./front-matter.ts";
import { basenameSlug } from "./pages.ts";
import type { OutputHost } from "./output-host.ts";

/**
 * An article's front matter.
 * @param host - The wiki.
 * @param page - The page file name.
 * @param meta - The META rows.
 * @param language - The page's effective language.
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
  return renderFrontMatter(data);
};

/** A page's author and dates: its META row, or git history; with neither, the build fails. */

/**
 * A special page's output, in the site's language when it has one.
 * @param host - The wiki.
 * @param name - The page name (`Home`, `_Footer`).
 * @param fileName - Its file name.
 * @param routes - The language's link routes.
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
  return `${renderFrontMatter(data)}---\n\n${renderPage(host, fileName, routes)}`;
};

/**
 * A translated special page's output.
 * @param host - The wiki.
 * @param record - The translation.
 * @param routes - The language's link routes.
 * @returns Front matter, then the rendered body.
 */

/**
 * A translated article's output.
 * @param host - The wiki.
 * @param record - The translation.
 * @param original - The page it translates, by slug.
 * @param meta - The META rows.
 * @param routes - The language's link routes.
 * @returns Front matter, then the rendered body.
 */

/**
 * One redirect page per redirect row.
 * @param host - The wiki.
 * @param meta - The META rows.
 * @returns Output path to content, in each row's normalized language directory.
 */

/**
 * One redirect page per redirect row.
 * @param host - The wiki.
 * @param meta - The META rows.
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
    outputs.set(`${language}/${row.slug}.md`, `${renderFrontMatter(data)}---\n\n`);
  }
  return outputs;
};
