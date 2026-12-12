// Gollum's Markdown dialect to GFM: wikilinks ([[Page]], [[Text|Page]]) become
// Markdown links, image targets ([[image.png]], ![[image.png]]) Markdown images;
// inside raw HTML blocks, anchors and img elements. Code, math and TOC literals
// pass through verbatim. Raw HTML blocks parse as one HTML5 stream (parse5),
// since <details> spans several; reserialization normalizes that markup.

import { randomBytes } from "node:crypto";
import path from "node:path";
import { unified } from "unified";
import remarkParse from "remark-parse";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import { visit } from "unist-util-visit";
import { type DefaultTreeAdapterMap, parseFragment, serialize } from "parse5";
import { slugForTitle } from "./slugs.ts";

type Tree = DefaultTreeAdapterMap;
type ParentNode = Tree["parentNode"];
type ChildNode = Tree["childNode"];
type TextNode = Tree["textNode"];

// For one rendered language: slug -> the URL prefix a link to that slug must use.
export type LinkRoutes = ReadonlyMap<string, string>;

// A wiki's names for canonicalizing link targets: pages and files, each keyed by exact spelling and
// by folded key, valued by the canonical spelling.
export interface LinkIndex {
  pages: ReadonlyMap<string, string>;
  files: ReadonlyMap<string, string>;
}

// Elements whose contents are not markup (raw text and RCDATA): wikilinks inside them must not be
// rewritten.
const rawTextElements = new Set(["script", "style", "textarea", "title"]);
const tocLiterals = new Set(["_TOC_", "__TOC__"]);
// No length cap on the tag body: gollum sets none, and the label of a piped link can legitimately
// run long. The negated class keeps the scan linear, and a match can never span lines. A body
// containing brackets is not a wikilink at all.
const wikilinkPattern = /!?\[\[([^[\]\n]+)\]\]/gu;
// The image file extensions the wiki recognizes, in one place: the dialect decides image targets by
// them and the converter copies assets by them. A query or fragment after the extension still
// counts as an image target.
export const imageFileExtensions = ["png", "jpg", "jpeg", "gif", "webp", "svg"] as const;
const imageExtensionPattern = new RegExp(`\\.(?:${imageFileExtensions.join("|")})([?#].*)?$`, "iu");

// Folded name key: NFC first (macOS may hand out NFD), spaces to hyphens, lower-cased -- the
// lenient comparison GitHub Wiki resolves names with.
const foldKey = (name: string): string => name.normalize("NFC").replaceAll(" ", "-").toLowerCase();

const buildNameIndex = (names: readonly string[]): Map<string, string> => {
  const index = new Map<string, string>();
  for (const name of names) {
    index.set(name, name);
    const folded = foldKey(name);
    if (!index.has(folded)) {
      index.set(folded, name);
    }
  }
  return index;
};

export const buildLinkIndex = (
  pageSlugs: readonly string[],
  assetNames: readonly string[],
): LinkIndex => ({
  pages: buildNameIndex(pageSlugs),
  files: buildNameIndex(assetNames),
});

const indexLookup = (index: ReadonlyMap<string, string>, name: string): string | undefined =>
  index.get(name) ?? index.get(foldKey(name));

// Percent-encoding of one path segment. Duplicated from the site's escapeUrlPath because the
// converter cannot import the site; the two must agree, or a page ends up with two URLs.
const escapeUrlPath = (value: string): string => encodeURIComponent(value);

const escapeMarkdownText = (text: string): string =>
  text.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");

// A URL as a Markdown link destination, always angle-bracketed, so parentheses and spaces in it
// cannot end the destination early.
const linkDestination = (url: string): string => `<${url}>`;

// Pipe parts of a wikilink, stripped: label then target for a link, target then options for an
// image. Trailing empty parts vanish (Ruby's split), so [[Page|]] is a plain link to Page, while
// [[Page| ]] keeps an empty label.
const pipeParts = (ref: string): string[] => {
  const parts = ref.split("|");
  while (parts.length > 1 && parts[parts.length - 1] === "") {
    parts.pop();
  }
  return parts.map((part) => part.trim());
};

