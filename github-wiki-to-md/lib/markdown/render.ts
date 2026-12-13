/**
 * The conversion's entry: a page's Markdown in, GFM out.
 * @packageDocumentation
 */

import { isImageTarget, isTocLiteral, wikilinkPattern } from "./names.ts";
import { type TypedRange, collectTypedRanges } from "./ranges.ts";
import type { LinkIndex, LinkRoutes } from "./names.ts";
import { LinkResolver } from "./resolver.ts";

/**
 * Converts one page of GitHub Wiki Markdown to GFM.
 * @param source - The wiki Markdown.
 * @param options - The wiki's name index, and the language's link routes.
 * @returns Standard GFM Markdown.
 */
export const render = (
  source: string,
  options: { getLinkIndex?: LinkIndex | undefined; routes?: LinkRoutes | undefined } = {},
): string => {
  const resolver = new LinkResolver(options.getLinkIndex, options.routes);
  return rewrite(source, collectTypedRanges(source, resolver), resolver);
};

const rewrite = (source: string, segments: TypedRange[], resolver: LinkResolver): string => {
  let out = "";
  let position = 0;
  for (const segment of segments) {
    out += rewriteFragment(source.slice(position, segment.start), resolver);
    out += segment.replacement;
    position = segment.end;
  }
  return out + rewriteFragment(source.slice(position), resolver);
};

const rewriteFragment = (text: string, resolver: LinkResolver): string =>
  text.replace(wikilinkPattern, (match, inner: string) => {
    const name = inner.trim();
    if (isTocLiteral(name)) {
      return match;
    }
    if (isImageTarget(name)) {
      return resolver.renderImage(name);
    }
    if (match.startsWith("!")) {
      // The output is itself Markdown, so a bare "!" in front of the
      // link would be re-parsed downstream as an image. The escape
      // keeps it the literal text GitHub renders.
      return `\\!${resolver.renderAnchor(name)}`;
    }
    return resolver.renderAnchor(name);
  });
