// The canonical form of a built page, for the export
// snapshot check. Pages are compared as canonical DOM, not
// as bytes: the canonical form drops what is not content or
// is not stable between two builds of the same source —
// comments, script elements other than the JSON-LD block
// (their payloads carry the build id and the chunk graph),
// and image preload links. Build ids, hashed chunk file
// names and React's generated ids are normalized to fixed
// tokens, in attribute values and in text alike. What
// remains — the elements, their attributes, and their
// text — is the page, and it is what the snapshots store.

import { parse } from "parse5";

type DomNode = {
  nodeName: string;
  tagName?: string;
  value?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: DomNode[];
};

function normalize(value: string, buildId: string): string {
  let result = buildId ? value.replaceAll(buildId, "BUILDID") : value;
  result = result.replace(
    /\/(page|layout|webpack|main-app|framework)-[a-f0-9]+\.js/g,
    "/CHUNK.js",
  );
  result = result.replace(/\/\d+-[a-f0-9]+\.js/g, "/CHUNK.js");
  result = result.replace(/_R_[A-Za-z0-9]+_/g, "_R_ID_");
  return result;
}

function attribute(node: DomNode, name: string): string | undefined {
  return node.attrs?.find((attr) => attr.name === name)?.value;
}

function canonical(node: DomNode, buildId: string): string {
  if (node.nodeName === "#text") {
    const value = normalize(node.value ?? "", buildId);
    return value.trim() === "" ? "" : `T:${value}`;
  }
  if (node.nodeName === "#comment" || node.nodeName === "#doctype") {
    return "";
  }
  if (node.tagName === "script") {
    if (attribute(node, "type") !== "application/ld+json") return "";
  }
  if (node.tagName === "link") {
    if (
      attribute(node, "rel") === "preload" &&
      attribute(node, "as") === "image"
    ) {
      return "";
    }
  }
  const children = (node.childNodes ?? [])
    .map((child) => canonical(child, buildId))
    .filter(Boolean)
    .join("|");
  if (node.nodeName === "#document") return children;
  const attrs = (node.attrs ?? [])
    .map((attr) => `${attr.name}=${normalize(attr.value, buildId)}`)
    .sort()
    .join(" ");
  return `<${node.tagName} ${attrs}>${children}</${node.tagName}>`;
}

function buildIdOf(raw: string): string {
  const match = raw.match(/<!--([A-Za-z0-9_-]+)-->/);
  return match?.[1] ?? "";
}

export function canonicalPage(raw: string): string {
  const document = parse(raw) as unknown as DomNode;
  return canonical(document, buildIdOf(raw));
}
