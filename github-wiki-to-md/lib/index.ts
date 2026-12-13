/**
 * The public surface of the module: the Wiki class. The front matter schema
 * and the format's vocabulary are separate entries, so a consumer that only
 * reads the interchange format does not load the git and filesystem side.
 * @packageDocumentation
 */
export { Wiki } from "./wiki/index.ts";
export { SPECIAL_PAGE_NAMES } from "./wiki/special.ts";