// Gollum's post-pipe part is image options (width=100, frame...); Markdown cannot express them, so
// it becomes alt text verbatim. With no options, alt is the file name without its extension.
const imageParts = (ref: string): [string, string] => {
  const parts = pipeParts(ref);
  if (parts.length >= 2) {
    return [parts[0] ?? "", parts[1] ?? ""];
  }
  const target = parts[0] ?? "";
  return [target, path.basename(target, path.extname(target))];
};

const imageTarget = (ref: string): boolean => {
  if (ref.startsWith("#")) {
    return false;
  }
  const target = ref.includes("|") ? (ref.split("|", 2)[0] ?? "").trim() : ref;
  return imageExtensionPattern.test(target);
};

const tocLiteral = (inner: string): boolean => tocLiterals.has(inner);

// Resolves wikilinks against the wiki's name index and the rendered language's routes, either of
// which may be absent (no canonicalization, no language prefix). Carried as one object instead of
// threading the pair through every step.
class LinkResolver {
  readonly #linkIndex: LinkIndex | undefined;
  readonly #routes: LinkRoutes | undefined;

  constructor(linkIndex: LinkIndex | undefined, routes: LinkRoutes | undefined) {
    this.#linkIndex = linkIndex;
    this.#routes = routes;
  }

  // A link reference as [href, label]: [[label|target]], [[target]], or [[#anchor]]. Segments past
  // the second are ignored, as in gollum's parse_tag_parts.
  splitRef(ref: string): [string, string] {
    const parts = pipeParts(ref);
    if (parts.length >= 2) {
      return [this.resolveLinkTarget(parts[1] ?? ""), parts[0] ?? ""];
    }
    const single = parts[0] ?? "";
    if (single.startsWith("#")) {
      return [single, single.slice(1)];
    }
    return [this.resolveLinkTarget(single), single];
  }

