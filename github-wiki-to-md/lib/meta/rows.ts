// Rebuilding one article row: inherited fields, refreshed dates, and the
// fresh row a page with no META history gets.

import path from "node:path";
import { type CommitBounds, commitIsoTime } from "../history/index.ts";
import { detectLanguage, normalizeLanguage } from "../language.ts";
import { titleForSlug } from "../slugs.ts";
import type { MetaHost } from "./host.ts";
import type { MetaRow } from "./row.ts";

/** A file name's slug: no directory, no .md. */
export const basenameSlug = (page: string): string => path.basename(page, ".md");

/** The synced rows for these pages, by slug. Computing never writes; writeMeta does. */
/**
 * The synced META rows for these pages.
 * @param host The wiki the history is read from.
 * @param pages The generated page file names.
 * @param metaPath The META.md path.
 * @param options `ignoreMeta` rebuilds from history; `prevHead` makes it incremental.
 * @returns The rows by slug.
 */

/**
 * The synced META rows for these pages.
 * @param host The wiki the history is read from.
 * @param pages The generated page file names.
 * @param metaPath The META.md path.
 * @param options `ignoreMeta` rebuilds from history; `prevHead` makes it incremental.
 * @returns The rows by slug.
 */

/** The article row to inherit for a page: its slug, then its former names. */
export const inheritedRow = (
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

// Rebuilds one article row. With a previous row, only the modified date refreshes from git; author,
// creation date and language are kept, never re-detected -- a heuristic flip would silently rewrite
// a reviewed value.

/** Rebuilds one article row, keeping curated fields and refreshing the date. */
export const refreshRow = (host: MetaHost, page: string, previous: MetaRow | null): MetaRow => {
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

// Builds a fresh article row from git history (author and dates; fatal with no history) and the
// page's detected language.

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

/** Writes the rows as META.md, sorted, and only when the content changes. */
/**
 * Writes the rows as META.md.
 * @param metaPath The META.md path.
 * @param rows The rows to write, sorted; no write when the file already matches.
 */

// A language for a fresh row: detected from the text, normalized to the site's language form.

// A language for a fresh row: detected from the text, normalized to the site's language form.
const languageForText = (text: string, supported: readonly string[]): string => {
  const raw = detectLanguage(text);
  return normalizeLanguage(raw, text, supported) ?? "en";
};
