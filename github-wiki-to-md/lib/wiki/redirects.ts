/**
 * The redirect rows of the export: META.md's, or the rename history's when no
 * META.md is used.
 * @packageDocumentation
 */

import type { MetaRow } from "../meta/index.ts";
import { absorbRenames, pruneCollidingAliases, resolveRedirectRows } from "../meta/index.ts";
import { titleForSlug } from "../slugs.ts";
import { getBasenameSlug, type OriginalPage } from "./pages.ts";

/** The rows a redirect output needs, and nothing else. */
export interface RedirectSource {
  readonly metaPath: string | null;
  readonly ungeneratedPages: ReadonlySet<string>;
  getRenameHistory(page: string): string[];
}

/**
 * The redirect rows: META.md's redirect rows, and -- when no META.md is used
 * -- the old names of the rename history, as rows that are never written. A
 * name claimed twice is dropped with a warning.
 */
export const redirectRows = (
  host: RedirectSource,
  pages: readonly string[],
  meta: ReadonlyMap<string, MetaRow>,
  originals: ReadonlyMap<string, OriginalPage>,
): Map<string, MetaRow> => {
  const rows = new Map<string, MetaRow>();
  for (const row of meta.values()) {
    if (row.redirectTo !== null) {
      rows.set(row.slug, row);
    }
  }
  if (host.metaPath !== null) {
    // The sync absorbed the renames already (and wrote them to META.md).
    return rows;
  }
  const all = new Map<string, MetaRow>();
  for (const page of pages) {
    const slug = getBasenameSlug(page);
    all.set(slug, {
      slug,
      title: titleForSlug(slug),
      author: "",
      creationDate: "",
      modifiedDate: "",
      language: originals.get(slug)?.language ?? "",
      redirectTo: null,
    });
  }
  absorbRenames(host, pages, all);
  resolveRedirectRows(all);
  pruneCollidingAliases(all, pages, host.ungeneratedPages);
  for (const row of all.values()) {
    if (row.redirectTo !== null) {
      rows.set(row.slug, row);
    }
  }
  return rows;
};
