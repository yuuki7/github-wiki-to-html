// Reads and writes META.md, syncing article rows with git history: one row per name -- an article
// row per page, a redirect row per renamed-away name carrying its language and current target. A
// redirect whose language is its target's leaves the cell empty; reading fills it back in when the
// chain resolves.

import fs from "node:fs";
import path from "node:path";
import { type CommitBounds, commitIsoTime } from "./history.ts";
import { detectLanguage, normalizeLanguage } from "./language.ts";
import { slugForTitle, titleForSlug, isSafeSlug } from "./slugs.ts";
export interface MetaRow {
  slug: string;
  title: string;
  author: string;
  creationDate: string;
  modifiedDate: string;
  language: string;
  redirectTo: string | null;
}

// What the sync needs from the wiki, no more: history queries, page text and build settings. An
// interface, so tests can drive it and the sync need not depend on the converter class.
export interface MetaHost {
  renameHistoryFor(path: string): string[];
  commitBoundsFor(path: string): CommitBounds;
  textFor(name: string): string;
  supportedLanguages: readonly string[];
  ungeneratedPages: ReadonlySet<string>;
  changedPaths(fromRef: string | null): string[] | null;
}

const META_HEADERS = [
  "Title",
  "Author",
  "Creation date",
  "Modified date",
  "Language",
  "Redirect to",
] as const;
const legacyAliasesHeader = "Aliases";
const legacyAliasSeparator = "<br>";
const metaTableHeader = [
  `| ${META_HEADERS.join(" | ")} |`,
  `| ${META_HEADERS.map(() => "---").join(" | ")} |`,
];

// Escapes a value for one META.md table cell; newlines collapse to spaces and the value is trimmed,
// so the round trip is lossy.
export const escapeCell = (text: string | null | undefined): string =>
  (text ?? "")
    .replaceAll("\\", "\\\\")
    .replaceAll("|", "\\|")
    .replaceAll(/[\r\n]+/gu, " ")
    .trim();

// Splits a table line into trimmed cells, undoing backslash escapes: "\\" and "\|" are
// two-character sequences, any other backslash is kept verbatim. A line that is not a table row
// yields no cells.
export const splitCells = (line: string): string[] => {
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
};

export const tableLine = (values: readonly string[]): string => {
  const inner = values
    .map((value) => escapeCell(value))
    .map((cell) => (cell === "" ? " " : ` ${cell} `))
    .join("|");
  return `|${inner}|`;
};

