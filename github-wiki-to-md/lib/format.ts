/**
 * The interchange format's vocabulary: language codes and page slugs, as the
 * writer and every reader must spell them. Separate from the package root so a
 * reader does not load the git and filesystem side.
 * @packageDocumentation
 */

export { isSafeSlug, getSlug, getTitle } from "./slugs.ts";
export {
  DEFAULT_SPECIAL_PAGES,
  type WikiDefaultSpecialPage,
  isDefaultSpecialPage,
} from "./wiki/special.ts";
