/**
 * The public surface of the module: the GFM export and the site metadata
 * it reads. The front matter schema is the second entry point, so a
 * consumer that only validates the interchange format does not load
 * the git and filesystem side.
 * @packageDocumentation
 */
export { Wiki } from "./wiki/index.ts";
export { readSite } from "./site.ts";
