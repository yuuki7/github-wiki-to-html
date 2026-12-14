/**
 * META.md written back: the table in its sorted order, atomically.
 * @packageDocumentation
 */

import fs from "node:fs";
import { getSlug } from "../slugs.ts";
import { type WikiMetaRow, metaTableHeader, renderTableLine } from "./row.ts";
import { getRedirectTargetRow } from "./table.ts";

/**
 * Writes the rows as META.md.
 * @param metaFile - The META.md path.
 * @param rows - The rows to write, sorted; no write when the file already matches.
 */
export function writeMeta(metaFile: string, rows: ReadonlyMap<string, WikiMetaRow>): void {
  function compare(a: string, b: string): number {
    return a < b ? -1 : a > b ? 1 : 0;
  }
  const sorted = [...rows.values()].sort(
    (a, b) =>
      compare(sortDate(b, rows), sortDate(a, rows)) ||
      (a.redirectTo === null ? 0 : 1) - (b.redirectTo === null ? 0 : 1) ||
      compare(a.slug, b.slug),
  );
  const lines = [...metaTableHeader];
  for (const row of sorted) {
    lines.push(
      renderTableLine([
        `[[${row.title}]]`,
        row.author,
        row.creationDate,
        row.modifiedDate,
        getWrittenLanguage(row, rows),
        row.redirectTo === null ? "" : `[[${row.redirectTo}]]`,
        row.label,
      ]),
    );
  }
  const content = `${lines.join("\n")}\n`;
  if (fs.existsSync(metaFile) && fs.readFileSync(metaFile, "utf8") === content) {
    return;
  }
  writeAtomically(metaFile, content);
}

/**
 * The language cell to write for a row.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */

/**
 * The language cell to write for a row.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */

/**
 * The language cell to write for a row.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */

/**
 * The language cell to write for a row.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */
export function getWrittenLanguage(
  row: WikiMetaRow,
  rows: ReadonlyMap<string, WikiMetaRow>,
): string {
  if (row.redirectTo === null) {
    return row.language;
  }
  const target = getRedirectTargetRow(rows, row);
  return target && target.language === row.language ? "" : row.language;
}

/**
 * The creation date a row sorts by.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */

/**
 * The creation date a row sorts by.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */

/**
 * The creation date a row sorts by.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */

/**
 * The creation date a row sorts by.
 * @param row - The row.
 * @param rows - All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */
export function sortDate(row: WikiMetaRow, rows: ReadonlyMap<string, WikiMetaRow>): string {
  if (row.redirectTo === null) {
    return row.creationDate;
  }
  return rows.get(getSlug(row.redirectTo))?.creationDate ?? "";
}

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.

/**
 * Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
 * META.md or the new one, never a torn file.
 */
function writeAtomically(metaFile: string, content: string): void {
  const temp = `${metaFile}.tmp.${process.pid}`;
  try {
    fs.writeFileSync(temp, content);
    fs.renameSync(temp, metaFile);
  } finally {
    if (fs.existsSync(temp)) {
      fs.rmSync(temp);
    }
  }
}

// A language for a fresh row: detected from the text, normalized to the site's language form.
