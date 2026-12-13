/**
 * The interchange format's vocabulary: language codes and page slugs, as the
 * writer and every reader must spell them. Separate from the package root so a
 * reader does not load the git and filesystem side.
 * @packageDocumentation
 */

export { normalizeLanguage } from "./language.ts";
export { isSafeSlug, slugForTitle, titleForSlug } from "./slugs.ts";
export { SPECIAL_PAGE_NAMES, type SpecialPageName, isSpecialPage } from "./wiki/special.ts";
