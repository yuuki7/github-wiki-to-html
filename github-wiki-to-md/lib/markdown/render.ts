/**
 * The conversion's entry: a page's Markdown in, GFM out.
 * @packageDocumentation
 */

import { isImageTarget, isTocLiteral, wikilinkPattern } from "./names.ts";
import { getTypedRanges } from "./ranges.ts";
import type { WikiTypedRange } from "./code-math.ts";
import type { WikiLinkIndex, WikiLinkRoutes } from "./names.ts";
import { WikiLinkResolver } from "./resolver.ts";

/**
 * Converts one page of GitHub Wiki Markdown to GFM.
 * @param source - The wiki Markdown.
 * @param options - The wiki's name index, and the language's link routes.
 * @returns Standard GFM Markdown.
 */
export function render(
  source: string,
  options: { getLinkIndex?: WikiLinkIndex | undefined; routes?: WikiLinkRoutes | undefined } = {},
): string {
  const resolver = new WikiLinkResolver(options.getLinkIndex, options.routes);
  return rewrite(source, getTypedRanges(source, resolver), resolver);
}

function rewrite(source: string, segments: WikiTypedRange[], resolver: WikiLinkResolver): string {
  let out = "";
  let position = 0;
  for (const segment of segments) {
    out += rewriteFragment(source.slice(position, segment.start), resolver);
    out += segment.replacement;
    position = segment.end;
  }
  return out + rewriteFragment(source.slice(position), resolver);
}

function rewriteFragment(text: string, resolver: WikiLinkResolver): string {
  return text.replace(wikilinkPattern, (match, inner: string) => {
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
}
