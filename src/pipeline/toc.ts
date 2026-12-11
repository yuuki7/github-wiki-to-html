import type { Heading } from "./markdown.ts";
import type { SidebarTocItem } from "../view/sidebar-menu.ts";

// The reader-facing contents list excludes the title and the renderer's
// footnotes heading, and spans depths 2 to 4: the title's level and those
// below the fourth stay out.
const tocMinDepth = 2;
const tocMaxDepth = 4;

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
