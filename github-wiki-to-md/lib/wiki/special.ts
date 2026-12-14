/**
 * The GitHub Wiki special pages: the home page and the sub-pages GitHub
 * renders around a page's content (`_Header`, `_Footer`, `_Sidebar`).
 * @packageDocumentation
 */

/** The special page names, as GitHub Wiki spells them. */
export const DEFAULT_SPECIAL_PAGES = ["Home", "_Header", "_Footer", "_Sidebar"] as const;

/** One of the special page names. */
export type WikiDefaultSpecialPage = (typeof DEFAULT_SPECIAL_PAGES)[number];

/**
 * Whether a slug names one of the platform's special pages.
 * @param slug - The page slug.
 * @returns True for Home, _Header, _Footer or _Sidebar.
 */
export function isDefaultSpecialPage(slug: string): slug is WikiDefaultSpecialPage {
  return (DEFAULT_SPECIAL_PAGES as readonly string[]).includes(slug);
}
