/**
 * The META.md model: the wiki's metadata file as one object (read, synced
 * from the history, written back), its rows and table, and the sync itself.
 * @packageDocumentation
 */

import type { WikiCommitBounds, WikiGit } from "../git/index.ts";
import { WikiError } from "../wiki/errors.ts";
import { collectPages } from "../wiki/page-reading.ts";
import type { WikiMetaHost } from "./host.ts";
import type { WikiMetaRow } from "./row.ts";
import { loadMeta } from "./table.ts";
import { syncMeta } from "./sync.ts";
import { writeMeta } from "./write.ts";

export * from "./host.ts";
export * from "./legacy.ts";
export * from "./row.ts";
export * from "./table.ts";
export * from "./redirects.ts";
export * from "./rows.ts";
export * from "./sync.ts";
export * from "./write.ts";

/** What the metadata work needs from the wiki. */
export interface WikiMetaSource {
  readonly wikiGit: WikiGit;
  readonly metaFile: string | null;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;
  readonly specialPages: ReadonlySet<string>;
}

/** The wiki's metadata file, as one object. */
export class WikiMeta implements WikiMetaHost {
  readonly #source: WikiMetaSource;
  #rows: Map<string, WikiMetaRow> | null = null;

  constructor(source: WikiMetaSource) {
    this.#source = source;
  }

  getRenameHistory(page: string): string[] {
    return this.#source.wikiGit.getRenameHistory(page);
  }

  getCommitBounds(page: string): WikiCommitBounds {
    return this.#source.wikiGit.getCommitBounds(page);
  }

  getText(name: string): string {
    return this.#source.wikiGit.getText(name);
  }

  /** The META.md path, or null. */
  get metaFile(): string | null {
    return this.#source.metaFile;
  }

  get specialPages(): ReadonlySet<string> {
    return this.#source.specialPages;
  }

  getChangedPaths(fromRef: string | null): string[] | null {
    return this.#source.wikiGit.getChangedPaths(fromRef);
  }

  /** The rows as the file holds them; empty when no file is configured. */
  rows(): ReadonlyMap<string, WikiMetaRow> {
    const metaFile = this.#source.metaFile;
    this.#rows ??= metaFile
      ? loadMeta(metaFile, { ignoreMeta: this.#source.ignoreMeta })
      : new Map();
    return this.#rows;
  }

  /** The rows synchronized with the history (the whole wiki, on first use). */
  sync(): Map<string, WikiMetaRow> {
    const metaFile = this.#source.metaFile;
    if (!metaFile) {
      this.#rows ??= new Map();
      return this.#rows;
    }
    this.#rows ??= syncMeta(
      this,
      collectPages(this.#source.wikiGit, this.#source.specialPages),
      metaFile,
      {
        ignoreMeta: this.#source.ignoreMeta,
        prevHead: this.#source.prevHead,
      },
    );
    return this.#rows;
  }

  /** Writes the synced rows back to META.md, atomically. */
  write(): void {
    const rows = this.sync();
    const metaFile = this.#source.metaFile;
    if (!metaFile) {
      throw new WikiError("no META.md is configured to write");
    }
    writeMeta(metaFile, rows);
  }
}
