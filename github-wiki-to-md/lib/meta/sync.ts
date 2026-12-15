/**
 * The META.md sync: article rows rebuilt from git history, kept fields and
 * all, in a full or an incremental pass.
 * @packageDocumentation
 */

import type { WikiMetaSyncHost } from "./source.ts";
import { getTitle } from "../slugs.ts";
import { absorbRenames, resolveRedirectRows, pruneCollidingAliases } from "./redirects.ts";
import type { WikiMetaRow } from "./row.ts";
import { getInheritedRow, refreshRow } from "./rows.ts";
import { getBasenameSlug } from "../page-reading.ts";
import { loadMeta } from "./table.ts";

/**
 * META.md drifted (reverted or hand-edited) while no page changed: keep the
 * rows read, rebuild the ones no longer covering a page, drop deleted pages'
 * rows, and still absorb renames and prune aliases.
 */
function syncUnchanged(
  host: WikiMetaSyncHost,
  pages: readonly string[],
  previously: ReadonlyMap<string, WikiMetaRow>,
): Map<string, WikiMetaRow> {
  const rows = new Map<string, WikiMetaRow>(previously);
  const stillCurrent = new Set(pages.map(getBasenameSlug));
  for (const page of pages) {
    const slug = getBasenameSlug(page);
    const current = rows.get(slug);
    if (current && current.redirectTo === null) {
      continue;
    }
    const inherited = getInheritedRow(host, previously, page, slug);
    if (!inherited && host.getCommitBounds(page).earliest === null) {
      continue;
    }
    rows.set(slug, refreshRow(host, page, inherited));
  }
  for (const [slug, row] of [...rows]) {
    // A special page's row is the label's home: it is kept as written.
    if (row.redirectTo === null && !stillCurrent.has(slug) && !host.specialPages.has(slug)) {
      rows.delete(slug);
    }
  }

  // Renames become redirects, chains flatten, and aliases that would
  // shadow a page are dropped.
  absorbRenames(host, pages, rows);
  resolveRedirectRows(rows);
  pruneCollidingAliases(rows, pages, host.specialPages);
  return rows;
}

/** The synced META rows for these pages, read from the sync host. */
export function syncMeta(
  host: WikiMetaSyncHost,
  pages: readonly string[],
  metaFile: string,
  { ignoreMeta = false, prevHead = null }: { ignoreMeta?: boolean; prevHead?: string | null } = {},
): Map<string, WikiMetaRow> {
  // The rows as committed, and the paths touched since the last build
  // (null: no usable ref, so everything is rebuilt).
  const previously = loadMeta(metaFile, { ignoreMeta });
  const changed = prevHead === null || ignoreMeta ? null : host.getChangedPaths(prevHead);

  // Nothing changed in the wiki, but META.md itself may have drifted.
  if (changed !== null && changed.length === 0) {
    return syncUnchanged(host, pages, previously);
  }

  // Redirect rows and special pages' rows survive as read (the special
  // row is where its label lives); article rows are rebuilt below.
  const rows = new Map<string, WikiMetaRow>();
  for (const row of previously.values()) {
    if (row.redirectTo !== null || host.specialPages.has(row.slug)) {
      rows.set(row.slug, row);
    }
  }
  for (const page of pages) {
    const slug = getBasenameSlug(page);

    // A page untouched since the last build keeps its row (retitled by
    // slug); a touched or new one is refreshed from history.
    const inherited = getInheritedRow(host, previously, page, slug);

    // An uncommitted page has no history and no row: it is readable,
    // and the export and the META write refuse it by name.
    if (!inherited && host.getCommitBounds(page).earliest === null) {
      continue;
    }
    if (changed !== null && inherited && !changed.includes(page)) {
      rows.set(slug, { ...inherited, slug, title: getTitle(slug), redirectTo: null });
      continue;
    }
    rows.set(slug, refreshRow(host, page, inherited));
  }

  absorbRenames(host, pages, rows);
  resolveRedirectRows(rows);
  pruneCollidingAliases(rows, pages, host.specialPages);
  return rows;
}
