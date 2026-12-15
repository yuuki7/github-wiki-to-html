/**
 * The META.md model: the wiki's metadata file as one object -- the rows
 * as the file holds them, the rows synced with the history, and the
 * write back. The two readings are kept apart: reading the file never
 * stands in for a sync, and a sync never reads a stale snapshot.
 * @packageDocumentation
 */

import type { WikiCommitBounds } from "../git/index.ts";
import type { WikiLanguageDetector } from "../language.ts";
import { WikiError } from "../errors.ts";
import { collectPages } from "../page-reading.ts";
import type { WikiMetaRow } from "./row.ts";
import type { WikiMetaSource, WikiMetaSyncHost } from "./source.ts";
import { loadMeta } from "./table.ts";
import { syncMeta } from "./sync.ts";
import { writeMeta } from "./write.ts";

export type { WikiMetaRow } from "./row.ts";

/** Rows handed out are copies: a caller cannot mutate the model's state. */
function copyRows(rows: ReadonlyMap<string, WikiMetaRow>): Map<string, WikiMetaRow> {
  return new Map([...rows].map(([slug, row]) => [slug, { ...row }]));
}

/** The wiki's metadata file, as one object. */
export class WikiMeta implements WikiMetaSyncHost {
  readonly #source: WikiMetaSource;
  #synced: Map<string, WikiMetaRow> | null = null;

  constructor(source: WikiMetaSource) {
    this.#source = source;
  }

  /** The names a page was renamed from, most recent first. */
  getRenameHistory(page: string): string[] {
    return this.#source.git.getRenameHistory(page);
  }

  /** The oldest and newest commits touching a page. */
  getCommitBounds(page: string): WikiCommitBounds {
    return this.#source.git.getCommitBounds(page);
  }

  /** A page's text. */
  getText(name: string): string {
    return this.#source.git.getText(name);
  }

  /** The metadata file's path, or null. */
  get metaFile(): string | null {
    return this.#source.metaFile;
  }

  /** Pages never emitted as articles. */
  get specialPages(): ReadonlySet<string> {
    return this.#source.specialPages;
  }

  /** The language detector, when the caller supplied one. */
  get languageDetector(): WikiLanguageDetector | null {
    return this.#source.languageDetector;
  }

  /** The site's language, when it has one. */
  get siteLanguage(): string | null {
    return this.#source.siteLanguage;
  }

  /** Paths changed since a ref; null means everything changed. */
  getChangedPaths(fromRef: string | null): string[] | null {
    return this.#source.git.getChangedPaths(fromRef);
  }

  /**
   * The rows as the file holds them right now; empty when no file is
   * configured or the committed file is disregarded. Read fresh each
   * time, and never cached into the sync.
   */
  getRows(): Map<string, WikiMetaRow> {
    const metaFile = this.#source.metaFile;
    if (!metaFile) {
      return new Map();
    }
    return copyRows(loadMeta(metaFile, { ignoreMeta: this.#source.ignoreMeta }));
  }

  /**
   * The rows synchronized with the history. The first sync resolves the
   * whole wiki and is kept; `force` re-syncs against the file and the
   * history as they stand now.
   */
  sync(force = false): Map<string, WikiMetaRow> {
    if (this.#synced === null || force) {
      const metaFile = this.#source.metaFile;
      this.#synced = metaFile
        ? syncMeta(this, collectPages(this.#source.git, this.#source.specialPages), metaFile, {
            ignoreMeta: this.#source.ignoreMeta,
            prevHead: this.#source.prevHead,
          })
        : new Map();
    }
    return copyRows(this.#synced);
  }

  /** Writes the freshly synced rows back to the metadata file, atomically. */
  write(): void {
    const metaFile = this.#source.metaFile;
    if (!metaFile) {
      throw new WikiError("no META.md is configured to write");
    }
    for (const page of collectPages(this.#source.git, this.#source.specialPages)) {
      if (this.#source.git.getTreeEntry(page) === null) {
        throw new WikiError(
          `page ${page.slice(0, -".md".length)} is not committed; META.md is not written`,
        );
      }
    }
    writeMeta(metaFile, this.sync(true));
  }
}
