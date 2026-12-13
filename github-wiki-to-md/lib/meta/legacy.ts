/**
 * META.md files written by older versions: the Aliases column, read into
 * the current row shape.
 * @packageDocumentation
 */

import { META_HEADERS, metaTableHeader, splitCells, renderTableLine } from "./row.ts";
import { slugForTitle } from "../slugs.ts";

const legacyAliasesHeader = "Aliases";

const legacyAliasSeparator = "<br>";

/**
 * The rows already in META.md.
 * @param metaPath - The META.md path.
 * @param options - `ignoreMeta` reads nothing.
 * @returns The rows by slug: redirects' empty languages filled from their targets.
 */

/** Whether the file still uses the legacy Aliases column, judged by its header. */
export const isLegacyFormat = (lines: readonly string[]): boolean =>
  lines.some((line) => {
    const cells = splitCells(line);
    return cells[0] === "Title" && cells.includes(legacyAliasesHeader);
  });

// Rewrites legacy lines in memory: each article keeps its cells with an empty redirect cell, each
// alias becomes a redirect row in the article's language. An alias shadowed by a page is dropped;
// claimed twice, the first claim stands and later ones warn.

/**
 * The article rows of a legacy table, and the slugs they already bear.
 */
const legacyArticles = (
  lines: readonly string[],
): { articles: string[][]; articleSlugs: Set<string> } => {
  const articles: string[][] = [];
  const articleSlugs = new Set<string>();
  for (const line of lines) {
    const cells = splitCells(line);
    if (
      cells.length === 0 ||
      cells.every((cell) => /^-+$/u.test(cell)) ||
      (cells.length === 1 && cells[0] === "") ||
      cells[0] === "Title"
    ) {
      continue;
    }
    articles.push(cells);
    const first = cells[0] ?? "";
    if (first.startsWith("[[")) {
      articleSlugs.add(slugForTitle(first.slice(2, -2).trim()));
    }
  }
  return { articles, articleSlugs };
};

/**
 * One legacy article rewritten: its cells kept with an empty redirect cell,
 * and each alias as a redirect row in the article's language. An alias a page
 * bears is dropped; one claimed twice is dropped with a warning.
 */
const rewriteLegacyArticle = (
  cells: string[],
  articleSlugs: ReadonlySet<string>,
  emitted: Set<string>,
  rewritten: string[],
): void => {
  if (cells.length !== META_HEADERS.length) {
    // A row of the wrong width is re-emitted as-is in shape, so the parse
    // raises its usual error for it.
    rewritten.push(renderTableLine(cells));
    return;
  }
  const title = (cells[0] ?? "").slice(2, -2).trim();
  rewritten.push(
    renderTableLine([
      cells[0] ?? "",
      cells[1] ?? "",
      cells[2] ?? "",
      cells[3] ?? "",
      cells[4] ?? "",
      "",
    ]),
  );
  for (const aliasTitle of (cells[5] ?? "")
    .split(legacyAliasSeparator)
    .map((part) => part.trim())
    .filter((part) => part !== "")) {
    const aliasSlug = slugForTitle(aliasTitle);
    if (articleSlugs.has(aliasSlug)) {
      continue;
    }
    if (emitted.has(aliasSlug)) {
      console.warn(
        `META.md: alias ${JSON.stringify(aliasTitle)} is claimed by more than one page; ignoring it`,
      );
      continue;
    }
    emitted.add(aliasSlug);
    rewritten.push(
      renderTableLine([`[[${aliasTitle}]]`, "", "", "", cells[4] ?? "", `[[${title}]]`]),
    );
  }
};

/** Legacy lines rewritten in the current table form, in memory. */
export const legacyLinesToCurrent = (lines: readonly string[]): string[] => {
  const { articles, articleSlugs } = legacyArticles(lines);
  const emitted = new Set<string>();
  const rewritten = [...metaTableHeader];
  for (const cells of articles) {
    rewriteLegacyArticle(cells, articleSlugs, emitted, rewritten);
  }
  return rewritten;
};

/**
 * Parses one META.md table line.
 * @param line - The line.
 * @param lineNumber - Used in diagnostics, when known.
 * @returns The row, or null for a header, separator or blank line.
 */

/**
 * Writes the rows as META.md.
 * @param metaPath - The META.md path.
 * @param rows - The rows to write, sorted; no write when the file already matches.
 */
