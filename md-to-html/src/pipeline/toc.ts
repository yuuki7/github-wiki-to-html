import type { Heading } from "./markdown.ts";
import type { SidebarTocItem } from "../view/sidebar-menu.ts";

const tocMinDepth = 2;
const tocMaxDepth = 4;

// Contents items: depths 2-4, excluding the footnotes heading.
export const tocItems = (headings: Heading[]): SidebarTocItem[] =>
  headings
    .filter(
      (heading) =>
        heading.depth >= tocMinDepth &&
        heading.depth <= tocMaxDepth &&
        heading.slug !== "footnote-label",
    )
    .map((heading) => ({
      href: `#${heading.slug}`,
      text: heading.text,
      depth: heading.depth,
    }));
