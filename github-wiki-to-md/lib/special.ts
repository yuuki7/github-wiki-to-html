/**
 * The GitHub Wiki special pages: the home page and the sub-pages GitHub
 * renders around a page's content (`_Header`, `_Footer`, `_Sidebar`).
 * @packageDocumentation
 */

/** The special page names, as GitHub Wiki spells them. */
export const SPECIAL_PAGES = ["Home", "_Header", "_Footer", "_Sidebar"] as const;

/** One of the special page names. */
export type WikiDefaultSpecialPage = (typeof SPECIAL_PAGES)[number];

/**
 * Whether a slug names one of the platform's special pages.
 * @param slug - The page slug.
 * @returns True for Home, _Header, _Footer or _Sidebar.
 */
export function isDefaultSpecial(slug: string): slug is WikiDefaultSpecialPage {
  return (SPECIAL_PAGES as readonly string[]).includes(slug);
}
