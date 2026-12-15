/**
 * The GitHub Wiki special pages: the home page and the sub-pages GitHub
 * renders around a page's content (`_Header`, `_Footer`, `_Sidebar`).
 * @packageDocumentation
 */

import path from "node:path";

/** The special page names, as GitHub Wiki spells them. */
export const SPECIAL_PAGES = ["Home", "_Header", "_Footer", "_Sidebar"] as const;

/** One of the special page names. */
export type WikiSpecialPage = (typeof SPECIAL_PAGES)[number];

/**
 * Whether a slug names one of the platform's special pages.
 * @param slug - The page slug.
 * @returns True for Home, _Header, _Footer or _Sidebar.
 */
export function isSpecial(slug: string): slug is WikiSpecialPage {
  return (SPECIAL_PAGES as readonly string[]).includes(slug);
}

/**
 * The metadata file's page slug, when it sits in the wiki root: the name
 * it is special under. A metadata file elsewhere names no wiki page.
 */
export function getMetadataSlug(repoPath: string, metaFile: string | null): string | null {
  return metaFile !== null && path.dirname(metaFile) === repoPath
    ? path.basename(metaFile, ".md")
    : null;
}

/**
 * The pages never emitted as articles: the platform's, which cannot be
 * removed, plus the metadata file under its own name when it is read.
 * Disregarded (ignoreMeta), the metadata file is an ordinary page.
 */
export function getSpecialPages(metaSlug: string | null, ignoreMeta: boolean): Set<string> {
  return new Set([...SPECIAL_PAGES, ...(metaSlug !== null && !ignoreMeta ? [metaSlug] : [])]);
}
