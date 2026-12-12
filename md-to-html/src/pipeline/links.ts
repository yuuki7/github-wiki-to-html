/**
 * Re-routing a translated page's links: its body is GFM translated from the
 * original's, so its internal links still name the original's language. Each
 * is rewritten to the version the translation's language serves, and nothing
 * else in the document is touched.
 * @packageDocumentation
 */

import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import { visit } from "unist-util-visit";

/** The URL prefix of each page, by slug, as linked from a page in one language. */
export type LinkRoutes = ReadonlyMap<string, string>;

/** The page spelling shared with the module: percent-encoded UTF-8. */
const escapeUrlPath = (value: string): string => encodeURIComponent(value);

/** One internal page URL, read apart: its slug and its `#anchor`. */
interface PageLink {
  slug: string;
  anchor: string;
}

/**
 * Reads an internal page URL, or null for anything else (external, fragment,
 * asset, multi-segment).
 * @param href - The URL as written.
 * @param supportedLanguages - Used to drop a language prefix.
 * @returns The slug and the anchor, if this is a page link.
 */
const pageLink = (href: string, supportedLanguages: readonly string[]): PageLink | null => {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/assets/")) {
    return null;
  }
  const hash = href.indexOf("#");
  const path = hash === -1 ? href : href.slice(0, hash);
  const anchor = hash === -1 ? "" : href.slice(hash);
  const segments = path
    .split("/")
    .filter((segment) => segment !== "")
    .map((segment) => decodeURIComponent(segment));
  const [first, ...rest] = segments;
  if (first === undefined) {
    return null;
  }
  const slugSegments = supportedLanguages.includes(first) ? rest : segments;
  return slugSegments.length === 1 ? { slug: slugSegments[0] ?? "", anchor } : null;
};

/**
 * One URL in the translation's language: the prefix its routes give the page,
 * then the escaped slug. URLs that are not page links are left as written.
 * @param href - The URL as written.
 * @param routes - The link routes of the translation's language.
 * @param supportedLanguages - The site's declared languages.
 * @returns The URL to write.
 */
const reroutedHref = (
  href: string,
  routes: LinkRoutes,
  supportedLanguages: readonly string[],
): string => {
  const link = pageLink(href, supportedLanguages);
  if (!link) {
    return href;
  }
  return `${routes.get(link.slug) ?? ""}/${escapeUrlPath(link.slug)}${link.anchor}`;
};

/** A range of the source to replace, and what to put there. */
interface Edit {
  start: number;
  end: number;
  text: string;
}

/**
 * The destination range inside one link's source, or null when it cannot be
 * located.
 * @param body - The whole document.
 * @param start - The link node's start offset.
 * @param end - The link node's end offset.
 * @returns The range of the URL itself.
 */
const destinationRange = (body: string, start: number, end: number): Edit | null => {
  const slice = body.slice(start, end);
  const open = slice.lastIndexOf("](");
  if (open === -1) {
    return null;
  }
  let index = open + 2;
  while (index < slice.length && /\s/u.test(slice[index] ?? "")) {
    index += 1;
  }
  if (slice[index] === "<") {
    const close = slice.indexOf(">", index);
    return close === -1 ? null : { start: start + index + 1, end: start + close, text: "" };
  }
  let close = index;
  while (close < slice.length && !/[\s)]/u.test(slice[close] ?? "")) {
    close += 1;
  }
  return { start: start + index, end: start + close, text: "" };
};

/**
 * Re-routes every internal Markdown link of a translated body, leaving all
 * other bytes (code, HTML, spacing) as written. Raw HTML anchors are not
 * rerouted: a partial HTML node cannot be parsed back without changing it.
 * @param body - The translated GFM.
 * @param routes - The link routes of the translation's language.
 * @param supportedLanguages - The site's declared languages.
 * @returns The body with page links rerouted.
 */
export const rerouteLinks = (
  body: string,
  routes: LinkRoutes,
  supportedLanguages: readonly string[],
): string => {
  const tree = unified().use(remarkParse).use(remarkGfm).parse(body);
  const edits: Edit[] = [];
  visit(tree, "link", (node) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      return;
    }
    const next = reroutedHref(node.url, routes, supportedLanguages);
    const range = next === node.url ? null : destinationRange(body, start, end);
    if (range) {
      edits.push({ ...range, text: next });
    }
  });
  let result = body;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  }
  return result;
};
