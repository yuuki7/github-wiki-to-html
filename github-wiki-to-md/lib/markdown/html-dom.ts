/**
 * Whether a node stands inside a raw-text element, whose content is not
 * markup (so no wikilink there is rewritten).
 * @packageDocumentation
 */

import type { DefaultTreeAdapterMap } from "parse5";
import { rawTextElements } from "./names.ts";

type WikiTree = DefaultTreeAdapterMap;
type WikiChildNode = WikiTree["childNode"];
type WikiParentNode = WikiTree["parentNode"];

/**
 * Whether a node stands inside a raw-text element.
 * @param node - The node.
 * @returns True for script, style, textarea or title ancestry.
 */
export const isInsideRawText = (node: WikiChildNode): boolean => {
  let current: WikiParentNode | null = node.parentNode;
  while (current) {
    const tagName = "tagName" in current ? current.tagName : undefined;
    if (tagName !== undefined && rawTextElements.has(tagName)) {
      return true;
    }
    current = "parentNode" in current ? current.parentNode : null;
  }
  return false;
};
