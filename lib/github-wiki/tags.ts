// Gollum's Markdown dialect to GFM: wikilinks ([[Page]], [[Page|Text]], ![[image.png]]
// or [[image.png]] by extension) become Markdown links, or raw HTML anchors inside raw
// HTML blocks. Those blocks are parsed together as one HTML5 stream (parse5), since
// <details> and the like span several; reserialization normalizes the markup (an
// implied <tbody>, say), so the source bytes are not preserved.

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

// One version of a page in one language: what the language switcher and
// the link resolver need.
export type LinkRoutes = ReadonlyMap<string, string>;

// A wiki's names, for canonicalizing link targets: pages and files.
export interface LinkIndex {
  pages: ReadonlyMap<string, string>;
  files: ReadonlyMap<string, string>;
}

// Elements treated as raw text by HTML5: their contents are not
// recursively parsed, so wikilinks there must not be rewritten.
const rawTextElements = new Set(["script", "style", "textarea", "title"]);
const tocLiterals = new Set(["_TOC_", "__TOC__"]);
// No length cap on the tag body: gollum sets none, and the label of a
// piped link can legitimately run long. The negated class keeps the
// scan linear, and a match can never span lines.
const wikilinkPattern = /!?\[\[([^[\]\n]+)\]\]/gu;
// The image file extensions the wiki recognizes, in one place: the
// dialect decides image targets by them, and the build copies the assets
// by them. A suffixed extension (a query or fragment) still counts.
export const imageFileExtensions = ["png", "jpg", "jpeg", "gif", "webp", "svg"] as const;
const imageExtensionPattern = new RegExp(`\\.(?:${imageFileExtensions.join("|")})([?#].*)?$`, "iu");

// --- Names and escaping

// Folded name key: spaces to hyphens, case folded, NFC first (gollum's
// path_compare, hyphened and case-insensitive). macOS may hand out NFD.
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

// Exact spelling wins; the folded key is the fallback.
const indexLookup = (index: ReadonlyMap<string, string>, name: string): string | undefined =>
  index.get(name) ?? index.get(foldKey(name));

// One spelling of a page path: encodeURIComponent over its UTF-8 bytes.
// The site's escapeUrlPath must agree, or a page ends up with two URLs.
const escapeUrlPath = (value: string): string => encodeURIComponent(value);

const escapeMarkdownText = (text: string): string =>
  text.replaceAll("\\", "\\\\").replaceAll("[", "\\[").replaceAll("]", "\\]");

// A URL as a Markdown link destination, always angle-bracketed: there a
// destination ends only at ">", so raw characters cannot end it early.
const linkDestination = (url: string): string => `<${url}>`;

// Pipe parts of a wikilink, stripped: target first, then display text or
// image options. Trailing empty parts vanish (Ruby's split; [[Page|]] is a
// plain link to Page), but a part of only spaces before stripping counts.
const pipeParts = (ref: string): string[] => {
  const parts = ref.split("|");
  while (parts.length > 1 && parts[parts.length - 1] === "") {
    parts.pop();
  }
  return parts.map((part) => part.trim());
};

// Gollum's post-pipe part is image options (width=100, frame...); Markdown
// cannot express them, so it becomes alt text. Past the second, ignored.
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

// --- Link resolution

// Resolves one page's wikilinks against the wiki's name index and the
// rendered language's routes: both fixed per page, so one resolver is
// carried instead of threading the pair through every step.
class LinkResolver {
  readonly #linkIndex: LinkIndex | undefined;
  readonly #routes: LinkRoutes | undefined;

  constructor(linkIndex: LinkIndex | undefined, routes: LinkRoutes | undefined) {
    this.#linkIndex = linkIndex;
    this.#routes = routes;
  }

  // Only the first two pipe segments are used, as in gollum's
  // parse_tag_parts; a trailing empty segment disappears with the
  // split, so [[Page|]] is an ordinary link to Page.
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

  // Canonicalizes an existing page target to its own spelling: GitHub
  // Wiki matches leniently (spaces/hyphens folded, case-insensitive).
  // Unmatched targets stay as written.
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

  // Canonicalizes an image/file target against the link index, the
  // same lenient lookup pages get; unmatched targets pass through as
  // written.
  canonicalFileName(target: string): string {
    if (!this.#linkIndex || /^[a-z][a-z0-9+.-]*:\/\//iu.test(target) || target.startsWith("/")) {
      return target;
    }
    return indexLookup(this.#linkIndex.files, target) ?? target;
  }

  // The Markdown output of one link.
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

// Converts one page of GitHub Wiki Markdown to standard GFM Markdown.
export const render = (
  source: string,
  options: { linkIndex?: LinkIndex | undefined; routes?: LinkRoutes | undefined } = {},
): string => {
  const resolver = new LinkResolver(options.linkIndex, options.routes);
  return rewrite(source, typedRanges(source, resolver), resolver);
};

// --- Markdown rewriting

interface TypedRange {
  start: number;
  end: number;
  replacement: string;
}

// Source ranges that are verbatim (code, math, inline HTML) or rewritten
// (raw HTML blocks), with replacements, cut from the parser's own offsets.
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

// Rebuild the source from typed segments, splicing the gaps through the
// Markdown rewriter.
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

// Rewrite wikilinks in a Markdown source fragment.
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

// --- Raw HTML blocks

const gapMarker = (blocks: readonly string[]): string => {
  let marker = "wikinder-gap";
  while (blocks.some((block) => block.includes(marker))) {
    marker = `wikinder-gap-${randomBytes(4).toString("hex")}`;
  }
  return marker;
};

const escapeRegExp = (value: string): string => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

// Splits a serialized HTML stream at the gap markers, returning one
// string per original block, or null when the markers did not all
// survive in order.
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

// Rewrites wikilinks in raw HTML blocks: blocks joined with unique marker
// comments and parsed as one stream (an element may span blocks), then
// split again. If a marker does not survive, each block is done alone.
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

// The nodes a wikilink becomes in an HTML context, built by parsing the
// small snippet they spell (so the tree is the parser's own shape).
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

// Rewrites wikilinks in a single HTML block, for pages whose blocks
// cannot be joined.
const rewriteHtmlBlock = (fragmentText: string, resolver: LinkResolver): string => {
  const fragment = parseFragment(fragmentText);
  rewriteFragmentTextNodes(fragment, resolver);
  return serialize(fragment);
};
