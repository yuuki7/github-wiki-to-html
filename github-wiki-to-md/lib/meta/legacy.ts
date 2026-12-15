/**
 * META.md files written by older versions: the Aliases column, read into
 * the current row shape.
 * @packageDocumentation
 */

import { META_HEADERS, metaTableHeader, splitCells, renderTableLine } from "./row.ts";
import { getSlug } from "../slugs.ts";

const legacyAliasesHeader = "Aliases";

const legacyAliasSeparator = "<br>";

/** Whether the file still uses the legacy Aliases column, judged by its header. */
export function isLegacyFormat(lines: readonly string[]): boolean {
  return lines.some((line) => {
    const cells = splitCells(line);
    return cells[0] === "Title" && cells.includes(legacyAliasesHeader);
  });
}

/**
 * The article rows of a legacy table, and the slugs they already bear.
 */
function getLegacyArticles(lines: readonly string[]): {
  articles: string[][];
  articleSlugs: Set<string>;
} {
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
      articleSlugs.add(getSlug(first.slice(2, -2).trim()));
    }
  }
  return { articles, articleSlugs };
}

/**
 * One legacy article rewritten: its cells kept with an empty redirect cell,
 * and each alias as a redirect row in the article's language. An alias a page
 * bears is dropped; one claimed twice is dropped with a warning.
 */
function rewriteLegacyArticle(
  cells: string[],
  articleSlugs: ReadonlySet<string>,
  emitted: Set<string>,
  rewritten: string[],
): void {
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
      "",
    ]),
  );
  for (const aliasTitle of (cells[5] ?? "")
    .split(legacyAliasSeparator)
    .map((part) => part.trim())
    .filter((part) => part !== "")) {
    const aliasSlug = getSlug(aliasTitle);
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
      renderTableLine([`[[${aliasTitle}]]`, "", "", "", cells[4] ?? "", `[[${title}]]`, ""]),
    );
  }
}

/** Legacy lines rewritten in the current table form, in memory. */
export function legacyLinesToCurrent(lines: readonly string[]): string[] {
  const { articles, articleSlugs } = getLegacyArticles(lines);
  const emitted = new Set<string>();
  const rewritten = [...metaTableHeader];
  for (const cells of articles) {
    rewriteLegacyArticle(cells, articleSlugs, emitted, rewritten);
  }
  return rewritten;
}
