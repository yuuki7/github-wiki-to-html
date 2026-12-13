/**
 * A page's front matter and rendered body: the YAML block the site reads, the
 * author and dates it carries, and the GFM the Markdown dialect becomes.
 * @packageDocumentation
 */

import { stringify as stringifyYaml } from "yaml";
import type { CommitBounds } from "../git/index.ts";
import { commitIsoTime } from "../git/index.ts";
import type { MetaRow } from "../meta/index.ts";
import { titleForSlug } from "../slugs.ts";
import { type LinkIndex, type LinkRoutes, render } from "../markdown/index.ts";
import { WikiError } from "./errors.ts";
import { isSpecialPage } from "./special.ts";

/**
 * Front matter as the site reads it: the opening `---` line and the YAML; the
 * caller closes it and leaves a blank line. Date values are quoted so they
 * stay strings.
 * @param data - The front matter fields.
 * @returns The YAML block, the opening `---` included.
 */
export const renderFrontMatter = (data: Record<string, string | boolean>): string => {
  // The contract is YAML 1.2, but every string is quoted, so a YAML 1.1
  // reader (js-yaml, a Date for an unquoted timestamp) reads the same
  // meaning. Booleans stay unquoted: they are booleans in both.
  const yaml = stringifyYaml(data, {
    lineWidth: 0,
    defaultStringType: "QUOTE_DOUBLE",
    defaultKeyType: "QUOTE_DOUBLE",
  });
  return `---\n${yaml}`;
};

/** What front matter reads from the wiki. */
export interface FrontMatterHost {
  /** The META.md rows as the file holds them. */
  getMetadata(slug: string): MetaRow | undefined;

  /** Whether the wiki has the page committed. */
  isCommitted(name: string): boolean;

  /** The commits touching a page. */
  getCommitBounds(page: string): CommitBounds;

  /** The site's language. */
  readonly siteLanguage: string | null;

  /** Pages kept out of the home list. */
  readonly unlistedPages: ReadonlySet<string>;
}

/** What a body render reads from the wiki. */
export interface BodyHost {
  /** A page's text. */
  getText(name: string): string;

  /** The link index. */
  getLinkIndex(): LinkIndex;
}

/**
 * A page's author and dates: its META row, or git history; with neither, the
 * build fails.
 * @param host - The wiki.
 * @param page - The page file name.
 * @param slug - The page slug, for the error.
 * @param row - The page's META row, if it has one.
 * @returns The author and the ISO dates.
 */
const authorAndDates = (
  host: { getCommitBounds(page: string): CommitBounds },
  page: string,
  slug: string,
  row: MetaRow | undefined,
): { author: string; creationDate: string; modifiedDate: string } => {
  if (row) {
    return { author: row.author, creationDate: row.creationDate, modifiedDate: row.modifiedDate };
  }
  const bounds = host.getCommitBounds(page);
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

/**
 * A page's front matter: an article's, or a special page's.
 * @param host - The wiki.
 * @param name - The page file name.
 * @param slug - The page slug.
 * @param language - The page's effective language.
 * @returns The YAML block, the opening `---` included.
 */
export const pageFrontMatter = (
  host: FrontMatterHost,
  name: string,
  slug: string,
  language: string | null,
): string => {
  // The dates are the repository's, so an uncommitted page has none to state.
  if (!host.isCommitted(name)) {
    throw new WikiError(`page ${slug} is not committed; its front matter cannot be written`);
  }
  if (isSpecialPage(slug)) {
    const data: Record<string, string | boolean> = {
      type: "special",
      title: titleForSlug(slug),
      slug,
    };
    if (host.siteLanguage) {
      data.language = host.siteLanguage;
    }
    return renderFrontMatter(data);
  }
  const { author, creationDate, modifiedDate } = authorAndDates(
    host,
    name,
    slug,
    host.getMetadata(slug),
  );
  const data: Record<string, string | boolean> = {
    type: "article",
    title: titleForSlug(slug),
    slug,
    author,
    creation_date: creationDate,
    modified_date: modifiedDate,
  };
  if (language) {
    data.language = language;
  }
  if (host.unlistedPages.has(slug)) {
    data.listed = false;
  }
  return renderFrontMatter(data);
};

/**
 * One page's body as GFM.
 * @param host - The wiki it is read from.
 * @param name - The page file name.
 * @param routes - The link routes of the language rendered.
 * @returns The rendered Markdown.
 */
export const renderPage = (host: BodyHost, name: string, routes?: LinkRoutes): string =>
  render(host.getText(name), { getLinkIndex: host.getLinkIndex(), routes });
