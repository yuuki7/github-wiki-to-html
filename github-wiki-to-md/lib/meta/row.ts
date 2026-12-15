/**
 * The META.md row: its shape, and the table cells it is read from and
 * written as.
 * @packageDocumentation
 */

import { getSlug } from "../slugs.ts";

/**
 * A META.md label: any alphanumeric/underscore word an editor attaches,
 * or empty for none. Only unlisted and unpublished mean anything
 * downstream; the rest pass through untouched.
 */
export type WikiLabel = string;

const labelPattern = /^[A-Za-z0-9_]*$/u;

/** One row of META.md: a page or old name, with author, dates, language and redirect target. */
export interface WikiMetaRow {
  /** The row's page name, as a slug. */
  slug: string;

  /** The title, as a human wrote it. */
  title: string;

  /** The author, curated or from git. */
  author: string;

  /** ISO creation date. */
  creationDate: string;

  /** ISO last-modification date. */
  modifiedDate: string;

  /** The language the page had under this name. */
  language: string;

  /** The current title this old name redirects to, or null. */
  redirectTo: string | null;

  /** The page's label: an editor's word, or empty. Only unlisted and unpublished act. */
  label: WikiLabel;
}

// The column names are the front matter's key style: one vocabulary for the
// table and the pages it describes.
export const META_HEADERS = [
  "title",
  "author",
  "creation_date",
  "modified_date",
  "language",
  "redirect_to",
  "label",
] as const;

/**
 * Escapes a value for one META.md table cell. The round trip is not
 * reversible: newlines flatten to spaces and the ends trim, so a value
 * that held either reads back changed.
 * @param text - The raw value.
 * @returns The value as one cell: pipes and backslashes escaped, newlines flattened.
 */
export function escapeCell(text: string | null | undefined): string {
  return (text ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll("|", "\\|")
    .replaceAll(/[\r\n]+/gu, " ")
    .trim();
}

/**
 * Splits a table line into cells, undoing the backslash escapes.
 * @param line - One table line.
 * @returns Its cells, trimmed.
 */
export function splitCells(line: string): string[] {
  const body = line.replace(/\n$/u, "");
  if (!body.startsWith("|") || !body.endsWith("|")) {
    return [];
  }
  const inner = body.slice(1, -1);
  const cells: string[] = [];
  let current = "";
  for (let i = 0; i < inner.length; i += 1) {
    const char = inner[i] ?? "";
    const next = inner[i + 1];
    if (char === "\\" && (next === "\\" || next === "|")) {
      current += next;
      i += 1;
    } else if (char === "|") {
      cells.push(current);
      current = "";
    } else {
      current += char;
    }
  }
  cells.push(current);
  return cells.map((cell) => cell.trim());
}

/**
 * One META.md table line for raw cell values.
 * @param values - The raw values.
 * @returns The line, escaped and padded as writing emits it.
 */
export function renderTableLine(values: readonly string[]): string {
  const inner = values
    .map((value) => escapeCell(value))
    .map((cell) => (cell === "" ? " " : ` ${cell} `))
    .join("|");
  return `|${inner}|`;
}

/**
 * Parses one META.md table line.
 * @param line - The line.
 * @param lineNumber - Used in diagnostics, when known.
 * @returns The row, or null for a header, separator or blank line.
 */
export function parseRow(line: string, lineNumber?: number): WikiMetaRow | null {
  const location = lineNumber === undefined ? "" : ` (line ${lineNumber})`;
  const cells = splitCells(line);
  if (cells.length === 0 || cells.every((cell) => /^-+$/u.test(cell))) {
    return null;
  }
  if (cells.length === 1 && cells[0] === "") {
    return null;
  }
  if (cells[0] === "title") {
    return null;
  }
  if (cells.length < META_HEADERS.length) {
    throw new Error(`META.md: row has too few cells${location}`);
  }
  if (cells.length > META_HEADERS.length) {
    throw new Error(
      `META.md: row has ${cells.length - META_HEADERS.length} extra cell(s)${location}`,
    );
  }
  const titleCell = cells[0] ?? "";
  if (!titleCell.startsWith("[[") || !titleCell.endsWith("]]")) {
    throw new Error(`META.md: row without a [[Title]] cell${location}`);
  }
  const title = titleCell.slice(2, -2).trim();
  if (title === "") {
    throw new Error(`META.md: row with an empty [[]] cell${location}`);
  }
  return {
    slug: getSlug(title),
    title,
    author: cells[1] ?? "",
    creationDate: cells[2] ?? "",
    modifiedDate: cells[3] ?? "",
    language: cells[4] ?? "",
    redirectTo: getRedirectTarget(cells[5] ?? "", location),
    label: getLabel(cells[6] ?? "", location),
  };
}

/** A redirect cell's target title, or null for an article row. */
function getRedirectTarget(cell: string, location: string): string | null {
  const redirectCell = cell.trim();
  if (redirectCell === "") {
    return null;
  }
  if (!redirectCell.startsWith("[[") || !redirectCell.endsWith("]]")) {
    throw new Error(`META.md: redirect row without a [[Title]] target${location}`);
  }
  const redirectTo = redirectCell.slice(2, -2).trim();
  if (redirectTo === "") {
    throw new Error(`META.md: redirect row with an empty [[]] target${location}`);
  }
  return redirectTo;
}

/** A label cell, refused only when it is not one alphanumeric/underscore word. */
function getLabel(label: string, location: string): WikiLabel {
  if (!labelPattern.test(label)) {
    throw new Error(
      `META.md: malformed label ${JSON.stringify(label)}${location}; ` +
        `a label is one word of letters, digits and underscores, or empty`,
    );
  }
  return label;
}

export const metaTableHeader = [
  `| ${META_HEADERS.join(" | ")} |`,
  `| ${META_HEADERS.map(() => "---").join(" | ")} |`,
];
