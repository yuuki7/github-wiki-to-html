/**
 * The META.md table as read: rows, their redirects, and the legacy forms
 * they may come in.
 * @packageDocumentation
 */

import fs from "node:fs";
import { getSlug } from "../slugs.ts";
import { isLegacyFormat, legacyLinesToCurrent } from "./legacy.ts";
import { type WikiMetaRow, parseRow } from "./row.ts";

/**
 * The rows already in META.md.
 * @param metaPath - The META.md path.
 * @param options - `ignoreMeta` reads nothing.
 * @returns The rows by slug: redirects' empty languages filled from their targets.
 */
export const loadMeta = (
  metaPath: string,
  { ignoreMeta = false }: { ignoreMeta?: boolean } = {},
): Map<string, WikiMetaRow> => {
  const rows = new Map<string, WikiMetaRow>();
  if (ignoreMeta || !fs.existsSync(metaPath)) {
    return rows;
  }

  // Invalid UTF-8 decodes to U+FFFD rather than throwing here; a structurally broken row still
  // fails in parseRow.
  let lines = fs
    .readFileSync(metaPath, "utf8")
    .split("\n")
    .map((line) => line.replace(/\r$/u, ""));
  if (lines.at(-1) === "") {
    lines = lines.slice(0, -1);
  }
  if (isLegacyFormat(lines)) {
    lines = legacyLinesToCurrent(lines);
  }
  lines.forEach((line, index) => {
    const row = parseRow(line, index + 1);
    if (!row) {
      return;
    }
    if (rows.has(row.slug)) {
      throw new Error(`META.md: duplicate row for [[${row.slug}]] on line ${index + 1}`);
    }
    rows.set(row.slug, row);
  });
  fillRedirectLanguages(rows);
  return rows;
};

// Fills a redirect row's empty language cell from the article row it
// ultimately names. A broken chain (a missing target or a cycle)
// leaves the cell empty; the sync's resolution reports it.

// Fills a redirect row's empty language cell from the article row it
// ultimately names. A broken chain (a missing target or a cycle)
// leaves the cell empty; the sync's resolution reports it.

// Fills a redirect row's empty language cell from the article row it
// ultimately names. A broken chain (a missing target or a cycle)
// leaves the cell empty; the sync's resolution reports it.

/**
 * Fills a redirect row's empty language cell from the article row it
 * ultimately names. A broken chain (a missing target or a cycle)
 * leaves the cell empty; the sync's resolution reports it.
 */
const fillRedirectLanguages = (rows: Map<string, WikiMetaRow>): void => {
  for (const row of [...rows.values()]) {
    if (row.redirectTo === null || row.language !== "") {
      continue;
    }
    const target = getRedirectTargetRow(rows, row);
    if (target) {
      rows.set(row.slug, { ...row, language: target.language });
    }
  }
};

// The article row a redirect row ultimately names, following any chain of redirect rows; null when
// the chain is broken or cyclic. An article row itself yields null.

// The article row a redirect row ultimately names, following any chain of redirect rows; null when
// the chain is broken or cyclic. An article row itself yields null.

// The article row a redirect row ultimately names, following any chain of redirect rows; null when
// the chain is broken or cyclic. An article row itself yields null.

/** The article row a redirect ultimately names, or null for a broken chain. */
export const getRedirectTargetRow = (
  rows: ReadonlyMap<string, WikiMetaRow>,
  row: WikiMetaRow,
): WikiMetaRow | null => {
  const seen = new Set([row.slug]);
  let current = row;
  while (current.redirectTo !== null) {
    const slug = getSlug(current.redirectTo);
    if (seen.has(slug)) {
      return null;
    }
    seen.add(slug);
    const target = rows.get(slug);
    if (!target) {
      return null;
    }
    if (target.redirectTo === null) {
      return target;
    }
    current = target;
  }
  return null;
};

// Whether the file still uses the legacy Aliases column: any row starting with Title and naming
// that column decides it.

// Whether the file still uses the legacy Aliases column: any row starting with Title and naming
// that column decides it.

/**
 * Writes the rows as META.md.
 * @param metaPath - The META.md path.
 * @param rows - The rows to write, sorted; no write when the file already matches.
 */
