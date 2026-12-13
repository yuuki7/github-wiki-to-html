/**
 * The redirect rows' upkeep: renames absorbed as redirects, chains
 * flattened, and rows that would shadow a page pruned.
 * @packageDocumentation
 */

import { isSafeSlug, getSlug, getTitle } from "../slugs.ts";
import type { WikiMetaHost } from "./host.ts";
import type { WikiMetaRow } from "./row.ts";
import { getBasenameSlug } from "./rows.ts";

/**
 * A name claimed by more than one page gets no redirect: one target is all a
 * redirect can have, and letting the last page win would hide the ambiguity.
 */
const dropContestedAliases = (
  rows: Map<string, WikiMetaRow>,
  absorbedBy: ReadonlyMap<string, string[]>,
): void => {
  for (const [aliasSlug, claimants] of absorbedBy) {
    const owners = [...new Set(claimants)];
    if (owners.length <= 1) {
      continue;
    }
    const row = rows.get(aliasSlug);
    if (!row || row.redirectTo === null) {
      continue;
    }
    const names = owners
      .map((slug) => `[[${getTitle(slug)}]]`)
      .sort()
      .join(", ");
    console.warn(`META.md: alias ${JSON.stringify(row.title)} is claimed by ${names}; ignoring it`);
    rows.delete(aliasSlug);
  }
};

/** Turns names a page was renamed from into redirect rows for it. */

/**
 * Turns names a page was renamed away from into redirect rows for it (language:
 * the page's current one), retargeting redirects whose target was renamed away.
 */
export const absorbRenames = (
  host: Pick<WikiMetaHost, "getRenameHistory">,
  pages: readonly string[],
  rows: Map<string, WikiMetaRow>,
): void => {
  const absorbedBy = new Map<string, string[]>();
  for (const page of pages) {
    const slug = getBasenameSlug(page);
    const pageRow = rows.get(slug);
    if (!pageRow) {
      continue;
    }
    const predecessors = host.getRenameHistory(page).map(getBasenameSlug);
    for (const predecessor of predecessors) {
      const title = getTitle(predecessor);
      const aliasSlug = getSlug(title);
      if (aliasSlug === slug) {
        continue;
      }
      const claimants = absorbedBy.get(aliasSlug) ?? [];
      claimants.push(slug);
      absorbedBy.set(aliasSlug, claimants);
      const existing = rows.get(aliasSlug);
      if (!existing) {
        rows.set(aliasSlug, {
          slug: aliasSlug,
          title,
          author: "",
          creationDate: "",
          modifiedDate: "",
          language: pageRow.language,
          redirectTo: pageRow.title,
        });
      } else if (existing.redirectTo !== null) {
        const targetSlug = getSlug(existing.redirectTo);
        if (targetSlug !== slug && predecessors.includes(targetSlug)) {
          rows.set(aliasSlug, { ...existing, redirectTo: pageRow.title });
        }
      }
    }
  }

  dropContestedAliases(rows, absorbedBy);
};

/**
 * Flattens every redirect row onto the article it ultimately names.
 * @param rows - The rows to rewrite in place.
 */

/**
 * Flattens every redirect row onto the article it ultimately names.
 * @param rows - The rows to rewrite in place.
 */

/**
 * Flattens every redirect row onto the article it ultimately names.
 * @param rows - The rows to rewrite in place.
 */

/**
 * Flattens every redirect row onto the article it ultimately names.
 * @param rows - The rows to rewrite in place.
 */
export const resolveRedirectRows = (rows: Map<string, WikiMetaRow>): void => {
  for (const row of [...rows.values()]) {
    if (row.redirectTo === null) {
      continue;
    }
    let targetSlug = getSlug(row.redirectTo);
    const seen = new Set([row.slug]);
    for (;;) {
      const target = rows.get(targetSlug);
      const nextTitle = target?.redirectTo ?? null;
      if (!target || nextTitle === null) {
        break;
      }
      if (seen.has(targetSlug)) {
        throw new Error(`META.md: redirect cycle at [[${row.title}]]`);
      }
      seen.add(targetSlug);
      targetSlug = getSlug(nextTitle);
    }
    const target = rows.get(targetSlug);
    if (!target) {
      throw new Error(
        `META.md: [[${row.title}]] redirects to [[${row.redirectTo}]], which has no row`,
      );
    }
    if (target.title !== row.redirectTo) {
      rows.set(row.slug, { ...row, redirectTo: target.title });
    }
  }
};

// Drops redirect rows that name a generated or ungenerated page, point at themselves, or have an
// unsafe slug (warned): the page always wins over a redirect. Compared case-insensitively: output
// may sit on a case-insensitive filesystem.

// Drops redirect rows that name a generated or ungenerated page, point at themselves, or have an
// unsafe slug (warned): the page always wins over a redirect. Compared case-insensitively: output
// may sit on a case-insensitive filesystem.

// Drops redirect rows that name a generated or ungenerated page, point at themselves, or have an
// unsafe slug (warned): the page always wins over a redirect. Compared case-insensitively: output
// may sit on a case-insensitive filesystem.

/** Drops redirect rows that would shadow a page or point at themselves. */
export const pruneCollidingAliases = (
  rows: Map<string, WikiMetaRow>,
  pages: readonly string[],
  ungeneratedPages: ReadonlySet<string>,
): void => {
  const occupied = new Set([...ungeneratedPages].map((name) => name.toLowerCase()));
  for (const page of pages) {
    occupied.add(getBasenameSlug(page).toLowerCase());
  }
  for (const slug of [...rows.keys()]) {
    const row = rows.get(slug);
    if (!row || row.redirectTo === null) {
      continue;
    }
    if (!isSafeSlug(row.slug)) {
      console.warn(
        `META.md: ignoring unsafe alias ${JSON.stringify(row.title)}; it would not produce a valid page`,
      );
      rows.delete(slug);
      continue;
    }
    const targetSlug = getSlug(row.redirectTo);
    if (slug.toLowerCase() === targetSlug.toLowerCase() || occupied.has(slug.toLowerCase())) {
      rows.delete(slug);
    }
  }
};

// Finds the article row to inherit for a page: the current slug first,
// then every predecessor slug from rename history. Redirect rows are
// never inherited: they carry none of an article row's curated fields.

// Finds the article row to inherit for a page: the current slug first,
// then every predecessor slug from rename history. Redirect rows are
// never inherited: they carry none of an article row's curated fields.
