/**
 * The META.md sync: article rows rebuilt from git history, kept fields and
 * all, in a full or an incremental pass.
 * @packageDocumentation
 */

import type { WikiMetaHost } from "./host.ts";
import { getTitle } from "../slugs.ts";
import { absorbRenames, resolveRedirectRows, pruneCollidingAliases } from "./redirects.ts";
import type { WikiMetaRow } from "./row.ts";
import { getBasenameSlug, getInheritedRow, refreshRow } from "./rows.ts";
import { loadMeta } from "./table.ts";

/**
 * The synced META rows for these pages.
 * @param host - The wiki the history is read from.
 * @param pages - The generated page file names.
 * @param metaPath - The META.md path.
 * @param options - `ignoreMeta` rebuilds from history; `prevHead` makes it incremental.
 * @returns The rows by slug.
 */

/**
 * META.md drifted (reverted or hand-edited) while no page changed: keep the
 * rows read, rebuild the ones no longer covering a page, drop deleted pages'
 * rows, and still absorb renames and prune aliases.
 */
const syncUnchanged = (
  host: WikiMetaHost,
  pages: readonly string[],
  previously: ReadonlyMap<string, WikiMetaRow>,
): Map<string, WikiMetaRow> => {
  const rows = new Map<string, WikiMetaRow>(previously);
  const stillCurrent = new Set(pages.map(getBasenameSlug));
  for (const page of pages) {
    const slug = getBasenameSlug(page);
    const current = rows.get(slug);
    if (current && current.redirectTo === null) {
      continue;
    }
    rows.set(slug, refreshRow(host, page, getInheritedRow(host, previously, page, slug)));
  }
  for (const [slug, row] of [...rows]) {
    if (row.redirectTo === null && !stillCurrent.has(slug)) {
      rows.delete(slug);
    }
  }

  // Renames become redirects, chains flatten, and aliases that would
  // shadow a page are dropped.
  absorbRenames(host, pages, rows);
  resolveRedirectRows(rows);
  pruneCollidingAliases(rows, pages, host.ungeneratedPages);
  return rows;
};

/** The synced META rows for these pages; WikiMetaHost says what it reads. */
export const syncMeta = (
  host: WikiMetaHost,
  pages: readonly string[],
  metaPath: string,
  { ignoreMeta = false, prevHead = null }: { ignoreMeta?: boolean; prevHead?: string | null } = {},
): Map<string, WikiMetaRow> => {
  // The rows as committed, and the paths touched since the last build
  // (null: no usable ref, so everything is rebuilt).
  const previously = loadMeta(metaPath, { ignoreMeta });
  const changed = prevHead === null || ignoreMeta ? null : host.getChangedPaths(prevHead);

  // Nothing changed in the wiki, but META.md itself may have drifted.
  if (changed !== null && changed.length === 0) {
    return syncUnchanged(host, pages, previously);
  }

  // Redirect rows survive as read; article rows are rebuilt below.
  const rows = new Map<string, WikiMetaRow>();
  for (const row of previously.values()) {
    if (row.redirectTo !== null) {
      rows.set(row.slug, row);
    }
  }
  for (const page of pages) {
    const slug = getBasenameSlug(page);

    // A page untouched since the last build keeps its row (retitled by
    // slug); a touched or new one is refreshed from history.
    const inherited = getInheritedRow(host, previously, page, slug);
    if (changed !== null && inherited && !changed.includes(page)) {
      rows.set(slug, { ...inherited, slug, title: getTitle(slug), redirectTo: null });
      continue;
    }
    rows.set(slug, refreshRow(host, page, inherited));
  }

  absorbRenames(host, pages, rows);
  resolveRedirectRows(rows);
  pruneCollidingAliases(rows, pages, host.ungeneratedPages);
  return rows;
};

// Turns names a page was renamed away from into redirect rows for it (language: the page's current
// one), and retargets redirects whose target was itself renamed away. A name claimed by two pages,
// or held by an article row, gets no redirect.

// Turns names a page was renamed away from into redirect rows for it (language: the page's current
// one), and retargets redirects whose target was itself renamed away. A name claimed by two pages,
// or held by an article row, gets no redirect.

// Turns names a page was renamed away from into redirect rows for it (language: the page's current
// one), and retargets redirects whose target was itself renamed away. A name claimed by two pages,
// or held by an article row, gets no redirect.
