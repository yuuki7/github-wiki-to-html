/**
 * The GitHub Wiki special pages: the home page and the sub-pages GitHub
 * renders around a page's content (`_Header`, `_Footer`, `_Sidebar`).
 * @packageDocumentation
 */

/** The special page names, as GitHub Wiki spells them. */
export const SPECIAL_PAGE_NAMES = ["Home", "_Header", "_Footer", "_Sidebar"] as const;

/** One of the special page names. */
export type WikiSpecialPageName = (typeof SPECIAL_PAGE_NAMES)[number];

/**
 * Whether a slug names a special page.
 * @param slug - The page slug.
 * @returns True for Home, _Header, _Footer or _Sidebar.
 */
export function isSpecialPage(slug: string): slug is WikiSpecialPageName {
  return (SPECIAL_PAGE_NAMES as readonly string[]).includes(slug);
}
