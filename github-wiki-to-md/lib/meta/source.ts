/**
 * What the metadata work reads from the wiki, stated apart from the
 * metadata model itself so the sync and the model do not name each other.
 * @packageDocumentation
 */

import type { WikiCommitBounds, WikiGit } from "../git/index.ts";
import type { WikiLanguageDetector } from "../language.ts";

/** The wiki as the metadata model opens it: history and build settings. */
export interface WikiMetaSource {
  /** The wiki's git history. */
  readonly git: WikiGit;

  /** The metadata file's path, or null when none is used. */
  readonly metaFile: string | null;

  /** Whether the committed metadata file is disregarded. */
  readonly ignoreMeta: boolean;

  /** The wiki HEAD of the previous build, for an incremental sync. */
  readonly prevHead: string | null;

  /** Pages never emitted as articles. */
  readonly specialPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly languageDetector: WikiLanguageDetector | null;

  /** The site's language: the fallback when nothing detects one. */
  readonly siteLanguage: string | null;
}

/** What one sync reads: history queries, page text and build settings. */
export interface WikiMetaSyncHost {
  /** Pages never emitted as articles. */
  readonly specialPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly languageDetector: WikiLanguageDetector | null;

  /** The site's language: the fallback when nothing detects one. */
  readonly siteLanguage: string | null;

  /** The names a page was renamed from, most recent first. */
  getRenameHistory(page: string): string[];

  /** The oldest and newest commits touching a page. */
  getCommitBounds(page: string): WikiCommitBounds;

  /** A page's text. */
  getText(name: string): string;

  /** Paths changed since a ref; null means everything changed. */
  getChangedPaths(fromRef: string | null): string[] | null;
}
