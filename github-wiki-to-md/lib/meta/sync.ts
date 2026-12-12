/**
 * The META.md sync: article rows rebuilt from git history, kept fields and
 * all, in a full or an incremental pass.
 * @packageDocumentation
 */

import type { MetaHost } from "./host.ts";
import { titleForSlug } from "../slugs.ts";
import { absorbRenames, resolveRedirectRows, pruneCollidingAliases } from "./redirects.ts";
import type { MetaRow } from "./row.ts";
import { basenameSlug, inheritedRow, refreshRow } from "./rows.ts";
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
  host: MetaHost,
  pages: readonly string[],
  previously: ReadonlyMap<string, MetaRow>,
): Map<string, MetaRow> => {
  const rows = new Map<string, MetaRow>(previously);
  const stillCurrent = new Set(pages.map(basenameSlug));
  for (const page of pages) {
    const slug = basenameSlug(page);
    const current = rows.get(slug);
    if (current && current.redirectTo === null) {
      continue;
    }
    rows.set(slug, refreshRow(host, page, inheritedRow(host, previously, page, slug)));
  }
  for (const [slug, row] of [...rows]) {
    if (row.redirectTo === null && !stillCurrent.has(slug)) {
      rows.delete(slug);
    }
  }
  absorbRenames(host, pages, rows);
  resolveRedirectRows(rows);
  pruneCollidingAliases(rows, pages, host.ungeneratedPages);
  return rows;
};

/** The synced META rows for these pages; MetaHost says what it reads. */
export const syncMeta = (
  host: MetaHost,
  pages: readonly string[],
  metaPath: string,
  { ignoreMeta = false, prevHead = null }: { ignoreMeta?: boolean; prevHead?: string | null } = {},
): Map<string, MetaRow> => {
  const previously = loadMeta(metaPath, { ignoreMeta });
  const changed = prevHead === null || ignoreMeta ? null : host.changedPaths(prevHead);

  if (changed !== null && changed.length === 0) {
    return syncUnchanged(host, pages, previously);
  }

  const rows = new Map<string, MetaRow>();
  for (const row of previously.values()) {
    if (row.redirectTo !== null) {
      rows.set(row.slug, row);
    }
  }
  for (const page of pages) {
    const slug = basenameSlug(page);
    const inherited = inheritedRow(host, previously, page, slug);
    if (changed !== null && inherited && !changed.includes(page)) {
      rows.set(slug, { ...inherited, slug, title: titleForSlug(slug), redirectTo: null });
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
