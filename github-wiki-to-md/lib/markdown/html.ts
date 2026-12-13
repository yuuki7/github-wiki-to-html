/**
 * Raw HTML blocks as one parse5 stream, with wikilinks in their text nodes
 * rewritten.
 * @packageDocumentation
 */

import { randomBytes } from "node:crypto";
import path from "node:path";
import { type DefaultTreeAdapterMap, parseFragment, serialize } from "parse5";
import { getImageParts, isImageTarget, rawTextElements, isTocLiteral } from "./names.ts";
import type { LinkResolver } from "./resolver.ts";

type Tree = DefaultTreeAdapterMap;

type ParentNode = Tree["parentNode"];

type ChildNode = Tree["childNode"];

type TextNode = Tree["textNode"];

/** The URL prefix of each page, by slug, as linked from a page in one language. */

const makeGapMarker = (blocks: readonly string[]): string => {
  let marker = "wikinder-gap";
  while (blocks.some((block) => block.includes(marker))) {
    marker = `wikinder-gap-${randomBytes(4).toString("hex")}`;
  }
  return marker;
};

const escapeRegExp = (value: string): string => value.replaceAll(/[.*+?^${}()|[\]\\]/gu, "\\$&");

// Splits a serialized HTML stream at the gap markers, returning one string per original block, or
// null when the markers did not all survive in order. The caller guarantees at least one block.

/**
 * Splits a serialized HTML stream at the gap markers, returning one string per original block, or
 * null when the markers did not all survive in order. The caller guarantees at least one block.
 */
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

/** Raw HTML blocks as one parse5 stream, wikilinks in text nodes rewritten. */
export const rewriteHtmlStream = (blocks: readonly string[], resolver: LinkResolver): string[] => {
  if (blocks.length === 0) {
    return [];
  }
  const marker = makeGapMarker(blocks);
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

/**
 * Rewrites wikilinks in the text nodes of a parsed fragment. Raw-text
 * element contents are left verbatim, as are attribute values.
 */
const rewriteFragmentTextNodes = (parent: ParentNode, resolver: LinkResolver): void => {
  for (const node of [...parent.childNodes]) {
    if (node.nodeName === "#text") {
      const value = (node as TextNode).value;
      if (value.includes("[[") && !isInsideRawText(node)) {
        const replacements = buildWikilinkNodes(value, resolver);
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

const isInsideRawText = (node: ChildNode): boolean => {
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

const createTextNode = (value: string): TextNode => ({
  nodeName: "#text",
  value,
  parentNode: null,
});

const escapeAttribute = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll('"', "&quot;");

const escapeText = (value: string): string =>
  value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;");

// A text node's replacement nodes: surrounding text kept, each wikilink built by parsing the HTML
// snippet it spells, so the tree is the parser's own shape.

/**
 * A text node's replacement nodes: surrounding text kept, each wikilink built by parsing the HTML
 * snippet it spells, so the tree is the parser's own shape.
 */
const buildWikilinkNodes = (text: string, resolver: LinkResolver): ChildNode[] => {
  const nodes: ChildNode[] = [];
  let rest = text;
  for (;;) {
    const match = /!?\[\[([^[\]\n]+)\]\]/u.exec(rest);
    if (!match) {
      break;
    }
    const before = rest.slice(0, match.index);
    if (before !== "") {
      nodes.push(createTextNode(before));
    }
    nodes.push(...buildElements(match, resolver));
    rest = rest.slice(match.index + match[0].length);
  }
  if (rest !== "") {
    nodes.push(createTextNode(rest));
  }
  return nodes;
};

const buildElements = (match: RegExpExecArray, resolver: LinkResolver): ChildNode[] => {
  const inner = (match[1] ?? "").trim();
  if (isTocLiteral(inner)) {
    return [createTextNode(match[0])];
  }
  if (isImageTarget(inner)) {
    return getFragmentChildren(renderImageSnippet(inner, resolver));
  }
  if (match[0].startsWith("!")) {
    return [createTextNode("!"), ...getFragmentChildren(renderAnchorSnippet(inner, resolver))];
  }
  return getFragmentChildren(renderAnchorSnippet(inner, resolver));
};

const renderAnchorSnippet = (inner: string, resolver: LinkResolver): string => {
  const [href, label] = resolver.splitRef(inner);
  return `<a href="${escapeAttribute(href)}">${escapeText(label)}</a>`;
};

const renderImageSnippet = (inner: string, resolver: LinkResolver): string => {
  const [rawTarget, rawAlt] = getImageParts(inner);
  const target = resolver.canonicalFileName(rawTarget);
  const alt = rawAlt === "" ? path.basename(target, path.extname(target)) : rawAlt;
  return `<img src="${escapeAttribute(target)}" alt="${escapeAttribute(alt)}">`;
};

const getFragmentChildren = (snippet: string): ChildNode[] => [
  ...parseFragment(snippet).childNodes,
];

const rewriteHtmlBlock = (fragmentText: string, resolver: LinkResolver): string => {
  const fragment = parseFragment(fragmentText);
  rewriteFragmentTextNodes(fragment, resolver);
  return serialize(fragment);
};
