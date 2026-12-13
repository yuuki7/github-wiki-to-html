/**
 * What rendering a page needs from the wiki, and nothing more.
 * @packageDocumentation
 */

import type { WikiCommitBounds } from "../git/index.ts";
import type { WikiLinkIndex } from "../markdown/index.ts";

/** What rendering a page needs from the wiki, and nothing more. */
export interface WikiOutputHost {
  /** A page's text. */
  getText(name: string): string;

  /** The wiki's link index. */
  getLinkIndex(): WikiLinkIndex;

  /** The commits touching a page. */
  getCommitBounds(page: string): WikiCommitBounds;

  /** The languages the site declares. */
  supportedLanguages: readonly string[];

  /** Pages kept out of the home list. */
  unlistedPages: ReadonlySet<string>;

  /** The site's default language. */
  siteLanguage: string | null;
}

/**
 * Front matter as the site reads it: the opening `---` line and the YAML; the
 * caller closes it and leaves a blank line. Date values are quoted so they
 * stay strings.
 */
