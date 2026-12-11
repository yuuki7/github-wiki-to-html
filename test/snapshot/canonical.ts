// Canonical form of a built page for the export snapshot check: compared as
// canonical DOM, not bytes. It drops what is not content or not stable between
// two builds -- comments, scripts other than JSON-LD (they carry the build id
// and chunk graph), image preloads -- and normalizes build ids, chunk names and
// React ids in values and text alike. What remains is the page.

import { parse } from "parse5";

interface DomNode {
  nodeName: string;
  tagName?: string;
  value?: string;
  attrs?: { name: string; value: string }[];
  childNodes?: DomNode[];
}

const normalize = (value: string, buildId: string): string => {
  let result = buildId ? value.replaceAll(buildId, "BUILDID") : value;
  result = result.replace(
    /\/_next\/static\/chunks\/[^/\s"']+\.js/gu,
    "/_next/static/chunks/CHUNK.js",
  );
  result = result.replace(/_R_[A-Za-z0-9]+_/gu, "_R_ID_");
  return result;
};

const attribute = (node: DomNode, name: string): string | undefined =>
  node.attrs?.find((attr) => attr.name === name)?.value;

const canonical = (node: DomNode, buildId: string): string => {
  if (node.nodeName === "#text") {
    const value = normalize(node.value ?? "", buildId);
    return value.trim() === "" ? "" : `T:${value}`;
  }
  if (node.nodeName === "#comment" || node.nodeName === "#doctype") {
    return "";
  }
  if (node.tagName === "script") {
    if (attribute(node, "type") !== "application/ld+json") {
      return "";
    }
  }
  if (node.tagName === "link") {
    if (attribute(node, "rel") === "preload" && attribute(node, "as") === "image") {
      return "";
    }
  }
  const children = (node.childNodes ?? [])
    .map((child) => canonical(child, buildId))
    .filter(Boolean)
    .join("|");
  if (node.nodeName === "#document") {
    return children;
  }
  const attrs = (node.attrs ?? [])
    .map((attr) => `${attr.name}=${normalize(attr.value, buildId)}`)
    .sort()
    .join(" ");
  return `<${node.tagName} ${attrs}>${children}</${node.tagName}>`;
};

const buildIdOf = (raw: string): string => {
  const match = raw.match(/<!--(?<buildId>[A-Za-z0-9_-]+)-->/u);
  return match?.groups?.buildId ?? "";
};

export const canonicalPage = (raw: string): string => {
  const document = parse(raw) as unknown as DomNode;
  return canonical(document, buildIdOf(raw));
};