  // A page target as an href: canonicalized to the page's own spelling when it exists (GitHub Wiki
  // matches leniently), slugified either way, with the language route prefix and any #anchor kept.
  // External, absolute and fragment-only targets pass through.
  resolveLinkTarget(target: string): string {
    if (
      /^[a-z][a-z0-9+.-]*:\/\//iu.test(target) ||
      target.startsWith("/") ||
      target.startsWith("#")
    ) {
      return target;
    }
    const hash = target.indexOf("#");
    const rawPath = hash === -1 ? target : target.slice(0, hash);
    const anchor = hash === -1 ? undefined : target.slice(hash + 1);
    const name = rawPath.endsWith(".md") ? rawPath.slice(0, -".md".length) : rawPath;
    const canonical = this.#linkIndex ? indexLookup(this.#linkIndex.pages, name) : undefined;
    const slug = canonical ?? slugForTitle(name);
    const prefix = this.#routes
      ? (this.#routes.get(slug) ?? (canonical ? this.#routes.get(canonical) : undefined))
      : undefined;
    const resolved = `${prefix ?? ""}/${escapeUrlPath(slug)}`;
    return anchor === undefined ? resolved : `${resolved}#${anchor}`;
  }

  // Canonicalizes an image/file target against the link index, the same lenient lookup pages get;
  // unmatched targets pass through as written. External, absolute and query-carrying targets pass
  // through as written.
  canonicalFileName(target: string): string {
    if (!this.#linkIndex || /^[a-z][a-z0-9+.-]*:\/\//iu.test(target) || target.startsWith("/")) {
      return target;
    }
    return indexLookup(this.#linkIndex.files, target) ?? target;
  }

  renderAnchor(ref: string): string {
    const [href, label] = this.splitRef(ref);
    return `[${escapeMarkdownText(label)}](${linkDestination(href)})`;
  }

  renderImage(ref: string): string {
    const [rawTarget, rawAlt] = imageParts(ref);
    const target = this.canonicalFileName(rawTarget);
    const alt = rawAlt === "" ? path.basename(target, path.extname(target)) : rawAlt;
    return `![${escapeMarkdownText(alt)}](${linkDestination(target)})`;
  }
}

export const render = (
  source: string,
  options: { linkIndex?: LinkIndex | undefined; routes?: LinkRoutes | undefined } = {},
): string => {
  const resolver = new LinkResolver(options.linkIndex, options.routes);
  return rewrite(source, typedRanges(source, resolver), resolver);
};

interface TypedRange {
  start: number;
  end: number;
  replacement: string;
}

// Non-overlapping source ranges cut from the parser's own offsets: verbatim for code, math and
// inline HTML (wikilinks there stay literal), rewritten for raw HTML blocks. The gaps between
// ranges are rewritten as Markdown.
const typedRanges = (source: string, resolver: LinkResolver): TypedRange[] => {
  const ranges: TypedRange[] = [];
  const htmlBlocks: TypedRange[] = [];
  const tree = unified().use(remarkParse).use(remarkGfm).use(remarkMath).parse(source);
  visit(tree, (node, _index, parent) => {
    const start = node.position?.start.offset;
    const end = node.position?.end.offset;
    if (start === undefined || end === undefined) {
      return;
    }
    switch (node.type) {
      case "inlineCode":
      case "code":
      case "math":
      case "inlineMath":
        ranges.push({ start, end, replacement: source.slice(start, end) });
        break;
      case "html":
        if (parent?.type === "root") {
          htmlBlocks.push({ start, end, replacement: source.slice(start, end) });
        } else {
          ranges.push({ start, end, replacement: source.slice(start, end) });
        }
        break;
      default:
        break;
    }
  });
  const rewritten = rewriteHtmlStream(
    htmlBlocks.map((block) => block.replacement),
    resolver,
  );
  htmlBlocks.forEach((block, index) => {
    ranges.push({ ...block, replacement: rewritten[index] ?? block.replacement });
  });
  return ranges.sort((a, b) => a.start - b.start);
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
    if (tocLiteral(name)) {
      return match;
    }
    if (imageTarget(name)) {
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

const gapMarker = (blocks: readonly string[]): string => {
  let marker = "wikinder-gap";
  while (blocks.some((block) => block.includes(marker))) {
    marker = `wikinder-gap-${randomBytes(4).toString("hex")}`;
  }
  return marker;
};

const escapeRegExp = (value: string): string => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

// Splits a serialized HTML stream at the gap markers, returning one string per original block, or
// null when the markers did not all survive in order. The caller guarantees at least one block.
const splitStream = (serialized: string, marker: string, count: number): string[] | null => {
  const parts = serialized.split(new RegExp(`<!--${escapeRegExp(marker)}:(\\d+)-->`, "u"));
  if (parts.length !== 2 * count + 3) {
    return null;
  }
  const indices: number[] = [];
  for (let i = 1; i < parts.length; i += 2) {
    indices.push(Number(parts[i]));
  }
  if (indices.join(",") !== Array.from({ length: count + 1 }, (_, i) => i).join(",")) {
    return null;
  }
  const pieces = Array.from({ length: count }, (_, index) => parts[2 * index + 2] ?? "");
  pieces[0] = `${parts[0] ?? ""}${pieces[0] ?? ""}`;
  pieces[count - 1] = `${pieces[count - 1] ?? ""}${parts[2 * count + 2] ?? ""}`;
  return pieces;
};

// Joins raw HTML blocks with marker comments and parses them as one stream; if a marker does not
// survive serialization, each block is rewritten alone.
const rewriteHtmlStream = (blocks: readonly string[], resolver: LinkResolver): string[] => {
  if (blocks.length === 0) {
    return [];
  }
  const marker = gapMarker(blocks);
  let stream = "";
  blocks.forEach((text, index) => {
    stream += `<!--${marker}:${index}-->${text}`;
  });
  stream += `<!--${marker}:${blocks.length}-->`;
  const fragment = parseFragment(stream);
  rewriteFragmentTextNodes(fragment, resolver);
  const pieces = splitStream(serialize(fragment), marker, blocks.length);
  return pieces ?? blocks.map((text) => rewriteHtmlBlock(text, resolver));
};

// Rewrites wikilinks in the text nodes of a parsed fragment. Raw-text
// element contents are left verbatim, as are attribute values.
const rewriteFragmentTextNodes = (parent: ParentNode, resolver: LinkResolver): void => {
  for (const node of [...parent.childNodes]) {
    if (node.nodeName === "#text") {
      const value = (node as TextNode).value;
      if (value.includes("[[") && !insideRawText(node)) {
        const replacements = wikilinkNodes(value, resolver);
        if (replacements.length > 0) {
          replaceNode(node, replacements);
        }
      }
      continue;
    }
    if (node.nodeName === "#comment" || node.nodeName === "#documentType") {
      continue;
    }
    rewriteFragmentTextNodes(node as ParentNode, resolver);
  }
};

const replaceNode = (node: ChildNode, replacements: ChildNode[]): void => {
  const parent = node.parentNode;
  if (!parent) {
    return;
  }
  const index = parent.childNodes.indexOf(node);
  if (index === -1) {
    return;
  }
  for (const replacement of replacements) {
    replacement.parentNode = parent;
  }
  parent.childNodes.splice(index, 1, ...replacements);
};

const insideRawText = (node: ChildNode): boolean => {
  let current: ParentNode | null = node.parentNode;
  while (current) {
    const tagName = "tagName" in current ? current.tagName : undefined;
    if (tagName !== undefined && rawTextElements.has(tagName)) {
      return true;
    }
    current = "parentNode" in current ? current.parentNode : null;
  }
  return false;
};

const textNode = (value: string): TextNode => ({ nodeName: "#text", value, parentNode: null });

const escapeAttribute = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");
const escapeText = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// A text node's replacement nodes: surrounding text kept, each wikilink built by parsing the HTML
// snippet it spells, so the tree is the parser's own shape.
const wikilinkNodes = (text: string, resolver: LinkResolver): ChildNode[] => {
  const nodes: ChildNode[] = [];
  let rest = text;
  for (;;) {
    const match = /!?\[\[([^[\]\n]+)\]\]/u.exec(rest);
    if (!match) {
      break;
    }
    const before = rest.slice(0, match.index);
    if (before !== "") {
      nodes.push(textNode(before));
    }
    nodes.push(...elementsFor(match, resolver));
    rest = rest.slice(match.index + match[0].length);
  }
  if (rest !== "") {
    nodes.push(textNode(rest));
  }
  return nodes;
};

const elementsFor = (match: RegExpExecArray, resolver: LinkResolver): ChildNode[] => {
  const inner = (match[1] ?? "").trim();
  if (tocLiteral(inner)) {
    return [textNode(match[0])];
  }
  if (imageTarget(inner)) {
    return fragmentChildren(imageSnippet(inner, resolver));
  }
  if (match[0].startsWith("!")) {
    return [textNode("!"), ...fragmentChildren(anchorSnippet(inner, resolver))];
  }
  return fragmentChildren(anchorSnippet(inner, resolver));
};

const anchorSnippet = (inner: string, resolver: LinkResolver): string => {
  const [href, label] = resolver.splitRef(inner);
  return `<a href="${escapeAttribute(href)}">${escapeText(label)}</a>`;
};

const imageSnippet = (inner: string, resolver: LinkResolver): string => {
  const [rawTarget, rawAlt] = imageParts(inner);
  const target = resolver.canonicalFileName(rawTarget);
  const alt = rawAlt === "" ? path.basename(target, path.extname(target)) : rawAlt;
  return `<img src="${escapeAttribute(target)}" alt="${escapeAttribute(alt)}">`;
};

const fragmentChildren = (snippet: string): ChildNode[] => [...parseFragment(snippet).childNodes];

const rewriteHtmlBlock = (fragmentText: string, resolver: LinkResolver): string => {
  const fragment = parseFragment(fragmentText);
  rewriteFragmentTextNodes(fragment, resolver);
  return serialize(fragment);
};
