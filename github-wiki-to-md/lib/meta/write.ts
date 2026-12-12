// META.md written back: the table in its sorted order, atomically.

import fs from "node:fs";
import { slugForTitle } from "../slugs.ts";
import { type MetaRow, metaTableHeader, tableLine } from "./row.ts";
import { redirectTargetRow } from "./table.ts";

/**
 * Writes the rows as META.md.
 * @param metaPath The META.md path.
 * @param rows The rows to write, sorted; no write when the file already matches.
 */
export const writeMeta = (metaPath: string, rows: ReadonlyMap<string, MetaRow>): void => {
  const compare = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);
  const sorted = [...rows.values()].sort(
    (a, b) =>
      compare(sortDate(b, rows), sortDate(a, rows)) ||
      (a.redirectTo === null ? 0 : 1) - (b.redirectTo === null ? 0 : 1) ||
      compare(a.slug, b.slug),
  );
  const lines = [...metaTableHeader];
  for (const row of sorted) {
    lines.push(
      tableLine([
        `[[${row.title}]]`,
        row.author,
        row.creationDate,
        row.modifiedDate,
        writtenLanguage(row, rows),
        row.redirectTo === null ? "" : `[[${row.redirectTo}]]`,
      ]),
    );
  }
  const content = `${lines.join("\n")}\n`;
  if (fs.existsSync(metaPath) && fs.readFileSync(metaPath, "utf8") === content) {
    return;
  }
  writeAtomically(metaPath, content);
};

/** The language cell to write: empty for a redirect whose language is its target's. */
/**
 * The language cell to write for a row.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */

/**
 * The language cell to write for a row.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */

/**
 * The language cell to write for a row.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */

/**
 * The language cell to write for a row.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns The target's language left empty for a redirect.
 */
export const writtenLanguage = (row: MetaRow, rows: ReadonlyMap<string, MetaRow>): string => {
  if (row.redirectTo === null) {
    return row.language;
  }
  const target = redirectTargetRow(rows, row);
  return target && target.language === row.language ? "" : row.language;
};

/** The creation date a row sorts by: its own, or a redirect's target's. */
/**
 * The creation date a row sorts by.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */

/**
 * The creation date a row sorts by.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */

/**
 * The creation date a row sorts by.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */

/**
 * The creation date a row sorts by.
 * @param row The row.
 * @param rows All rows, for a redirect's target.
 * @returns Its own date, or its target's.
 */
export const sortDate = (row: MetaRow, rows: ReadonlyMap<string, MetaRow>): string => {
  if (row.redirectTo === null) {
    return row.creationDate;
  }
  return rows.get(slugForTitle(row.redirectTo))?.creationDate ?? "";
};

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.

// Writes via a temporary file renamed into place, so a crash mid-write leaves either the old
// META.md or the new one, never a torn file.
const writeAtomically = (metaPath: string, content: string): void => {
  const temp = `${metaPath}.tmp.${process.pid}`;
  try {
    fs.writeFileSync(temp, content);
    fs.renameSync(temp, metaPath);
  } finally {
    if (fs.existsSync(temp)) {
      fs.rmSync(temp);
    }
  }
};

// A language for a fresh row: detected from the text, normalized to the site's language form.