// The rows already in META.md, keyed by slug, legacy format converted and redirect languages
// inherited; a duplicate row is fatal. Empty when ignoreMeta is set or the file does not exist.
export const loadMeta = (
  metaPath: string,
  { ignoreMeta = false }: { ignoreMeta?: boolean } = {},
): Map<string, MetaRow> => {
  const rows = new Map<string, MetaRow>();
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
  if (legacyFormat(lines)) {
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
  inheritRedirectLanguages(rows);
  return rows;
};

// Fills a redirect row's empty language cell from the article row it
// ultimately names. A broken chain (a missing target or a cycle)
// leaves the cell empty; the sync's resolution reports it.
const inheritRedirectLanguages = (rows: Map<string, MetaRow>): void => {
  for (const row of [...rows.values()]) {
    if (row.redirectTo === null || row.language !== "") {
      continue;
    }
    const target = redirectTargetRow(rows, row);
    if (target) {
      rows.set(row.slug, { ...row, language: target.language });
    }
  }
};

// The article row a redirect row ultimately names, following any chain of redirect rows; null when
// the chain is broken or cyclic. An article row itself yields null.
const redirectTargetRow = (rows: ReadonlyMap<string, MetaRow>, row: MetaRow): MetaRow | null => {
  const seen = new Set([row.slug]);
  let current = row;
  while (current.redirectTo !== null) {
    const slug = slugForTitle(current.redirectTo);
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
const legacyFormat = (lines: readonly string[]): boolean =>
  lines.some((line) => {
    const cells = splitCells(line);
    return cells[0] === "Title" && cells.includes(legacyAliasesHeader);
  });

// Rewrites legacy lines in memory: each article keeps its cells with an empty redirect cell, each
// alias becomes a redirect row in the article's language. An alias shadowed by a page is dropped;
// claimed twice, the first claim stands and later ones warn.
const legacyLinesToCurrent = (lines: readonly string[]): string[] => {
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

  const emitted = new Set<string>();
  const rewritten = [...metaTableHeader];
  for (const cells of articles) {
    if (cells.length !== META_HEADERS.length) {
      // A row of the wrong width is re-emitted as-is in shape, so the parse raises its usual error
      // for it.
      rewritten.push(tableLine(cells));
      continue;
    }
    const title = (cells[0] ?? "").slice(2, -2).trim();
    rewritten.push(
      tableLine([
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
      rewritten.push(tableLine([`[[${aliasTitle}]]`, "", "", "", cells[4] ?? "", `[[${title}]]`]));
    }
  }
  return rewritten;
};

// One parsed row, or null for a header, separator, blank or non-table line. A broken row is fatal,
// not skipped: the sync rewrites META.md from what it read.
export const parseRow = (line: string, lineNumber?: number): MetaRow | null => {
  const location = lineNumber === undefined ? "" : ` (line ${lineNumber})`;
  const cells = splitCells(line);
  if (cells.length === 0 || cells.every((cell) => /^-+$/u.test(cell))) {
    return null;
  }
  if (cells.length === 1 && cells[0] === "") {
    return null;
  }
  if (cells[0] === "Title") {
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
  const redirectCell = (cells[5] ?? "").trim();
  let redirectTo: string | null = null;
  if (redirectCell !== "") {
    if (!redirectCell.startsWith("[[") || !redirectCell.endsWith("]]")) {
      throw new Error(`META.md: redirect row without a [[Title]] target${location}`);
    }
    redirectTo = redirectCell.slice(2, -2).trim();
    if (redirectTo === "") {
      throw new Error(`META.md: redirect row with an empty [[]] target${location}`);
    }
  }
  return {
    slug: slugForTitle(title),
    title,
    author: cells[1] ?? "",
    creationDate: cells[2] ?? "",
    modifiedDate: cells[3] ?? "",
    language: cells[4] ?? "",
    redirectTo,
  };
};

const basenameSlug = (page: string): string => path.basename(page, ".md");

// The synced rows for these pages, by slug; a page with no usable row is rebuilt from history, a
// deleted page's row is dropped. This only computes: the caller writes META.md back. With prevHead,
// untouched pages keep their row.
export const syncMeta = (
  host: MetaHost,
  pages: readonly string[],
  metaPath: string,
  { ignoreMeta = false, prevHead = null }: { ignoreMeta?: boolean; prevHead?: string | null } = {},
): Map<string, MetaRow> => {
  const previously = loadMeta(metaPath, { ignoreMeta });
  const rows = new Map<string, MetaRow>();
  const changed = prevHead === null || ignoreMeta ? null : host.changedPaths(prevHead);

  if (changed !== null && changed.length === 0) {
    // No page changed since prevHead, but META.md itself may have drifted (reverted or
    // hand-edited). Keep the rows already read, but rebuild rows for pages they no longer cover.
    // Deleted pages' rows still drop, and renames are still absorbed and pruned.
    const stillCurrent = new Set(pages.map(basenameSlug));
    for (const [slug, row] of previously) {
      rows.set(slug, row);
    }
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
  }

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
const absorbRenames = (
  host: MetaHost,
  pages: readonly string[],
  rows: Map<string, MetaRow>,
): void => {
  const absorbedBy = new Map<string, string[]>();
  for (const page of pages) {
    const slug = basenameSlug(page);
    const pageRow = rows.get(slug);
    if (!pageRow) {
      continue;
    }
    const predecessors = host.renameHistoryFor(page).map(basenameSlug);
    for (const predecessor of predecessors) {
      const title = titleForSlug(predecessor);
      const aliasSlug = slugForTitle(title);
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
        const targetSlug = slugForTitle(existing.redirectTo);
        if (targetSlug !== slug && predecessors.includes(targetSlug)) {
          rows.set(aliasSlug, { ...existing, redirectTo: pageRow.title });
        }
      }
    }
  }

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
      .map((slug) => `[[${titleForSlug(slug)}]]`)
      .sort()
      .join(", ");
    console.warn(`META.md: alias ${JSON.stringify(row.title)} is claimed by ${names}; ignoring it`);
    rows.delete(aliasSlug);
  }
};

// Flattens each redirect onto the article it ultimately names, through any chain. Missing target or
// cycle is fatal: keeping it would point the redirect nowhere.
export const resolveRedirectRows = (rows: Map<string, MetaRow>): void => {
  for (const row of [...rows.values()]) {
    if (row.redirectTo === null) {
      continue;
    }
    let targetSlug = slugForTitle(row.redirectTo);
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
      targetSlug = slugForTitle(nextTitle);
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
const pruneCollidingAliases = (
  rows: Map<string, MetaRow>,
  pages: readonly string[],
  ungeneratedPages: ReadonlySet<string>,
): void => {
  const occupied = new Set([...ungeneratedPages].map((name) => name.toLowerCase()));
  for (const page of pages) {
    occupied.add(basenameSlug(page).toLowerCase());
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
    const targetSlug = slugForTitle(row.redirectTo);
    if (slug.toLowerCase() === targetSlug.toLowerCase() || occupied.has(slug.toLowerCase())) {
      rows.delete(slug);
    }
  }
};

// Finds the article row to inherit for a page: the current slug first,
// then every predecessor slug from rename history. Redirect rows are
// never inherited: they carry none of an article row's curated fields.
const inheritedRow = (
  host: MetaHost,
  previously: ReadonlyMap<string, MetaRow>,
  page: string,
  slug: string,
): MetaRow | null => {
  const row = previously.get(slug);
  if (row && row.redirectTo === null) {
    return row;
  }
  for (const predecessor of host.renameHistoryFor(page)) {
    const inherited = previously.get(basenameSlug(predecessor));
    if (inherited && inherited.redirectTo === null) {
      return inherited;
    }
  }
  return null;
};

// Rebuilds one article row. With a previous row, only the modified date refreshes from git; author,
// creation date and language are kept, never re-detected -- a heuristic flip would silently rewrite
// a reviewed value.
const refreshRow = (host: MetaHost, page: string, previous: MetaRow | null): MetaRow => {
  const slug = basenameSlug(page);
  const bounds = host.commitBoundsFor(page);
  const last = bounds.latest;
  if (previous) {
    return {
      ...previous,
      slug,
      title: titleForSlug(slug),
      modifiedDate: last ? commitTime(last) : previous.modifiedDate,
      redirectTo: null,
    };
  }
  return buildRow(host, page, bounds);
};

// Builds a fresh article row from git history (author and dates; fatal with no history) and the
// page's detected language.
const buildRow = (host: MetaHost, page: string, bounds?: CommitBounds): MetaRow => {
  const slug = basenameSlug(page);
  const resolved = bounds ?? host.commitBoundsFor(page);
  const last = resolved.latest;
  const first = resolved.earliest;
  if (!first || !last) {
    throw new Error(`page ${slug} has no git history; its author and dates cannot be determined`);
  }
  return {
    slug,
    title: titleForSlug(slug),
    author: first.author,
    creationDate: commitTime(first),
    modifiedDate: commitTime(last),
    language: languageForText(host.textFor(page), host.supportedLanguages),
    redirectTo: null,
  };
};

const commitTime = (info: { time: Date }): string => commitIsoTime(info.time);

// Writes the table: newest creation first, slug breaking ties; a redirect sorts by its target's
// date and follows articles on a tie, so redirects must already be resolved to articles. No write
// when the file already holds exactly this.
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

// The language a row's cell carries in the file: a redirect row whose
// language is its target's writes an empty cell, since the target's row
// already states it.
export const writtenLanguage = (row: MetaRow, rows: ReadonlyMap<string, MetaRow>): string => {
  if (row.redirectTo === null) {
    return row.language;
  }
  const target = redirectTargetRow(rows, row);
  return target && target.language === row.language ? "" : row.language;
};

export const sortDate = (row: MetaRow, rows: ReadonlyMap<string, MetaRow>): string => {
  if (row.redirectTo === null) {
    return row.creationDate;
  }
  return rows.get(slugForTitle(row.redirectTo))?.creationDate ?? "";
};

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
const languageForText = (text: string, supported: readonly string[]): string => {
  const raw = detectLanguage(text);
  return normalizeLanguage(raw, text, supported) ?? "en";
};
