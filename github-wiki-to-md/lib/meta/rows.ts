/**
 * Rebuilding one article row: inherited fields, refreshed dates, and the
 * fresh row a page with no META history gets.
 * @packageDocumentation
 */

import path from "node:path";
import { type WikiCommitBounds, commitIsoTime } from "../git/index.ts";
import { getTitle } from "../slugs.ts";
import type { WikiMetaHost } from "./host.ts";
import type { WikiLanguageDetector } from "../language.ts";
import type { WikiMetaRow } from "./row.ts";

/** A file name's slug: no directory, no .md. */
export function getBasenameSlug(page: string): string {
  return path.basename(page, ".md");
}

/**
 * The synced META rows for these pages.
 * @param host - The wiki the history is read from.
 * @param pages - The generated page file names.
 * @param metaFile - The META.md path.
 * @param options - `ignoreMeta` rebuilds from history; `prevHead` makes it incremental.
 * @returns The rows by slug.
 */

/**
 * The synced META rows for these pages.
 * @param host - The wiki the history is read from.
 * @param pages - The generated page file names.
 * @param metaFile - The META.md path.
 * @param options - `ignoreMeta` rebuilds from history; `prevHead` makes it incremental.
 * @returns The rows by slug.
 */

/** The article row to inherit for a page: its slug, then its former names. */
export function getInheritedRow(
  host: WikiMetaHost,
  previously: ReadonlyMap<string, WikiMetaRow>,
  page: string,
  slug: string,
): WikiMetaRow | null {
  const row = previously.get(slug);
  if (row && row.redirectTo === null) {
    return row;
  }
  for (const predecessor of host.getRenameHistory(page)) {
    const inherited = previously.get(getBasenameSlug(predecessor));
    if (inherited && inherited.redirectTo === null) {
      return inherited;
    }
  }
  return null;
}

// Rebuilds one article row. With a previous row, only the modified date refreshes from git; author,
// creation date and language are kept, never re-detected -- a heuristic flip would silently rewrite
// a reviewed value.

// Rebuilds one article row. With a previous row, only the modified date refreshes from git; author,
// creation date and language are kept, never re-detected -- a heuristic flip would silently rewrite
// a reviewed value.

/** Rebuilds one article row, keeping curated fields and refreshing the date. */
export function refreshRow(
  host: WikiMetaHost,
  page: string,
  previous: WikiMetaRow | null,
): WikiMetaRow {
  const slug = getBasenameSlug(page);
  const bounds = host.getCommitBounds(page);
  const last = bounds.latest;
  if (previous) {
    return {
      ...previous,
      slug,
      title: getTitle(slug),
      modifiedDate: last ? commitTime(last) : previous.modifiedDate,
      redirectTo: null,
      label: previous.label,
    };
  }
  return buildRow(host, page, bounds);
}

// Builds a fresh article row from git history (author and dates; fatal with no history) and the
// page's detected language.

// Builds a fresh article row from git history (author and dates; fatal with no history) and the
// page's detected language.

/**
 * Builds a fresh article row from git history (author and dates; fatal with no history) and the
 * page's detected language.
 */
function buildRow(host: WikiMetaHost, page: string, bounds?: WikiCommitBounds): WikiMetaRow {
  const slug = getBasenameSlug(page);
  const resolved = bounds ?? host.getCommitBounds(page);
  const last = resolved.latest;
  const first = resolved.earliest;
  if (!first || !last) {
    throw new Error(`page ${slug} has no git history; its author and dates cannot be determined`);
  }
  return {
    slug,
    title: getTitle(slug),
    author: first.author,
    creationDate: commitTime(first),
    modifiedDate: commitTime(last),
    language: detectLanguageOf(host.getText(page), host.languageDetector, host.siteLanguage),
    redirectTo: null,
    label: "",
  };
}

function commitTime(info: { time: Date }): string {
  return commitIsoTime(info.time);
}

/**
 * Writes the rows as META.md.
 * @param metaFile - The META.md path.
 * @param rows - The rows to write, sorted; no write when the file already matches.
 */

/**
 * A language for a fresh row: detected from the text, or English.
 * @param text - The page's text.
 * @returns The detector's code.
 */
function detectLanguageOf(
  text: string,
  detector: WikiLanguageDetector | null,
  siteLanguage: string | null,
): string {
  // The same order as reading a page: the caller's detector, then the site.
  return detector?.(text) || siteLanguage || "";
}
