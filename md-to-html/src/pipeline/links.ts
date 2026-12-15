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

/** One internal page URL, read apart: its slug and its query-and-anchor suffix. */
interface PageLink {
  slug: string;
  suffix: string;
}

/**
 * Reads an internal page URL, or null for anything else (external, fragment,
 * asset, multi-segment, malformed percent-encoding).
 * @param href - The URL as written.
 * @param supportedLanguages - Used to drop a language prefix.
 * @returns The slug and the suffix, if this is a page link.
 */
const pageLink = (href: string, supportedLanguages: readonly string[]): PageLink | null => {
  if (!href.startsWith("/") || href.startsWith("//") || href.startsWith("/assets/")) {
    return null;
  }
  const suffixAt = href.search(/[?#]/u);
  const path = suffixAt === -1 ? href : href.slice(0, suffixAt);
  const suffix = suffixAt === -1 ? "" : href.slice(suffixAt);
  let segments: string[];
  try {
    segments = path
      .split("/")
      .filter((segment) => segment !== "")
      .map((segment) => decodeURIComponent(segment));
  } catch {
    // A malformed percent-encoding names no page the site serves; the
    // link is left as written rather than failing the build.
    return null;
  }
  const [first, ...rest] = segments;
  if (first === undefined) {
    return null;
  }
  const slugSegments = supportedLanguages.includes(first) ? rest : segments;
  return slugSegments.length === 1 ? { slug: slugSegments[0] ?? "", suffix } : null;
};

/**
 * One URL in the translation's language: the prefix its routes give the page,
 * then the escaped slug. URLs that are not page links, and page links to a
 * slug the routes do not know, are left as written.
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
  const prefix = routes.get(link.slug);
  if (prefix === undefined) {
    return href;
  }
  return `${prefix}/${escapeUrlPath(link.slug)}${link.suffix}`;
};

/** A range of the source to replace, and what to put there. */
interface Edit {
  start: number;
  end: number;
  text: string;
}

/**
 * The destination starting at an index in a slice: angle-bracketed, or bare
 * with balanced parentheses and backslash escapes, ending at whitespace or
 * the closing parenthesis that is not its own.
 * @param slice - The node's source.
 * @param index - Where the destination may start, whitespace included.
 * @returns The range of the URL itself, relative to the slice.
 */
const scanDestination = (slice: string, index: number): { start: number; end: number } | null => {
  let start = index;
  while (start < slice.length && /\s/u.test(slice[start] ?? "")) {
    start += 1;
  }
  if (slice[start] === "<") {
    const close = slice.indexOf(">", start);
    return close === -1 ? null : { start: start + 1, end: close };
  }
  let depth = 0;
  let end = start;
  while (end < slice.length) {
    const char = slice[end] ?? "";
    if (char === "\\") {
      end += 2;
      continue;
    }
    if (/\s/u.test(char) || (char === ")" && depth === 0)) {
      break;
    }
    if (char === "(") {
      depth += 1;
    } else if (char === ")") {
      depth -= 1;
    }
    end += 1;
  }
  return end === start ? null : { start, end };
};

/**
 * The destination range inside one inline link's or image's source. The
 * search for `](` starts after the link text, so a `](` inside the text or
 * the title is never mistaken for the destination's opening.
 * @param body - The whole document.
 * @param start - The node's start offset.
 * @param end - The node's end offset.
 * @param textEnd - The link text's end offset, when it has children.
 * @returns The range of the URL itself.
 */
const inlineDestinationRange = (
  body: string,
  start: number,
  end: number,
  textEnd: number | undefined,
): Edit | null => {
  const slice = body.slice(start, end);

  // An autolink's source is the destination in angle brackets.
  if (slice.startsWith("<") && slice.endsWith(">")) {
    return { start: start + 1, end: end - 1, text: "" };
  }
  const from = textEnd === undefined ? 0 : textEnd - start;
  const open = slice.indexOf("](", from);
  if (open === -1) {
    return null;
  }
  const range = scanDestination(slice, open + 2);
  return range ? { start: start + range.start, end: start + range.end, text: "" } : null;
};

/**
 * The destination range inside one reference definition's source:
 * `[label]: destination "title"`, the label's own brackets escaped or not.
 * @param body - The whole document.
 * @param start - The node's start offset.
 * @param end - The node's end offset.
 * @returns The range of the URL itself.
 */
const definitionDestinationRange = (body: string, start: number, end: number): Edit | null => {
  const slice = body.slice(start, end);
  const label = /^\[(?:\\.|[^\]])*\]:/u.exec(slice);
  if (!label) {
    return null;
  }
  const range = scanDestination(slice, label[0].length);
  return range ? { start: start + range.start, end: start + range.end, text: "" } : null;
};

/**
 * Re-routes every internal Markdown link of a translated body, leaving all
 * other bytes (code, HTML, spacing) as written. Inline links and images,
 * and the definitions reference-style links and images point at, are the
 * destinations a page link can stand in. Raw HTML anchors are not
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
  const reroute = (url: string, range: () => Edit | null): void => {
    const next = reroutedHref(url, routes, supportedLanguages);
    if (next === url) {
      return;
    }
    const found = range();
    if (found) {
      edits.push({ ...found, text: next });
    }
  };
  visit(tree, ["link", "image"], (node) => {
    if (node.type !== "link" && node.type !== "image") {
      return;
    }
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      return;
    }
    const children = "children" in node ? node.children : [];
    const textEnd = children.at(-1)?.position?.end.offset;
    reroute(node.url, () => inlineDestinationRange(body, start, end, textEnd));
  });
  visit(tree, "definition", (node) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      return;
    }
    reroute(node.url, () => definitionDestinationRange(body, start, end));
  });
  let result = body;
  for (const edit of edits.sort((a, b) => b.start - a.start)) {
    result = result.slice(0, edit.start) + edit.text + result.slice(edit.end);
  }
  return result;
};
