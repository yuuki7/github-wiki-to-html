/**
 * What the META.md work needs from the wiki, and nothing more.
 * @packageDocumentation
 */

import type { WikiCommitBounds } from "../git/index.ts";

/** What the sync needs from the wiki: history queries, page text and build settings. */
export interface WikiMetaHost {
  /** The names a path was renamed from. */
  getRenameHistory(path: string): string[];

  /** The commits touching a path. */
  getCommitBounds(path: string): WikiCommitBounds;

  /** A page's text. */
  getText(name: string): string;

  /** The languages the site declares. */
  supportedLanguages: readonly string[];

  /** Pages never emitted as articles. */
  ungeneratedPages: ReadonlySet<string>;

  /** Paths changed since a ref. */
  getChangedPaths(fromRef: string | null): string[] | null;
}
