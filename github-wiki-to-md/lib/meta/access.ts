/**
 * The wiki's META.md, held for it: read, synced from the history, written
 * back. One holder of the rows, so the Wiki class only delegates.
 * @packageDocumentation
 */

import type { CommitBounds, History } from "../git/index.ts";
import { type MetaHost, type MetaRow, loadMeta, syncMeta, writeMeta } from "./index.ts";
import { WikiError } from "../wiki/errors.ts";
import { collectPages } from "../wiki/pages.ts";

/** What the metadata work needs from the wiki. */
export interface MetaSource {
  readonly history: History;
  readonly metaPath: string | null;
  readonly ignoreMeta: boolean;
  readonly prevHead: string | null;
  readonly ungeneratedPages: ReadonlySet<string>;
  readonly supportedLanguages: readonly string[];
}

/** The wiki's metadata file, as one object. */
export class MetaAccess implements MetaHost {
  readonly #source: MetaSource;
  #rows: Map<string, MetaRow> | null = null;

  constructor(source: MetaSource) {
    this.#source = source;
  }

  getRenameHistory(page: string): string[] {
    return this.#source.history.getRenameHistory(page);
  }

  getCommitBounds(page: string): CommitBounds {
    return this.#source.history.getCommitBounds(page);
  }

  getText(name: string): string {
    return this.#source.history.getText(name);
  }

  /** The META.md path, or null. */
  get metaPath(): string | null {
    return this.#source.metaPath;
  }

  get supportedLanguages(): readonly string[] {
    return this.#source.supportedLanguages;
  }

  get ungeneratedPages(): ReadonlySet<string> {
    return this.#source.ungeneratedPages;
  }

  getChangedPaths(fromRef: string | null): string[] | null {
    return this.#source.history.getChangedPaths(fromRef);
  }

  /** The rows as the file holds them; empty when no file is configured. */
  rows(): ReadonlyMap<string, MetaRow> {
    const metaPath = this.#source.metaPath;
    this.#rows ??= metaPath
      ? loadMeta(metaPath, { ignoreMeta: this.#source.ignoreMeta })
      : new Map();
    return this.#rows;
  }

  /** The rows synchronized with the history (the whole wiki, on first use). */
  sync(): Map<string, MetaRow> {
    const metaPath = this.#source.metaPath;
    if (!metaPath) {
      this.#rows ??= new Map();
      return this.#rows;
    }
    this.#rows ??= syncMeta(
      this,
      collectPages(this.#source.history, this.#source.ungeneratedPages),
      metaPath,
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
    const metaPath = this.#source.metaPath;
    if (!metaPath) {
      throw new WikiError("no META.md is configured to write");
    }
    writeMeta(metaPath, rows);
  }
}
