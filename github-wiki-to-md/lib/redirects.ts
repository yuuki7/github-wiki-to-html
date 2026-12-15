/**
 * The redirect rows of the export: META.md's, or the rename history's when no
 * META.md is used.
 * @packageDocumentation
 */

import type { WikiMetaRow } from "./meta/row.ts";
import { absorbRenames, pruneCollidingAliases, resolveRedirectRows } from "./meta/redirects.ts";
import { getTitle } from "./slugs.ts";
import { getBasenameSlug, type WikiOriginalPage } from "./page-reading.ts";

/** The rows a redirect output needs, and nothing else. */
export interface WikiRedirectSource {
  readonly metaFile: string | null;
  readonly specialPages: ReadonlySet<string>;
  getRenameHistory(page: string): string[];
}

/**
 * The redirect rows: META.md's redirect rows, and -- when no META.md is used
 * -- the old names of the rename history, as rows that are never written. A
 * name claimed twice is dropped with a warning.
 */
export function getRedirectRows(
  host: WikiRedirectSource,
  pages: readonly string[],
  meta: ReadonlyMap<string, WikiMetaRow>,
  originals: ReadonlyMap<string, WikiOriginalPage>,
): Map<string, WikiMetaRow> {
  const rows = new Map<string, WikiMetaRow>();
  for (const row of meta.values()) {
    if (row.redirectTo !== null) {
      rows.set(row.slug, row);
    }
  }
  if (host.metaFile !== null) {
    // The sync absorbed the renames already (and wrote them to META.md).
    return rows;
  }
  const all = new Map<string, WikiMetaRow>();
  for (const page of pages) {
    const slug = getBasenameSlug(page);
    all.set(slug, {
      slug,
      title: getTitle(slug),
      author: "",
      creationDate: "",
      modifiedDate: "",
      language: originals.get(slug)?.language ?? "",
      redirectTo: null,
      label: "",
    });
  }
  absorbRenames(host, pages, all);
  resolveRedirectRows(all);
  pruneCollidingAliases(all, pages, host.specialPages);
  for (const row of all.values()) {
    if (row.redirectTo !== null) {
      rows.set(row.slug, row);
    }
  }
  return rows;
}
