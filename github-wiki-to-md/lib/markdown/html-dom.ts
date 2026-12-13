/**
 * Whether a node stands inside a raw-text element, whose content is not
 * markup (so no wikilink there is rewritten).
 * @packageDocumentation
 */

import type { DefaultTreeAdapterMap } from "parse5";
import { rawTextElements } from "./names.ts";

type Tree = DefaultTreeAdapterMap;
type ChildNode = Tree["childNode"];
type ParentNode = Tree["parentNode"];

/**
 * Whether a node stands inside a raw-text element.
 * @param node - The node.
 * @returns True for script, style, textarea or title ancestry.
 */
export const isInsideRawText = (node: ChildNode): boolean => {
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
