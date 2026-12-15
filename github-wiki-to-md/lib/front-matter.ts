/**
 * A page's front matter and rendered body: the YAML block the site reads, the
 * author and dates it carries, and the GFM the Markdown dialect becomes.
 * @packageDocumentation
 */

import { stringify as stringifyYaml } from "yaml";
import type { WikiCommitBounds } from "./git/index.ts";
import { getCommitIsoTime } from "./git/index.ts";
import type { WikiMetaRow } from "./meta/row.ts";
import { getTitle } from "./slugs.ts";
import { type WikiLinkIndex, type WikiLinkRoutes, render } from "./markdown/index.ts";
import { toLanguageDirectory } from "./language.ts";
import { WikiError } from "./errors.ts";

/**
 * Front matter as the site reads it: the opening `---` line and the YAML; the
 * caller closes it and leaves a blank line. Date values are quoted so they
 * stay strings.
 * @param data - The front matter fields.
 * @returns The YAML block, the opening `---` included.
 */
export function renderFrontMatter(data: Record<string, string | boolean>): string {
  // The contract is YAML 1.2, but every string is quoted, so a YAML 1.1
  // reader (js-yaml, a Date for an unquoted timestamp) reads the same
  // meaning. Booleans stay unquoted: they are booleans in both.
  const yaml = stringifyYaml(data, {
    lineWidth: 0,
    defaultStringType: "QUOTE_DOUBLE",
    defaultKeyType: "QUOTE_DOUBLE",
  });
  return `---\n${yaml}`;
}

/** What front matter reads from the wiki. */
export interface WikiFrontMatterHost {
  /** A page's META row, synced with the history. */
  getMetadata(slug: string): WikiMetaRow | undefined;

  /** Whether the wiki has the page committed. */
  isCommitted(name: string): boolean;

  /** The commits touching a page. */
  getCommitBounds(page: string): WikiCommitBounds;

  /** The site's language. */
  readonly siteLanguage: string | null;

  /** The pages treated as special by this wiki. */
  readonly specialPages: ReadonlySet<string>;
}

/** What a body render reads from the wiki. */
export interface WikiBodyHost {
  /** A page's text. */
  getText(name: string): string;

  /** The link index. */
  getLinkIndex(): WikiLinkIndex;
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
function getAuthorAndDates(
  host: { getCommitBounds(page: string): WikiCommitBounds },
  page: string,
  slug: string,
  row: WikiMetaRow | undefined,
): { author: string; creationDate: string; modifiedDate: string } {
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

  // The author is the creator: the oldest commit's, as a fresh META row
  // records it. The latest editor is the modified date's business.
  return {
    author: first.author,
    creationDate: getCommitIsoTime(first.time),
    modifiedDate: getCommitIsoTime(last.time),
  };
}

/**
 * A page's front matter: an article's, or a special page's.
 * @param host - The wiki.
 * @param name - The page file name.
 * @param slug - The page slug.
 * @param language - The page's effective language.
 * @returns The YAML block, the opening `---` included.
 */
export function getPageFrontMatter(
  host: WikiFrontMatterHost,
  name: string,
  slug: string,
  language: string | null,
): string {
  // The dates are the repository's, so an uncommitted page has none to state.
  if (!host.isCommitted(name)) {
    throw new WikiError(`page ${slug} is not committed; its front matter cannot be written`);
  }
  if (host.specialPages.has(slug)) {
    const data: Record<string, string | boolean> = {
      type: "special",
      title: getTitle(slug),
      slug,
    };
    const language = toLanguageDirectory(host.siteLanguage);
    if (language) {
      data.language = language;
    }
    const label = host.getMetadata(slug)?.label ?? "";
    if (label) {
      data.label = label;
    }
    return renderFrontMatter(data);
  }
  const { author, creationDate, modifiedDate } = getAuthorAndDates(
    host,
    name,
    slug,
    host.getMetadata(slug),
  );
  const label = host.getMetadata(slug)?.label ?? "";
  const data: Record<string, string | boolean> = {
    type: "article",
    title: getTitle(slug),
    slug,
    author,
    creation_date: creationDate,
    modified_date: modifiedDate,
  };
  if (language) {
    data.language = language;
  }
  if (label) {
    data.label = label;
  }
  return renderFrontMatter(data);
}

/**
 * One page's body as GFM.
 * @param host - The wiki it is read from.
 * @param name - The page file name.
 * @param routes - The link routes of the language rendered.
 * @returns The rendered Markdown.
 */
export function renderPage(host: WikiBodyHost, name: string, routes?: WikiLinkRoutes): string {
  return render(host.getText(name), { getLinkIndex: host.getLinkIndex(), routes });
}
