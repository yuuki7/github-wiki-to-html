import type { CommitBounds } from "../history.ts";
import { commitIsoTime } from "../history.ts";
import { normalizeLanguage } from "../language.ts";
import type { MetaRow } from "../meta.ts";
import { slugForTitle, titleForSlug } from "../slugs.ts";
import { type LinkIndex, type LinkRoutes, render } from "../tags.ts";
import { stringify as stringifyYaml } from "yaml";
import { WikiError } from "./errors.ts";
import { basenameSlug, type OriginalPage } from "./pages.ts";
import type { TranslationRecord } from "./translations.ts";

/** What rendering a page needs from the wiki, and nothing more. */
export interface OutputHost {
  textFor(name: string): string;
  linkIndex(): LinkIndex;
  commitBoundsFor(page: string): CommitBounds;
  supportedLanguages: readonly string[];
  unlistedPages: ReadonlySet<string>;
  siteLanguage: string | null;
}

/**
 * Front matter as the site reads it: the opening `---` line and the YAML; the
 * caller closes it and leaves a blank line. Date values are quoted so they
 * stay strings.
 */
export const frontMatterBlock = (data: Record<string, string | boolean>): string => {
  const yaml = stringifyYaml(data, { lineWidth: 0 }).replace(
    /^(creation_date|modified_date): (?!['"])(.+)$/gmu,
    (_line, key: string, value: string) => `${key}: '${value}'`,
  );
  return `---\n${yaml}`;
};

/** One page's Markdown body, rendered to GFM with its links resolved. */
export const renderPage = (host: OutputHost, name: string, routes?: LinkRoutes): string =>
  render(host.textFor(name), { linkIndex: host.linkIndex(), routes });

/** An article's front matter, from its META row or its git history. */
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
export const authorAndDates = (
  host: OutputHost,
  page: string,
  slug: string,
  row: MetaRow | undefined,
): { author: string; creationDate: string; modifiedDate: string } => {
  if (row) {
    return { author: row.author, creationDate: row.creationDate, modifiedDate: row.modifiedDate };
  }
  const bounds = host.commitBoundsFor(page);
  const first = bounds.earliest;
  const last = bounds.latest;
  if (!first || !last) {
    throw new WikiError(
      `page ${slug} has no META row and no git history; its author and dates cannot be determined`,
    );
  }
  return {
    author: last.author,
    creationDate: commitIsoTime(first.time),
    modifiedDate: commitIsoTime(last.time),
  };
};

/** A special page (Home, _Footer) in the site's language, when it has one. */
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
 * One redirect per redirect row, in the directory of the row's normalized
 * language: the language the page had under that name, as recorded.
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
