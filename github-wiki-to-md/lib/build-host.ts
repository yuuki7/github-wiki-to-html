/**
 * What the build reads from the wiki, and what one build resolves before
 * it renders anything.
 * @packageDocumentation
 */

import type { WikiGit } from "./git/index.ts";
import type { WikiLanguageDetector } from "./language.ts";
import type { WikiMeta } from "./meta/index.ts";
import type { WikiMetaRow } from "./meta/row.ts";
import type { WikiLinkRoutes } from "./markdown/index.ts";
import type { WikiOutputHost } from "./output-host.ts";
import type { WikiOriginalPage } from "./page-reading.ts";

/** What the build reads from the wiki, and the settings it runs with. */
export interface WikiBuildHost extends WikiOutputHost {
  /** The wiki's git history. */
  readonly git: WikiGit;

  /** The metadata file's path, or null when none is used. */
  readonly metaFile: string | null;

  /** Whether the committed metadata file is disregarded. */
  readonly ignoreMeta: boolean;

  /** The wiki HEAD of the previous build, for an incremental sync. */
  readonly prevHead: string | null;

  /** META.md: rows, sync, write. */
  readonly meta: WikiMeta;

  /** The metadata file's page slug in the wiki root, when it sits there. */
  readonly metaSlug: string | null;

  /** A page's META row, synced with the history. */
  getMetadata(slug: string): WikiMetaRow | undefined;

  /** Whether the wiki has the page committed. */
  isCommitted(name: string): boolean;

  /** Pages never emitted as articles. */
  readonly specialPages: ReadonlySet<string>;

  /** The language detector, when the caller supplied one. */
  readonly languageDetector: WikiLanguageDetector | null;

  /** The META rows as the file holds them. */
  getMetaRows(): ReadonlyMap<string, WikiMetaRow>;
}

/** What one build resolves before it renders anything. */
export interface WikiResolvedWiki {
  /** The rows of META.md, synced from the history. */
  meta: Map<string, WikiMetaRow>;

  /** The original pages, by slug. */
  originals: Map<string, WikiOriginalPage>;

  /** The languages with output. */
  languages: string[];

  /** The link routes of each language. */
  routes: Map<string, WikiLinkRoutes>;

  /** The root file names: what the wiki holds. */
  rootNames: Set<string>;

  /** The redirect rows: META.md's, or the rename history's. */
  redirects: Map<string, WikiMetaRow>;
}
