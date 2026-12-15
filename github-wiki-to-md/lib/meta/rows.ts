/**
 * Rebuilding one article row: inherited fields, refreshed dates, and the
 * fresh row a page with no META history gets.
 * @packageDocumentation
 */

import { type WikiCommitBounds, getCommitIsoTime } from "../git/index.ts";
import { getTitle } from "../slugs.ts";
import { getBasenameSlug } from "../page-reading.ts";
import type { WikiLanguageDetector } from "../language.ts";
import type { WikiMetaRow } from "./row.ts";
import type { WikiMetaSyncHost } from "./source.ts";

/** The article row to inherit for a page: its slug, then its former names. */
export function getInheritedRow(
  host: WikiMetaSyncHost,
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

/** Rebuilds one article row, keeping curated fields and refreshing the date. */
export function refreshRow(
  host: WikiMetaSyncHost,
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
      modifiedDate: last ? getCommitTime(last) : previous.modifiedDate,
      redirectTo: null,
      label: previous.label,
    };
  }
  return buildRow(host, page, bounds);
}

/**
 * Builds a fresh article row from git history (author and dates; fatal with no history) and the
 * page's detected language.
 */
function buildRow(host: WikiMetaSyncHost, page: string, bounds?: WikiCommitBounds): WikiMetaRow {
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
    creationDate: getCommitTime(first),
    modifiedDate: getCommitTime(last),
    language: detectLanguageOf(host.getText(page), host.languageDetector, host.siteLanguage),
    redirectTo: null,
    label: "",
  };
}

function getCommitTime(info: { time: Date }): string {
  return getCommitIsoTime(info.time);
}

/**
 * A language for a fresh row: the detector's, then the site's, then none
 * (the empty cell, written as an empty language).
 * @param text - The page's text.
 * @returns The language code, or the empty string.
 */
function detectLanguageOf(
  text: string,
  detector: WikiLanguageDetector | null,
  siteLanguage: string | null,
): string {
  // The same order as reading a page: the caller's detector, then the site.
  return detector?.(text) || siteLanguage || "";
}
